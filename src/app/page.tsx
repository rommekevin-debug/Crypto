import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { WelcomeCard } from "@/components/help/welcome-card";
import { Dashboard } from "@/components/home/dashboard";
import { IconEye, IconGraph, IconSearch, IconShield } from "@/components/ui/icons";
import { CHAIN_CHIPS } from "@/lib/chains-display";
import { SearchForm } from "./recherche/search-form";

type Step = { n: number; title: string; text: string; href: string; link: string; icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string };

/** Le parcours type d'une enquête, de la première adresse à la réquisition. */
const PARCOURS: Step[] = [
  { n: 1, title: "Coller une adresse", text: "Le réseau est reconnu tout seul : solde, historique, étiquettes, alertes.", href: "/recherche", link: "Rechercher", icon: IconSearch, tone: "var(--primary)" },
  { n: 2, title: "Suivre l'argent", text: "« Suivre ⇢ » sur une transaction : l'outil enchaîne les sauts et dessine le graphe.", href: "/graphe", link: "Voir le graphe", icon: IconGraph, tone: "var(--hypothese)" },
  { n: 3, title: "Surveiller", text: "Les fonds dorment encore ? Soyez prévenu dès qu'ils bougent.", href: "/surveillance", link: "Surveillance", icon: IconEye, tone: "var(--in)" },
  { n: 4, title: "Requérir la plateforme", text: "Arrivé chez une plateforme : réquisition pré-remplie, rapport PDF signé.", href: "/requisition", link: "Réquisition", icon: IconShield, tone: "var(--out)" },
];

export default function Home() {
  return (
    <div className="space-y-5">
      <section className="relative -mx-4 -mt-5 overflow-hidden border-b border-border bg-card px-4 pt-6 pb-5 sm:mx-0 sm:mt-0 sm:rounded-2xl sm:border sm:px-6 sm:pt-7">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="relative">
          <p className="eyebrow !text-primary">Tableau de bord</p>
          <h1 className="mt-1 text-2xl leading-tight font-semibold sm:text-3xl">
            Suivre l&apos;argent, <span className="accent-text">adresse après adresse.</span>
          </h1>
          <div className="mt-4">
            <SearchForm />
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1" aria-label="Réseaux pris en charge">
            {CHAIN_CHIPS.map((c) => (
              <li key={c.name} className="flex items-center gap-1.5 text-xs">
                <span className="size-2 rounded-full" style={{ background: c.color }} aria-hidden />
                {c.name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ProjectBanner />

      <Dashboard />

      <section aria-labelledby="parcours" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="parcours" className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="accent-line h-3.5 w-1 rounded-full" aria-hidden />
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
                  <Link href={s.href} className="mt-1 inline-block text-[13px] font-medium" style={{ color: s.tone }}>
                    {s.link} →
                  </Link>
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs text-muted-foreground">
          Débutant ? Le <Link href="/cours" className="text-primary underline underline-offset-2">cours</Link> explique tout depuis zéro, et l&apos;
          <Link href="/aide" className="text-primary underline underline-offset-2">aide</Link> propose un tutoriel pas à pas et un lexique.
        </p>
      </section>

      <WelcomeCard />

      <p className="flex items-start gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
        <IconShield width={16} height={16} className="mt-px shrink-0 text-in" />
        <span>
          Les requêtes partent du serveur de l&apos;outil, jamais de votre appareil. Les dossiers restent enregistrés dans cet appareil. Aucun
          outil de mesure d&apos;audience, aucun script tiers.
        </span>
      </p>
    </div>
  );
}
