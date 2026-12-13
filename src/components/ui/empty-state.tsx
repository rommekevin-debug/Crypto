import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ToneIcon } from "./tone-logo";

/**
 * État vide illustré : pictogramme dans un cercle pointillé, titre, explication courte et une action claire.
 */
export function EmptyState({
  icon: I,
  title,
  children,
  action,
  tone = "var(--muted-foreground)",
  className,
}: {
  icon: ToneIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "fade-in flex flex-col items-center rounded-xl border border-dashed border-foreground/20 bg-card px-5 py-7 text-center",
        className,
      )}
    >
      <span
        aria-hidden
        className="relative mb-3 flex size-16 items-center justify-center rounded-full"
        style={{ color: tone, background: `color-mix(in srgb, ${tone} 10%, var(--card))` }}
      >
        <span
          className="absolute inset-0 rounded-full border-2 border-dashed"
          style={{ borderColor: `color-mix(in srgb, ${tone} 35%, transparent)` }}
        />
        <I width={28} height={28} strokeWidth={1.6} />
      </span>
      <p className="text-[15px] font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{children}</div>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
