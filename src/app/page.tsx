import { Tour, type TourStep } from "@/components/help/tour";
import { Welcome } from "@/components/help/welcome";
import { Dashboard } from "@/components/home/dashboard";
import { FlowIllustration } from "@/components/home/flow-illustration";
import { Resume } from "@/components/home/resume";
import { Parcours } from "@/components/home/parcours";
import { IconDoc, IconShield } from "@/components/ui/icons";
import { ChainIcon, CoinIcon } from "@/components/ui/crypto-icon";
import { CHAIN_CHIPS } from "@/lib/chains-display";
import { SearchForm } from "./recherche/search-form";
import { LinkCard } from "@/components/ui/card";
import { LogoMarquee } from "@/components/ui/logo-marquee";

/** Une moitié des réseaux pris en charge, en pastilles, pour l'une des deux lignes qui défilent. */
function chainChips(half: 0 | 1) {
  const mid = Math.ceil(CHAIN_CHIPS.length / 2);
  return CHAIN_CHIPS.slice(half ? mid : 0, half ? undefined : mid).map((c) => ({
    key: c.chain,
    node: (
      <span className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-medium whitespace-nowrap">
        <ChainIcon chain={c.chain} size={18} />
        {c.name}
      </span>
    ),
  }));
}

const VISITE: TourStep[] = [
  { target: '[data-tour="recherche"]', title: "Rechercher une adresse", text: "Collez ici l'adresse ou le numéro de transaction (txid) donné par la victime. Le réseau est reconnu automatiquement." },
  { target: '[data-tour="qr"]', title: "Photo, capture ou QR code", text: "Touchez cette icône pour lire un QR code ou une adresse écrite sur une photo. La lecture se fait dans le téléphone." },
  { target: '[data-tour="tableau"]', title: "Votre tableau de bord", text: "Dernières recherches, adresses surveillées, dossiers et progression du cours, d'un coup d'œil." },
  { target: '[data-tour="procedure"]', title: "Aide à la procédure", text: "Trames de PV pré-remplies avec les adresses du dossier, ou vierges." },
  { target: '[data-tour="menu"]', title: "Toutes les rubriques", text: "Ce menu mène aux dossiers, au graphe, à la surveillance, à la procédure, au cours et à l'aide." },
];

export default function Home() {
  return (
    <div className="space-y-5">
      <Welcome />
      <Tour id="accueil" steps={VISITE} />
      <section className="space-y-4 border-b border-rule pb-6 desk:grid desk:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] desk:items-center desk:gap-x-16 desk:gap-y-7 desk:space-y-0 desk:pt-6 desk:pb-12">
        <div className="grid items-center gap-4 sm:grid-cols-[1.1fr_1fr] desk:contents">
          <div className="desk:col-start-1 desk:self-end">
            <p className="eyebrow">Analyse de flux · sources ouvertes</p>
            <h1 className="mt-1.5 text-[30px] leading-[1.08] sm:text-[40px] desk:mt-3 desk:text-[64px] desk:leading-[1.02]">
              Suivre l&apos;argent,
              <br />
              <span className="accent-text">adresse après adresse.</span>
            </h1>
          </div>
          <FlowIllustration className="mx-auto w-full max-w-[360px] desk:col-start-2 desk:row-span-3 desk:row-start-1 desk:max-w-[620px]" />
        </div>
        <div id="recherche" data-tour="recherche" className="scroll-mt-20 desk:col-start-1">
          <SearchForm />
        </div>
        <div className="desk:col-start-1 desk:self-start">
          <p className="eyebrow mb-2">Blockchains prises en charge</p>
          <div className="-mx-4 space-y-2 sm:mx-0">
            <LogoMarquee label="Blockchains prises en charge (1 sur 2)" items={chainChips(0)} />
            <LogoMarquee label="Blockchains prises en charge (2 sur 2)" items={chainChips(1)} reverse />
          </div>
          <p className="eyebrow mt-3 mb-2">Reconnues, non traçables</p>
          <ul
            className="flex flex-wrap gap-1.5"
            title="Montants et adresses masqués : la fiche explique ce qui reste exploitable (entrées, sorties, réquisitions)."
          >
            <li className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground">
              <CoinIcon coin="xmr" />
              Monero
            </li>
            <li className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground">
              <ChainIcon chain="zcash" />
              Zcash blindé
            </li>
            <li className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground">
              <CoinIcon coin="arrr" />
              Pirate Chain
            </li>
          </ul>
        </div>
      </section>

      <div className="space-y-5 desk:grid desk:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] desk:items-start desk:gap-10 desk:space-y-0">
        <div className="space-y-5">
          <Resume />

          <Dashboard />

          <LinkCard href="/procedure" data-tour="procedure" icon={IconDoc} tone="var(--out)" title="Aide à la procédure" className="-mt-3">
            Trames de PV pré-remplies ou vierges.
          </LinkCard>
        </div>

        <Parcours />
      </div>

      <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <IconShield width={14} height={14} className="shrink-0" />
        Requêtes faites par le serveur · dossiers gardés sur cet appareil · aucun traceur
      </p>
    </div>
  );
}
