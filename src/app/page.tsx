import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { WelcomeCard } from "@/components/help/welcome-card";
import { FlowIllustration } from "@/components/home/flow-illustration";
import { IconBook, IconFolder, IconGraph, IconHelp, IconSearch, IconShield } from "@/components/ui/icons";
import { CHAIN_CHIPS } from "@/lib/chains-display";
import { SearchForm } from "./recherche/search-form";

type Tile = { href: string; title: string; text: string; icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string };

const TILES: Tile[] = [
  { href: "/recherche", title: "Rechercher", text: "Une adresse ou une transaction", icon: IconSearch, tone: "var(--primary)" },
  { href: "/dossiers", title: "Dossiers", text: "Consultations, journal, export", icon: IconFolder, tone: "var(--in)" },
  { href: "/graphe", title: "Graphe", text: "Schéma et frise des flux", icon: IconGraph, tone: "var(--hypothese)" },
  { href: "/requisition", title: "Réquisition", text: "Projet de demande à une plateforme", icon: IconShield, tone: "var(--out)" },
  { href: "/cours", title: "Cours", text: "La crypto expliquée pas à pas", icon: IconBook, tone: "var(--probable)" },
  { href: "/aide", title: "Aide", text: "Tutoriel, lexique, annuaire", icon: IconHelp, tone: "var(--muted-foreground)" },
];

const STEPS = [
  { n: "1", title: "Coller une adresse", text: "Le réseau est reconnu automatiquement : solde, historique, étiquettes et alertes (sanctions, mélangeurs)." },
  { n: "2", title: "Suivre les fonds", text: "Ajoutez les flux au dossier ou lancez le traçage automatique, saut après saut, jusqu'à un point de rupture." },
  { n: "3", title: "Requérir la plateforme", text: "Quand les fonds arrivent sur une plateforme, l'outil prépare la réquisition (FR / EN) et l'export du dossier." },
];

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="relative -mx-4 -mt-5 overflow-hidden border-b border-border bg-card px-4 pt-8 pb-6 sm:mx-0 sm:mt-0 sm:rounded-2xl sm:border sm:px-8 sm:pt-10 sm:pb-8">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full opacity-[0.12] blur-3xl"
          style={{ background: "radial-gradient(circle, var(--primary), var(--accent-2) 60%, transparent 70%)" }}
          aria-hidden
        />
        <div className="relative grid items-center gap-6 sm:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="eyebrow !text-primary">Analyse de flux · sources ouvertes</p>
            <h1 className="mt-1.5 text-[28px] leading-tight font-semibold sm:text-4xl">
              Suivre l&apos;argent,
              <br />
              <span className="accent-text">adresse après adresse.</span>
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              Collez une adresse ou une transaction : Kryptoflux affiche l&apos;historique, signale les adresses connues et vous guide
              jusqu&apos;à la plateforme à requérir.
            </p>
          </div>
          <FlowIllustration className="mx-auto w-full max-w-[360px]" />
        </div>
        <div className="relative mt-6">
          <SearchForm />
        </div>
        <ul className="relative mt-4 flex flex-wrap gap-1.5" aria-label="Réseaux pris en charge">
          {CHAIN_CHIPS.map((c) => (
            <li key={c.name} className="flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1 text-xs">
              <span className="size-2 rounded-full" style={{ background: c.color }} aria-hidden />
              <span className="font-medium">{c.name}</span>
              <span className="mono hidden text-muted-foreground sm:inline">{c.hint}</span>
            </li>
          ))}
          <li className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-[#ff6600]" aria-hidden />
            Monero reconnu (non traçable)
          </li>
        </ul>
      </section>

      <ProjectBanner />

      <section aria-labelledby="acces">
        <h2 id="acces" className="eyebrow mb-2.5">
          Accès rapide
        </h2>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {TILES.map((t) => {
            const Icon = t.icon;
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  className="group flex h-full flex-col gap-2.5 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-[color:var(--tone)]"
                  style={{ "--tone": t.tone } as React.CSSProperties}
                >
                  <span
                    className="flex size-9 items-center justify-center rounded-lg"
                    style={{ color: t.tone, background: `color-mix(in srgb, ${t.tone} 13%, transparent)` }}
                  >
                    <Icon width={19} height={19} />
                  </span>
                  <span>
                    <span className="flex items-center justify-between text-sm font-semibold">
                      {t.title}
                      <span className="text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden>
                        ›
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{t.text}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="etapes" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="etapes" className="mb-4 flex items-center gap-2 text-[15px] font-semibold">
          <span className="accent-line h-3.5 w-1 rounded-full" aria-hidden />
          Comment ça marche
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-3 sm:flex-col sm:gap-2">
              <span className="accent-line flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white">{s.n}</span>
              <span>
                <span className="block text-sm font-semibold">{s.title}</span>
                <span className="mt-0.5 block text-[13px] leading-relaxed text-muted-foreground">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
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
