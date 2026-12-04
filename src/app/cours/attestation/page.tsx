import type { Metadata } from "next";
import Link from "next/link";
import { Exam } from "@/components/cours/exam";
import { PageHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Évaluation finale — Cours — Kryptoflux" };

export default function ExamPage() {
  return (
    <div className="space-y-5">
      <Link href="/cours" className="eyebrow block">
        ← Sommaire du cours
      </Link>
      <PageHeader eyebrow="Cours" title="Évaluation finale et attestation">
        Une question par chapitre. Réussie, elle donne une attestation de suivi à imprimer.
      </PageHeader>
      <Exam />
    </div>
  );
}
