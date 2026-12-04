import { type Block, NOTE_TITLES } from "@/lib/help/course";
import { cn } from "@/lib/utils";
import { Checklist } from "./checklist";
import { Diagram } from "./diagrams";
import { Flashcards } from "./flashcards";
import { Rich } from "./inline";
import { VideoDiagram } from "./videos";

export { Rich };

const TONES = {
  retenir: "border-primary/30 bg-primary/5 shadow-primary",
  terrain: "border-in/30 bg-in/5 shadow-in",
  attention: "border-probable/40 bg-probable/10 shadow-probable",
} as const;

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return (
              <p key={i}>
                <Rich text={b.text} />
              </p>
            );
          case "h":
            return (
              <h2 key={i} className="pt-2 text-lg font-semibold">
                <Rich text={b.text} />
              </h2>
            );
          case "list": {
            const L = b.ordered ? "ol" : "ul";
            return (
              <L key={i} className={cn("space-y-2 pl-5", b.ordered ? "list-decimal" : "list-disc")}>
                {b.items.map((t, j) => (
                  <li key={j}>
                    <Rich text={t} />
                  </li>
                ))}
              </L>
            );
          }
          case "note":
            return (
              <aside key={i} className={cn("rounded-xl border p-4 shadow-[inset_3px_0_0]", TONES[b.tone])}>
                <p className="eyebrow mb-1">{NOTE_TITLES[b.tone]}</p>
                <p>
                  <Rich text={b.text} />
                </p>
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
                    <span className="accent-text block text-2xl font-bold tracking-tight">{x.value}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                      <Rich text={x.label} />
                    </span>
                  </li>
                ))}
              </ul>
            );
          case "cas":
            return (
              <section key={i} className="overflow-hidden rounded-xl border border-out/40 bg-card">
                <p className="flex items-center gap-2 border-b border-out/30 bg-out/10 px-4 py-2 text-sm font-semibold">
                  Cas pratique · {b.title}
                </p>
                <div className="space-y-2 p-4">
                  <p>
                    <Rich text={b.text} />
                  </p>
                  <p className="font-medium">
                    <Rich text={b.question} />
                  </p>
                  <details className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
                    <summary className="font-medium text-primary">Voir la réponse</summary>
                    <p className="mt-2">
                      <Rich text={b.answer} />
                    </p>
                  </details>
                </div>
              </section>
            );
          case "table":
            return (
              <div key={i} className="-mx-1 overflow-x-auto px-1">
                <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
                  <thead>
                    <tr>
                      {b.head.map((h, j) => (
                        <th key={j} className="border-b border-border px-2 py-2 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className="align-top">
                        {r.map((c, k) => (
                          <td key={k} className={cn("border-b border-border px-2 py-2", k === 0 && "font-medium")}>
                            <Rich text={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
