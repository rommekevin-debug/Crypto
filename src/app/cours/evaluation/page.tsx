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
      <PageHeader eyebrow="Cours" title="Évaluation finale">
        Une question par chapitre, pour vérifier ce que vous avez retenu. Rien n&apos;est enregistré.
      </PageHeader>
      <Exam />
    </div>
  );
}
