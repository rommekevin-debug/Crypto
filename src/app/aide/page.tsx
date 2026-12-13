import type { Metadata } from "next";
import Link from "next/link";
import { LinkCard, PageHeader } from "@/components/ui/card";
import { HelpTabs } from "@/components/help/help-tabs";
import { GlossaryFilter } from "@/components/help/glossary-filter";
import { IconBook, IconCheck, IconDoc, IconHelp, IconRoute, IconTarget } from "@/components/ui/icons";
import { ReplayTour } from "@/components/help/tour";
import { EXAMPLES } from "@/lib/help/examples";
import { SourceList } from "@/components/cours/sources";
import { GLOSSARY, GLOSSARY_BY_ID } from "@/lib/help/glossary";

export const metadata: Metadata = { title: "Aide et lexique — Kryptoflux" };

const STEPS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Ouvrir un dossier",
    body: (
      <>
        Menu <Link href="/dossiers">Dossiers</Link> → « Nouveau dossier » avec le numéro de procédure. Tout ce que vous
        consultez ensuite y est inscrit, avec l&apos;heure et la source. Sans dossier, vous êtes en « consultation libre
        » : vous pourrez la transformer en dossier plus tard.
      </>
    ),
  },
  {
    title: "Rechercher l'adresse de départ",
    body: (
      <>
        Menu <Link href="/">Recherche</Link> : collez l&apos;adresse donnée par la victime (copier-coller, jamais
        recopiée à la main). Le site reconnaît automatiquement la blockchain (Bitcoin, Litecoin, Dogecoin, Bitcoin Cash,
        Zcash, Ethereum et réseaux compatibles, Tron, Solana, XRP, TON). Un identifiant de transaction (txid) fonctionne
        aussi.
      </>
    ),
  },
  {
    title: "Lire la fiche",
    body: (
      <>
        En haut : le <a href="#solde">solde</a>, le nombre de transactions et les dates d&apos;activité. Un cadre rouge
        « ADRESSE SANCTIONNÉE » apparaît si l&apos;adresse figure sur la liste <a href="#ofac">OFAC</a>. Les{" "}
        <a href="#etiquette">étiquettes</a> disent à qui l&apos;adresse est attribuée par des sources publiques : ce
        sont des pistes, pas des preuves.
      </>
    ),
  },
  {
    title: "Repérer le versement de la victime",
    body: (
      <>
        Dans la liste des transactions, touchez « Retrouver un paiement » : indiquez le montant et le jour déclarés par
        la victime. La liste se limite à la veille, au jour et au lendemain, et les paiements proches sont surlignés.
        Chaque heure est donnée en <a href="#utc">UTC</a> avec l&apos;heure de Paris à côté.
      </>
    ),
  },
  {
    title: "Ajouter au graphe",
    body: (
      <>
        Sur la transaction, touchez « + Graphe ». La flèche apparaît dans le menu <Link href="/graphe">Graphe</Link>.
      </>
    ),
  },
  {
    title: "Suivre l'argent",
    body: (
      <>
        Touchez l&apos;adresse « Vers » d&apos;une transaction sortante : sa fiche s&apos;ouvre. Recommencez, saut après
        saut, jusqu&apos;à une <a href="#plateforme">plateforme</a> (Binance, Kraken…) : c&apos;est là qu&apos;une{" "}
        <a href="#requisition">réquisition</a> peut identifier le titulaire.
      </>
    ),
  },
  {
    title: "Qualifier chaque flux",
    body: (
      <>
        Dans le graphe, touchez une flèche pour régler sa <a href="#certitude">certitude</a> (établi, probable,
        hypothèse) et écrire une note (« versement de la victime, PV n° … »). Sur une fiche, ajoutez une étiquette au
        dossier (« victime », « mis en cause », « plateforme »).
      </>
    ),
  },
  {
    title: "Sauvegarder et produire le rapport",
    body: (
      <>
        Le dossier est enregistré dans cet appareil seulement. Exportez-le régulièrement (Dossiers → « Exporter un
        dossier ») : le fichier sert de sauvegarde, se transmet à un collègue et se rouvre avec « Importer ». Son
        empreinte <a href="#sha256">SHA-256</a> permet de prouver qu&apos;il n&apos;a pas été modifié. Pour la
        procédure, « Rapport PDF » produit un document avec le schéma, les tableaux, les étiquettes et le journal ; «
        Tableau CSV » liste les transactions parcourues pour un tableur.
      </>
    ),
  },
];

const PRACTICES = [
  "Une étiquette publique n'est pas une preuve : confirmez toute attribution par réquisition avant de l'écrire dans un PV.",
  "Copiez-collez les adresses, ne les recopiez jamais à la main, et comparez-les en entier (début, milieu et fin) : des escrocs créent des adresses « sosies » qui ne diffèrent qu'au milieu.",
  "Les dates de référence sont en UTC (heure de Paris affichée à côté). Écrivez l'heure UTC dans les PV et réquisitions, comme les plateformes.",
  "N'envoyez jamais de fonds vers une adresse pour « tester » : c'est irréversible et cela peut alerter le mis en cause.",
  "Bitcoin : une transaction a souvent plusieurs entrées et sorties. Une sortie peut être la monnaie rendue à l'expéditeur, pas un paiement.",
  "Passage par un mélangeur ou un CoinJoin : le suivi devient incertain ; marquez les flux suivants en « hypothèse ».",
  "Une plateforme regroupe les fonds de milliers de clients : au-delà de son adresse de dépôt, le traçage sur la blockchain n'a plus de sens. Passez à la réquisition.",
  "Exportez le dossier après chaque séance de travail.",
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "L'outil identifie-t-il le titulaire d'une adresse ?",
    a: "Non. Une blockchain ne contient que des adresses. L'outil indique ce que des sources publiques disent d'une adresse (plateforme, sanction, fraude signalée). L'identité s'obtient par réquisition auprès de la plateforme.",
  },
  {
    q: "Mes recherches sont-elles visibles par quelqu'un ?",
    a: "Les sources publiques (mempool.space, Blockscout, TronGrid, nœuds publics des réseaux…) reçoivent les requêtes du serveur de l'outil, pas de votre téléphone. Aucun outil de mesure d'audience. Les dossiers restent dans votre appareil.",
  },
  {
    q: "J'ai changé de téléphone ou vidé le navigateur : mon dossier a disparu ?",
    a: "Le dossier vit dans le navigateur de l'appareil. S'il a été effacé, réimportez votre dernier export (Dossiers → « Importer un dossier »). D'où l'intérêt d'exporter souvent.",
  },
  {
    q: "Pourquoi le nombre de transactions est-il parfois « non communiqué » ?",
    a: "Certaines sources gratuites (Tron, Polygon, BNB Chain, Solana pour les adresses très actives) ne donnent pas ce total. La liste des transactions reste complète en la faisant défiler (« Charger plus »).",
  },
  {
    q: "Un montant Bitcoin entrant est le même sur plusieurs flèches du graphe : est-ce une erreur ?",
    a: "Non. Quand plusieurs adresses paient ensemble une transaction, on ne peut pas savoir laquelle a payé quoi. Chaque flèche porte le total reçu, avec une mention qui le précise.",
  },
  {
    q: "Puis-je utiliser l'outil sur ordinateur ?",
    a: "Oui, à la même adresse internet. Les dossiers ne se synchronisent pas entre appareils : passez par l'export / import.",
  },
];

export default function AidePage() {
  const prose = "text-sm leading-relaxed [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2";
  return (
    <div className="space-y-5">
      <PageHeader title="Aide">Tutoriel, exercices, bonnes pratiques, questions fréquentes et lexique.</PageHeader>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <LinkCard href="/cours" icon={IconBook} tone="var(--primary)" title="Nouveau dans les cryptomonnaies ?">
          Le cours explique tout depuis le début.
        </LinkCard>
        <LinkCard href="/procedure" icon={IconDoc} tone="var(--out)" title="Aide à la procédure">
          Trames de PV pré-remplies ou vierges.
        </LinkCard>
      </div>
      <ReplayTour />

      <HelpTabs
        sections={[
          {
            id: "tutoriel",
            label: "Tutoriel",
            short: "Tutoriel",
            hint: `${STEPS.length} étapes`,
            icon: <IconRoute width={16} height={16} />,
            content: (
              <div className={prose}>
                <h2 className="mb-1 text-lg font-semibold">Suivre des fonds en 8 étapes</h2>
                <p className="mb-3 text-muted-foreground desk:max-w-[70ch]">
                  Aucune connaissance en cryptomonnaie n&apos;est nécessaire. Les mots soulignés en pointillés dans
                  l&apos;outil s&apos;expliquent d&apos;un toucher.
                </p>
                <ol className="space-y-2.5 desk:grid desk:grid-cols-2 desk:gap-3 desk:space-y-0">
                  {STEPS.map((s, i) => (
                    <li key={s.title} className="flex gap-3 rounded-xl border border-border bg-card p-3.5">
                      <span className="mono flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-semibold">{s.title}</p>
                        <p>{s.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ),
          },
          {
            id: "exemples",
            label: "Exemples",
            short: "Exemples",
            hint: `${EXAMPLES.length} adresses publiques`,
            icon: <IconTarget width={16} height={16} />,
            content: (
              <div className={prose}>
                <h2 className="mb-1 text-lg font-semibold">S&apos;exercer avec des adresses publiques</h2>
                <p className="mb-3 text-muted-foreground">
                  Adresses célèbres, sans lien avec une affaire. Touchez pour ouvrir leur fiche.
                </p>
                <ul className="space-y-2 desk:grid desk:grid-cols-3 desk:gap-3 desk:space-y-0">
                  {EXAMPLES.map((e) => (
                    <li key={e.address}>
                      <a
                        href={`/adresse#${e.address}`}
                        className="tap-card block rounded-xl border border-border bg-card p-3.5 text-foreground! no-underline!"
                      >
                        <span className="block font-medium">{e.chain}</span>
                        <span className="block text-muted-foreground">{e.note}</span>
                        <span className="mono mt-1 block text-xs break-all text-primary">{e.address}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          },
          {
            id: "pratiques",
            label: "Bonnes pratiques",
            short: "Pratiques",
            hint: `${PRACTICES.length} réflexes`,
            icon: <IconCheck width={16} height={16} />,
            content: (
              <div className={prose}>
                <h2 className="mb-3 text-lg font-semibold">Bonnes pratiques</h2>
                <ul className="space-y-2 desk:grid desk:grid-cols-2 desk:gap-3 desk:space-y-0">
                  {PRACTICES.map((p) => (
                    <li key={p} className="flex gap-2.5 rounded-xl border border-border bg-card p-3.5">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          },
          {
            id: "faq",
            label: "Questions fréquentes",
            short: "Questions",
            hint: `${FAQ.length} réponses`,
            icon: <IconHelp width={16} height={16} />,
            content: (
              <div className={prose}>
                <h2 className="mb-3 text-lg font-semibold">Questions fréquentes</h2>
                <div className="space-y-2 desk:grid desk:grid-cols-2 desk:items-start desk:gap-3 desk:space-y-0">
                  {FAQ.map((f) => (
                    <details key={f.q} className="plain group rounded-xl border border-border bg-card p-3.5">
                      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
                        <span className="flex-1">{f.q}</span>
                        <span className="chevron shrink-0 transition-transform group-open:rotate-90" aria-hidden />
                      </summary>
                      <p className="mt-2">{f.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            ),
          },
          {
            id: "lexique",
            label: "Lexique",
            short: "Lexique",
            hint: `${GLOSSARY.length} termes`,
            icon: <IconBook width={16} height={16} />,
            content: (
              <div className={`space-y-3 ${prose}`}>
                <h2 className="text-lg font-semibold">Lexique</h2>
                <GlossaryFilter total={GLOSSARY.length} />
                <dl className="space-y-2.5 desk:columns-2 desk:gap-3 desk:space-y-0 desk:[&>div]:mb-3 desk:[&>div]:break-inside-avoid">
                  {[...GLOSSARY]
                    .sort((a, b) => a.term.localeCompare(b.term, "fr"))
                    .map((g) => (
                      <div
                        key={g.id}
                        id={g.id}
                        data-term={`${g.term} ${g.short}`}
                        className="scroll-mt-20 rounded-xl border border-border bg-card p-3.5 target:border-primary target:ring-4 target:ring-primary/10"
                      >
                        <dt className="font-semibold">{g.term}</dt>
                        <dd>
                          <p>{g.short}</p>
                          {g.long && <p className="mt-1 text-muted-foreground">{g.long}</p>}
                          {g.example && <p className="mt-1 rounded-md bg-muted p-2 text-xs">Exemple : {g.example}</p>}
                          {g.see && g.see.length > 0 && (
                            <p className="mt-1 text-xs">
                              Voir aussi :{" "}
                              {g.see
                                .filter((id) => GLOSSARY_BY_ID[id])
                                .map((id, i) => (
                                  <span key={id}>
                                    {i > 0 && ", "}
                                    <a href={`#${id}`}>{GLOSSARY_BY_ID[id].term}</a>
                                  </span>
                                ))}
                            </p>
                          )}
                          {g.sources && g.sources.length > 0 && (
                            <div className="mt-1.5 text-xs">
                              <span className="font-medium">Sources :</span>
                              <SourceList refs={g.sources.map((id) => ({ id }))} className="mt-0.5 space-y-1" />
                            </div>
                          )}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
