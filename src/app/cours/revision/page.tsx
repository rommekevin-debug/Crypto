import type { Metadata } from "next";
import Link from "next/link";
import { RevisionView } from "@/components/cours/revision";
import { PageHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Réviser mes erreurs — Cours — Kryptoflux" };

export default function RevisionPage() {
  return (
    <div className="space-y-5">
      <Link href="/cours" className="eyebrow block">
        ← Sommaire du cours
      </Link>
      <PageHeader eyebrow="Cours" title="Réviser mes erreurs">
        Les questions ratées dans les quiz et l&apos;évaluation finale. Gardées dans cet appareil uniquement.
      </PageHeader>
      <RevisionView />
    </div>
  );
}
