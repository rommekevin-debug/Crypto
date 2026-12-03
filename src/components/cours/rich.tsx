import Link from "next/link";
import { Term } from "@/components/help/term";
import { type Block, NOTE_TITLES, parseInline } from "@/lib/help/course";
import { GLOSSARY_BY_ID } from "@/lib/help/glossary";
import { cn } from "@/lib/utils";

/** Texte du cours avec termes du lexique, liens internes et gras. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((x, i) =>
        x.t === "text" ? (
          x.v
        ) : x.t === "bold" ? (
          <strong key={i} className="font-semibold">
            {x.v}
          </strong>
        ) : x.t === "term" ? (
          <Term key={i} id={x.id}>
            {x.v || GLOSSARY_BY_ID[x.id]?.term}
          </Term>
        ) : (
          <Link key={i} href={x.href} className="font-medium text-primary underline underline-offset-2">
            {x.v}
          </Link>
        ),
      )}
    </>
  );
}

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
                {b.text}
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
