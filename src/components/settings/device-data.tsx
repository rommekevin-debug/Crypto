"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHead } from "@/components/ui/card";
import { IconWallet } from "@/components/ui/icons";
import { toast } from "@/components/ui/toast";
import { clearRecent, recentSheets } from "@/lib/local/recent";
import { pl } from "@/lib/ui/format";

/** Identité de l'enquêteur mémorisée pour les trames de PV (page Procédure). */
const OPJ_KEY = "kryptoflux-opj";

const size = (n: number) => (n < 1024 * 1024 ? `${Math.ceil(n / 1024)} Ko` : `${(n / 1024 / 1024).toFixed(1)} Mo`);

/**
 * Données gardées dans ce navigateur : espace occupé, puis ce qui peut être effacé ici sans toucher aux dossiers
 * (ceux-ci se gèrent dans « Dossiers »).
 */
export function DeviceData() {
  const [usage, setUsage] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [recent, setRecent] = useState(0);
  const [opj, setOpj] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setRecent(recentSheets().length);
      try {
        setOpj(!!localStorage.getItem(OPJ_KEY));
      } catch {
        /* stockage indisponible */
      }
    }, 0);
    void (async () => {
      try {
        const est = await navigator.storage?.estimate?.();
        if (est?.usage !== undefined) setUsage(size(est.usage));
        setPersisted((await navigator.storage?.persisted?.()) ?? null);
      } catch {
        /* API non disponible */
      }
    })();
    return () => clearTimeout(t);
  }, []);

  return (
    <Card>
      <CardHead
        icon={IconWallet}
        tone="var(--etabli)"
        eyebrow="Rien n'est envoyé au serveur"
        title="Données de cet appareil"
      />
      <ul className="divide-y divide-border rounded-lg border border-border text-sm">
        <Row
          term="Espace utilisé"
          desc={
            usage
              ? `${usage}${persisted ? " · stockage persistant accordé" : persisted === false ? " · effaçable par le navigateur : exportez vos dossiers" : ""}`
              : "inconnu"
          }
        />
        <Row
          term="Dernières recherches"
          desc={
            recent
              ? `${recent} ${pl(recent, "fiche proposée", "fiches proposées")} sous le champ de recherche`
              : "aucune"
          }
          action={
            recent > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  clearRecent();
                  setRecent(0);
                  toast("Dernières recherches effacées.");
                }}
              >
                Effacer
              </Button>
            )
          }
        />
        <Row
          term="Identité pour les PV"
          desc={opj ? "Mémorisée (unité, OPJ, résidence, courriel) pour pré-remplir les trames" : "aucune"}
          action={
            opj && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  try {
                    localStorage.removeItem(OPJ_KEY);
                  } catch {
                    /* stockage indisponible */
                  }
                  setOpj(false);
                  toast("Identité effacée.");
                }}
              >
                Effacer
              </Button>
            )
          }
        />
      </ul>
    </Card>
  );
}

function Row({ term, desc, action }: { term: string; desc: string; action?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-3">
      <p className="min-w-0 flex-1">
        <span className="block font-medium">{term}</span>
        <span className="block text-xs text-muted-foreground">{desc}</span>
      </p>
      {action}
    </li>
  );
}
