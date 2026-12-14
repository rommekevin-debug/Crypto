"use client";

import { ChainIcon } from "@/components/ui/crypto-icon";
import { choiceClass } from "@/components/ui/choice";
import { checkClass, fieldClass, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { Button } from "@/components/ui/button";
import { IconDoc, IconGlobe, IconTag, IconWallet } from "@/components/ui/icons";
import { Card, CardTitle } from "@/components/ui/card";
import { detectAddress } from "@/lib/chains/detect";
import { type Chain, CHAIN_LABELS } from "@/lib/chains/types";
import { NO_CHANNEL_ADVICE, PLATFORMS, PLATFORMS_CHECKED_AT } from "@/lib/help/platforms";
import type { Project } from "@/lib/local/model";
import { buildRequest, candidates, FRAMES, type Frame, type RequestInput } from "@/lib/requisition/build";
import { short } from "@/lib/ui/format";
import { useClientNow } from "@/lib/ui/client-now";

const FIELD = "block space-y-1 text-sm";
const SELECT = fieldClass;

/**
 * Lecture du fragment posé par une fiche d'adresse :
 * « #gel:USDT:réseau:adresse » (demande de gel) ou « #plateforme:Nom:réseau:adresse » (transaction avec une plateforme repérée).
 */
function readHash(): {
  kind: "gel" | "plateforme";
  asset?: "USDT" | "USDC";
  recipient?: string;
  chain: Chain;
  address: string;
} | null {
  const h = decodeURIComponent(window.location.hash);
  const g = /^#gel:(USDT|USDC):(.+)$/.exec(h);
  const p = /^#plateforme:([^:]{1,60}):(.+)$/.exec(h);
  const m = g ?? p;
  if (!m) return null;
  const d = detectAddress(m[2]);
  if (!d.ok) return null;
  return g
    ? { kind: "gel", asset: m[1] as "USDT" | "USDC", chain: d.chain, address: d.address }
    : { kind: "plateforme", recipient: m[1].trim(), chain: d.chain, address: d.address };
}

export function RequisitionView() {
  const { ready, projects, activeId, scratch } = useProjects();
  const project: Project | null = projects.find((p) => p.id === activeId) ?? scratch ?? null;
  const [f, setF] = useState({ recipient: "", unit: "", officer: "", offence: "" });
  const [fromHash, setFromHash] = useState<ReturnType<typeof readHash>>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const h = readHash();
      setFromHash(h);
      // Plateforme repérée sur la fiche : son nom pré-remplit le destinataire (modifiable).
      if (h?.recipient) setF((prev) => (prev.recipient ? prev : { ...prev, recipient: h.recipient! }));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const list = useMemo(
    () => candidates(project, fromHash && { chain: fromHash.chain, address: fromHash.address }),
    [project, fromHash],
  );
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const selected = picked ?? new Set(list.filter((c) => c.suggested).map((c) => c.ref));

  const [kind, setKind] = useState<RequestInput["kind"] | null>(null);
  const effectiveKind = kind ?? fromHash?.kind ?? "plateforme";
  const [asset, setAsset] = useState<"USDT" | "USDC" | null>(null);
  const effectiveAsset = asset ?? fromHash?.asset ?? "USDT";
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [frame, setFrame] = useState<Frame>("preliminaire");
  const [copied, setCopied] = useState(false);

  const now = useClientNow();
  const text = buildRequest({
    kind: effectiveKind,
    lang,
    frame,
    asset: effectiveAsset,
    recipient: f.recipient || (effectiveKind === "gel" ? (effectiveAsset === "USDT" ? "Tether" : "Circle") : ""),
    unit: f.unit,
    officer: f.officer,
    offence: f.offence,
    procedure: project?.kind === "dossier" ? project.procedureNumber : "",
    date: now ? now.toISOString().slice(0, 10) : "",
    items: list.filter((c) => selected.has(c.ref)).map((c) => c.item),
  });

  function toggle(ref: string) {
    const next = new Set(selected);
    if (next.has(ref)) next.delete(ref);
    else next.add(ref);
    setPicked(next);
  }

  function download() {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `requisition-${effectiveKind}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <div className="space-y-5 desk:grid desk:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] desk:items-start desk:gap-6 desk:space-y-0">
      <div className="space-y-5">
        <Card>
          <CardTitle icon={IconDoc}>Quelle demande ?</CardTitle>
          <div role="radiogroup" aria-label="Type de demande" className="grid gap-2 sm:grid-cols-2">
            {(
              [
                [
                  "plateforme",
                  "Identifier le client d'une plateforme",
                  "Les fonds sont arrivés sur une adresse de dépôt (Binance, OKX…) : la plateforme connaît son titulaire.",
                ],
                [
                  "gel",
                  "Faire geler des USDT / USDC",
                  "Les jetons sont encore sur l'adresse : Tether ou Circle peuvent les bloquer.",
                ],
              ] as const
            ).map(([k, title, hint]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={effectiveKind === k}
                onClick={() => setKind(k)}
                className={choiceClass(effectiveKind === k, "p-3")}
              >
                <span className="block text-sm font-medium">{title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
              </button>
            ))}
          </div>
          {effectiveKind === "gel" && (
            <label className={`${FIELD} mt-3`}>
              <span>Jeton à geler</span>
              <select
                className={SELECT}
                value={effectiveAsset}
                onChange={(e) => setAsset(e.target.value as "USDT" | "USDC")}
              >
                <option value="USDT">USDT (Tether)</option>
                <option value="USDC">USDC (Circle)</option>
              </select>
            </label>
          )}
        </Card>

        <Card>
          <CardTitle icon={IconWallet}>Adresses visées</CardTitle>
          {!ready ? (
            <p className="text-sm text-muted-foreground">Chargement du dossier…</p>
          ) : list.length === 0 && !fromHash ? (
            <p className="text-sm text-muted-foreground">
              Aucune adresse dans le dossier ouvert. Consultez les adresses depuis la <Link href="/">recherche</Link> :
              elles apparaîtront ici, avec les transactions ajoutées au graphe.
            </p>
          ) : (
            <>
              <p className="mb-2 text-xs text-muted-foreground">
                Cochées d&apos;office : adresses étiquetées « plateforme » dans le dossier
                {fromHash ? " et l'adresse d'où vous venez" : ""}. Les transactions listées sous chaque adresse sont
                celles du graphe qui y arrivent.
              </p>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {list.map((c) => (
                  <li key={c.ref}>
                    <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm">
                      <input
                        type="checkbox"
                        className={cn(checkClass, "mt-0.5")}
                        checked={selected.has(c.ref)}
                        onChange={() => toggle(c.ref)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="mono block truncate" title={c.item.address}>
                          {short(c.item.address, 10)}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <ChainIcon chain={c.item.chain} size={14} />
                          {CHAIN_LABELS[c.item.chain]}
                          {c.label ? ` · ${c.label}` : ""} · {c.item.movements.length} transaction
                          {c.item.movements.length > 1 ? "s" : ""}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle icon={IconTag}>Rédaction</CardTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={FIELD}>
            <span>Destinataire</span>
            <Input
              value={f.recipient}
              onChange={(e) => setF({ ...f, recipient: e.target.value })}
              placeholder={effectiveKind === "gel" ? (effectiveAsset === "USDT" ? "Tether" : "Circle") : "ex. Binance"}
              list="platform-names"
            />
            <datalist id="platform-names">
              {PLATFORMS.map((p) => (
                <option key={p.name} value={p.name} />
              ))}
            </datalist>
          </label>
          <label className={FIELD}>
            <span>Cadre</span>
            <select className={SELECT} value={frame} onChange={(e) => setFrame(e.target.value as Frame)}>
              {(Object.keys(FRAMES) as Frame[]).map((k) => (
                <option key={k} value={k}>
                  {FRAMES[k].label}
                </option>
              ))}
            </select>
          </label>
          <label className={FIELD}>
            <span>Unité</span>
            <Input
              value={f.unit}
              onChange={(e) => setF({ ...f, unit: e.target.value })}
              placeholder="Brigade, adresse, courriel"
            />
          </label>
          <label className={FIELD}>
            <span>Officier de police judiciaire</span>
            <Input
              value={f.officer}
              onChange={(e) => setF({ ...f, officer: e.target.value })}
              placeholder="Grade, nom"
            />
          </label>
          <label className={`${FIELD} sm:col-span-2`}>
            <span>Infraction</span>
            <Input
              value={f.offence}
              onChange={(e) => setF({ ...f, offence: e.target.value })}
              placeholder="ex. escroquerie en bande organisée"
            />
          </label>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Les articles cités sont indicatifs : vérifiez-les avec vos modèles et votre magistrat. Rien de ce que vous
          saisissez ici n&apos;est envoyé ni enregistré.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Langue" className="inline-flex rounded-lg border border-border p-0.5">
            {(["fr", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={lang === l}
                onClick={() => setLang(l)}
                className={`rounded-md px-3 py-1.5 text-sm ${lang === l ? "bg-muted font-medium" : "text-muted-foreground"}`}
              >
                {l === "fr" ? "Français" : "Anglais"}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? "Copié ✓" : "Copier"}
          </Button>
          <Button variant="outline" size="sm" onClick={download}>
            Télécharger (.txt)
          </Button>
        </div>
        <pre
          tabIndex={0}
          aria-label="Projet de réquisition"
          className="mono mt-3 max-h-[28rem] overflow-auto desk:max-h-[40rem] rounded-lg border border-border bg-muted/40 p-3 text-xs whitespace-pre-wrap"
        >
          {text}
        </pre>
      </Card>

      <Card id="annuaire" className="desk:col-span-2">
        <CardTitle icon={IconGlobe}>Où envoyer ?</CardTitle>
        <p className="mb-3 text-xs text-muted-foreground desk:max-w-[70ch]">
          Canaux publiés par les plateformes elles-mêmes, vérifiés le {PLATFORMS_CHECKED_AT}. Ces pages changent :
          contrôlez-les avant envoi.
        </p>
        <ul className="divide-y divide-border desk:grid desk:grid-cols-3 desk:gap-x-8 desk:divide-y-0">
          {PLATFORMS.map((p) => (
            <li key={p.name} className="py-2.5 text-sm desk:border-t desk:border-border">
              <p className="font-medium">
                {p.name}
                {!p.url && (
                  <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground">
                    canal non vérifié
                  </span>
                )}
              </p>
              <p className="text-muted-foreground">{p.channel}</p>
              {p.freeze && <p className="text-xs text-muted-foreground">Gel : {p.freeze}</p>}
              {p.url && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] font-medium text-primary break-all"
                >
                  Page officielle ↗
                </a>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground desk:max-w-[70ch]">{NO_CHANNEL_ADVICE}</p>
      </Card>
    </div>
  );
}
