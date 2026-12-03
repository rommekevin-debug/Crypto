import { ProjectBanner } from "@/components/dossiers/project-banner";
import { WelcomeCard } from "@/components/help/welcome-card";
import { SearchForm } from "./search-form";

const CHAINS = [
  { name: "Bitcoin", hint: "1… · 3… · bc1…" },
  { name: "Ethereum", hint: "0x…" },
  { name: "Tron", hint: "T…" },
];

export default function RecherchePage() {
  return (
    <div className="space-y-5">
      <section className="dot-grid -mx-4 -mt-5 border-b border-border px-4 pt-8 pb-6 sm:mx-0 sm:mt-0 sm:rounded-2xl sm:border sm:px-8 sm:pt-10 sm:pb-8">
        <p className="eyebrow">Analyse de flux · sources ouvertes</p>
        <h1 className="mt-1.5 text-[28px] leading-tight font-semibold sm:text-4xl">
          Suivre l&apos;argent,
          <br />
          <span className="text-muted-foreground">adresse après adresse.</span>
        </h1>
        <div className="mt-6">
          <SearchForm />
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
          {CHAINS.map((c) => (
            <li key={c.name} className="flex items-baseline gap-1.5 text-xs">
              <span className="font-medium">{c.name}</span>
              <span className="mono text-muted-foreground">{c.hint}</span>
            </li>
          ))}
        </ul>
      </section>
      <ProjectBanner />
      <WelcomeCard />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Les requêtes partent du serveur de l&apos;outil, jamais de votre appareil. Les dossiers restent enregistrés dans cet appareil.{" "}
        <a href="/aide#tutoriel" className="text-foreground underline decoration-border underline-offset-4">
          Tutoriel
        </a>{" "}
        ·{" "}
        <a href="/aide#lexique" className="text-foreground underline decoration-border underline-offset-4">
          Lexique
        </a>
      </p>
    </div>
  );
}
