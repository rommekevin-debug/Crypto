import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)} {...props} />;
}

export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={cn("mb-3 flex items-center gap-2 text-[15px] font-semibold", className)} {...props}>
      {children}
    </h2>
  );
}

/** En-tête de page : petit libellé technique, titre, sous-titre facultatif. */
export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="space-y-1.5 border-b border-rule pb-4">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="text-[28px] leading-tight sm:text-[34px]">{title}</h1>
      {children && <div className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{children}</div>}
    </header>
  );
}
