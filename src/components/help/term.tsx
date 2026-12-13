"use client";

import { type ReactNode, useEffect, useState } from "react";
import { SourceList } from "@/components/cours/sources";
import { buttonVariants } from "@/components/ui/button";
import { GLOSSARY_BY_ID } from "@/lib/help/glossary";
import { GrabHandle, useSwipeDown } from "@/components/ui/swipe";

/**
 * Terme technique cliquable : souligné en pointillés, il ouvre une bulle d'explication
 * (panneau en bas d'écran sur téléphone) avec un lien vers le lexique complet.
 */
export function Term({ id, children, icon = false }: { id: string; children?: ReactNode; icon?: boolean }) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY_BY_ID[id];
  const swipe = useSwipeDown(() => setOpen(false));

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
            : "cursor-help [font:inherit] [letter-spacing:inherit] [text-transform:inherit] underline decoration-muted-foreground/60 decoration-dotted decoration-1 underline-offset-[3px]"
        }
        aria-label={icon ? `Explication : ${entry.term}` : undefined}
        title={entry.short}
      >
        {icon ? "?" : (children ?? entry.term)}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:items-center"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={entry.term}
            className="fade-in max-h-[85vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border border-border bg-card p-5 pb-8 text-left text-sm text-foreground shadow-2xl normal-case tracking-normal [font-family:var(--font-sans)] sm:rounded-2xl sm:pb-5"
            onClick={(e) => e.stopPropagation()}
            style={swipe.style}
            {...swipe.bind}
          >
            <GrabHandle />
            <p className="eyebrow mb-1">Lexique</p>
            <p className="mb-1.5 text-base font-semibold">{entry.term}</p>
            <p>{entry.short}</p>
            {entry.long && <p className="mt-2 text-muted-foreground">{entry.long}</p>}
            {entry.example && <p className="mt-2 rounded-md bg-muted p-2 text-xs">Exemple : {entry.example}</p>}
            {entry.sources && entry.sources.length > 0 && (
              <div className="mt-2 text-xs">
                <p className="eyebrow mb-0.5">Sources</p>
                <SourceList refs={entry.sources.map((id) => ({ id }))} className="space-y-1" />
              </div>
            )}
            <div className="mt-3 flex items-center justify-between gap-2">
              <a href={`/aide#${entry.id}`} className="text-primary underline">
                Lexique complet
              </a>
              <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => setOpen(false)} autoFocus>
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
