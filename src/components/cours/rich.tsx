import { type Block, NOTE_TITLES } from "@/lib/help/course";
import { cn } from "@/lib/utils";
import { Checklist } from "./checklist";
import { CaseStepper, KeyFigure } from "./content-fx";
import { Diagram } from "./diagrams";
import { Flashcards } from "./flashcards";
import { Rich } from "./inline";
import { VideoDiagram } from "./videos";

export { Rich };

const TONES = {
  retenir: "border-foreground/30 bg-foreground/[0.04]",
  terrain: "border-in/30 bg-in/5 shadow-in",
  attention: "border-probable/40 bg-probable/10 shadow-probable",
} as const;

/** Pictogrammes des encadrés : à retenir (signet), sur le terrain (bouclier), attention (triangle). */
const NOTE_ICON = {
  retenir: "M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z",
  terrain: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z M9 12l2 2 4-4",
  attention: "M12 3l10 18H2L12 3z M12 10v5 M12 18h.01",
} as const;
const NOTE_COLOR = { retenir: "var(--foreground)", terrain: "var(--in)", attention: "var(--probable)" } as const;

/** Identifiant d'ancre du titre de section n° i (sommaire du chapitre). */
export const sectionId = (i: number) => `section-${i}`;

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      {blocks.map((b, i) => (
        <div key={i} data-reveal-block className={b.type === "h" ? "scroll-mt-20" : undefined} id={b.type === "h" ? sectionId(i) : undefined}>
          {renderBlock(b, i)}
        </div>
      ))}
    </div>
  );
}

function renderBlock(b: Block, i: number) {
        switch (b.type) {
          case "p":
            return (
              <p key={i}>
                <Rich chains text={b.text} />
              </p>
            );
          case "h":
            return (
              <h2 key={i} className="pt-2 text-lg font-semibold">
                <Rich chains text={b.text} />
              </h2>
            );
          case "list": {
            const L = b.ordered ? "ol" : "ul";
            return (
              <L key={i} className={cn("space-y-2 pl-5", b.ordered ? "list-decimal" : "list-disc")}>
                {b.items.map((t, j) => (
                  <li key={j}>
                    <Rich chains text={t} />
                  </li>
                ))}
              </L>
            );
          }
          case "note":
            return (
              <aside key={i} className={cn("note-box relative flex gap-3 overflow-hidden rounded-xl border p-4 pl-5", TONES[b.tone])}>
                <span className="absolute inset-y-0 left-0 w-1" style={{ background: NOTE_COLOR[b.tone] }} aria-hidden />
                <span
                  className="note-icon flex size-9 shrink-0 items-center justify-center rounded-full"
                  style={{ color: NOTE_COLOR[b.tone], background: `color-mix(in srgb, ${NOTE_COLOR[b.tone]} 13%, transparent)` }}
                  aria-hidden
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={NOTE_ICON[b.tone]} />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="mb-1 text-xs font-bold tracking-wide uppercase" style={{ color: NOTE_COLOR[b.tone] }}>
                    {NOTE_TITLES[b.tone]}
                  </p>
                  <p>
                    <Rich chains text={b.text} />
                  </p>
                </div>
              </aside>
            );
          case "diagram":
            return <Diagram key={i} id={b.id} caption={b.caption} />;
          case "video":
            return <VideoDiagram key={i} id={b.id} />;
          case "cards":
            return <Flashcards key={i} items={b.items} />;
          case "checklist":
            return <Checklist key={i} title={b.title} items={b.items} />;
          case "chiffres":
            return (
              <ul key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {b.items.map((x, j) => (
                  <li key={j} className="rounded-xl border border-border bg-card p-3">
                    <span className="accent-text block text-2xl font-bold tracking-tight">
                      <KeyFigure value={x.value} />
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                      <Rich chains text={x.label} />
                    </span>
                  </li>
                ))}
              </ul>
            );
          case "cas":
            return (
              <CaseStepper
                key={i}
                title={b.title}
                situation={<Rich chains text={b.text} />}
                question={<Rich chains text={b.question} />}
                answer={<Rich chains text={b.answer} />}
              />
            );
          case "table":
            return (
              <div key={i}>
                {/* Téléphone : une carte par ligne (en-têtes répétés), lisible sans défilement horizontal. */}
                <ul className="space-y-2 sm:hidden">
                  {b.rows.map((r, j) => (
                    <li key={j} className="overflow-hidden rounded-xl border border-border bg-card">
                      <p className="border-b border-border bg-muted/50 px-3.5 py-2 text-sm font-semibold">
                        <Rich chains text={r[0]} />
                      </p>
                      <dl className="divide-y divide-border text-sm">
                        {r.slice(1).map((c, k) => (
                          <div key={k} className="grid grid-cols-[minmax(6rem,38%)_1fr] gap-3 px-3.5 py-2">
                            <dt className="text-xs font-medium text-muted-foreground">{b.head[k + 1]}</dt>
                            <dd>
                              <Rich chains text={c} />
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </li>
                  ))}
                </ul>
                <div className="-mx-1 hidden overflow-x-auto px-1 sm:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr>
                        {b.head.map((h, j) => (
                          <th key={j} className="border-b-2 border-border px-2 py-2 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.rows.map((r, j) => (
                        <tr key={j} className="align-top transition-colors hover:bg-muted/40">
                          {r.map((c, k) => (
                            <td key={k} className={cn("border-b border-border px-2 py-2", k === 0 && "font-medium")}>
                              <Rich chains text={c} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
        }
}
