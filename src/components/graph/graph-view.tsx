"use client";

import { ChainIcon } from "@/components/ui/crypto-icon";
import { checkClass, fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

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
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { AnimatedTabs } from "@/components/ui/animated-tabs";
import { Card, CardTitle } from "@/components/ui/card";
import { Term } from "@/components/help/term";
import { useProjects } from "@/components/dossiers/use-projects";
import { CopyButton } from "@/components/adresse/copy-button";
import { IconDownload, IconGraph, IconList, IconRoute, IconSearch, IconWallet } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { Sheet, SheetClose } from "@/components/ui/sheet";
import { formatFr } from "@/lib/amounts";
import { CHAIN_LABELS, type Chain } from "@/lib/chains/types";
import { layout, type LayoutNode, looseEnds, nodeId } from "@/lib/graph/flows";
import type { KnownLabel } from "@/lib/labels/lookup";
import { type Flow, HIGHLIGHTS, type Highlight, type Project } from "@/lib/local/model";
import {
  addFlows,
  removeAddressFromGraph,
  removeFlow,
  restoreFlows,
  resetPositions,
  savePositions,
  setAddressHighlight,
  setWatch,
  updateAddressNote,
  updateFlow,
} from "@/lib/local/store";
import { exportAs } from "@/lib/export/run";
import { deliver, signExport } from "@/lib/export/deliver";
import { postJson } from "@/lib/ui/api";
import {
  CATEGORY_LABELS,
  CERTAINTY_HELP,
  CERTAINTY_LABELS,
  type CertaintyKey,
  short,
  utcParis,
  pl,
} from "@/lib/ui/format";
import { buildGraphSvg } from "@/lib/graph/svg";
import { NOTICE } from "@/lib/local/model";
import { Tour, type TourStep } from "@/components/help/tour";
import { Timeline } from "./timeline";
import { arrivalOf, TracePanel } from "./trace-panel";

const VISITE_GRAPHE: TourStep[] = [
  {
    target: '[data-tour="schema"]',
    title: "Le schéma des flux",
    text: "Chaque case est une adresse, chaque flèche de l'argent qui circule. Touchez une case ou une flèche pour le détail ; déplacez les cases du doigt.",
  },
  {
    target: '[data-tour="relier"]',
    title: "Relier deux adresses",
    text: "Pour noter un lien sans transaction (même propriétaire supposé…), passez en mode « Relier deux adresses ».",
  },
  {
    target: '[data-tour="affichage"]',
    title: "Frise chronologique",
    text: "Les mêmes flux, rangés dans l'ordre des dates.",
  },
  {
    target: '[data-tour="suivi"]',
    title: "Suivre la suite",
    text: "Adresses où l'argent est arrivé sans suite connue : « Suivre la suite » enchaîne les sauts tout seul.",
  },
  { target: '[data-tour="export"]', title: "Exporter", text: "Le schéma en PDF ou en image, pour la procédure." },
];

type Certainty = CertaintyKey;
const RANK: Record<Certainty, number> = { etabli: 0, probable: 1, hypothese: 2 };
const DASH: Record<Certainty, string | undefined> = { etabli: undefined, probable: "8 5", hypothese: "2 4" };
export const HL_COLOR: Record<Highlight, string> = {
  rouge: "var(--destructive)",
  orange: "var(--probable)",
  vert: "var(--in)",
  bleu: "var(--etabli)",
  violet: "var(--hypothese)",
};
const COLOR: Record<Certainty, string> = {
  etabli: "var(--color-etabli)",
  probable: "var(--color-probable)",
  hypothese: "var(--color-hypothese)",
};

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
  highlight: Highlight | null;
  note: string;
  watched: boolean;
  /** Adresse de départ choisie en mode « Relier ». */
  linkSource: boolean;
  linking: boolean;
}
interface PairData extends Record<string, unknown> {
  flows: Flow[];
  certainty: Certainty;
  summary: string;
  highlight: boolean;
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
  return [...sums.entries()]
    .map(([k, v]) => `${formatFr(v.raw.toString(), v.decimals)} ${k.split("|")[0]}`)
    .join(" + ");
}

function AddressNode({ data, selected }: NodeProps<Node<AddrData>>) {
  const sanction = data.pub.some((l) => l.category === "sanction") || data.mine.some((l) => l.category === "sanction");
  const first = data.mine[0] ?? data.pub.find((l) => l.category !== "sanction");
  const hl = data.highlight ? HL_COLOR[data.highlight] : null;
  return (
    <div
      className={`w-[200px] rounded-lg border bg-card px-2.5 py-2 text-left text-xs shadow-[0_1px_2px_rgb(0_0_0/0.06)] ${
        data.linkSource
          ? "border-primary ring-4 ring-primary/40"
          : sanction
            ? "border-destructive ring-2 ring-destructive/20"
            : selected
              ? "border-primary ring-4 ring-primary/15"
              : "border-border"
      } ${data.linking && !data.linkSource ? "cursor-crosshair" : ""}`}
      style={
        hl && !sanction
          ? { borderColor: hl, borderWidth: 2, background: `color-mix(in srgb, ${hl} 9%, var(--card))` }
          : undefined
      }
    >
      <Handle
        type="target"
        position={data.vertical ? Position.Top : Position.Left}
        isConnectable={false}
        className="!opacity-0"
      />
      <div className="flex items-center gap-1">
        <span className="inline-flex items-center gap-1 rounded bg-muted px-1 text-[10px]">
          <ChainIcon chain={data.chain} size={12} />
          {CHAIN_LABELS[data.chain]}
        </span>
        {data.start && <span className="text-[10px] text-muted-foreground">départ</span>}
        {data.watched && (
          <span className="ml-auto text-[10px] text-primary" title="Adresse surveillée">
            surveillée
          </span>
        )}
      </div>
      <p className="mono mt-0.5 text-[12px] font-semibold">{short(data.address, 6)}</p>
      {sanction && <p className="mt-0.5 rounded bg-destructive px-1 text-[10px] font-bold text-background">SANCTION</p>}
      {first && (
        <p className="mt-0.5 truncate text-[11px]" title={first.label}>
          {first.label} <span className="text-muted-foreground">· {CERTAINTY_LABELS[first.certainty]}</span>
        </p>
      )}
      {data.note && (
        <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground italic" title={data.note}>
          Note : {data.note}
        </p>
      )}
      <Handle
        type="source"
        position={data.vertical ? Position.Bottom : Position.Right}
        isConnectable={false}
        className="!opacity-0"
      />
    </div>
  );
}

function PairEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
  selected,
}: EdgeProps<Edge<PairData>>) {
  const [path, lx, ly] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const c = data?.certainty ?? "etabli";
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={28}
        style={{
          stroke: COLOR[c],
          strokeWidth: data?.highlight ? 5 : selected ? 3.5 : 2,
          strokeDasharray: DASH[c],
          filter: data?.highlight ? `drop-shadow(0 0 3px ${COLOR[c]})` : undefined,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className={`nodrag nopan pointer-events-none absolute max-w-[180px] rounded bg-background/95 px-1 text-center text-[10px] leading-tight shadow-sm ${data?.highlight ? "font-bold" : ""}`}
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

type Mode = "choisir" | "relier";

function GraphInner({ project }: { project: Project | null }) {
  const flows = useMemo(() => project?.flows ?? [], [project]);
  const [pub, setPub] = useState<Record<string, KnownLabel[]>>({});
  const [sel, setSel] = useState<{ type: "node" | "edge"; id: string } | null>(null);
  const [dragged, setDragged] = useState<Record<string, { x: number; y: number }>>({});
  const [view, setView] = useState<"schema" | "frise">("schema");
  const [mode, setMode] = useState<Mode>("choisir");
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [pendingLink, setPendingLink] = useState<{ from: string; to: string } | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const rf = useReactFlow();

  const vertical = useNarrow();
  // Positions déplacées à la main : clé « blockchain:adresse » pour l'ordinateur (reprises dans les exports),
  // clé « v|blockchain:adresse » pour la disposition verticale du téléphone.
  const vPositions = useMemo(() => {
    const out: Record<string, { x: number; y: number }> = {};
    for (const [k, v] of Object.entries(project?.positions ?? {})) if (k.startsWith("v|")) out[k.slice(2)] = v;
    return out;
  }, [project?.positions]);
  const placed = useMemo(
    () =>
      vertical
        ? layout(flows, {}, 170, 240).map((n) => ({
            ...n,
            ...(dragged[n.id] ?? vPositions[n.id] ?? { x: n.y, y: n.x }),
          }))
        : layout(flows, { ...(project?.positions ?? {}), ...dragged }, 380, 120),
    [flows, project?.positions, dragged, vPositions, vertical],
  );
  const startId = placed[0]?.id;
  const nodeById = useMemo(() => new Map(placed.map((n) => [n.id, n])), [placed]);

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

  const entryOf = (chain: Chain, address: string) =>
    project?.addresses.find((a) => a.chain === chain && a.address === address);
  const mineOf = (chain: Chain, address: string) =>
    entryOf(chain, address)?.labels.map((l) => ({ label: l.label, certainty: l.certainty, category: l.category })) ??
    [];

  const nodes: Node<AddrData>[] = placed.map((n) => {
    const e = entryOf(n.chain, n.address);
    return {
      id: n.id,
      type: "adresse",
      position: { x: n.x, y: n.y },
      selected: sel?.type === "node" && sel.id === n.id,
      data: {
        chain: n.chain,
        address: n.address,
        mine: mineOf(n.chain, n.address),
        pub: pub[n.id] ?? [],
        start: n.id === startId,
        vertical,
        highlight: e?.highlight ?? null,
        note: e?.note ?? "",
        watched: !!e?.watch,
        linkSource: linkFrom === n.id,
        linking: mode === "relier",
      },
    };
  });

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
    const dates = list
      .map((f) => f.time)
      .filter((t): t is string => !!t)
      .sort();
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
      data: { flows: list, certainty, summary, highlight: list.some((f) => f.highlight) },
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
        positions: { ...project.positions, ...(vertical ? {} : dragged) },
        title:
          project.kind === "dossier"
            ? `Dossier ${project.procedureNumber}${project.title ? ` — ${project.title}` : ""}`
            : "Consultation libre",
        labelOf,
        notice: NOTICE,
      }),
      format,
      `graphe-${(project.procedureNumber || "consultation").replace(/[^\w-]+/g, "_")}`,
    );
  const exportPdf = async () => {
    setExportMsg("Préparation du PDF…");
    try {
      const r = await exportAs(project.id, "graphe", signExport);
      await deliver(r);
      setExportMsg(
        `PDF du graphe exporté (${r.filename}). Empreinte SHA-256 inscrite au journal : ${r.sha256.slice(0, 16)}…`,
      );
    } catch (e) {
      setExportMsg(e instanceof Error ? e.message : "Export impossible.");
    }
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setLinkFrom(null);
    setPendingLink(null);
    if (m === "relier") setSel(null);
  };
  const onNodeTap = (id: string) => {
    if (mode !== "relier") return setSel({ type: "node", id });
    if (!linkFrom) return setLinkFrom(id);
    if (linkFrom === id) return setLinkFrom(null);
    setPendingLink({ from: linkFrom, to: id });
    setLinkFrom(null);
  };
  const startLinkFrom = (id: string) => {
    setSel(null);
    setMode("relier");
    setPendingLink(null);
    setLinkFrom(id);
  };
  const ends = looseEnds(flows);

  return (
    <div className="space-y-3">
      <Tour id="graphe" steps={VISITE_GRAPHE} />
      <AnimatedTabs
        label="Affichage"
        data-tour="affichage"
        value={view}
        onChange={setView}
        tabClassName="text-sm"
        items={[
          { id: "schema", label: "Schéma" },
          { id: "frise", label: "Frise chronologique" },
        ]}
      />
      {view === "frise" ? (
        <Timeline flows={flows} />
      ) : (
        <>
          <GraphGuide />
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Que fait un toucher sur une adresse ?"
              data-tour="relier"
              className="inline-flex rounded-lg border border-border bg-card p-0.5"
            >
              {(
                [
                  ["choisir", "Déplacer, choisir"],
                  ["relier", "Relier deux adresses"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={mode === k}
                  onClick={() => switchMode(k)}
                  className={`min-h-9 rounded-md px-3 text-[13px] ${mode === k ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground"}`}
                >
                  {l}
                </button>
              ))}
            </div>
            <Legend />
          </div>
          {mode === "relier" && !pendingLink && (
            <p role="status" className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
              {linkFrom ? (
                <>
                  <strong>2.</strong> Touchez maintenant l&apos;adresse <strong>d&apos;arrivée</strong> (départ :{" "}
                  <span className="mono">{short(nodeById.get(linkFrom)?.address ?? "", 6)}</span>).
                </>
              ) : (
                <>
                  <strong>1.</strong> Touchez l&apos;adresse <strong>de départ</strong> du lien.
                </>
              )}{" "}
              <button type="button" className="ml-1 underline" onClick={() => switchMode("choisir")}>
                Annuler
              </button>
            </p>
          )}
          <div
            className="relative h-[62vh] min-h-[380px] overflow-hidden rounded-xl border border-border bg-card desk:h-[calc(100dvh-17rem)] desk:min-h-[560px]"
            aria-label="Graphe des flux"
            data-tour="schema"
          >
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
              nodesDraggable={mode === "choisir"}
              proOptions={{ hideAttribution: true }}
              onNodeClick={(_, n) => onNodeTap(n.id)}
              onEdgeClick={(_, e) => mode === "choisir" && setSel({ type: "edge", id: e.id })}
              onPaneClick={() => setSel(null)}
              onNodeDragStop={(_, n) => {
                setDragged((d) => ({ ...d, [n.id]: n.position }));
                void savePositions(project.id, { [vertical ? `v|${n.id}` : n.id]: n.position });
              }}
            >
              <Background gap={24} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
          {pendingLink && (
            <LinkDialog
              from={nodeById.get(pendingLink.from)!}
              to={nodeById.get(pendingLink.to)!}
              onDone={() => switchMode("choisir")}
              onCancel={() => setPendingLink(null)}
            />
          )}
          {selectedNode && (
            <NodePanel
              project={project}
              data={selectedNode.data}
              arrival={lastArrival(flows, selectedNode.data.chain, selectedNode.data.address)}
              onLink={() => startLinkFrom(selectedNode.id)}
              onClose={() => setSel(null)}
            />
          )}
          {selectedEdge?.data && (
            <EdgePanel project={project} flows={selectedEdge.data.flows} onClose={() => setSel(null)} />
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void rf.fitView({ padding: 0.2 })}>
              Tout afficher
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                setDragged({});
                await resetPositions(project.id);
                setTimeout(() => void rf.fitView({ padding: 0.2 }), 50);
              }}
            >
              Réorganiser automatiquement
            </Button>
          </div>
          <div className="space-y-3 desk:grid desk:grid-cols-2 desk:items-start desk:gap-4 desk:space-y-0">
            <Card className="space-y-2" data-tour="export">
              <CardTitle icon={IconDownload} className="mb-0">
                Exporter le graphe
              </CardTitle>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="accent" onClick={() => void exportPdf()}>
                  PDF (schéma + détail des flèches)
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportImage("png")}>
                  Image PNG
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportImage("svg")}>
                  Image SVG
                </Button>
              </div>
              {exportMsg && (
                <p role="status" className="text-xs text-muted-foreground">
                  {exportMsg}
                </p>
              )}
            </Card>
            <LooseEnds ends={ends} />
          </div>
        </>
      )}
    </div>
  );
}

/** Dernière arrivée de fonds sur une adresse du graphe : point de départ du suivi automatique. */
function lastArrival(flows: Flow[], chain: Chain, address: string): Flow | null {
  return (
    flows
      .filter((f) => f.chain === chain && f.to === address && arrivalOf(f))
      .sort((a, b) => (b.time ?? "").localeCompare(a.time ?? ""))[0] ?? null
  );
}

/** Mode d'emploi du graphe : quatre gestes, un mot chacun. */
const GESTES = [
  ["Toucher une case", "options"],
  ["Toucher une flèche", "détail"],
  ["Glisser", "déplacer"],
  ["Relier", "case, puis case"],
] as const;
function GraphGuide() {
  return (
    <ul
      className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border text-[12px] sm:grid-cols-4"
      aria-label="Mode d'emploi du graphe"
    >
      {GESTES.map(([g, r], i) => (
        <li key={g} className="flex items-baseline gap-2 bg-card px-3 py-2">
          <span className="display text-muted-foreground">{i + 1}</span>
          <span>
            <strong className="font-semibold">{g}</strong> <span className="text-muted-foreground">→ {r}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Bouts de piste : adresses où l'argent est arrivé et dont la suite n'est pas encore dans le graphe. */
function LooseEnds({ ends }: { ends: Flow[] }) {
  return (
    <Card className="space-y-3" data-tour="suivi">
      <CardTitle className="mb-0">Suivi automatique des fonds</CardTitle>
      {ends.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune piste ouverte.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">Fonds arrivés ici, suite inconnue.</p>
          <ul className="space-y-2">
            {ends.slice(0, 5).map((f) => (
              <li key={f.id} className="space-y-1.5 rounded-lg border border-border p-2.5">
                <p className="text-sm">
                  <span className="mono font-medium">{short(f.to, 6)}</span> a reçu{" "}
                  <strong>
                    {f.raw !== null && f.decimals !== null ? `${formatFr(f.raw, f.decimals)} ${f.asset}` : "des fonds"}
                  </strong>
                  {f.time ? ` le ${f.time.slice(0, 10)}` : ""}
                </p>
                <TracePanel flow={f} />
              </li>
            ))}
          </ul>
          {ends.length > 5 && (
            <p className="text-xs text-muted-foreground">
              + {ends.length - 5} {pl(ends.length - 5, "autre", "autres")} : touchez l&apos;adresse dans le schéma.
            </p>
          )}
        </>
      )}
    </Card>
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
    <div className="space-y-3 desk:grid desk:grid-cols-2 desk:items-stretch desk:gap-6 desk:space-y-0">
      <EmptyState
        icon={IconGraph}
        tone="var(--hypothese)"
        title="Le graphe est vide"
        action={
          <Link href="/#recherche" className={buttonVariants()}>
            <IconSearch width={18} height={18} strokeWidth={2.1} />
            Rechercher une adresse
          </Link>
        }
      >
        Ajoutez une première transaction depuis une fiche d&apos;adresse : le parcours de l&apos;argent se dessine ici.
      </EmptyState>
      <Card>
        <CardTitle icon={IconList}>Comment le remplir</CardTitle>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Recherchez une adresse (depuis l&apos;accueil).</li>
          <li>
            Dans la liste des transactions, touchez <strong>« + Graphe »</strong> pour ajouter une transaction, ou{" "}
            <strong>« Suivre »</strong> pour que l&apos;outil suive l&apos;argent tout seul, saut après saut.
          </li>
          <li>
            Revenez ici : touchez une adresse pour ses options, glissez-la pour la déplacer, « Relier » pour poser un
            lien.
          </li>
        </ol>
        <p className="mt-2 text-xs text-muted-foreground">
          Le graphe appartient au dossier ouvert (ou à la consultation libre). Il est enregistré dans cet appareil et
          inclus dans l&apos;export.
        </p>
        <a href="/aide#tutoriel" className="mt-2 inline-block text-sm text-primary underline">
          Voir le tutoriel pas à pas
        </a>
      </Card>
    </div>
  );
}

const HL_LABEL: Record<Highlight, string> = {
  rouge: "Rouge",
  orange: "Orange",
  vert: "Vert",
  bleu: "Bleu",
  violet: "Violet",
};

/** Options d'une adresse touchée dans le graphe. */
function NodePanel({
  project,
  data,
  arrival,
  onLink,
  onClose,
}: {
  project: Project;
  data: AddrData;
  arrival: Flow | null;
  onLink: () => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState(data.note);
  const [follow, setFollow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(min-width: 640px)").matches)
      ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [data.address]);
  return (
    <div ref={ref}>
      <Sheet onClose={onClose} label={`Adresse ${CHAIN_LABELS[data.chain]}`} className="border-primary/40">
        <div className="flex items-start justify-between gap-2">
          <CardTitle icon={IconWallet} className="mb-0">
            Adresse {CHAIN_LABELS[data.chain]}
          </CardTitle>
          <SheetClose />
        </div>
        <p className="mono break-all text-sm">{data.address}</p>
        {[
          ...data.mine.map((l) => ({ ...l, from: "dossier" })),
          ...data.pub.map((l) => ({ label: l.label, certainty: l.certainty, category: l.category, from: l.source })),
        ].map((l, i) => (
          <div key={i} className="flex flex-wrap items-center gap-1 text-xs">
            <Badge variant={l.category === "sanction" ? "danger" : "default"}>
              {CATEGORY_LABELS[l.category] ?? l.category}
            </Badge>
            <span>{l.label}</span>
            <Badge variant={l.certainty}>{CERTAINTY_LABELS[l.certainty]}</Badge>
            <span className="text-muted-foreground">({l.from})</span>
          </div>
        ))}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <a href={`/adresse#${addressRef(data.chain, data.address)}`} className={actionCls}>
            Ouvrir la fiche
          </a>
          <button type="button" className={actionCls} onClick={onLink}>
            Relier à…
          </button>
          <button
            type="button"
            className={actionCls}
            onClick={() => void setWatch(data.chain, data.address, !data.watched)}
          >
            {data.watched ? "Ne plus surveiller" : "Surveiller"}
          </button>
          <CopyButton text={data.address} what="Adresse" />
        </div>

        {arrival && (
          <div className="space-y-2 rounded-lg border border-border p-2.5">
            <p className="text-sm">
              <strong>Où est parti l&apos;argent ?</strong>{" "}
              <span className="text-muted-foreground">
                Dernière arrivée :{" "}
                {arrival.raw !== null && arrival.decimals !== null
                  ? `${formatFr(arrival.raw, arrival.decimals)} ${arrival.asset}`
                  : ""}{" "}
                {arrival.time ? `le ${arrival.time.slice(0, 10)}` : ""}.
              </span>
            </p>
            {follow ? (
              <TracePanel flow={arrival} defaultOpen />
            ) : (
              <Button size="sm" variant="accent" onClick={() => setFollow(true)}>
                Suivre les fonds
              </Button>
            )}
          </div>
        )}

        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium">Mettre en évidence</legend>
          <div className="flex flex-wrap items-center gap-2">
            {HIGHLIGHTS.map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={data.highlight === h}
                aria-label={HL_LABEL[h]}
                title={HL_LABEL[h]}
                onClick={() =>
                  void setAddressHighlight(project.id, data.chain, data.address, data.highlight === h ? null : h)
                }
                className={`size-9 rounded-full border-2 ${data.highlight === h ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""}`}
                style={{ background: HL_COLOR[h], borderColor: HL_COLOR[h] }}
              />
            ))}
            {data.highlight && (
              <button
                type="button"
                className="text-xs underline"
                onClick={() => void setAddressHighlight(project.id, data.chain, data.address, null)}
              >
                Retirer la couleur
              </button>
            )}
          </div>
        </fieldset>

        <label className="block space-y-1 text-xs font-medium">
          Note sur cette adresse
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => void updateAddressNote(project.id, data.chain, data.address, note)}
            placeholder="Ex. « portefeuille du suspect, PV n° … », « compte Binance identifié par réquisition »"
            rows={2}
            className={cn(fieldClass, "min-h-0 rounded-md p-2 text-sm font-normal")}
          />
        </label>

        <button
          type="button"
          className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-destructive underline underline-offset-4"
          onClick={async () => {
            const gone = await removeAddressFromGraph(project.id, data.chain, data.address);
            onClose();
            if (gone.length)
              toast({
                message: `Adresse retirée du graphe avec ${gone.length} flux.`,
                action: { label: "Annuler", onClick: () => void restoreFlows(project.id, gone) },
              });
          }}
        >
          Retirer cette adresse du graphe
        </button>
      </Sheet>
    </div>
  );
}

const actionCls =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2 text-center text-[13px] font-medium transition-colors hover:bg-muted";

function EdgePanel({ project, flows, onClose }: { project: Project; flows: Flow[]; onClose: () => void }) {
  const f0 = flows[0];
  return (
    <Sheet onClose={onClose} label={`${flows.length} flux de ${short(f0.from, 6)} vers ${short(f0.to, 6)}`}>
      <div className="flex items-start justify-between gap-2">
        <CardTitle>
          {flows.length} flux de {short(f0.from, 6)} vers {short(f0.to, 6)}
        </CardTitle>
        <SheetClose />
      </div>
      {flows.map((f) => (
        <FlowItem key={f.id} projectId={project.id} f={f} />
      ))}
    </Sheet>
  );
}

function FlowItem({ projectId, f }: { projectId: string; f: Flow }) {
  const [note, setNote] = useState(f.note);
  return (
    <div className="space-y-1 rounded-md border border-border p-2 text-sm">
      {f.kind === "transaction" ? (
        <>
          <p className="mono font-semibold">
            {f.raw !== null && f.decimals !== null ? `${formatFr(f.raw, f.decimals)} ${f.asset}` : "montant inconnu"}
          </p>
          <p className="text-xs text-muted-foreground">
            {utcParis(f.time)} · <Term id="txid">txid</Term>{" "}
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
          className={cn(fieldClass, "min-h-10 rounded-md px-2")}
        >
          {(Object.keys(CERTAINTY_LABELS) as Certainty[]).map((c) => (
            <option key={c} value={c}>
              {CERTAINTY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          className={checkClass}
          checked={f.highlight}
          onChange={(e) => void updateFlow(projectId, f.id, { highlight: e.target.checked })}
        />
        Mettre cette flèche en évidence (trait épais)
      </label>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => void updateFlow(projectId, f.id, { note })}
        placeholder="Note sur ce flux (ex. « versement de la victime, PV n° … »)"
        rows={2}
        className={cn(fieldClass, "min-h-0 rounded-md p-2 text-sm")}
      />
      <button
        type="button"
        className="inline-flex min-h-9 items-center text-xs font-medium text-destructive underline underline-offset-4"
        onClick={async () => {
          const gone = await removeFlow(projectId, f.id);
          if (gone)
            toast({
              message: "Flux retiré du graphe.",
              action: { label: "Annuler", onClick: () => void restoreFlows(projectId, [gone]) },
            });
        }}
      >
        Retirer ce flux du graphe
      </button>
    </div>
  );
}

/** Lien posé par l'enquêteur entre deux adresses touchées dans le graphe (ex. « même personne », « échange hors blockchain »). */
function LinkDialog({
  from,
  to,
  onDone,
  onCancel,
}: {
  from: LayoutNode;
  to: LayoutNode;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [certainty, setCertainty] = useState<Certainty>("hypothese");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(min-width: 640px)").matches)
      ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);
  const sameChain = from.chain === to.chain;
  return (
    <div ref={ref}>
      <Card className="space-y-3 border-primary/40">
        <CardTitle icon={IconRoute} className="mb-0">
          Relier deux adresses
        </CardTitle>
        <p className="text-sm">
          <span className="mono">{short(from.address, 6)}</span> <span aria-hidden>→</span>{" "}
          <span className="mono">{short(to.address, 6)}</span>
        </p>
        {!sameChain ? (
          <p className="text-sm text-destructive">
            Ces adresses sont sur deux blockchains différentes ({CHAIN_LABELS[from.chain]}, {CHAIN_LABELS[to.chain]}) :
            un lien ne peut relier que deux adresses d&apos;un même réseau. Pour un passage d&apos;un réseau à
            l&apos;autre (pont), notez-le sur chaque adresse.
          </p>
        ) : (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!note.trim())
                return setMsg(
                  "Écrivez en une phrase pourquoi vous reliez ces adresses : c'est ce qui permettra de relire le dossier.",
                );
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
                  certainty,
                  note: note.trim(),
                },
              ]);
              onDone();
            }}
          >
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-medium">
                Ce lien est… <Term id="certitude" icon />
              </legend>
              {(["etabli", "probable", "hypothese"] as const).map((c) => (
                <label
                  key={c}
                  className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-sm ${certainty === c ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <input
                    type="radio"
                    name="certainty"
                    className={cn(checkClass, "mt-0.5")}
                    checked={certainty === c}
                    onChange={() => setCertainty(c)}
                  />
                  <span>
                    <strong>{CERTAINTY_LABELS[c]}</strong>{" "}
                    <span className="text-xs text-muted-foreground">— {CERTAINTY_HELP[c]}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <label className="block space-y-1 text-xs font-medium">
              Pourquoi ? (obligatoire)
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Ex. « même personne : réquisition Binance du 12/03 », « remise d'espèces selon l'audition de la victime »"
                className={cn(fieldClass, "min-h-0 rounded-md p-2 text-sm font-normal")}
              />
            </label>
            {msg && <p className="text-xs text-destructive">{msg}</p>}
            <div className="flex gap-2">
              <Button type="submit" size="sm" variant="accent">
                Ajouter le lien
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onCancel}>
                Annuler
              </Button>
            </div>
          </form>
        )}
        {!sameChain && (
          <Button size="sm" variant="outline" onClick={onCancel}>
            Choisir une autre adresse
          </Button>
        )}
      </Card>
    </div>
  );
}
