"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";

export function CopyButton({ text, label = "Copier" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={buttonVariants({ size: "sm", variant: "outline" })}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* presse-papiers indisponible */
        }
      }}
    >
      {done ? "Copié ✓" : label}
    </button>
  );
}
