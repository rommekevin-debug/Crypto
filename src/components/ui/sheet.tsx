"use client";

import {
  createContext,
  type ReactNode,
  type PointerEvent,
  type TouchEvent,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const CloseCtx = createContext<() => void>(() => {});

/** Bouton ✕ d'une fiche : referme avec l'animation de descente. */
export function SheetClose() {
  const close = useContext(CloseCtx);
  return (
    <button type="button" className="min-h-9 px-2 text-sm text-muted-foreground" onClick={close} aria-label="Fermer">
      ✕
    </button>
  );
}

const PHONE = "(max-width: 639.98px)";
const isPhone = () => typeof window !== "undefined" && window.matchMedia(PHONE).matches;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Fiche qui monte du bas de l'écran sur téléphone (carte ordinaire sur ordinateur).
 * - ouverture en glissement avec léger rebond ;
 * - la fiche suit le doigt (poignée, ou contenu quand il est en haut de son défilement) ; vers le haut,
 *   elle résiste (effet élastique) ;
 * - au lâcher, elle se ferme si on l'a tirée assez loin OU d'un geste vif vers le bas, sinon elle revient ;
 * - fond assombri : un toucher ferme ; Échap ferme aussi.
 * Animations coupées si le téléphone limite les animations.
 */
export function Sheet({
  onClose,
  label,
  children,
  className,
}: {
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; t: number; lastY: number; lastT: number; v: number } | null>(null);
  const [closing, setClosing] = useState(false);

  const setY = (px: number, animate: boolean) => {
    const el = panel.current;
    if (!el) return;
    el.style.transition = animate && !reduced() ? "translate 380ms cubic-bezier(0.25, 1.15, 0.4, 1)" : "none";
    el.style.translate = px ? `0 ${px}px` : "";
  };

  const close = useCallback(() => {
    if (!isPhone() || reduced()) return onClose();
    setClosing(true);
    const el = panel.current;
    if (el) {
      el.style.transition = "translate 220ms cubic-bezier(0.4, 0, 1, 1)";
      el.style.translate = "0 105%";
    }
    setTimeout(onClose, 220);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const begin = (y: number) => {
    if (!isPhone()) return;
    drag.current = { y, t: performance.now(), lastY: y, lastT: performance.now(), v: 0 };
  };
  const move = (y: number) => {
    const d = drag.current;
    if (!d) return;
    const now = performance.now();
    d.v = (y - d.lastY) / Math.max(1, now - d.lastT); // px/ms, positif vers le bas
    d.lastY = y;
    d.lastT = now;
    const dy = y - d.y;
    setY(dy > 0 ? dy : -Math.sqrt(-dy) * 3, false); // vers le haut : résistance élastique
  };
  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dy = d.lastY - d.y;
    const h = panel.current?.offsetHeight ?? 400;
    if (dy > Math.min(140, h * 0.3) || (dy > 24 && d.v > 0.6)) close();
    else setY(0, true);
  };

  const handle = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      begin(e.clientY);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => move(e.clientY),
    onPointerUp: end,
    onPointerCancel: end,
  };
  // Dans le contenu : on ne tire la fiche que si le contenu est déjà en haut et qu'on descend.
  const content = {
    onTouchStart: (e: TouchEvent<HTMLDivElement>) => {
      if ((scroller.current?.scrollTop ?? 0) <= 0) begin(e.touches[0].clientY);
    },
    onTouchMove: (e: TouchEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d) return;
      if (e.touches[0].clientY < d.y && (scroller.current?.scrollTop ?? 0) > 0) {
        drag.current = null; // on fait défiler le contenu, pas la fiche
        return;
      }
      move(e.touches[0].clientY);
    },
    onTouchEnd: end,
    onTouchCancel: end,
  };

  return (
    <>
      <div
        aria-hidden
        onClick={close}
        className={cn(
          "fixed inset-0 z-40 bg-black/35 transition-opacity duration-200 sm:hidden",
          closing ? "opacity-0" : "backdrop-in",
        )}
      />
      <div
        ref={panel}
        role="dialog"
        aria-label={label}
        className={cn(
          "rounded-xl border border-border bg-card text-card-foreground shadow-[var(--shadow)]",
          "max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-50 max-sm:flex max-sm:max-h-[82dvh] max-sm:flex-col max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.35)]",
          "sheet-up fade-in",
          className,
        )}
      >
        <div
          {...handle}
          className="flex cursor-grab touch-none justify-center pt-2.5 pb-1.5 active:cursor-grabbing sm:hidden"
          aria-hidden
        >
          <span className="h-1.5 w-11 rounded-full bg-foreground/25" />
        </div>
        <div
          ref={scroller}
          {...content}
          className="space-y-3 p-4 pt-1 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:p-5"
        >
          <CloseCtx.Provider value={close}>{children}</CloseCtx.Provider>
        </div>
      </div>
    </>
  );
}
