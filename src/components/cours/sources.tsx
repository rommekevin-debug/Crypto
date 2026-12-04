import type { ReactNode } from "react";
import { IconExternal } from "@/components/ui/icons";
import { type SourceRef, SOURCES_BY_ID } from "@/lib/help/sources";

/** Lien vers une source officielle, ouvert dans un nouvel onglet. Sans lien public : texte simple. */
export function SourceLink({ id, children }: { id: string; children?: ReactNode }) {
  const s = SOURCES_BY_ID[id];
  if (!s) return <>{children}</>;
  if (!s.url) return <span title={s.note}>{children ?? s.title}</span>;
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${s.title} (${s.publisher})`}
      className="font-medium text-primary underline underline-offset-2"
    >
      {children ?? s.title}
      <IconExternal width={12} height={12} className="ml-0.5 inline-block align-[-1px]" />
      <span className="sr-only"> (nouvel onglet)</span>
    </a>
  );
}

/** Liste « Sources » d'un chapitre ou d'un terme du lexique. */
export function SourceList({ refs, className }: { refs: SourceRef[]; className?: string }) {
  return (
    <ul className={className ?? "list-disc space-y-1.5 pl-4"}>
      {refs.map((r) => {
        const s = SOURCES_BY_ID[r.id];
        if (!s) return null;
        return (
          <li key={r.id + (r.detail ?? "")}>
            <SourceLink id={s.id} />
            {r.detail && <>, {r.detail}</>}
            <span className="text-muted-foreground">
              {" "}
              · {s.publisher}
              {s.note && <> · {s.note}</>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
