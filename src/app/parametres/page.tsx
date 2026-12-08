import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { DeviceData } from "@/components/settings/device-data";

export const metadata: Metadata = { title: "Paramètres — Kryptoflux" };

export default function ParametresPage() {
  return (
    <div className="space-y-5 desk:mx-auto desk:max-w-4xl">
      <PageHeader eyebrow="Paramètres" title="Paramètres">
        Réglages et données de cet appareil.
      </PageHeader>
      <DeviceData />
    </div>
  );
}
