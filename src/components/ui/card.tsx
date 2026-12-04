import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { type ToneIcon, ToneLogo } from "./tone-logo";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)} {...props} />;
}

export function CardTitle({ className, children, icon: I, ...props }: HTMLAttributes<HTMLHeadingElement> & { icon?: ToneIcon }) {
  return (
    <h2 className={cn("mb-3 flex items-center gap-2 text-[15px] font-semibold", className)} {...props}>
      {I && <I width={18} height={18} strokeWidth={1.8} className="shrink-0 text-muted-foreground" />}
      {children}
    </h2>
  );
}

/** En-tête de carte : pictogramme teinté, petit libellé et titre (même style que l'accueil). */
export function CardHead({
  icon,
  tone,
  eyebrow,
  title,
  aside,
  className,
}: {
  icon: ToneIcon;
  tone: string;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-3 flex items-center gap-3", className)}>
      <ToneLogo icon={icon} tone={tone} size={36} />
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="text-[15px] font-semibold leading-snug">{title}</h2>
      </div>
      {aside}
    </div>
  );
}

/** Petit en-tête de section (liste sans carte) : pictogramme teinté et libellé. */
export function SectionHead({ icon, tone, children }: { icon: ToneIcon; tone: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <ToneLogo icon={icon} tone={tone} size={28} />
      <p className="eyebrow">{children}</p>
    </div>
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
