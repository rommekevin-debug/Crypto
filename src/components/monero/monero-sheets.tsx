"use client";

import Link from "next/link";
import { CopyText } from "@/components/adresse/copy-button";
import { Term } from "@/components/help/term";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, SectionHead } from "@/components/ui/card";
import { ChainIcon, CoinIcon } from "@/components/ui/crypto-icon";
import { SHIELDED_LABELS, type ShieldedKind } from "@/lib/chains/formats";
import { IconExternal, IconShield, IconTarget, IconTransfer, IconWallet } from "@/components/ui/icons";
import { ToneLogo } from "@/components/ui/tone-logo";
import { MONERO_KIND_LABELS, type MoneroKind } from "@/lib/chains/monero";
import type { MoneroTx } from "@/lib/providers/monero";
import { XMR_DECIMALS } from "@/lib/providers/monero";
import { amount, timeUtcParis } from "@/lib/ui/format";

/** En-tête commun : icône, nom de la monnaie, « reconnu, non traçable ». */
function MoneroHead({
  icon,
  what,
  zcash = false,
}: {
  icon: typeof IconWallet;
  what: React.ReactNode;
  zcash?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1.5">
        <ToneLogo icon={icon} tone="var(--hypothese)" size={36} />
      </span>
      <Badge variant="hypothese">
        {zcash ? <ChainIcon chain="zcash" size={14} /> : <CoinIcon coin="xmr" size={14} />}
        {zcash ? "Zcash blindé" : "Monero"}
      </Badge>
      <span className="text-xs text-muted-foreground">{what}</span>
      <Badge>Reconnu, non traçable</Badge>
    </div>
  );
}

/** Pistes qui restent quand des fonds passent par Monero ou par la partie blindée de Zcash. */
function MoneroLeads({ zcash = false }: { zcash?: boolean }) {
  const coin = zcash ? "Zcash" : "Monero";
  return (
    <Card className="space-y-3">
      <SectionHead icon={IconTarget} tone="var(--probable)">
        Pistes qui restent
      </SectionHead>
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        <li>
          {zcash ? (
            <>
              <strong>L&apos;entrée et la sortie de la partie blindée.</strong> Les fonds y sont entrés depuis une
              adresse transparente (t1…, t3…) et en ressortiront pour être dépensés, vers une adresse transparente, une{" "}
              <Term id="plateforme">plateforme</Term> ou un service d&apos;échange instantané (
              <Term id="swap">swap</Term>). Ces adresses transparentes, et Bitcoin, Ethereum ou Tron après une
              conversion, sont traçables avec Kryptoflux.
            </>
          ) : (
            <>
              <strong>L&apos;entrée et la sortie de Monero.</strong> Les fonds ont été achetés ou convertis en Monero
              quelque part, et le seront de nouveau pour être dépensés : une <Term id="plateforme">plateforme</Term> ou
              un service d&apos;échange instantané (<Term id="swap">swap</Term>). De l&apos;autre côté de cette
              conversion, Bitcoin, Ethereum ou Tron redeviennent traçables avec Kryptoflux.
            </>
          )}
        </li>
        <li>
          <strong>La plateforme d&apos;achat.</strong> Demandez à la victime (ou cherchez dans le matériel saisi) où{" "}
          {zcash ? "les ZEC ont été achetés" : "le Monero a été acheté"}, puis adressez une{" "}
          <Term id="requisition">réquisition</Term> à cette plateforme.
        </li>
        <li>
          <strong>Le paiement de la victime.</strong> Si elle a payé en {coin}, son portefeuille affiche
          l&apos;identifiant de la transaction (<Term id="txid">txid</Term>) : collez-le dans la recherche pour en
          prouver la date.
        </li>
        <li>
          <strong>Le matériel saisi.</strong> Un portefeuille {coin} saisi, ou sa clé de visualisation, révèle les
          paiements reçus (exploitation technique spécialisée).
        </li>
      </ol>
      <div className="flex flex-wrap gap-2">
        <Link href="/requisition" className={buttonVariants({ size: "sm", variant: "outline" })}>
          Préparer une réquisition
        </Link>
        <Link href="/cours/blockchains" className={buttonVariants({ size: "sm", variant: "outline" })}>
          Cours : Monero et les monnaies privées
        </Link>
      </div>
    </Card>
  );
}

export function MoneroAddressSheet({ address, kind }: { address: string; kind: MoneroKind }) {
  return (
    <div className="space-y-5 desk:grid desk:grid-cols-2 desk:items-start desk:gap-8 desk:space-y-0">
      <div className="space-y-5">
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <MoneroHead icon={IconWallet} what={<Term id="adresse">Adresse</Term>} />
          <p className="mt-2 text-xs text-muted-foreground">{MONERO_KIND_LABELS[kind]} · somme de contrôle vérifiée</p>
          <CopyText text={address} what="Adresse" className="mt-3 break-all" />
        </section>
        <Card className="space-y-2">
          <SectionHead icon={IconShield} tone="var(--hypothese)">
            Pourquoi rien n&apos;est affiché
          </SectionHead>
          <p className="text-sm">
            <Term id="monero">Monero</Term> masque l&apos;expéditeur, le destinataire et le montant de chaque paiement,
            et chaque paiement arrive sur une adresse à usage unique, différente de celle-ci. Cette adresse n&apos;a
            donc ni solde ni historique publics : aucun explorateur, aucun outil gratuit ne peut la suivre.
          </p>
        </Card>
      </div>
      <MoneroLeads />
    </div>
  );
}

/** Adresse Zcash blindée (zs1…, u1…, zc…) : même logique que Monero, même liste de pistes. */
export function ShieldedAddressSheet({ address, kind }: { address: string; kind: ShieldedKind }) {
  return (
    <div className="space-y-5 desk:grid desk:grid-cols-2 desk:items-start desk:gap-8 desk:space-y-0">
      <div className="space-y-5">
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <MoneroHead icon={IconWallet} what={<Term id="adresse">Adresse</Term>} zcash />
          <p className="mt-2 text-xs text-muted-foreground">{SHIELDED_LABELS[kind]} · somme de contrôle vérifiée</p>
          <CopyText text={address} what="Adresse" className="mt-3 break-all" />
        </section>
        <Card className="space-y-2">
          <SectionHead icon={IconShield} tone="var(--hypothese)">
            Pourquoi rien n&apos;est affiché
          </SectionHead>
          <p className="text-sm">
            Zcash a deux sortes d&apos;adresses. Les adresses <strong>transparentes</strong> (t1…, t3…) se suivent comme
            Bitcoin, et Kryptoflux les lit. Les adresses <strong>blindées</strong>, comme celle-ci, chiffrent
            l&apos;expéditeur, le destinataire et le montant : rien n&apos;est public. On voit seulement l&apos;argent
            entrer dans la partie blindée ou en sortir, depuis ou vers une adresse transparente.
          </p>
          {kind === "zec-sapling" && (
            <p className="text-sm text-muted-foreground">
              Pirate Chain (ARRR), une autre monnaie privée, utilise exactement le même format zs1… : impossible de
              savoir laquelle des deux est en cause sans élément d&apos;enquête.
            </p>
          )}
        </Card>
      </div>
      <MoneroLeads zcash />
    </div>
  );
}

export function MoneroTxSheet({ tx }: { tx: MoneroTx }) {
  return (
    <div className="space-y-5 desk:grid desk:grid-cols-2 desk:items-start desk:gap-8 desk:space-y-0">
      <div className="space-y-5">
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="p-4 sm:p-5">
            <MoneroHead icon={IconTransfer} what={<Term id="transaction">Transaction</Term>} />
            <CopyText text={tx.txid} what="Txid" className="mt-3 break-all" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                className={buttonVariants({ size: "sm", variant: "outline" })}
                href={tx.explorerUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                Explorateur <IconExternal width={14} height={14} />
              </a>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px border-t border-border bg-border text-[15px]">
            <div className="bg-card p-3.5">
              <dt className="eyebrow">Date</dt>
              <dd className="mono mt-1">{tx.time ? tx.time.slice(0, 10) : "—"}</dd>
              <dd className="mt-0.5 text-xs text-muted-foreground">
                {tx.time ? timeUtcParis(tx.time) : "non confirmée"}
              </dd>
            </div>
            <div className="bg-card p-3.5">
              <dt className="eyebrow">
                <Term id="bloc">Bloc</Term> · <Term id="frais">frais</Term>
              </dt>
              <dd className="mono mt-1">{tx.blockHeight ?? "—"}</dd>
              <dd className="mono mt-0.5 text-xs text-muted-foreground">{amount(tx.feeRaw, XMR_DECIMALS, "XMR")}</dd>
            </div>
            <div className="bg-card p-3.5">
              <dt className="eyebrow">
                <Term id="confirmation">Confirmations</Term>
              </dt>
              <dd className="mono mt-1">{tx.confirmations}</dd>
            </div>
            <div className="bg-card p-3.5">
              <dt className="eyebrow">
                <Term id="entrees-sorties">Entrées · sorties</Term>
              </dt>
              <dd className="mono mt-1">
                {tx.inputs} · {tx.outputs}
              </dd>
            </div>
          </dl>
        </section>
        <Card className="space-y-2">
          <SectionHead icon={IconShield} tone="var(--hypothese)">
            Ce que cette transaction prouve
          </SectionHead>
          {tx.coinbase ? (
            <p className="text-sm">Récompense de bloc versée à un mineur : ce n&apos;est pas un paiement.</p>
          ) : (
            <>
              <p className="text-sm">
                Un paiement <Term id="monero">Monero</Term> a bien eu lieu à cette date. C&apos;est tout ce qui est
                public : l&apos;expéditeur, le destinataire et le montant sont masqués.
              </p>
              {tx.ringSize && (
                <p className="text-sm text-muted-foreground">
                  Chaque entrée est cachée parmi {tx.ringSize} pièces dont une seule est la vraie : impossible de savoir
                  d&apos;où vient l&apos;argent.
                </p>
              )}
            </>
          )}
        </Card>
      </div>
      <MoneroLeads />
    </div>
  );
}
