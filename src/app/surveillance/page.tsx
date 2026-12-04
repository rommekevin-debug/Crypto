import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { WatchCenter } from "@/components/watch/watch-center";

export const metadata: Metadata = { title: "Adresses surveillées — Kryptoflux" };

export default function SurveillancePage() {
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Surveillance" title="Adresses surveillées">
        Kryptoflux contrôle ces adresses à chaque ouverture de l&apos;application (au plus toutes les 15 minutes) et vous prévient si l&apos;une
        d&apos;elles a bougé : nouvelle transaction, solde modifié.
      </PageHeader>
      <WatchCenter />
    </div>
  );
}
