"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

/**
 * Messages courts en bas d'écran (« toasts ») : confirmation d'une action, avec un bouton facultatif
 * (« Annuler », « Suivre la suite »…). Aucun état serveur ; un seul magasin en mémoire pour l'onglet.
 */
export type ToastInput = {
  message: string;
  /** Bouton d'action facultatif, affiché à droite du message. */
  action?: { label: string; onClick: () => void };
  /** Durée d'affichage en millisecondes (4 s par défaut, 10 s avec un bouton d'action). */
  duration?: number;
  tone?: "default" | "success" | "danger";
};
type Toast = ToastInput & { id: number };

let items: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(t: ToastInput | string): number {
  const input = typeof t === "string" ? { message: t } : t;
  const id = ++seq;
  // Au plus trois messages à la fois : le plus ancien laisse sa place.
  items = [...items.slice(-2), { ...input, id }];
  emit();
  return id;
}

export function dismissToast(id: number) {
  items = items.filter((x) => x.id !== id);
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const EMPTY: Toast[] = [];

function ToastItem({ t }: { t: Toast }) {
  const duration = t.duration ?? (t.action ? 10_000 : 4_000);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const h = setTimeout(() => dismissToast(t.id), duration);
    return () => clearTimeout(h);
  }, [t.id, duration, paused]);
  return (
    <li
      className={cn(
        "toast-in pointer-events-auto flex min-h-12 items-center gap-3 rounded-xl border px-4 py-2.5 text-sm shadow-lg",
        "border-foreground/10 bg-foreground text-background",
      )}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      {t.tone === "success" && (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="shrink-0"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
      {t.tone === "danger" && (
        <span
          aria-hidden
          className="flex size-5 shrink-0 items-center justify-center rounded-full bg-background text-[13px] font-bold text-destructive"
        >
          !
        </span>
      )}
      <span className="min-w-0 flex-1 leading-snug">{t.message}</span>
      {t.action && (
        <button
          type="button"
          onClick={() => {
            dismissToast(t.id);
            t.action?.onClick();
          }}
          className="-my-1 min-h-10 shrink-0 rounded-md px-3 text-sm font-semibold text-background underline decoration-2 underline-offset-4 transition-[background-color,transform,scale] duration-150 hover:bg-background/15 active:scale-95"
        >
          {t.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => dismissToast(t.id)}
        aria-label="Fermer le message"
        className="-mr-2 flex size-9 shrink-0 items-center justify-center rounded-md text-background/70 hover:bg-background/15 hover:text-background"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </li>
  );
}

/** Zone d'affichage des messages, au-dessus du bouton de navigation sur téléphone. */
export function Toaster() {
  const list = useSyncExternalStore(
    subscribe,
    () => items,
    () => EMPTY,
  );
  return (
    <ol
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 z-50 mx-auto flex w-full max-w-md flex-col gap-2 px-4 bottom-[calc(env(safe-area-inset-bottom,0px)+104px)] sm:bottom-6"
    >
      {list.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </ol>
  );
}
