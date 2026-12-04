import type { Metadata } from "next";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { GraphView } from "@/components/graph/graph-view";
import { PageHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Graphe des flux — Kryptoflux" };

export default function GraphePage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Graphe" title="Schéma des flux">
        Une case = une adresse. Une flèche = de l&apos;argent qui passe.
      </PageHeader>
      <ProjectBanner />
      <GraphView />
    </div>
  );
}
