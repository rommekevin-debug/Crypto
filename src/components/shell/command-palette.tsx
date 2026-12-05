"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { IconSearch } from "@/components/ui/icons";

const load = () => import("./palette-panel");
// Contenu (cours, lexique) chargé seulement à la première ouverture, pas avec chaque page.
const PalettePanel = dynamic(load, { ssr: false });

/** Bouton « Rechercher » de l'en-tête ; Ctrl K (⌘ K sur Mac) ou « / » ouvrent aussi la palette. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        onPointerEnter={() => void load()}
        onFocus={() => void load()}
        aria-haspopup="dialog"
        aria-label="Rechercher dans Kryptoflux"
        title="Rechercher (Ctrl K)"
        className="-mr-1.5 flex size-10 shrink-0 items-center justify-center rounded-lg text-chrome-muted transition-[background-color,color,scale] duration-150 hover:bg-foreground/5 hover:text-chrome-foreground active:scale-95"
      >
        <IconSearch width={20} height={20} aria-hidden />
      </button>
      {open && <PalettePanel onClose={close} />}
    </>
  );
}
