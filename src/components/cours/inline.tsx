import Link from "next/link";
import { Term } from "@/components/help/term";
import { parseInline } from "@/lib/help/course";
import { termLabel } from "@/lib/help/glossary";
import { ChainIcon } from "@/components/ui/crypto-icon";
import type { Chain } from "@/lib/chains/types";
import { SourceLink } from "./sources";

/** Noms de réseaux repérés dans le texte (« Base » est exclu : mot trop courant). */
const CHAIN_WORDS: Record<string, Chain> = {
  Bitcoin: "bitcoin",
  Litecoin: "litecoin",
  Ethereum: "ethereum",
  Arbitrum: "arbitrum",
  Polygon: "polygon",
  "BNB Chain": "bsc",
  Tron: "tron",
  Solana: "solana",
};
const CHAIN_RE = /\b(Bitcoin|Litecoin|Ethereum|Arbitrum|Polygon|BNB Chain|Tron|Solana)\b/;

/** Ajoute l'icône du réseau devant sa première mention dans le paragraphe (une seule fois par réseau). */
function withChainIcons(v: string, seen: Set<Chain>, key: number) {
  const parts = v.split(CHAIN_RE);
  if (parts.length === 1) return v;
  return parts.map((p, j) => {
    const chain = j % 2 === 1 ? CHAIN_WORDS[p] : undefined;
    if (!chain || seen.has(chain)) return p;
    seen.add(chain);
    return (
      <span key={`${key}-${j}`} className="whitespace-nowrap">
        <ChainIcon chain={chain} size={16} className="mr-1 inline-block align-[-3px]" />
        {p}
      </span>
    );
  });
}

/**
 * Texte du cours avec termes du lexique, liens internes, sources officielles et gras.
 * `chains` : icône devant la première mention d'un réseau (lecture du cours, pas les quiz).
 */
export function Rich({ text, chains = false }: { text: string; chains?: boolean }) {
  const seen = new Set<Chain>();
  return (
    <>
      {parseInline(text).map((x, i) =>
        x.t === "text" ? (
          chains ? (
            withChainIcons(x.v, seen, i)
          ) : (
            x.v
          )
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
