"use client";

import { addressRef } from "@/lib/chains/detect";
import "@xyflow/react/style.css";
import {
  BaseEdge,
  Background,
  Controls,
  type Edge,
  EdgeLabelRenderer,
  type EdgeProps,
  getBezierPath,
  Handle,
  MarkerType,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Term } from "@/components/help/term";
import { useProjects } from "@/components/dossiers/use-projects";
import { CopyButton } from "@/components/adresse/copy-button";
import { formatFr } from "@/lib/amounts";
import { CHAIN_LABELS, type Chain } from "@/lib/chains/types";
import { layout, nodeId } from "@/lib/graph/flows";
import type { KnownLabel } from "@/lib/labels/lookup";
import type { Flow, Project } from "@/lib/local/model";
import { addFlows, removeFlow, resetPositions, savePositions, updateFlow } from "@/lib/local/store";
import { postJson } from "@/lib/ui/api";
import { CATEGORY_LABELS, CERTAINTY_HELP, CERTAINTY_LABELS, type CertaintyKey, short, utc } from "@/lib/ui/format";
import { buildGraphSvg } from "@/lib/graph/svg";
import { NOTICE } from "@/lib/local/model";
import { Timeline } from "./timeline";
import { TracePanel } from "./trace-panel";

type Certainty = CertaintyKey;
const RANK: Record<Certainty, number> = { etabli: 0, probable: 1, hypothese: 2 };
const DASH: Record<Certainty, string | undefined> = { etabli: undefined, probable: "8 5", hypothese: "2 4" };
const COLOR: Record<Certainty, string> = { etabli: "var(--color-etabli)", probable: "var(--color-probable)", hypothese: "var(--color-hypothese)" };

/** Téléphone en portrait : schéma de haut en bas, plus lisible qu'une ligne trop large. */
const NARROW = "(max-width: 639px)";
function useNarrow(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(NARROW);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

interface AddrData extends Record<string, unknown> {
  vertical?: boolean;
  chain: Chain;
  address: string;
  mine: { label: string; certainty: Certainty; category: string }[];
  pub: KnownLabel[];
  start: boolean;
}
interface PairData extends Record<string, unknown> {
  flows: Flow[];
  certainty: Certainty;
  summary: string;
}

/** Somme exacte des montants par actif (entiers, sans arrondi). */
function totals(flows: Flow[]): string {
  const sums = new Map<string, { raw: bigint; decimals: number }>();
  for (const f of flows) {
    if (!f.asset || f.raw === null || f.decimals === null) continue;
    const k = `${f.asset}|${f.decimals}`;
    const cur = sums.get(k) ?? { raw: BigInt(0), decimals: f.decimals };
    cur.raw += BigInt(f.raw);
    sums.set(k, cur);
  }
  return [...sums.entries()].map(([k, v]) => `${formatFr(v.raw.toString(), v.decimals)} ${k.split("|")[0]}`).join(" + ");
}

function AddressNode({ data, selected }: NodeProps<Node<AddrData>>) {
  const sanction = data.pub.some((l) => l.category === "sanction") || data.mine.some((l) => l.category === "sanction");
  const first = data.mine[0] ?? data.pub.find((l) => l.category !== "sanction");
  return (
    <div
      className={`w-[200px] rounded-lg border bg-card px-2.5 py-2 text-left text-xs shadow-[0_1px_2px_rgb(0_0_0/0.06)] ${
        sanction ? "border-destructive ring-2 ring-destructive/20" : selected ? "border-primary ring-4 ring-primary/15" : "border-border"
      }`}
    >
      <Handle type="target" position={data.vertical ? Position.Top : Position.Left} isConnectable={false} className="!opacity-0" />
      <div className="flex items-center gap-1">
        <span className="rounded bg-muted px-1 text-[10px]">{CHAIN_LABELS[data.chain]}</span>
        {data.start && <span className="text-[10px] text-muted-foreground">départ</span>}
      </div>
      <p className="mono mt-0.5 text-[12px] font-semibold">{short(data.address, 6)}</p>
      {sanction && <p className="mt-0.5 rounded bg-destructive px-1 text-[10px] font-bold text-white">SANCTION</p>}
      {first && (
        <p className="mt-0.5 truncate text-[11px]" title={first.label}>
          {first.label} <span className="text-muted-foreground">· {CERTAINTY_LABELS[first.certainty]}</span>
        </p>
      )}
      <Handle type="source" position={data.vertical ? Position.Bottom : Position.Right} isConnectable={false} className="!opacity-0" />
    </div>
  );
}

function PairEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd, selected }: EdgeProps<Edge<PairData>>) {
  const [path, lx, ly] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const c = data?.certainty ?? "etabli";
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} interactionWidth={28} style={{ stroke: COLOR[c], strokeWidth: selected ? 3.5 : 2, strokeDasharray: DASH[c] }} />
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan pointer-events-none absolute max-w-[180px] rounded bg-background/95 px-1 text-center text-[10px] leading-tight shadow-sm"
          style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)` }}
        >
          {data?.summary}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

const nodeTypes = { adresse: AddressNode };
const edgeTypes = { paire: PairEdge };

export function GraphView() {
  const { ready, error, projects, activeId, scratch } = useProjects();
  const project = projects.find((p) => p.id === activeId) ?? scratch;
  if (!ready) return <p className="text-sm text-muted-foreground">Chargement…</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  return (
    <ReactFlowProvider>
      <GraphInner project={project} />
    </ReactFlowProvider>
  );
}

function GraphInner({ project }: { project: Project | null }) {
  const flows = useMemo(() => project?.flows ?? [], [project]);
  const [pub, setPub] = useState<Record<string, KnownLabel[]>>({});
  const [sel, setSel] = useState<{ type: "node" | "edge"; id: string } | null>(null);
  const [dragged, setDragged] = useState<Record<string, { x: number; y: number }>>({});
  const [view, setView] = useState<"schema" | "frise">("schema");
  const rf = useReactFlow();

  const vertical = useNarrow();
  // Positions déplacées à la main sur téléphone : gardées le temps de la consultation, non enregistrées
  // (elles n'ont pas de sens dans la disposition horizontale de l'ordinateur et des exports).
  const [draggedV, setDraggedV] = useState<Record<string, { x: number; y: number }>>({});
  const placed = useMemo(
    () =>
      vertical
        ? layout(flows, {}, 170, 240).map((n) => ({ ...n, ...(draggedV[n.id] ?? { x: n.y, y: n.x }) }))
        : layout(flows, { ...(project?.positions ?? {}), ...dragged }, 380, 120),
    [flows, project?.positions, dragged, draggedV, vertical],
  );
  const startId = placed[0]?.id;

  // Recadrage quand les adresses arrivent (le dossier se charge après l'affichage) ou que leur nombre change :
  // sans cela, le schéma reste calé sur un cadre vide et les adresses apparaissent en bas, hors de vue.
  const count = placed.length;
  useEffect(() => {
    if (!count) return;
    const t = setTimeout(() => void rf.fitView({ padding: 0.2, maxZoom: 1.2 }), 80);
    return () => clearTimeout(t);
  }, [count, rf, view, vertical]);

  // Étiquettes publiques des adresses du graphe (recherche locale côté serveur, sans appel aux blockchains).
  const key = placed.map((n) => n.id).join(",");
  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    void (async () => {
      const r = await postJson<Record<string, KnownLabel[]>>("/api/etiquettes", {
        items: placed.map((n) => ({ chain: n.chain, address: n.address })),
      });
      if (!cancelled && r.ok) setPub(r.data);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la clé résume la liste des adresses
  }, [key]);

  const mineOf = (chain: Chain, address: string) =>
    project?.addresses.find((a) => a.chain === chain && a.address === address)?.labels.map((l) => ({ label: l.label, certainty: l.certainty, category: l.category })) ?? [];

  const nodes: Node<AddrData>[] = placed.map((n) => ({
    id: n.id,
    type: "adresse",
    position: { x: n.x, y: n.y },
    selected: sel?.type === "node" && sel.id === n.id,
    data: { chain: n.chain, address: n.address, mine: mineOf(n.chain, n.address), pub: pub[n.id] ?? [], start: n.id === startId, vertical },
  }));

  const pairs = new Map<string, Flow[]>();
  for (const f of flows) {
    const k = `${nodeId(f.chain, f.from)}>${nodeId(f.chain, f.to)}`;
    pairs.set(k, [...(pairs.get(k) ?? []), f]);
  }
  const edges: Edge<PairData>[] = [...pairs.entries()].map(([k, list]) => {
    const [source, target] = k.split(">");
    const certainty = list.reduce<Certainty>((w, f) => (RANK[f.certainty] > RANK[w] ? f.certainty : w), "etabli");
    const links = list.filter((f) => f.kind === "lien").length;
    const amount = totals(list);
    const dates = list.map((f) => f.time).filter((t): t is string => !!t).sort();
    const summary = [
      amount || (links ? "lien d'hypothèse" : ""),
      list.length > 1 ? `${list.length} flux` : dates[0] ? dates[0].slice(0, 10) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      id: k,
      source,
      target,
      type: "paire",
      selected: sel?.type === "edge" && sel.id === k,
      markerEnd: { type: MarkerType.ArrowClosed, color: COLOR[certainty], width: 18, height: 18 },
      data: { flows: list, certainty, summary },
    };
  });

  if (!project || flows.length === 0) return <EmptyGraph />;

  const selectedNode = sel?.type === "node" ? nodes.find((n) => n.id === sel.id) : undefined;
  const selectedEdge = sel?.type === "edge" ? edges.find((e) => e.id === sel.id) : undefined;

  const labelOf = (chain: Chain, address: string) => {
    const m = mineOf(chain, address)[0];
    if (m) return m.label;
    const p = pub[nodeId(chain, address)]?.[0];
    return p ? (p.category === "sanction" ? `SANCTION — ${p.label}` : p.label) : null;
  };
  const exportImage = (format: "svg" | "png") =>
    void downloadGraph(
      buildGraphSvg({
        flows,
        positions: { ...project.positions, ...dragged },
        title: project.kind === "dossier" ? `Dossier ${project.procedureNumber}${project.title ? ` — ${project.title}` : ""}` : "Consultation libre",
        labelOf,
        notice: NOTICE,
      }),
      format,
      `graphe-${(project.procedureNumber || "consultation").replace(/[^\w-]+/g, "_")}`,
    );

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Affichage" className="inline-flex rounded-lg bg-muted p-0.5">
        {(
          [
            ["schema", "Schéma"],
            ["frise", "Frise chronologique"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={view === k}
            onClick={() => setView(k)}
            className={`rounded-md px-3 py-1.5 text-sm ${view === k ? "bg-card font-medium shadow-sm" : "text-muted-foreground"}`}
          >
            {l}
          </button>
        ))}
      </div>
      {view === "frise" ? (
        <Timeline flows={flows} />
      ) : (
        <>
          <Legend />
          <div className="h-[62vh] min-h-[380px] overflow-hidden rounded-xl border border-border bg-card" aria-label="Graphe des flux">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              fitView
              fitViewOptions={{ padding: 0.15, maxZoom: 1.2 }}
              minZoom={0.15}
              maxZoom={2.5}
              nodesConnectable={false}
              proOptions={{ hideAttribution: true }}
              onNodeClick={(_, n) => setSel({ type: "node", id: n.id })}
              onEdgeClick={(_, e) => setSel({ type: "edge", id: e.id })}
              onPaneClick={() => setSel(null)}
              onNodeDragStop={(_, n) => {
                if (vertical) {
                  setDraggedV((d) => ({ ...d, [n.id]: n.position }));
                  return;
                }
                setDragged((d) => ({ ...d, [n.id]: n.position }));
                void savePositions(project.id, { [n.id]: n.position });
              }}
            >
              <Background gap={24} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void rf.fitView({ padding: 0.2 })}>
              Tout afficher
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                setDragged({});
                setDraggedV({});
                await resetPositions(project.id);
                setTimeout(() => void rf.fitView({ padding: 0.2 }), 50);
              }}
            >
              Réorganiser automatiquement
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportImage("png")}>
              Image PNG
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportImage("svg")}>
              Image SVG
            </Button>
            <LinkForm project={project} nodes={placed.map((n) => ({ id: n.id, chain: n.chain, address: n.address }))} defaultFrom={selectedNode?.id} />
          </div>
          {selectedNode && <NodePanel data={selectedNode.data} onClose={() => setSel(null)} />}
          {selectedEdge?.data && <EdgePanel project={project} flows={selectedEdge.data.flows} onClose={() => setSel(null)} />}
          <p className="text-xs text-muted-foreground">
            Astuce : déplacez une adresse avec le doigt pour clarifier le schéma ; pincez pour zoomer. Touchez une flèche pour régler sa certitude ou
            ajouter une note, une adresse pour ouvrir sa fiche.
          </p>
        </>
      )}
    </div>
  );
}

/** Téléchargement de l'image du graphe ; PNG obtenu en dessinant le SVG dans un canevas (deux fois la taille, pour l'impression). */
async function downloadGraph(svg: string, format: "svg" | "png", base: string) {
  if (!svg) return;
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  let blob: Blob = svgBlob;
  if (format === "png") {
    const url = URL.createObjectURL(svgBlob);
    try {
      const img = new Image();
      await new Promise<void>((ok, ko) => {
        img.onload = () => ok();
        img.onerror = () => ko(new Error("image"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      const png = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
      if (!png) return;
      blob = png;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${base}.${format}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Legend() {
  return (
    <div className="text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="eyebrow inline-flex items-center gap-1.5">
          Certitude <Term id="certitude" icon />
        </span>
        {(["etabli", "probable", "hypothese"] as const).map((c) => (
          <span key={c} className="inline-flex items-center gap-1" title={CERTAINTY_HELP[c]}>
            <svg width="34" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="34" y2="4" stroke={COLOR[c]} strokeWidth="2.5" strokeDasharray={DASH[c]} />
            </svg>
            {CERTAINTY_LABELS[c]}
          </span>
        ))}
      </div>
    </div>
  );
}

function EmptyGraph() {
  return (
    <Card>
      <CardTitle>Le graphe est vide</CardTitle>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Recherchez une adresse (menu Recherche).</li>
        <li>
          Dans la liste des transactions, touchez <strong>« ＋ Graphe »</strong> sur une transaction intéressante.
        </li>
        <li>Ouvrez l&apos;adresse « Vers » pour suivre l&apos;argent, et recommencez.</li>
      </ol>
      <p className="mt-2 text-xs text-muted-foreground">
        Le graphe appartient au dossier ouvert (ou à la consultation libre). Il est enregistré dans cet appareil et inclus dans l&apos;export.
      </p>
      <a href="/aide#tutoriel" className="mt-2 inline-block text-sm text-primary underline">
        Voir le tutoriel pas à pas
      </a>
    </Card>
  );
}

function NodePanel({ data, onClose }: { data: AddrData; onClose: () => void }) {
  return (
    <Card className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <CardTitle>Adresse {CHAIN_LABELS[data.chain]}</CardTitle>
        <button className="min-h-9 px-2 text-sm text-muted-foreground" onClick={onClose} aria-label="Fermer">
          ✕
        </button>
      </div>
      <p className="mono break-all text-sm">{data.address}</p>
      <div className="flex flex-wrap gap-2">
        <a href={`/adresse#${addressRef(data.chain, data.address)}`} className="inline-flex min-h-9 items-center rounded-md bg-primary px-3 text-xs text-primary-foreground">
          Ouvrir la fiche (transactions)
        </a>
        <CopyButton text={data.address} />
      </div>
      {[...data.mine.map((l) => ({ ...l, from: "dossier" })), ...data.pub.map((l) => ({ label: l.label, certainty: l.certainty, category: l.category, from: l.source }))].map((l, i) => (
        <div key={i} className="flex flex-wrap items-center gap-1 text-xs">
          <Badge variant={l.category === "sanction" ? "danger" : "default"}>{CATEGORY_LABELS[l.category] ?? l.category}</Badge>
          <span>{l.label}</span>
          <Badge variant={l.certainty}>{CERTAINTY_LABELS[l.certainty]}</Badge>
          <span className="text-muted-foreground">({l.from})</span>
        </div>
      ))}
    </Card>
  );
}

function EdgePanel({ project, flows, onClose }: { project: Project; flows: Flow[]; onClose: () => void }) {
  const f0 = flows[0];
  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <CardTitle>
          {flows.length} flux de {short(f0.from, 6)} vers {short(f0.to, 6)}
        </CardTitle>
        <button className="min-h-9 px-2 text-sm text-muted-foreground" onClick={onClose} aria-label="Fermer">
          ✕
        </button>
      </div>
      {flows.map((f) => (
        <FlowItem key={f.id} projectId={project.id} f={f} />
      ))}
    </Card>
  );
}

function FlowItem({ projectId, f }: { projectId: string; f: Flow }) {
  const [note, setNote] = useState(f.note);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="space-y-1 rounded-md border border-border p-2 text-sm">
      {f.kind === "transaction" ? (
        <>
          <p className="mono font-semibold">
            {f.raw !== null && f.decimals !== null ? `${formatFr(f.raw, f.decimals)} ${f.asset}` : "montant inconnu"}
          </p>
          <p className="text-xs text-muted-foreground">
            {utc(f.time)} · <Term id="txid">txid</Term>{" "}
            {f.explorerUrl ? (
              <a className="mono text-primary" href={f.explorerUrl} target="_blank" rel="noreferrer noopener">
                {short(f.txid ?? "", 8)} ↗
              </a>
            ) : (
              short(f.txid ?? "", 8)
            )}
          </p>
          {f.detail && <p className="text-xs text-probable">{f.detail}</p>}
          <TracePanel flow={f} />
        </>
      ) : (
        <p className="text-xs">Lien posé par l&apos;enquêteur (sans transaction sur la blockchain).</p>
      )}
      <label className="flex flex-wrap items-center gap-2 text-xs">
        <span>
          Certitude <Term id="certitude" icon />
        </span>
        <select
          value={f.certainty}
          onChange={(e) => void updateFlow(projectId, f.id, { certainty: e.target.value as Certainty })}
          className="min-h-9 rounded-md border border-border bg-background px-2"
        >
          {(Object.keys(CERTAINTY_LABELS) as Certainty[]).map((c) => (
            <option key={c} value={c}>
              {CERTAINTY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => void updateFlow(projectId, f.id, { note })}
        placeholder="Note sur ce flux (ex. « versement de la victime, PV n° … »)"
        rows={2}
        className="w-full rounded-md border border-border bg-background p-2 text-sm"
      />
      {!confirm ? (
        <button className="text-xs text-destructive underline" onClick={() => setConfirm(true)}>
          Retirer ce flux du graphe
        </button>
      ) : (
        <span className="flex gap-2">
          <Button size="sm" variant="destructive" onClick={() => void removeFlow(projectId, f.id)}>
            Confirmer le retrait
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirm(false)}>
            Annuler
          </Button>
        </span>
      )}
    </div>
  );
}

/** Lien d'hypothèse entre deux adresses (ex. « même personne », « échange hors blockchain »). */
function LinkForm({ project, nodes, defaultFrom }: { project: Project; nodes: { id: string; chain: Chain; address: string }[]; defaultFrom?: string }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!open)
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        ＋ Lien d&apos;hypothèse
      </Button>
    );
  return (
    <Card className="w-full space-y-2">
      <CardTitle>Ajouter un lien d&apos;hypothèse</CardTitle>
      <p className="text-xs text-muted-foreground">
        Pour relier deux adresses sans transaction directe (ex. « probablement la même personne », « passage par une plateforme »). Le lien
        apparaît en pointillés.
      </p>
      <form
        className="space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const from = nodes.find((n) => n.id === fd.get("from"));
          const to = nodes.find((n) => n.id === fd.get("to"));
          if (!from || !to || from.id === to.id) return setMsg("Choisissez deux adresses différentes.");
          if (from.chain !== to.chain) return setMsg("Les deux adresses doivent être sur la même blockchain.");
          await addFlows([
            {
              kind: "lien",
              chain: from.chain,
              from: from.address,
              to: to.address,
              txid: null,
              asset: null,
              raw: null,
              decimals: null,
              time: null,
              explorerUrl: null,
              detail: "",
              certainty: String(fd.get("certainty")) as Certainty,
              note: String(fd.get("note") ?? ""),
            },
          ]);
          setOpen(false);
        }}
      >
        {(["from", "to"] as const).map((k) => (
          <label key={k} className="block text-xs">
            {k === "from" ? "De" : "Vers"}
            <select name={k} defaultValue={k === "from" ? defaultFrom : undefined} className="mt-1 block min-h-11 w-full rounded-md border border-border bg-background px-2 text-sm">
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {CHAIN_LABELS[n.chain]} {short(n.address, 8)}
                </option>
              ))}
            </select>
          </label>
        ))}
        <select name="certainty" defaultValue="hypothese" aria-label="Certitude" className="block min-h-11 w-full rounded-md border border-border bg-background px-2 text-sm">
          {(Object.keys(CERTAINTY_LABELS) as Certainty[]).map((c) => (
            <option key={c} value={c}>
              {CERTAINTY_LABELS[c]}
            </option>
          ))}
        </select>
        <textarea name="note" rows={2} placeholder="Justification (obligatoire pour la relecture)" required className="w-full rounded-md border border-border bg-background p-2 text-sm" />
        <div className="flex gap-2">
          <Button type="submit" size="sm">
            Ajouter le lien
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>
            Annuler
          </Button>
        </div>
        {msg && <p className="text-xs text-destructive">{msg}</p>}
        <p className="text-xs text-muted-foreground">Dossier : {project.kind === "dossier" ? project.procedureNumber : "consultation libre"}</p>
      </form>
    </Card>
  );
}
