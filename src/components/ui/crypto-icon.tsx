import { type Chain, CHAIN_LABELS, NATIVE_ASSET } from "@/lib/chains/types";
import { cryptoSrc } from "@/lib/crypto-src";
import { officialStable } from "@/lib/prices/pairs";
import { cn } from "@/lib/utils";

/*
 * Icônes des réseaux et des jetons : web3icons (MIT, https://github.com/0xa3k5/web3icons),
 * copiées dans public/crypto (aucun chargement externe). Règles :
 * - toujours à côté du nom écrit (l'icône est décorative, alt vide) ;
 * - logo d'un jeton uniquement si son contrat est le contrat officiel connu (officialStable) ;
 *   sinon pastille neutre avec l'initiale, marquée « jeton non vérifié » ;
 * - jamais dans les PV, réquisitions ou PDF.
 */

const NATIVE_TOKEN: Record<string, string> = {
  BTC: "btc",
  LTC: "ltc",
  ETH: "eth",
  POL: "pol",
  BNB: "bnb",
  TRX: "trx",
  SOL: "sol",
  AVAX: "avax",
  DOGE: "doge",
  BCH: "bch",
  ZEC: "zec",
  XRP: "xrp",
  TON: "ton",
};

const ring = "shrink-0 rounded-full ring-1 ring-border";

export function ChainIcon({ chain, size = 16, className }: { chain: Chain; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- petite icône SVG locale, mise en cache par le service worker
    <img
      src={cryptoSrc(`chain-${chain}`)}
      alt=""
      width={size}
      height={size}
      className={cn(ring, className)}
      aria-hidden
    />
  );
}

/** Monnaies citées dans le cours mais non prises en charge par l'outil (pas de recherche possible). */
export type OtherCoin = "xmr" | "arrr";

export function CoinIcon({ coin, size = 16, className }: { coin: OtherCoin; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- petite icône SVG locale
    <img
      src={cryptoSrc(`token-${coin}`)}
      alt=""
      width={size}
      height={size}
      className={cn(ring, className)}
      aria-hidden
    />
  );
}

/** Nom du réseau précédé de son icône. */
export function ChainName({ chain, size = 16, className }: { chain: Chain; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <ChainIcon chain={chain} size={size} />
      <span className="truncate">{CHAIN_LABELS[chain]}</span>
    </span>
  );
}

/** Icône de l'actif : natif du réseau, USDT/USDC officiels, sinon pastille neutre « jeton non vérifié ». */
export function AssetIcon({
  chain,
  contract,
  asset,
  size = 16,
  className,
}: {
  chain: Chain;
  contract: string | null;
  asset: string;
  size?: number;
  className?: string;
}) {
  let token: string | null = null;
  if (!contract) {
    const native = NATIVE_ASSET[chain]?.symbol;
    token = native ? (NATIVE_TOKEN[native] ?? null) : null;
  } else {
    const s = officialStable(chain, contract);
    token = s ? s.toLowerCase() : null;
  }
  if (token) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- petite icône SVG locale
      <img
        src={cryptoSrc(`token-${token}`)}
        alt=""
        width={size}
        height={size}
        className={cn(ring, className)}
        aria-hidden
      />
    );
  }
  const letter = (asset.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      title="Jeton non vérifié : contrat différent du contrat officiel connu"
      className={cn(ring, "inline-grid place-items-center bg-muted font-semibold text-muted-foreground", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.55), lineHeight: 1 }}
      aria-hidden
    >
      {letter}
    </span>
  );
}
