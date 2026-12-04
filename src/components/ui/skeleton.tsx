import { cn } from "@/lib/utils";

/** Bloc gris scintillant qui tient la place d'un contenu en cours de chargement. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton block h-4", className)} />;
}

/** Squelette d'une fiche (en-tête, adresse, quatre chiffres clés). */
export function SheetSkeleton({ label }: { label: string }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card" aria-busy="true">
      <p role="status" className="sr-only">
        {label}
      </p>
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-9 rounded-[10px]" />
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-11 w-full rounded-lg" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px border-t border-border bg-border">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2 bg-card p-3.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-28" />
          </div>
        ))}
      </div>
      <p className="eyebrow border-t border-border px-4 py-2 sm:px-5" aria-hidden>
        {label}
      </p>
    </section>
  );
}

/** Squelette d'une liste de transactions. */
export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul aria-hidden className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-start gap-3 border-l-4 border-l-muted px-3.5 py-3.5">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-52" />
          </div>
          <Skeleton className="h-8 w-16" />
        </li>
      ))}
    </ul>
  );
}
