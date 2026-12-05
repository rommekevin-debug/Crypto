import Link from "next/link";
import { Term } from "@/components/help/term";
import { parseInline } from "@/lib/help/course";
import { termLabel } from "@/lib/help/glossary";
import { SourceLink } from "./sources";

/** Texte du cours avec termes du lexique, liens internes, sources officielles et gras. */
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
            {x.bold ? <strong className="font-semibold">{x.v}</strong> : x.v || termLabel(x.id)}
          </Term>
        ) : x.t === "source" ? (
          <SourceLink key={i} id={x.id}>
            {x.v}
          </SourceLink>
        ) : (
          <Link key={i} href={x.href} className="font-medium text-primary underline underline-offset-2">
            {x.v}
          </Link>
        ),
      )}
    </>
  );
}
