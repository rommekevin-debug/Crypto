"use client";

import { buttonVariants } from "@/components/ui/button";
import { IconEye } from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { addressRef } from "@/lib/chains/detect";
import type { Chain } from "@/lib/chains/types";
import { clearWatchAlerts, getActiveProject, getScratch, recordWatchCheck, setWatch } from "@/lib/local/store";
import type { AddressSheet } from "@/lib/service/lookup";
import { checkWatched } from "@/lib/watch/check";
import { fingerprintOf, watchState } from "@/lib/watch/fingerprint";
import { short } from "@/lib/ui/format";

/** Un contrôle automatique par session (onglet ou application ouverte), et par dossier. */
const DONE_KEY = "kryptoflux-surveillance";
const MAX_ADDRESSES = 20;

/** Bouton « Surveiller » d'une fiche d'adresse ; l'état de référence est pris tout de suite. */
export function WatchToggle({ chain, address, sheet }: { chain: Chain; address: string; sheet: AddressSheet }) {
  const { projects, activeId, scratch } = useProjects();
  const project = projects.find((p) => p.id === activeId) ?? scratch;
  const watched = !!project?.addresses.find((a) => a.chain === chain && a.address === address)?.watch;
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={watched}
      onClick={async () => {
        setBusy(true);
        await setWatch(chain, address, !watched);
        if (!watched) {
          const p = (await getActiveProject()) ?? (await getScratch());
          if (p) await recordWatchCheck(p.id, chain, address, fingerprintOf(watchState(sheet.summary)), null);
        }
        setBusy(false);
      }}
      className={buttonVariants({ size: "sm", variant: watched ? "default" : "outline" })}
      title="Contrôle automatique à chaque ouverture de session"
    >
      <IconEye width={16} height={16} strokeWidth={2} />
      {watched ? "Surveillée ✓" : "Surveiller cette adresse"}
    </button>
  );
}

/**
 * À chaque ouverture de session : contrôle des adresses surveillées du dossier ouvert, une fois, puis bandeau si
 * l'une d'elles a bougé. Chaque contrôle est une consultation ordinaire, signée et journalisée.
 */
export function WatchBanner() {
  const { ready, projects, activeId, scratch } = useProjects();
  const project = projects.find((p) => p.id === activeId) ?? scratch;
  const watched = project?.addresses.filter((a) => a.watch) ?? [];
  const alerts = watched.filter((a) => a.watch?.alert);
  const watchedKey = watched.map((a) => `${a.chain}:${a.address}`).join(",");

  useEffect(() => {
    if (!ready || !project || !watchedKey) return;
    // Mémoire de session : effacée à la fermeture de l'onglet ou de l'application, gardée en changeant de page.
    const key = `${DONE_KEY}:${project.id}:${watchedKey}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* stockage indisponible : contrôle à chaque chargement */
    }
    let cancelled = false;
    const list = project.addresses.filter((a) => a.watch).slice(0, MAX_ADDRESSES);
    const t = setTimeout(async () => {
      for (const a of list) {
        if (cancelled) break;
        await checkWatched(project.id, a);
      }
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- un contrôle par dossier et par liste d'adresses surveillées
  }, [ready, project?.id, watchedKey]);

  if (!project || alerts.length === 0) return null;
  return (
    <section
      role="alert"
      className="mb-4 rounded-xl border border-probable/50 bg-probable/10 p-4 shadow-[inset_3px_0_0] shadow-probable"
    >
      <p className="eyebrow text-probable">Surveillance · mouvement détecté</p>
      <ul className="mt-1.5 space-y-1.5 text-sm">
        {alerts.map((a) => (
          <li key={`${a.chain}:${a.address}`}>
            <a className="mono font-medium text-primary" href={`/adresse#${addressRef(a.chain, a.address)}`}>
              {short(a.address)}
            </a>{" "}
            — {a.watch?.alert}
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
        <button
          type="button"
          className="underline underline-offset-2"
          onClick={() => void clearWatchAlerts(project.id)}
        >
          J&apos;ai pris connaissance
        </button>
        <a href="/surveillance" className="text-primary">
          Voir la surveillance →
        </a>
      </div>
    </section>
  );
}
