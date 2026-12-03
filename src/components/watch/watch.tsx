"use client";

import { useEffect, useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { addressRef } from "@/lib/chains/detect";
import type { Chain } from "@/lib/chains/types";
import { consult } from "@/lib/local/consult";
import { clearWatchAlerts, getActiveProject, getScratch, recordWatchCheck, setWatch } from "@/lib/local/store";
import type { AddressSheet } from "@/lib/service/lookup";
import { describeChange, fingerprintOf, watchState } from "@/lib/watch/fingerprint";
import { short } from "@/lib/ui/format";

/** Intervalle minimal entre deux contrôles automatiques (à l'ouverture de l'application). */
const CHECK_EVERY_MS = 15 * 60_000;
const LAST_KEY = "kryptoflux-surveillance";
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
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors ${
        watched ? "border-primary bg-primary/10 text-primary" : "border-border bg-card hover:bg-muted"
      }`}
      title="Contrôle automatique à chaque ouverture de l'application (au plus toutes les 15 minutes)"
    >
      {watched ? "● Surveillée" : "Surveiller cette adresse"}
    </button>
  );
}

/**
 * À l'ouverture de l'application : contrôle des adresses surveillées du dossier ouvert (au plus toutes les 15 min),
 * puis bandeau si l'une d'elles a bougé. Chaque contrôle est une consultation ordinaire, signée et journalisée.
 */
export function WatchBanner() {
  const { ready, projects, activeId, scratch } = useProjects();
  const project = projects.find((p) => p.id === activeId) ?? scratch;
  const [checking, setChecking] = useState(false);
  const watched = project?.addresses.filter((a) => a.watch) ?? [];
  const alerts = watched.filter((a) => a.watch?.alert);
  const watchedKey = watched.map((a) => `${a.chain}:${a.address}`).join(",");

  useEffect(() => {
    if (!ready || !project || !watchedKey) return;
    let last = 0;
    try {
      last = Number(localStorage.getItem(`${LAST_KEY}:${project.id}`) ?? 0);
    } catch {
      /* stockage indisponible : contrôle à chaque ouverture */
    }
    if (Date.now() - last < CHECK_EVERY_MS) return;
    try {
      localStorage.setItem(`${LAST_KEY}:${project.id}`, String(Date.now()));
    } catch {
      /* idem */
    }
    let cancelled = false;
    const list = project.addresses.filter((a) => a.watch).slice(0, MAX_ADDRESSES);
    const t = setTimeout(async () => {
      setChecking(true);
      for (const a of list) {
        if (cancelled) break;
        const r = await consult<AddressSheet>(
          "/api/adresse/fiche",
          { address: addressRef(a.chain, a.address) },
          { ttlSeconds: 60, chain: a.chain, address: a.address, label: "Surveillance" },
        );
        if (!r.ok) continue;
        const st = watchState(r.data.summary);
        await recordWatchCheck(project.id, a.chain, a.address, fingerprintOf(st), describeChange(a.watch?.fingerprint ?? null, st));
      }
      if (!cancelled) setChecking(false);
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- un contrôle par dossier et par liste d'adresses surveillées
  }, [ready, project?.id, watchedKey]);

  if (!project || (alerts.length === 0 && !checking)) return null;
  if (alerts.length === 0)
    return (
      <p role="status" className="mb-3 text-xs text-muted-foreground">
        Contrôle des {watched.length} adresse{watched.length > 1 ? "s" : ""} surveillée{watched.length > 1 ? "s" : ""}…
      </p>
    );
  return (
    <section role="alert" className="mb-4 rounded-xl border border-probable/50 bg-probable/10 p-4 shadow-[inset_3px_0_0] shadow-probable">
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
      <button type="button" className="mt-2 text-sm font-medium underline underline-offset-2" onClick={() => void clearWatchAlerts(project.id)}>
        J&apos;ai pris connaissance
      </button>
    </section>
  );
}
