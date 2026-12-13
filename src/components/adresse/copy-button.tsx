"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const COPIED = {
  Adresse: "Adresse copiée",
  Txid: "Identifiant de transaction (txid) copié",
  Texte: "Texte copié",
} as const;
type What = keyof typeof COPIED;

export async function copy(text: string, what: What): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast({ message: `${COPIED[what]} dans le presse-papiers.`, tone: "success" });
    return true;
  } catch {
    toast({ message: "Copie impossible : sélectionnez le texte et copiez-le à la main.", tone: "danger" });
    return false;
  }
}

export function CopyButton({ text, label = "Copier", what = "Texte" }: { text: string; label?: string; what?: What }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={buttonVariants({ size: "sm", variant: "outline" })}
      onClick={async () => {
        if (await copy(text, what)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
    >
      {done ? "Copié ✓" : label}
    </button>
  );
}

/**
 * Adresse ou txid affiché en entier : un appui le copie (avec « Copié » à côté et un message en bas d'écran).
 */
export function CopyText({ text, what = "Adresse", className }: { text: string; what?: What; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      title="Toucher pour copier"
      onClick={async () => {
        if (await copy(text, what)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
      className={cn(
        "group mono relative block w-full rounded-lg border border-dashed border-foreground/20 bg-muted px-3 py-2.5 pr-20 text-left text-[13px] leading-relaxed transition-[background-color,border-color,transform,scale] duration-150 hover:border-primary/60 active:scale-[0.99] sm:text-sm",
        done && "border-in bg-in/10",
        className,
      )}
    >
      {text}
      <span
        className={cn(
          "absolute top-2 right-2 rounded-md px-1.5 py-0.5 font-sans text-[11px] font-semibold",
          done ? "bg-in text-background" : "bg-card text-primary group-hover:bg-primary-soft",
        )}
        aria-live="polite"
      >
        {done ? "Copié ✓" : "Copier"}
      </span>
    </button>
  );
}
