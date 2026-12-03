import type { Metadata } from "next";
import { RequisitionView } from "@/components/requisition/requisition-view";
import { PageHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Réquisition — Kryptoflux" };

export default function RequisitionPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Réquisition" title="Préparer une demande">
        Projet pré-rempli avec les adresses et transactions du dossier ouvert, à reprendre dans vos modèles. Annuaire des canaux officiels en
        bas de page.
      </PageHeader>
      <RequisitionView />
    </div>
  );
}
