import { ProjectBanner } from "@/components/dossiers/project-banner";
import { SearchForm } from "./search-form";

export default function RecherchePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Rechercher une adresse</h1>
      <ProjectBanner />
      <SearchForm />
      <p className="text-xs text-muted-foreground">
        Blockchains prises en charge : Bitcoin (1…, 3…, bc1…), Ethereum (0x…) et Tron (T…). Les requêtes
        partent du serveur ; chaque consultation est signée et inscrite au journal du dossier ouvert, enregistré dans cet appareil.
      </p>
    </div>
  );
}
