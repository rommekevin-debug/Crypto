"use client";

import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { useMemo, useState } from "react";
import { QrScanner } from "@/components/recherche/qr-scanner";
import { Button } from "@/components/ui/button";
import { IconCheck, IconQr, IconSearch } from "@/components/ui/icons";
import { addressRef, detectAddress, detectTxid } from "@/lib/chains/detect";
import { detectMonero, MONERO_KIND_LABELS } from "@/lib/chains/monero";
import { detectShielded, SHIELDED_LABELS } from "@/lib/chains/formats";
import { ChainIcon, CoinIcon } from "@/components/ui/crypto-icon";
import { ADDRESS_KIND_LABELS, type Chain, CHAIN_LABELS } from "@/lib/chains/types";
import { short } from "@/lib/ui/format";

type Item =
  | { kind: "adresse"; href: string; text: string; label: string; chain: Chain }
  | { kind: "monero"; href: string; text: string; label: string; zcash?: boolean }
  | { kind: "transaction"; href: string; text: string; label: string; chain: Chain | null }
  | { kind: "erreur"; text: string; error: string };

/** Reconnaît une adresse ou un identifiant de transaction (avec éventuel préfixe « réseau: »). */
export function classify(raw: string): Item {
  const t = detectTxid(raw);
  if (t?.ok) {
    const label =
      t.candidates.length === 0
        ? "Transaction Monero"
        : t.candidates.length === 1
          ? `Transaction ${CHAIN_LABELS[t.candidates[0]]}`
          : "Transaction (réseau cherché automatiquement)";
    return { kind: "transaction", href: `/transaction#${raw.trim()}`, text: raw.trim(), label: t.candidates[0] === "ethereum" ? "Transaction Ethereum ou réseau compatible" : label, chain: t.candidates.length === 1 ? t.candidates[0] : null };
  }
  if (t && !t.ok) return { kind: "erreur", text: raw, error: t.error };
  const x = detectMonero(raw);
  if (x?.ok) return { kind: "monero", href: `/adresse#${x.address}`, text: x.address, label: `${MONERO_KIND_LABELS[x.kind]} · non traçable` };
  const z = detectShielded(raw.trim());
  if (z?.ok) return { kind: "monero", href: `/adresse#${z.address}`, text: z.address, label: `${SHIELDED_LABELS[z.kind]} · non traçable`, zcash: true };
  const a = detectAddress(raw);
  if (a.ok) return { kind: "adresse", href: `/adresse#${addressRef(a.chain, a.address)}`, text: a.address, label: ADDRESS_KIND_LABELS[a.kind], chain: a.chain };
  return { kind: "erreur", text: raw, error: a.error };
}

export const splitItems = (value: string) => [...new Set(value.split(/[\s,;]+/).filter(Boolean))].slice(0, 50);

export function SearchForm() {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [scanning, setScanning] = useState(false);
  const tokens = useMemo(() => splitItems(value), [value]);
  const items = useMemo(() => tokens.map(classify), [tokens]);
  const single = items.length === 1 ? items[0] : null;

  function go(raw: string) {
    const list = splitItems(raw).map(classify);
    setValue(raw);
    setSubmitted(true);
    // Chargement complet volontaire : la page relit la référence après « # » à chaque ouverture.
    if (list.length === 1 && list[0].kind !== "erreur") window.location.assign(list[0].href);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // Valeur lue dans le champ lui-même : fonctionne même si le texte a été collé avant le chargement complet de la page.
        go((e.currentTarget.elements.namedItem("q") as HTMLTextAreaElement | null)?.value ?? value);
      }}
      noValidate
    >
      <label htmlFor="q" className="sr-only">
        Adresse ou identifiant de transaction
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute top-4 left-3.5 text-muted-foreground" />
          <textarea
            id="q"
            name="q"
            rows={tokens.length > 1 ? Math.min(tokens.length, 6) : 1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Coller une adresse ou txid"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            className={cn(fieldClass, "mono block min-h-13 resize-none py-3.5 pr-14 pl-11 text-[15px]")}
            aria-describedby="detect"
          />
          <button
            type="button"
            onClick={() => setScanning(true)}
            className="absolute top-1.5 right-1.5 flex size-10 items-center justify-center rounded-md text-primary transition-[background-color,scale] duration-150 hover:bg-primary-soft active:scale-95"
            data-tour="qr"
            aria-label="Lire un QR code"
            title="Lire un QR code"
          >
            <IconQr width={22} height={22} />
          </button>
        </div>
        <Button type="submit" className="min-h-13 px-6">
          <IconSearch width={18} height={18} strokeWidth={2.1} />
          Consulter
        </Button>
      </div>
      <div id="detect" aria-live="polite" className="mt-2 min-h-5 text-[13px]">
        {single?.kind === "monero" ? (
          <span className="inline-flex items-center gap-1.5 text-hypothese">
            {single.zcash ? <ChainIcon chain="zcash" /> : <CoinIcon coin="xmr" />}
            {single.label}
          </span>
        ) : single?.kind === "adresse" || single?.kind === "transaction" ? (
          <span className="inline-flex items-center gap-1.5 text-in">
            <IconCheck width={16} height={16} strokeWidth={2.25} />
            {single.chain && <ChainIcon chain={single.chain} />}
            {single.label}
          </span>
        ) : single?.kind === "erreur" && (submitted || value.trim().length >= 25) ? (
          <span className="text-destructive">{single.error}</span>
        ) : null}
      </div>
      {items.length > 1 && (
        <div className="mt-1 space-y-2">
          <p className="eyebrow">{items.length} éléments collés — ouvrez-les un par un</p>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {items.map((it, i) => (
              <li key={i} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="mono block truncate" title={it.text}>
                    {short(it.text, 10)}
                  </span>
                  <span className={`flex items-center gap-1.5 text-xs ${it.kind === "erreur" ? "text-destructive" : "text-muted-foreground"}`}>
                    {it.kind === "monero" ? it.zcash ? <ChainIcon chain="zcash" size={14} /> : <CoinIcon coin="xmr" size={14} /> : it.kind !== "erreur" && it.chain && <ChainIcon chain={it.chain} size={14} />}
                    {it.kind === "erreur" ? it.error : it.label}
                  </span>
                </span>
                {it.kind !== "erreur" && (
                  <a href={it.href} target="_blank" rel="noopener" className="shrink-0 text-[13px] font-medium text-primary">
                    Ouvrir ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {scanning && (
        <QrScanner
          onClose={() => setScanning(false)}
          onResult={(found) => {
            setScanning(false);
            go(found);
          }}
        />
      )}
    </form>
  );
}
