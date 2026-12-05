import Link from "next/link";
import { Tour, type TourStep } from "@/components/help/tour";
import { Welcome } from "@/components/help/welcome";
import { Dashboard } from "@/components/home/dashboard";
import { FlowIllustration } from "@/components/home/flow-illustration";
import { Resume } from "@/components/home/resume";
import { Parcours } from "@/components/home/parcours";
import { IconDoc, IconShield } from "@/components/ui/icons";
import { CHAIN_CHIPS } from "@/lib/chains-display";
import { SearchForm } from "./recherche/search-form";

const VISITE: TourStep[] = [
  { target: '[data-tour="recherche"]', title: "Rechercher une adresse", text: "Collez ici l'adresse ou le numéro de transaction (txid) donné par la victime. Le réseau est reconnu tout seul." },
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
      <section className="space-y-4 border-b border-rule pb-6">
        <div className="grid items-center gap-4 sm:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow">Analyse de flux · sources ouvertes</p>
            <h1 className="mt-1.5 text-[30px] leading-[1.08] sm:text-[40px]">
              Suivre l&apos;argent,
              <br />
              <span className="accent-text">adresse après adresse.</span>
            </h1>
          </div>
          <FlowIllustration className="mx-auto w-full max-w-[360px]" />
        </div>
        <div id="recherche" data-tour="recherche" className="scroll-mt-20">
          <SearchForm />
        </div>
        <div>
          <p className="eyebrow mb-2">Blockchains prises en charge</p>
          <ul className="flex flex-wrap gap-1.5">
            {CHAIN_CHIPS.map((c) => (
              <li key={c.name} className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium">
                <span className="size-2 rounded-full" style={{ background: c.color }} aria-hidden />
                {c.name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Resume />

      <Dashboard />

      <Link href="/procedure" data-tour="procedure" className="tap-card -mt-3 flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border"
          style={{ color: "var(--out)", background: "color-mix(in srgb, var(--out) 12%, var(--card))", borderColor: "color-mix(in srgb, var(--out) 30%, transparent)" }}
          aria-hidden
        >
          <IconDoc width={20} height={20} strokeWidth={1.7} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Aide à la procédure</span>
          <span className="block text-xs text-muted-foreground">Trames de PV pré-remplies ou vierges</span>
        </span>
        <span className="chevron" aria-hidden />
      </Link>

      <Parcours />

      <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <IconShield width={14} height={14} className="shrink-0" />
        Requêtes faites par le serveur · dossiers gardés sur cet appareil · aucun traceur
      </p>
    </div>
  );
}
