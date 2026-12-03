import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[0_1px_0_rgb(0_0_0/0.02)] sm:p-5", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("mb-3 text-[15px] font-semibold", className)} {...props} />;
}

/** En-tête de page : petit libellé technique, titre, sous-titre facultatif. */
export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="space-y-1 pb-1">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children && <div className="text-sm text-muted-foreground">{children}</div>}
    </header>
  );
}
