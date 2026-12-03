import type { Metadata } from "next";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { GraphView } from "@/components/graph/graph-view";

export const metadata: Metadata = { title: "Graphe des flux — Traceur crypto" };

export default function GraphePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Graphe des flux</h1>
      <ProjectBanner />
      <p className="text-sm text-muted-foreground">
        Chaque case est une adresse, chaque flèche de l&apos;argent qui passe de l&apos;une à l&apos;autre. Ajoutez des transactions depuis la fiche
        d&apos;une adresse (bouton « ＋ Graphe »).
      </p>
      <GraphView />
    </div>
  );
}
