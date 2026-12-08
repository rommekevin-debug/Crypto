"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STORE = "kryptoflux:cles-api";
const KEYS = [
  { id: "TRONGRID_API_KEY", label: "TronGrid", help: "Recommandé : relève les limites sur Tron (clé gratuite sur trongrid.io)." },
  { id: "ETHERSCAN_API_KEY", label: "Etherscan", help: "Nécessaire pour Polygon (clé gratuite sur etherscan.io)." },
  { id: "BLOCKSCOUT_API_KEY", label: "Blockscout (proapi_…)", help: "Nécessaire pour Arbitrum (clé gratuite sur dev.blockscout.com)." },
  { id: "ANKR_API_KEY", label: "Ankr", help: "Facultatif : historique des transactions sur BNB Chain (offre gratuite sur ankr.com)." },
  { id: "TONCENTER_API_KEY", label: "toncenter", help: "Facultatif : TON plus rapide (clé gratuite auprès du robot Telegram officiel de toncenter)." },
] as const;

function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

/** Version locale : les clés d'API (facultatives) restent dans ce navigateur, sur ce poste. */
export function ApiKeysCard() {
  const [values, setValues] = useState<Record<string, string>>(read);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <details className="group rounded-xl border border-border bg-card p-3.5 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
        <span className="flex-1">Clés d&apos;API (facultatif)</span>
        <span className="chevron shrink-0 transition-transform group-open:rotate-90" aria-hidden />
      </summary>
      <div className="mt-3 space-y-3">
        <p className="text-xs text-muted-foreground">
          Sans clé, Bitcoin, Litecoin, Dogecoin, Bitcoin Cash, Zcash, Ethereum, Optimism, Avalanche, Tron, Solana, XRP et TON fonctionnent. Les clés sont gardées dans ce navigateur, sur ce poste, et envoyées
          uniquement à la source concernée.
        </p>
        {KEYS.map((k) => (
          <label key={k.id} className="block space-y-1">
            <span className="block font-medium">{k.label}</span>
            <Input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={values[k.id] ?? ""}
              onChange={(e) => setValues({ ...values, [k.id]: e.target.value.trim() })}
            />
            <span className="block text-xs text-muted-foreground">{k.help}</span>
          </label>
        ))}
        <Button
          size="sm"
          onClick={() => {
            try {
              localStorage.setItem(STORE, JSON.stringify(values));
              setMsg("Clés enregistrées. Rechargement…");
              setTimeout(() => window.location.reload(), 600);
            } catch {
              setMsg("Enregistrement impossible dans ce navigateur.");
            }
          }}
        >
          Enregistrer
        </Button>
        {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      </div>
    </details>
  );
}
