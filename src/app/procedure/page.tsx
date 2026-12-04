import type { Metadata } from "next";
import { ProcedureView } from "@/components/procedure/procedure-view";
import { PageHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Aide à la procédure — Kryptoflux" };

export default function ProcedurePage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Procédure" title="Aide à la procédure">
        Trames de PV crypto-actifs, pré-remplies avec le dossier ou vierges. Rien ne quitte cet appareil.
      </PageHeader>
      <ProcedureView />
    </div>
  );
}
