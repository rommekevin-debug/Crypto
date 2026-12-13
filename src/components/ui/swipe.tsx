"use client";

import { type CSSProperties, type TouchEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Glisser vers le bas pour fermer (fenêtres et fiches sur téléphone). Le geste ne démarre que si le
 * contenu est en haut de son défilement, pour ne pas gêner la lecture. Au-delà du seuil, `onClose`.
 */
export function useSwipeDown(onClose: () => void, threshold = 80) {
  const [dy, setDy] = useState(0);
  const start = useRef<number | null>(null);
  const bind = {
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      start.current = e.currentTarget.scrollTop > 0 ? null : e.touches[0].clientY;
    },
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      if (start.current === null) return;
      setDy(Math.max(0, e.touches[0].clientY - start.current));
    },
    onTouchEnd: () => {
      if (start.current !== null && dy > threshold) onClose();
      start.current = null;
      setDy(0);
    },
    onTouchCancel: () => {
      start.current = null;
      setDy(0);
    },
  };
  const style: CSSProperties = dy
    ? { transform: `translateY(${dy}px)`, opacity: Math.max(0.4, 1 - dy / 400), transition: "none" }
    : { transition: "transform 150ms ease-out, opacity 150ms ease-out" };
  return { bind, style, dragging: dy > 0 };
}

/** Poignée visible sur téléphone : indique qu'on peut glisser vers le bas pour fermer. */
export function GrabHandle({
  className,
  ...bind
}: { className?: string } & Partial<ReturnType<typeof useSwipeDown>["bind"]>) {
  return (
    <div {...bind} className={cn("-mt-2 mb-1 flex touch-none justify-center py-2 sm:hidden", className)} aria-hidden>
      <span className="h-1.5 w-11 rounded-full bg-foreground/25" />
    </div>
  );
}
