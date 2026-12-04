"use client";

import { type ComponentType, type ReactNode, type SVGProps, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useProjects } from "@/components/dossiers/use-projects";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { IconDoc, IconDownload, IconScale, IconSearch, IconTransfer } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { CHAIN_LABELS } from "@/lib/chains/types";
import { deliver } from "@/lib/export/deliver";
import type { Project } from "@/lib/local/model";
import { pvText } from "@/lib/procedure/doc";
import { buildOdt, ODT_MIME } from "@/lib/procedure/odt";
import { buildPvPdf } from "@/lib/procedure/pdf";
import {
  type Affaire,
  buildPv,
  EMPTY_AFFAIRE,
  EMPTY_IDENTITY,
  EMPTY_SPECIFIC,
  type Identity,
  MISSION_ITEMS,
  type Mode,
  RECIPIENTS,
  type Specific,
  type TemplateId,
  TEMPLATES,
  TIPS,
} from "@/lib/procedure/templates";
import { candidates } from "@/lib/requisition/build";
import { short } from "@/lib/ui/format";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
const ICONS: Record<TemplateId, { icon: Icon; tone: string }> = {
  requisition: { icon: IconDoc, tone: "var(--etabli)" },
  investigations: { icon: IconSearch, tone: "var(--hypothese)" },
  motivation: { icon: IconScale, tone: "var(--probable)" },
  transfert: { icon: IconTransfer, tone: "var(--in)" },
};
const IDS = Object.keys(TEMPLATES) as TemplateId[];

/* Mémorisation locale (cet appareil uniquement), relue avec validation. */
const str = z.string().max(300).catch("");
const identitySchema = z.object({ compagnie: str, codeUnite: str, opj: str, residence: str, courriel: str });
const affaireSchema = z.object({ delegation: str, delegationDate: str, magistrat: str, tribunal: str, contre: str, pour: str, dossierJustice: str, parquet: str });
function load<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const r = schema.safeParse({ ...fallback, ...JSON.parse(raw) });
    return r.success ? r.data : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // stockage indisponible : les champs restent valables pour cette page
  }
}

const OPJ_KEY = "kryptoflux-opj";
const affaireKey = (p: Project | null) => `kryptoflux-affaire:${p?.kind === "dossier" ? p.id : "libre"}`;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1 text-[13px]">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Section({ title, summary, open, children }: { title: string; summary: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="group rounded-xl border border-border bg-card" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">{summary}</span>
        </span>
      </summary>
      <div className="grid gap-3 border-t border-border px-4 py-3 sm:grid-cols-2">{children}</div>
    </details>
  );
}

export function ProcedureView() {
  const { ready, projects, activeId, scratch } = useProjects();
  const project: Project | null = projects.find((p) => p.id === activeId) ?? scratch ?? null;

  const [tpl, setTpl] = useState<TemplateId>("requisition");
  const [mode, setMode] = useState<Mode>("prerempli");
  const [identity, setIdentity] = useState<Identity>(EMPTY_IDENTITY);
  const [affaire, setAffaire] = useState<Affaire>(EMPTY_AFFAIRE);
  const [specific, setSpecific] = useState<Specific>(EMPTY_SPECIFIC);
  const [mission, setMission] = useState<string[]>([...MISSION_ITEMS]);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // Trame demandée dans l'adresse (#transfert…) et informations mémorisées.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if ((IDS as string[]).includes(h)) setTpl(h as TemplateId);
    };
    const t = setTimeout(() => {
      fromHash();
      setIdentity(load(OPJ_KEY, identitySchema, EMPTY_IDENTITY));
    }, 0);
    window.addEventListener("hashchange", fromHash);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);
  const aKey = affaireKey(project);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setAffaire(load(aKey, affaireSchema, EMPTY_AFFAIRE)), 0);
    return () => clearTimeout(t);
  }, [aKey, ready]);

  const list = useMemo(() => candidates(project, null), [project]);
  const suggested = tpl === "requisition" || tpl === "investigations" ? list.filter((c) => c.suggested).map((c) => c.ref) : [];
  const selected = picked ?? new Set(suggested);
  const targets = list.filter((c) => selected.has(c.ref)).map((c) => ({ chain: c.item.chain, address: c.item.address, label: c.label }));

  const setI = (k: keyof Identity, v: string) => {
    const next = { ...identity, [k]: v };
    setIdentity(next);
    save(OPJ_KEY, next);
  };
  const setA = (k: keyof Affaire, v: string) => {
    const next = { ...affaire, [k]: v };
    setAffaire(next);
    save(aKey, next);
  };
  const setS = (k: Exclude<keyof Specific, "montants">, v: string) => setSpecific((s) => ({ ...s, [k]: v }));
  const setMontant = (ref: string, v: string) => setSpecific((s) => ({ ...s, montants: { ...s.montants, [ref]: v } }));
  const toggle = (ref: string) => {
    const next = new Set(selected);
    if (next.has(ref)) next.delete(ref);
    else next.add(ref);
    setPicked(next);
  };
  const chooseRecipient = (name: string) => {
    const r = RECIPIENTS.find((x) => x.name === name);
    setSpecific((s) => ({ ...s, plateforme: name, requerons: r?.requerons ?? name, envoi: r?.envoi ?? "" }));
  };

  const doc = buildPv(tpl, {
    mode,
    identity,
    affaire,
    specific,
    targets,
    flows: project?.flows ?? [],
    mission,
    now: new Date(),
  });

  async function exportAs(kind: "odt" | "pdf") {
    setBusy(kind);
    try {
      const day = new Date().toISOString().slice(0, 10);
      const base = `PV_${tpl}_${mode === "vierge" ? "vierge" : "prerempli"}_${day}`;
      if (kind === "odt") await deliver({ filename: `${base}.odt`, content: buildOdt(doc), mime: ODT_MIME });
      else await deliver({ filename: `${base}.pdf`, content: buildPvPdf(doc, new Date()) as Uint8Array<ArrayBuffer>, mime: "application/pdf" });
    } finally {
      setBusy(null);
    }
  }

  const recipient = RECIPIENTS.find((r) => r.name === specific.plateforme);
  const needsAmounts = tpl === "motivation" || tpl === "transfert";

  return (
    <div className="space-y-5">
      <div role="radiogroup" aria-label="Trame" className="grid grid-cols-2 gap-3">
        {IDS.map((id) => {
          const { icon: I, tone } = ICONS[id];
          const on = tpl === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                setTpl(id);
                setPicked(null);
                history.replaceState(null, "", `#${id}`);
              }}
              className={`flex flex-col gap-2.5 rounded-xl border bg-card p-3.5 text-left transition-colors ${on ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-foreground/40"}`}
            >
              <span
                className="flex size-10 items-center justify-center rounded-[10px] border"
                style={{ color: tone, background: `color-mix(in srgb, ${tone} 12%, var(--card))`, borderColor: `color-mix(in srgb, ${tone} 30%, transparent)` }}
                aria-hidden
              >
                <I width={20} height={20} strokeWidth={1.7} />
              </span>
              <span className="text-[15px] leading-tight font-semibold">{TEMPLATES[id].label}</span>
            </button>
          );
        })}
      </div>
      <p className="-mt-2 text-sm text-muted-foreground">{TEMPLATES[tpl].when}</p>

      <div role="radiogroup" aria-label="Version" className="grid grid-cols-2 overflow-hidden rounded-lg border border-border">
        {(
          [
            ["prerempli", "Pré-remplie", "avec le dossier"],
            ["vierge", "Vierge", "à remplir à la main"],
          ] as const
        ).map(([m, label, hint]) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={`px-3 py-2.5 text-center transition-colors ${mode === m ? "bg-foreground text-background" : "bg-card hover:bg-muted"}`}
          >
            <span className="block text-sm font-semibold">{label}</span>
            <span className={`block text-[11px] ${mode === m ? "opacity-80" : "text-muted-foreground"}`}>{hint}</span>
          </button>
        ))}
      </div>

      {mode === "prerempli" && (
        <div className="space-y-3">
          <Section title="Vous" summary={identity.opj || "Grade, nom, unité : à compléter (gardé sur cet appareil)"} open={!identity.opj}>
            <Field label="Grade, NOM Prénom">
              <Input value={identity.opj} onChange={(e) => setI("opj", e.target.value)} placeholder="l'adjudant NOM Prénom" maxLength={300} />
            </Field>
            <Field label="Résidence">
              <Input value={identity.residence} onChange={(e) => setI("residence", e.target.value)} maxLength={300} />
            </Field>
            <Field label="Compagnie ou escadron">
              <Input value={identity.compagnie} onChange={(e) => setI("compagnie", e.target.value)} maxLength={300} />
            </Field>
            <Field label="Code unité">
              <Input value={identity.codeUnite} onChange={(e) => setI("codeUnite", e.target.value)} inputMode="numeric" maxLength={300} />
            </Field>
            <Field label="Courriel de retour">
              <Input type="email" value={identity.courriel} onChange={(e) => setI("courriel", e.target.value)} maxLength={300} />
            </Field>
          </Section>

          <Section
            title="Commission rogatoire"
            summary={affaire.delegation ? `n° ${affaire.delegation} · ${affaire.contre || "mis en cause ?"}` : "Délégation, magistrat, mis en cause"}
          >
            <Field label="Délégation n°">
              <Input value={affaire.delegation} onChange={(e) => setA("delegation", e.target.value)} maxLength={300} />
            </Field>
            <Field label="du (date)">
              <Input value={affaire.delegationDate} onChange={(e) => setA("delegationDate", e.target.value)} placeholder="JJ/MM/AAAA" maxLength={300} />
            </Field>
            <Field label="Magistrat">
              <Input value={affaire.magistrat} onChange={(e) => setA("magistrat", e.target.value)} maxLength={300} />
            </Field>
            <Field label="Tribunal judiciaire de">
              <Input value={affaire.tribunal} onChange={(e) => setA("tribunal", e.target.value)} maxLength={300} />
            </Field>
            <Field label="Information ouverte contre">
              <Input value={affaire.contre} onChange={(e) => setA("contre", e.target.value)} maxLength={300} />
            </Field>
            <Field label="Pour (qualification)">
              <Input value={affaire.pour} onChange={(e) => setA("pour", e.target.value)} maxLength={300} />
            </Field>
            <Field label="N° dossier justice">
              <Input value={affaire.dossierJustice} onChange={(e) => setA("dossierJustice", e.target.value)} maxLength={300} />
            </Field>
            {tpl === "transfert" && (
              <Field label="N° de parquet">
                <Input value={affaire.parquet} onChange={(e) => setA("parquet", e.target.value)} maxLength={300} />
              </Field>
            )}
          </Section>

          <Card className="space-y-3">
            <CardTitle className="mb-0">{TEMPLATES[tpl].label}</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="N° de P.V.">
                <Input value={specific.numPv} onChange={(e) => setS("numPv", e.target.value)} maxLength={40} />
              </Field>
              {tpl !== "transfert" && (
                <Field label={tpl === "requisition" ? "Plateforme requise" : "Plateforme"}>
                  <Input
                    list="plateformes"
                    value={specific.plateforme}
                    onChange={(e) => (RECIPIENTS.some((r) => r.name === e.target.value) ? chooseRecipient(e.target.value) : setS("plateforme", e.target.value))}
                    maxLength={300}
                  />
                  <datalist id="plateformes">
                    {RECIPIENTS.map((r) => (
                      <option key={r.name} value={r.name} />
                    ))}
                  </datalist>
                </Field>
              )}
              {tpl === "requisition" && (
                <>
                  <Field label="Personne visée (facultatif)">
                    <Input value={specific.personne} onChange={(e) => setS("personne", e.target.value)} placeholder="M. NOM Prénom né le … à …" maxLength={300} />
                  </Field>
                  <Field label="Envoi de la réquisition">
                    <Input value={specific.envoi} onChange={(e) => setS("envoi", e.target.value)} maxLength={300} />
                  </Field>
                  <label className="block space-y-1 text-[13px] sm:col-span-2">
                    <span className="text-muted-foreground">Requérons (dénomination et adresse)</span>
                    <textarea
                      value={specific.requerons}
                      onChange={(e) => setS("requerons", e.target.value)}
                      rows={3}
                      maxLength={1500}
                      className="block w-full rounded-lg px-3 py-2 text-base border-[1.5px] border-foreground/25 bg-card shadow-[inset_0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-[border-color,box-shadow] duration-150 hover:border-foreground/45 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/20"
                    />
                  </label>
                </>
              )}
              {tpl === "investigations" && (
                <Field label="Fichier reçu en retour">
                  <Input value={specific.fichier} onChange={(e) => setS("fichier", e.target.value)} placeholder="report.xlsx" maxLength={300} />
                </Field>
              )}
              {tpl === "transfert" && (
                <>
                  <Field label="Ordonnance de saisie du">
                    <Input value={specific.ordonnanceDate} onChange={(e) => setS("ordonnanceDate", e.target.value)} placeholder="JJ/MM/AAAA" maxLength={300} />
                  </Field>
                  <Field label="Personne présente">
                    <Input value={specific.presente} onChange={(e) => setS("presente", e.target.value)} placeholder={affaire.contre} maxLength={300} />
                  </Field>
                  <Field label="Transfert depuis">
                    <Input value={specific.depuis} onChange={(e) => setS("depuis", e.target.value)} placeholder="l'ordinateur de …" maxLength={300} />
                  </Field>
                </>
              )}
            </div>
            {recipient && tpl === "requisition" && <p className="rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed">{recipient.note}</p>}

            {tpl === "requisition" && (
              <fieldset className="space-y-1.5">
                <legend className="mb-1 text-[13px] text-muted-foreground">Mission : éléments demandés</legend>
                {MISSION_ITEMS.map((m) => (
                  <label key={m} className="flex items-start gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 accent-[var(--primary)]"
                      checked={mission.includes(m)}
                      onChange={(e) => setMission((cur) => (e.target.checked ? MISSION_ITEMS.filter((x) => x === m || cur.includes(x)) : cur.filter((x) => x !== m)))}
                    />
                    {m}
                  </label>
                ))}
              </fieldset>
            )}
          </Card>

          <Card className="space-y-2">
            <CardTitle className="mb-0">
              {tpl === "investigations" ? "Adresse étudiée" : tpl === "requisition" ? "Adresses visées" : "Portefeuille saisi"}
            </CardTitle>
            {list.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune adresse dans le dossier ouvert : la trame garde des pointillés.</p>
            ) : (
              <ul className="divide-y divide-border">
                {list.slice(0, 40).map((c) => (
                  <li key={c.ref} className="space-y-1.5 py-2">
                    <label className="flex items-center gap-2.5 text-sm">
                      <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={selected.has(c.ref)} onChange={() => toggle(c.ref)} />
                      <span className="mono min-w-0 flex-1 truncate">{short(c.item.address, 8)}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{c.label ?? CHAIN_LABELS[c.item.chain]}</span>
                    </label>
                    {needsAmounts && selected.has(c.ref) && (
                      <Input
                        value={specific.montants[c.ref] ?? ""}
                        onChange={(e) => setMontant(c.ref, e.target.value)}
                        placeholder="Montant (ex. 10 BTC)"
                        aria-label={`Montant pour ${short(c.item.address, 6)}`}
                        className="min-h-9 text-sm"
                        maxLength={80}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {tpl === "investigations" && <p className="text-xs text-muted-foreground">La première adresse cochée sert aux flux entrants et sortants.</p>}
          </Card>
        </div>
      )}

      <Card className="space-y-3">
        <CardTitle icon={IconDownload} className="mb-0">Exporter</CardTitle>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="accent" onClick={() => void exportAs("odt")} disabled={busy !== null}>
            {busy === "odt" ? "…" : "LibreOffice / Word"}
          </Button>
          <Button variant="outline" onClick={() => void exportAs("pdf")} disabled={busy !== null}>
            {busy === "pdf" ? "…" : "PDF"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Fichier .odt modifiable. Projet à reprendre dans le logiciel de rédaction des procédures.</p>
        <details>
          <summary className="cursor-pointer text-sm font-medium">Aperçu</summary>
          <pre className="mono mt-2 max-h-96 overflow-auto rounded-lg border border-border bg-background p-3 text-[11px] leading-relaxed whitespace-pre-wrap">
            {pvText(doc)}
          </pre>
        </details>
      </Card>

      <details className="rounded-xl border border-border bg-card px-4 py-3">
        <summary className="cursor-pointer text-[15px] font-semibold">Conseils de rédaction</summary>
        <ul className="mt-2 space-y-1.5 text-sm">
          {TIPS[tpl].map((t) => (
            <li key={t} className="flex gap-2">
              <span aria-hidden>–</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
