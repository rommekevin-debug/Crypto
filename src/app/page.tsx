import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { WelcomeCard } from "@/components/help/welcome-card";
import { Dashboard } from "@/components/home/dashboard";
import { FlowIllustration } from "@/components/home/flow-illustration";
import { IconEye, IconGraph, IconSearch, IconShield } from "@/components/ui/icons";
import { CHAIN_CHIPS } from "@/lib/chains-display";
import { SearchForm } from "./recherche/search-form";

type Step = { title: string; text: string; href: string; icon: ComponentType<SVGProps<SVGSVGElement>> };

/** Le parcours type d'une enquête, en quatre pictogrammes. */
const PARCOURS: Step[] = [
  { title: "Coller", text: "l'adresse de la victime", href: "/recherche", icon: IconSearch },
  { title: "Suivre", text: "les fonds, saut par saut", href: "/graphe", icon: IconGraph },
  { title: "Surveiller", text: "les fonds qui dorment", href: "/surveillance", icon: IconEye },
  { title: "Requérir", text: "la plateforme d'arrivée", href: "/requisition", icon: IconShield },
];

export default function Home() {
  return (
    <div className="space-y-8">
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
        <SearchForm />
        <p className="text-xs text-muted-foreground" aria-label="Réseaux pris en charge">
          {CHAIN_CHIPS.map((c) => c.name).join("  ·  ")}
        </p>
      </section>

      <ProjectBanner />

      <Dashboard />

      <section aria-labelledby="parcours">
        <h2 id="parcours" className="eyebrow mb-3 border-b border-border pb-2">
          Le parcours d&apos;une enquête
        </h2>
        <ol className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
          {PARCOURS.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.title} className="bg-card">
                <Link href={s.href} className="flex h-full flex-col gap-3 p-4 transition-colors hover:bg-muted">
                  <span className="flex items-center justify-between">
                    <Icon width={26} height={26} strokeWidth={1.4} />
                    <span className="display text-lg text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold">{s.title}</span>
                    <span className="block text-xs text-muted-foreground">{s.text}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <WelcomeCard />

      <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <IconShield width={14} height={14} className="shrink-0" />
        Requêtes faites par le serveur · dossiers gardés sur cet appareil · aucun traceur
      </p>
    </div>
  );
}
