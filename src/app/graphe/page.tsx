import type { Metadata } from "next";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { GraphView } from "@/components/graph/graph-view";
import { PageHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Graphe des flux — Kryptoflux" };

export default function GraphePage() {
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Graphe" title="Schéma des flux">
        Chaque case est une adresse, chaque flèche de l&apos;argent qui passe. Ajoutez des transactions avec « ＋ Graphe ».
      </PageHeader>
      <ProjectBanner />
      <GraphView />
    </div>
  );
}
