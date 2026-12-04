import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { WatchCenter } from "@/components/watch/watch-center";

export const metadata: Metadata = { title: "Adresses surveillées — Kryptoflux" };

export default function SurveillancePage() {
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Surveillance" title="Adresses surveillées">
        Contrôlées à chaque ouverture (au plus toutes les 15 min).
      </PageHeader>
      <WatchCenter />
    </div>
  );
}
