"use client";

import { ChainName } from "@/components/ui/crypto-icon";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { IconClock, IconFolder, IconGraph, IconTransfer, IconWallet } from "@/components/ui/icons";
import { type ToneIcon, ToneLogo } from "@/components/ui/tone-logo";
import { CHAIN_LABELS } from "@/lib/chains/types";
import { looseEnds } from "@/lib/graph/flows";
import { ago, lastSheet, type RecentSheet } from "@/lib/local/recent";
import { pl, short } from "@/lib/ui/format";

function Row({ href, icon, tone, eyebrow, title, sub }: { href: string; icon: ToneIcon; tone: string; eyebrow: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="tap-card flex min-h-14 items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
        <ToneLogo icon={icon} tone={tone} size={34} />
        <span className="min-w-0 flex-1">
          <span className="eyebrow block">{eyebrow}</span>
          <span className="block truncate text-sm font-semibold">{title}</span>
          {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
        </span>
        <span className="chevron" aria-hidden />
      </Link>
    </li>
  );
}

/**
 * « Reprendre où vous en étiez » : la dernière fiche ouverte, le dossier en cours et son graphe,
 * pour retrouver son enquête en un geste. Sans historique, le bandeau du dossier s'affiche à la place.
 */
export function Resume() {
  const { ready, error, projects, activeId, scratch } = useProjects();
  const [sheet, setSheet] = useState<RecentSheet | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    // Lecture après le montage : le stockage du navigateur n'existe pas côté serveur.
    const t = setTimeout(() => {
      setSheet(lastSheet());
      setNow(Date.now());
    }, 0);
    return () => clearTimeout(t);
  }, []);

  if (!ready) return null;
  const active = projects.find((p) => p.id === activeId) ?? null;
  const working = active ?? scratch;
  const flows = working?.flows.length ?? 0;
  const ends = looseEnds(working?.flows ?? []).length;
  if (error || (!sheet && !active && flows === 0)) return null;

  return (
    <section aria-labelledby="reprendre" className="fade-in rounded-xl border border-border bg-card p-3.5 sm:p-4">
      <h2 id="reprendre" className="mb-2.5 flex items-center gap-2 text-[15px] font-semibold">
        <IconClock width={18} height={18} className="text-primary" />
        Reprendre où vous en étiez
      </h2>
      <ul className="space-y-2">
        {sheet && (
          <Row
            href={`/${sheet.kind}#${sheet.ref}`}
            icon={sheet.kind === "adresse" ? IconWallet : IconTransfer}
            tone={sheet.kind === "adresse" ? "var(--etabli)" : "var(--in)"}
            eyebrow={
              <span className="inline-flex items-center gap-1.5">
                {sheet.kind === "adresse" ? "Dernière adresse" : "Dernière transaction"} ·
                {CHAIN_LABELS[sheet.chain] ? <ChainName chain={sheet.chain} size={14} /> : null}
              </span>
            }
            title={<span className="mono">{short(sheet.id, 8)}</span>}
            sub={now ? `Ouverte ${ago(sheet.at, now)}` : undefined}
          />
        )}
        <Row
          href="/dossiers"
          icon={IconFolder}
          tone="var(--in)"
          eyebrow={active ? "Dossier ouvert" : "Aucun dossier ouvert"}
          title={active ? `${active.procedureNumber} · ${active.title}` : "Consultation libre"}
          sub={
            working
              ? `${working.addresses.length} ${pl(working.addresses.length, "adresse", "adresses")}${active ? "" : " — ouvrir ou créer un dossier"}`
              : undefined
          }
        />
        {flows > 0 && (
          <Row
            href="/graphe"
            icon={IconGraph}
            tone="var(--hypothese)"
            eyebrow="Graphe"
            title={`${flows} ${pl(flows, "flux dessiné", "flux dessinés")}`}
            sub={ends ? `${ends} ${pl(ends, "piste", "pistes")} à suivre` : "Aucune piste en attente"}
          />
        )}
      </ul>
    </section>
  );
}
