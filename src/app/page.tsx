import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { Tour, type TourStep } from "@/components/help/tour";
import { Welcome } from "@/components/help/welcome";
import { WelcomeCard } from "@/components/help/welcome-card";
import { Dashboard } from "@/components/home/dashboard";
import { FlowIllustration } from "@/components/home/flow-illustration";
import { IconDoc, IconEye, IconGraph, IconSearch, IconShield } from "@/components/ui/icons";
import { CHAIN_CHIPS } from "@/lib/chains-display";
import { SearchForm } from "./recherche/search-form";

type Step = { n: number; title: string; text: string; href: string; link: string; icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string };

/** Le parcours type d'une enquête, de la première adresse à la réquisition. */
const PARCOURS: Step[] = [
  { n: 1, title: "Coller une adresse", text: "Le réseau est reconnu tout seul : solde, historique, étiquettes, alertes.", href: "/#recherche", link: "Rechercher", icon: IconSearch, tone: "var(--etabli)" },
  { n: 2, title: "Suivre l'argent", text: "« Suivre » sur une transaction : l'outil enchaîne les sauts et dessine le graphe.", href: "/graphe", link: "Voir le graphe", icon: IconGraph, tone: "var(--hypothese)" },
  { n: 3, title: "Surveiller", text: "Les fonds dorment encore ? Soyez prévenu dès qu'ils bougent.", href: "/surveillance", link: "Surveillance", icon: IconEye, tone: "var(--probable)" },
  { n: 4, title: "Requérir la plateforme", text: "Arrivé chez une plateforme : réquisition pré-remplie, rapport PDF signé.", href: "/requisition", link: "Réquisition", icon: IconShield, tone: "var(--in)" },
];

const VISITE: TourStep[] = [
  { target: '[data-tour="recherche"]', title: "Rechercher une adresse", text: "Collez ici l'adresse ou le numéro de transaction (txid) donné par la victime. Le réseau est reconnu tout seul." },
  { target: '[data-tour="qr"]', title: "Photo, capture ou QR code", text: "Touchez cette icône pour lire un QR code ou une adresse écrite sur une photo. La lecture se fait dans le téléphone." },
  { target: '[data-tour="tableau"]', title: "Votre tableau de bord", text: "Dernières recherches, adresses surveillées, dossiers et progression du cours, d'un coup d'œil." },
  { target: '[data-tour="procedure"]', title: "Aide à la procédure", text: "Trames de PV pré-remplies avec les adresses du dossier, ou vierges." },
  { target: '[data-tour="menu"]', title: "Toutes les rubriques", text: "Ce menu mène aux dossiers, au graphe, à la surveillance, à la procédure, au cours et à l'aide." },
];

export default function Home() {
  return (
    <div className="space-y-6">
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

      <ProjectBanner />

      <Dashboard />

      <Link href="/procedure" data-tour="procedure" className="-mt-3 flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-foreground/40">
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
        <span aria-hidden>→</span>
      </Link>

      <section aria-labelledby="parcours" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="parcours" className="text-[15px] font-semibold">
          Comment ça marche : le parcours d&apos;une enquête
        </h2>
        <ol className="relative mt-4 grid gap-0 sm:grid-cols-4 sm:gap-3">
          {PARCOURS.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.n} className="relative flex gap-3 pb-5 sm:flex-col sm:pb-0">
                {i < PARCOURS.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute top-10 bottom-0 left-[19px] w-0.5 bg-border sm:top-[19px] sm:right-[-12px] sm:bottom-auto sm:left-12 sm:h-0.5 sm:w-auto"
                  />
                )}
                <span
                  className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border-2 bg-card"
                  style={{ borderColor: s.tone, color: s.tone }}
                >
                  <Icon width={18} height={18} />
                </span>
                <span className="min-w-0">
                  <span className="eyebrow block" style={{ color: s.tone }}>
                    Étape {s.n}
                  </span>
                  <span className="block text-sm font-semibold">{s.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-muted-foreground">{s.text}</span>
                  <Link href={s.href} className="mt-1 inline-block text-[13px] font-medium underline underline-offset-2" style={{ color: s.tone }}>
                    {s.link} →
                  </Link>
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs text-muted-foreground">
          Débutant ? Le <Link href="/cours" className="text-primary">cours</Link> explique tout depuis zéro, et l&apos;
          <Link href="/aide" className="text-primary">aide</Link> propose un tutoriel pas à pas et un lexique.
        </p>
      </section>

      <WelcomeCard />

      <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <IconShield width={14} height={14} className="shrink-0" />
        Requêtes faites par le serveur · dossiers gardés sur cet appareil · aucun traceur
      </p>
    </div>
  );
}
