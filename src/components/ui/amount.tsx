import { formatFr } from "@/lib/amounts";
import type { Chain } from "@/lib/chains/types";
import { AssetIcon } from "@/components/ui/crypto-icon";
import { cn } from "@/lib/utils";

/**
 * Montant lisible : le nombre en grand et en gras, le symbole de l'actif en petit à côté.
 * Chiffres à chasse fixe pour que les montants s'alignent d'une ligne à l'autre.
 */
export function Amount({
  raw,
  decimals,
  asset,
  sign,
  size = "md",
  className,
  chain,
  contract = null,
}: {
  raw: string;
  decimals: number;
  asset: string;
  sign?: "+" | "−";
  size?: "sm" | "md" | "lg";
  className?: string;
  /** Avec le réseau, l'icône de l'actif précède le montant (logo seulement si le contrat est officiel). */
  chain?: Chain;
  contract?: string | null;
}) {
  const n = formatFr(raw, decimals);
  return (
    <span className={cn("inline-flex min-w-0 items-baseline gap-1", className)} title={`${sign ?? ""}${n} ${asset}`}>
      {chain && (
        <AssetIcon
          chain={chain}
          contract={contract}
          asset={asset}
          size={size === "lg" ? 20 : 16}
          className="self-center"
        />
      )}
      <span
        className={cn(
          "mono truncate font-semibold tracking-tight",
          size === "lg" ? "text-[22px] leading-tight" : size === "md" ? "text-[17px] leading-snug" : "text-[15px]",
        )}
      >
        {sign}
        {n}
      </span>
      <span className={cn("shrink-0 font-medium text-muted-foreground", size === "lg" ? "text-sm" : "text-[11px]")}>
        {asset}
      </span>
    </span>
  );
}
