import type { Metadata } from "next";
import Link from "next/link";
import { CourseHero, PartsNav } from "@/components/cours/chapter-nav";
import { CoursePdfButton } from "@/components/cours/pdf-button";
import { ResetProgress } from "@/components/cours/reset-progress";
import { RevisionLink } from "@/components/cours/revision";
import { PageHeader } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { COURSE } from "@/lib/help/course";

export const metadata: Metadata = { title: "Cours — Kryptoflux" };

export default function CoursePage() {
  const minutes = COURSE.reduce((n, c) => n + c.minutes, 0);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Cours" title="Les cryptomonnaies pour l'enquêteur">
        {COURSE.length} chapitres · environ {Math.round(minutes / 5) * 5} min · un quiz par chapitre.
      </PageHeader>
      <CourseHero />
      <nav aria-label="Chapitres du cours">
        <PartsNav />
      </nav>
      <div className="flex flex-wrap gap-2">
        <Link href="/cours/evaluation" className={buttonVariants({ variant: "outline" })}>
          Évaluation finale
        </Link>
        <RevisionLink />
        <CoursePdfButton label="Tout le cours en PDF" className="min-h-11 rounded-lg px-4 text-sm" />
      </div>
      <p className="text-sm text-muted-foreground">
        Voir aussi le <Link href="/aide#lexique">lexique</Link> et le pas-à-pas de l&apos;<Link href="/aide">aide</Link>.
      </p>
      <ResetProgress />
    </div>
  );
}
