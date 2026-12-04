import type { Metadata } from "next";
import { RequisitionView } from "@/components/requisition/requisition-view";
import { PageHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Réquisition — Kryptoflux" };

export default function RequisitionPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Réquisition" title="Préparer une demande">
        Pré-remplie depuis le dossier ouvert. Annuaire des plateformes en bas de page.
      </PageHeader>
      <RequisitionView />
    </div>
  );
}
