import "fake-indexeddb/auto";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { beforeEach, describe, expect, it } from "vitest";
import { type AuditRecord, signRecord, verifyRecord } from "@/lib/audit/record";
import { DB_NAME, idbGet, idbKeys, resetDbConnection } from "@/lib/local/idb";
import {
  addAddressLabel,
  addFlows,
  cacheGet,
  cacheKey,
  cachePut,
  convertScratch,
  createProject,
  deleteProject,
  exportProject,
  getActiveProject,
  getScratch,
  importProject,
  listProjects,
  recordCacheHit,
  recordConsultations,
  removeAddressLabel,
  recordSeen,
  removeAddressFromGraph,
  removeFlow,
  resetPositions,
  restoreFlows,
  savePositions,
  setActive,
  updateAddressNote,
  updateFlow,
  verifyStoredProject,
  type FlowInput,
} from "@/lib/local/store";

const SECRET = "k".repeat(40);
const sha = (s: string) => bytesToHex(sha256(utf8ToBytes(s)));
const ADDR = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";

function consultation(
  body: string,
  at = "2026-12-03T10:00:00.000Z",
): { record: AuditRecord; raw: Record<string, string> } {
  const h = sha(body);
  const record = signRecord(SECRET, {
    v: 1,
    id: crypto.randomUUID(),
    action: "consultation",
    at,
    chain: "bitcoin",
    address: ADDR,
    source: "mempool.space",
    requestUrl: `https://mempool.space/api/address/${ADDR}`,
    httpStatus: 200,
    sha256: h,
    fetchedAt: null,
    fromCache: false,
  });
  return { record, raw: { [h]: body } };
}

const verify = async (records: AuditRecord[]) => ({
  total: records.length,
  valid: records.filter((r) => verifyRecord(SECRET, r)).length,
});
const signExport = async (h: string, label: string) =>
  signRecord(SECRET, {
    v: 1,
    id: crypto.randomUUID(),
    action: "export",
    at: new Date().toISOString(),
    chain: null,
    address: null,
    source: label,
    requestUrl: null,
    httpStatus: null,
    sha256: h,
    fetchedAt: null,
    fromCache: false,
  });

beforeEach(async () => {
  await resetDbConnection();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
});

describe("dossiers locaux", () => {
  it("sans dossier ouvert, les consultations vont dans la consultation libre", async () => {
    const c = consultation('{"a":1}');
    await recordConsultations([c.record], c.raw);
    const scratch = await getScratch();
    expect(scratch?.kind).toBe("libre");
    expect(scratch?.addresses).toEqual([
      expect.objectContaining({ address: ADDR, consultations: 1, certainty: "etabli" }),
    ]);
    expect(await idbGet("raw", sha('{"a":1}'))).toBe('{"a":1}');
  });

  it("une réponse brute dont l'empreinte ne correspond pas n'est pas conservée", async () => {
    const c = consultation('{"a":1}');
    await recordConsultations([c.record], { [sha('{"a":1}')]: '{"a":2}' });
    expect(await idbKeys("raw")).toEqual([]);
  });

  it("dossier actif : reçoit les consultations et les accès au cache local", async () => {
    const p = await createProject(" 2026/123 ", " Escroquerie ");
    expect((await getActiveProject())?.id).toBe(p.id);
    const c = consultation('{"b":1}');
    await recordConsultations([c.record], c.raw);
    await recordCacheHit("bitcoin", ADDR, [c.record.id], "Fiche adresse (cache)");
    const after = await getActiveProject();
    expect(after?.procedureNumber).toBe("2026/123");
    expect(after?.addresses[0].consultations).toBe(2);
    expect(after?.journal.map((e) => (e.type === "signed" ? "signed" : e.action))).toEqual([
      "creation",
      "signed",
      "cache-local",
    ]);
    expect(await getScratch()).toBeNull();

    await updateAddressNote(p.id, "bitcoin", ADDR, "Adresse de dépôt de la victime");
    expect((await getActiveProject())?.addresses[0].note).toBe("Adresse de dépôt de la victime");
  });

  it("enregistre la consultation libre comme dossier", async () => {
    const c = consultation('{"c":1}');
    await recordConsultations([c.record], c.raw);
    const p = await convertScratch("PV 45", "Rançongiciel");
    expect(p?.kind).toBe("dossier");
    expect((await getActiveProject())?.id).toBe(p?.id);
    expect(await getScratch()).toBeNull();
    expect(p?.journal.some((e) => e.type === "signed")).toBe(true);
  });

  it("export puis import : intégrité vérifiée, copie si le dossier existe déjà", async () => {
    const p = await createProject("2026/1", "Export");
    const c = consultation('{"d":1}');
    await recordConsultations([c.record], c.raw);
    const ex = await exportProject(p.id, signExport);
    expect(ex.sha256).toBe(sha(ex.content));
    expect(ex.filename).toMatch(/\.json$/);
    const exported = JSON.parse(ex.content);
    expect(exported.raw[sha('{"d":1}')]).toBe('{"d":1}');
    expect(exported.notice).toContain("doivent être confirmées par réquisition");
    // L'export est lui-même inscrit (signé) au journal.
    const journal = (await getActiveProject())?.journal ?? [];
    expect(journal.at(-1)).toMatchObject({ type: "signed", record: { action: "export", sha256: ex.sha256 } });

    const imp = await importProject(ex.content, verify);
    expect(imp.renamed).toBe(true);
    expect(imp.project.id).not.toBe(p.id);
    expect(imp.fileSha256).toBe(ex.sha256);
    expect(imp.report).toEqual({
      signatures: { total: 1, valid: 1, invalid: 0 },
      raw: { expected: 1, present: 1, corrupted: 0 },
    });
    expect(await listProjects()).toHaveLength(2);
  });

  it("import d'un fichier modifié : signature et réponse brute signalées", async () => {
    const p = await createProject("2026/2", "Altéré");
    const c = consultation('{"e":1}');
    await recordConsultations([c.record], c.raw);
    const ex = await exportProject(p.id, signExport);
    const file = JSON.parse(ex.content);
    file.project.journal[1].record.at = "2025-01-01T00:00:00.000Z";
    file.raw[sha('{"e":1}')] = '{"e":2}';
    await deleteProject(p.id);
    const imp = await importProject(JSON.stringify(file), verify);
    expect(imp.renamed).toBe(false);
    expect(imp.report.signatures.invalid).toBe(1);
    expect(imp.report.raw.corrupted).toBe(1);
    // La réponse altérée n'est pas réenregistrée.
    expect(await idbKeys("raw")).toEqual([]);
    const v = await verifyStoredProject(imp.project.id, verify);
    expect(v.raw).toEqual({ expected: 1, present: 0, corrupted: 0 });
  });

  it("refuse un fichier qui n'est pas un dossier", async () => {
    await expect(importProject("pas du json", verify)).rejects.toThrow(/JSON illisible/);
    await expect(importProject('{"format":"autre"}', verify)).rejects.toThrow(/format inattendu/);
  });

  it("suppression : les réponses brutes orphelines sont effacées, les partagées conservées", async () => {
    const shared = consultation('{"f":1}');
    const a = await createProject("A", "A");
    await recordConsultations([shared.record], shared.raw);
    const only = consultation('{"g":1}');
    await recordConsultations([only.record], only.raw);
    await createProject("B", "B");
    await recordConsultations([shared.record], shared.raw);
    await deleteProject(a.id);
    expect(await idbKeys("raw")).toEqual([sha('{"f":1}')]);
    await setActive(null);
    expect(await getActiveProject()).toBeNull();
  });

  it("cache local : expiration et clé indépendante de l'archivage", async () => {
    const k1 = cacheKey("/api/x", { address: "a", archiveRaw: true, asset: "native" });
    const k2 = cacheKey("/api/x", { asset: "native", address: "a", archiveRaw: false });
    expect(k1).toBe(k2);
    await cachePut(k1, { ok: 1 }, ["r1"], 60);
    expect((await cacheGet(k1))?.result).toEqual({ ok: 1 });
    await cachePut(k1, { ok: 1 }, ["r1"], -1);
    expect(await cacheGet(k1)).toBeNull();
  });

  it("étiquettes du dossier : ajout, journal, export, retrait", async () => {
    const p = await createProject("2026/9", "Étiquettes");
    const l = await addAddressLabel("tron", "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81", {
      label: " Binance — compte de M. X ",
      category: "plateforme",
      certainty: "etabli",
      basis: "Réquisition Binance du 02/12/2026",
      fromSource: "dawsbot/eth-labels",
    });
    let cur = await getActiveProject();
    const a = cur?.addresses.find((x) => x.address === "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81");
    expect(a?.consultations).toBe(0);
    expect(a?.labels[0]).toMatchObject({ label: "Binance — compte de M. X", certainty: "etabli" });
    expect(cur?.journal.at(-1)).toMatchObject({ type: "local", action: "etiquette-ajout" });
    const ex = await exportProject(p.id, signExport);
    expect(JSON.parse(ex.content).project.addresses[0].labels).toHaveLength(1);
    await removeAddressLabel(p.id, "tron", "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81", l.id);
    cur = await getActiveProject();
    expect(cur?.addresses[0].labels).toEqual([]);
    expect(cur?.journal.some((e) => e.type === "local" && e.action === "etiquette-retrait")).toBe(true);
  });

  it("un dossier exporté avant l'ajout des étiquettes s'importe toujours", async () => {
    const p = await createProject("2026/10", "Ancien format");
    const c = consultation('{"h":1}');
    await recordConsultations([c.record], c.raw);
    const ex = await exportProject(p.id, signExport);
    const f = JSON.parse(ex.content);
    delete f.project.addresses[0].labels;
    const imp = await importProject(JSON.stringify(f), verify);
    expect(imp.project.addresses[0].labels).toEqual([]);
  });

  const flow = (over: Partial<FlowInput> = {}): FlowInput => ({
    kind: "transaction",
    chain: "tron",
    from: "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81",
    to: "TJCVx7Lmm7wvfD7cTA1q4ZaYpdUXnmbW3e",
    txid: "a".repeat(64),
    asset: "USDT",
    raw: "1500000",
    decimals: 6,
    time: "2026-11-02T10:00:00.000Z",
    explorerUrl: null,
    detail: "",
    certainty: "etabli",
    ...over,
  });

  it("graphe : ajout sans doublon, modification, retrait, tout au journal", async () => {
    const p = await createProject("2026/20", "Graphe");
    expect(await addFlows([flow(), flow()])).toBe(1);
    expect(await addFlows([flow()])).toBe(0);
    expect(
      await addFlows([
        flow({
          kind: "lien",
          txid: null,
          raw: null,
          asset: null,
          decimals: null,
          certainty: "hypothese",
          note: "même personne",
        }),
      ]),
    ).toBe(1);
    let cur = await getActiveProject();
    expect(cur?.flows).toHaveLength(2);
    const id = cur!.flows[0].id;

    await updateFlow(p.id, id, { certainty: "probable", note: "versement victime, PV 12" });
    cur = await getActiveProject();
    expect(cur?.flows[0]).toMatchObject({ certainty: "probable", note: "versement victime, PV 12" });

    await removeFlow(p.id, id);
    cur = await getActiveProject();
    expect(cur?.flows).toHaveLength(1);
    const actions = cur!.journal.filter((e) => e.type === "local").map((e) => (e.type === "local" ? e.action : ""));
    expect(actions.filter((a) => a === "flux-ajout")).toHaveLength(2);
    expect(actions).toContain("flux-modif");
    expect(actions).toContain("flux-retrait");
  });

  it("graphe : retrait d'une adresse puis annulation", async () => {
    const p = await createProject("2026/22", "Annulation");
    await setActive(p.id);
    await addFlows([
      flow({ txid: "a".repeat(64) }),
      flow({ from: "TJCVx7Lmm7wvfD7cTA1q4ZaYpdUXnmbW3e", to: "TXYZ", txid: "b".repeat(64) }),
    ]);
    const removed = await removeAddressFromGraph(p.id, "tron", "TXYZ");
    expect(removed).toHaveLength(1);
    expect((await getActiveProject())?.flows).toHaveLength(1);
    expect(await restoreFlows(p.id, removed)).toBe(1);
    expect(await restoreFlows(p.id, removed)).toBe(0);
    const cur = await getActiveProject();
    expect(cur?.flows.map((f) => f.txid).sort()).toEqual(["a".repeat(64), "b".repeat(64)]);
    expect(cur?.flows.find((f) => f.txid === "b".repeat(64))?.id).toBe(removed[0].id);
  });

  it("graphe : positions mémorisées puis réinitialisées", async () => {
    const p = await createProject("2026/21", "Positions");
    await savePositions(p.id, { "tron:A": { x: 1, y: 2 } });
    await savePositions(p.id, { "tron:B": { x: 3, y: 4 } });
    expect((await getActiveProject())?.positions).toEqual({ "tron:A": { x: 1, y: 2 }, "tron:B": { x: 3, y: 4 } });
    await resetPositions(p.id);
    expect((await getActiveProject())?.positions).toEqual({});
  });

  it("graphe : exporté puis réimporté ; un ancien export sans graphe s'importe", async () => {
    const p = await createProject("2026/22", "Export graphe");
    await addFlows([flow()]);
    await savePositions(p.id, { "tron:A": { x: 5, y: 6 } });
    const ex = await exportProject(p.id, signExport);
    const imp = await importProject(ex.content, verify);
    expect(imp.project.flows).toHaveLength(1);
    expect(imp.project.positions).toEqual({ "tron:A": { x: 5, y: 6 } });

    const old = JSON.parse(ex.content);
    delete old.project.flows;
    delete old.project.positions;
    const imp2 = await importProject(JSON.stringify(old), verify);
    expect(imp2.project.flows).toEqual([]);
    expect(imp2.project.positions).toEqual({});
  });

  it("transactions parcourues : sans doublon, exportées, ancien export sans liste accepté", async () => {
    const p = await createProject("2026/30", "Parcourues");
    const t = {
      chain: "bitcoin" as const,
      viewed: ADDR,
      txid: "e".repeat(64),
      time: null,
      blockHeight: null,
      status: "pending" as const,
      direction: "in" as const,
      asset: "BTC",
      contract: null,
      raw: "5",
      decimals: 8,
      counterparties: [],
      counterpartyCount: 0,
      fee: "1",
      explorerUrl: "https://mempool.space/tx/x",
    };
    expect(await recordSeen([t, t])).toBe(1);
    expect(await recordSeen([t, { ...t, direction: "out" }])).toBe(1);
    expect((await getActiveProject())?.seen).toHaveLength(2);
    const ex = await exportProject(p.id, signExport);
    const old = JSON.parse(ex.content);
    expect(old.project.seen).toHaveLength(2);
    delete old.project.seen;
    expect((await importProject(JSON.stringify(old), verify)).project.seen).toEqual([]);
  });
});
