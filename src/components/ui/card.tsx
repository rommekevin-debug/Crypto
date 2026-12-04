import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-border bg-card p-4 text-card-foreground shadow-card sm:p-5", className)} {...props} />;
}

export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={cn("mb-3 flex items-center gap-2 text-[15px] font-semibold", className)} {...props}>
      <span className="accent-line h-3.5 w-1 shrink-0 rounded-full" aria-hidden />
      {children}
    </h2>
  );
}

/** En-tête de page : petit libellé technique, titre, sous-titre facultatif. */
export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="space-y-1 pb-1">
      <p className="eyebrow !text-primary">{eyebrow}</p>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children && <div className="text-sm text-muted-foreground">{children}</div>}
    </header>
  );
}
