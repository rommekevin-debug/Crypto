"use client";

import { type ReactNode, useEffect, useState } from "react";
import { GLOSSARY_BY_ID } from "@/lib/help/glossary";

/**
 * Terme technique cliquable : souligné en pointillés, il ouvre une bulle d'explication
 * (panneau en bas d'écran sur téléphone) avec un lien vers le lexique complet.
 */
export function Term({ id, children, icon = false }: { id: string; children?: ReactNode; icon?: boolean }) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY_BY_ID[id];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!entry) return <>{children}</>;
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className={
          icon
            ? "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border align-middle text-[11px] font-bold text-muted-foreground"
            : "cursor-help underline decoration-dotted decoration-1 underline-offset-2"
        }
        aria-label={icon ? `Explication : ${entry.term}` : undefined}
        title={entry.short}
      >
        {icon ? "?" : (children ?? entry.term)}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center" onClick={() => setOpen(false)} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={entry.term}
            className="w-full max-w-lg rounded-t-2xl bg-background p-4 text-left text-sm text-foreground shadow-xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-1 text-base font-semibold">{entry.term}</p>
            <p>{entry.short}</p>
            {entry.long && <p className="mt-2 text-muted-foreground">{entry.long}</p>}
            {entry.example && <p className="mt-2 rounded-md bg-muted p-2 text-xs">Exemple : {entry.example}</p>}
            <div className="mt-3 flex items-center justify-between gap-2">
              <a href={`/aide#${entry.id}`} className="text-primary underline">
                Lexique complet
              </a>
              <button type="button" className="min-h-11 rounded-md bg-primary px-4 text-primary-foreground" onClick={() => setOpen(false)} autoFocus>
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
