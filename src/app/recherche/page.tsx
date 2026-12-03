import { ProjectBanner } from "@/components/dossiers/project-banner";
import { WelcomeCard } from "@/components/help/welcome-card";
import { SearchForm } from "./search-form";

export default function RecherchePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Rechercher une adresse</h1>
      <WelcomeCard />
      <ProjectBanner />
      <SearchForm />
      <p className="text-xs text-muted-foreground">
        Blockchains prises en charge : Bitcoin (1…, 3…, bc1…), Ethereum (0x…) et Tron (T…). Les requêtes
        partent du serveur ; chaque consultation est signée et inscrite au journal du dossier ouvert, enregistré dans cet appareil.
      </p>
      <p className="text-xs">
        Besoin d&apos;aide ? <a href="/aide#tutoriel" className="text-primary underline">Tutoriel</a> ·{" "}
        <a href="/aide#lexique" className="text-primary underline">Lexique</a>
      </p>
    </div>
  );
}
