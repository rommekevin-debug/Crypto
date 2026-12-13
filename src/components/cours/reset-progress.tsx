"use client";

import { useState } from "react";
import { resetProgress, useDone } from "./progress";

/** Bouton de bas de page : remet la progression du cours à zéro, après confirmation. */
export function ResetProgress() {
  const done = useDone();
  const [confirm, setConfirm] = useState(false);
  const [cleared, setCleared] = useState(false);

  if (cleared && done.size === 0) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Progression réinitialisée.
      </p>
    );
  }
  if (done.size === 0) return null;
  if (!confirm) {
    return (
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="min-h-11 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:border-foreground/40"
      >
        Réinitialiser la progression
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
      <p>
        Effacer la progression ({done.size} chapitre{done.size > 1 ? "s" : ""} terminé{done.size > 1 ? "s" : ""}) ? Les
        chapitres restent accessibles.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            resetProgress();
            setConfirm(false);
            setCleared(true);
          }}
          className="min-h-11 rounded-lg bg-destructive px-4 font-medium text-background"
        >
          Oui, réinitialiser
        </button>
        <button
          type="button"
          onClick={() => setConfirm(false)}
          className="min-h-11 rounded-lg px-4 font-medium text-muted-foreground hover:bg-muted"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
