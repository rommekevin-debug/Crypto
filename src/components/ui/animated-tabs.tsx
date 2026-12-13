"use client";

import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TabItem<T extends string> = { id: T; label: ReactNode };

/**
 * Barre d'onglets animée : un fond plein glisse sous l'onglet choisi.
 * Écrite pour Kryptoflux (aucune dépendance) ; la position est mesurée dans la page,
 * donc la barre peut passer de l'horizontale à la verticale selon l'écran.
 * Animation coupée si le téléphone limite les animations.
 */
export function AnimatedTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
  tabClassName,
  pillClassName,
  vertical,
  ...rest
}: {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  className?: string;
  tabClassName?: string;
  pillClassName?: string;
  /** Orientation annoncée aux lecteurs d'écran et pour les flèches du clavier. */
  vertical?: boolean;
  "data-tour"?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  /** Fondu sur le bord où d'autres onglets sont cachés : montre qu'on peut faire défiler la barre. */
  const [edges, setEdges] = useState({ left: false, right: false });
  const measureEdges = useCallback(() => {
    const l = listRef.current;
    if (!l) return;
    const left = l.scrollLeft > 8;
    const right = l.scrollLeft + l.clientWidth < l.scrollWidth - 8;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  }, []);
  const pillRef = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const place = useCallback(() => {
    measureEdges();
    const list = listRef.current;
    const pill = pillRef.current;
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !pill || !tab) return;
    if (!placed.current) pill.style.transition = "none";
    pill.style.width = `${tab.offsetWidth}px`;
    pill.style.height = `${tab.offsetHeight}px`;
    pill.style.translate = `${tab.offsetLeft}px ${tab.offsetTop}px`;
    pill.style.opacity = "1";
    if (!placed.current) {
      void pill.offsetWidth; // applique la position sans animation au premier affichage
      pill.style.transition = "";
      placed.current = true;
    }
  }, [measureEdges]);

  useLayoutEffect(() => {
    place();
    const tab = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    tab?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    measureEdges();
    const r = requestAnimationFrame(measureEdges);
    return () => cancelAnimationFrame(r);
  }, [value, place, measureEdges]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => place());
    ro.observe(list);
    for (const el of Array.from(list.children)) ro.observe(el);
    return () => ro.disconnect();
  }, [place, items.length]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = vertical ? ["ArrowDown", "ArrowRight"] : ["ArrowRight"];
    const prev = vertical ? ["ArrowUp", "ArrowLeft"] : ["ArrowLeft"];
    const i = items.findIndex((t) => t.id === value);
    let j = -1;
    if (next.includes(e.key)) j = (i + 1) % items.length;
    else if (prev.includes(e.key)) j = (i - 1 + items.length) % items.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = items.length - 1;
    if (j < 0) return;
    e.preventDefault();
    onChange(items[j].id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[j]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      onKeyDown={onKey}
      onScroll={measureEdges}
      style={
        edges.left || edges.right
          ? {
              maskImage: `linear-gradient(to right, ${edges.left ? "transparent, #000 28px" : "#000"}, ${edges.right ? "#000 calc(100% - 28px), transparent" : "#000"})`,
            }
          : undefined
      }
      data-tour={rest["data-tour"]}
      className={cn(
        "relative isolate inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-border bg-muted p-1",
        className,
      )}
    >
      <span
        ref={pillRef}
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-0 left-0 -z-10 rounded-md bg-primary opacity-0 shadow-[0_2px_8px_-2px_color-mix(in_oklab,var(--primary)_55%,transparent)] transition-[translate,width,height] duration-300 ease-[cubic-bezier(0.3,1.25,0.5,1)] motion-reduce:transition-none",
          pillClassName,
        )}
      />
      {items.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              "min-h-10 shrink-0 rounded-md px-3 text-[13px] whitespace-nowrap transition-[color,background-color,scale] duration-200 ease-out active:scale-[0.97] motion-reduce:active:scale-100",
              on
                ? "font-semibold text-primary-foreground"
                : "font-medium text-foreground/80 hover:bg-card/70 hover:text-foreground",
              tabClassName,
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
