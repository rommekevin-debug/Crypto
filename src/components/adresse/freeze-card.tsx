"use client";

import Link from "next/link";
import { Term } from "@/components/help/term";
import { addressRef } from "@/lib/chains/detect";
import type { Chain } from "@/lib/chains/types";
import type { AssetAmount, FreezeStatus } from "@/lib/providers/types";
import { amount } from "@/lib/ui/format";
import { todayUtc } from "@/lib/prices/client";
import { EurValue } from "./eur-value";

/**
 * Jetons stables gelables : Tether (USDT) et Circle (USDC) peuvent bloquer une adresse à la demande d'une autorité.
 * Si des fonds dorment encore à l'adresse, l'enquêteur doit le savoir tout de suite.
 */
export function FreezeCard({ chain, address, freeze, balances }: { chain: Chain; address: string; freeze: FreezeStatus[]; balances: AssetAmount[] }) {
  const rows = freeze
    .map((f) => ({ f, bal: balances.find((b) => b.contract?.toLowerCase() === f.contract.toLowerCase()) ?? null }))
    .filter(({ f, bal }) => f.frozen === true || (bal && bal.raw !== "0"));
  if (rows.length === 0) return null;
  return (
    <div className="space-y-2">
      {rows.map(({ f, bal }) => {
        const amt = bal ? amount(bal.raw, bal.decimals, f.asset) : null;
        const eur = bal && bal.raw !== "0" && (
          <EurValue chain={chain} contract={bal.contract} raw={bal.raw} decimals={bal.decimals} date={todayUtc()} className="ml-1 text-xs" />
        );
        if (f.frozen === true)
          return (
            <div key={f.contract} role="status" className="rounded-xl border border-hypothese/40 bg-hypothese/10 p-4 shadow-[inset_3px_0_0] shadow-hypothese">
              <p className="eyebrow text-hypothese">Gel constaté</p>
              <p className="mt-1 font-semibold">
                Adresse bloquée par {f.issuer} : ses {f.asset} ne peuvent plus être déplacés.
              </p>
              {amt && (
                <p className="mt-1 text-sm">
                  Montant immobilisé : <span className="mono font-medium">{amt}</span>
                  {eur}
                </p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Lu directement dans le contrat du jeton (liste noire de l&apos;émetteur). Le gel peut résulter d&apos;une autre procédure :
                rapprochez-vous de {f.issuer} pour connaître l&apos;autorité à l&apos;origine et les conditions de restitution.
              </p>
            </div>
          );
        return (
          <div key={f.contract} role="alert" className="rounded-xl border border-probable/50 bg-probable/10 p-4 shadow-[inset_3px_0_0] shadow-probable">
            <p className="eyebrow text-probable">
              {f.asset} encore présents · <Term id="gel">gel possible</Term>
            </p>
            <p className="mt-1 font-semibold">
              Part gelable : <span className="mono">{amt}</span>
              {eur}
            </p>
            <p className="mt-1 text-sm">
              {f.frozen === false
                ? `Seuls les ${f.asset} de cette adresse peuvent être gelés, par leur émetteur ${f.issuer}, sur demande d'une autorité. L'adresse n'est pas bloquée : agissez vite, ils peuvent être déplacés à tout moment. Les autres fonds (voir le solde ci-dessus) ne sont pas concernés.`
                : `Vérification du gel impossible pour le moment. Seuls les ${f.asset} de cette adresse peuvent être gelés, par leur émetteur ${f.issuer}, sur demande d'une autorité.`}
            </p>
            <Link href={`/requisition#gel:${f.asset}:${addressRef(chain, address)}`} className="mt-2 inline-block text-sm font-medium text-primary underline underline-offset-2">
              Préparer la demande de gel →
            </Link>
          </div>
        );
      })}
    </div>
  );
}
