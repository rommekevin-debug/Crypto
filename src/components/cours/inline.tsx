import Link from "next/link";
import { Fragment } from "react";
import { Term } from "@/components/help/term";
import { parseInline } from "@/lib/help/course";
import { termLabel } from "@/lib/help/glossary";
import { ChainIcon, CoinIcon, type OtherCoin } from "@/components/ui/crypto-icon";
import type { Chain } from "@/lib/chains/types";
import { SourceLink } from "./sources";

/**
 * Réseaux et monnaies repérés dans le texte. « Base » n'est reconnu que dans une énumération de réseaux
 * ou suivi de « (créé par Coinbase) » : seul, c'est un mot courant.
 */
type Icon = { chain: Chain } | { coin: OtherCoin };
const NAMES: Record<string, Icon> = {
  "Bitcoin Cash": { chain: "bitcoincash" },
  Bitcoin: { chain: "bitcoin" },
  Litecoin: { chain: "litecoin" },
  Dogecoin: { chain: "dogecoin" },
  Zcash: { chain: "zcash" },
  Ethereum: { chain: "ethereum" },
  Base: { chain: "base" },
  Arbitrum: { chain: "arbitrum" },
  Optimism: { chain: "optimism" },
  Avalanche: { chain: "avalanche" },
  Polygon: { chain: "polygon" },
  "BNB Chain": { chain: "bsc" },
  Tron: { chain: "tron" },
  Solana: { chain: "solana" },
  Monero: { coin: "xmr" },
  XRP: { chain: "xrp" },
  TON: { chain: "ton" },
  "Pirate Chain": { coin: "arrr" },
};
const NAME_RE =
  /\b(Bitcoin Cash|Bitcoin|Litecoin|Dogecoin|Zcash|Ethereum|Base(?=,| \(créé| ou Arbitrum)|Arbitrum|Optimism|Avalanche|Polygon|BNB Chain|Tron|Solana|Monero|XRP|TON|Pirate Chain)\b/;

const keyOf = (i: Icon) => ("chain" in i ? i.chain : i.coin);

function NameIcon({ icon }: { icon: Icon }) {
  const cls = "mr-1 inline-block align-[-3px]";
  return "chain" in icon ? (
    <ChainIcon chain={icon.chain} className={cls} />
  ) : (
    <CoinIcon coin={icon.coin} className={cls} />
  );
}

/** Icône devant la première mention de chaque réseau ou monnaie dans le paragraphe. */
function withIcons(v: string, seen: Set<string>, key: number) {
  const parts = v.split(NAME_RE);
  if (parts.length === 1) return v;
  return parts.map((p, j) => {
    const icon = j % 2 === 1 ? NAMES[p] : undefined;
    if (!icon || seen.has(keyOf(icon))) return p;
    seen.add(keyOf(icon));
    return (
      <span key={`${key}-${j}`} className="whitespace-nowrap">
        <NameIcon icon={icon} />
        {p}
      </span>
    );
  });
}

/** Même règle pour un terme du lexique dont le libellé est exactement un nom de réseau (ex. Solana, Monero). */
function termIcon(label: string, seen: Set<string>) {
  const icon = NAMES[label];
  if (!icon || seen.has(keyOf(icon))) return null;
  seen.add(keyOf(icon));
  return <NameIcon icon={icon} />;
}

/**
 * Texte du cours avec termes du lexique, liens internes, sources officielles et gras.
 * `chains` : icône devant la première mention d'un réseau (lecture du cours, pas les quiz).
 */
export function Rich({ text, chains = false }: { text: string; chains?: boolean }) {
  const seen = new Set<string>();
  return (
    <>
      {parseInline(text).map((x, i) =>
        x.t === "text" ? (
          chains ? (
            withIcons(x.v, seen, i)
          ) : (
            x.v
          )
        ) : x.t === "bold" ? (
          <strong key={i} className="font-semibold">
            {x.v}
          </strong>
        ) : x.t === "term" ? (
          <Fragment key={i}>
            {chains && termIcon(x.v || termLabel(x.id), seen)}
            <Term id={x.id}>{x.bold ? <strong className="font-semibold">{x.v}</strong> : x.v || termLabel(x.id)}</Term>
          </Fragment>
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
