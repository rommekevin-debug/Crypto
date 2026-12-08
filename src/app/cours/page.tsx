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
      <div className="space-y-5 desk:grid desk:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] desk:grid-rows-[auto_auto_auto_1fr] desk:items-start desk:gap-x-10 desk:gap-y-5 desk:space-y-0">
        <div className="desk:col-start-1 desk:row-start-1">
          <CourseHero />
        </div>
        <nav aria-label="Chapitres du cours" className="desk:col-start-2 desk:row-span-4 desk:row-start-1">
          <PartsNav />
        </nav>
        <div className="flex flex-wrap gap-2 desk:col-start-1">
          <Link href="/cours/evaluation" className={buttonVariants({ variant: "outline" })}>
            Évaluation finale
          </Link>
          <RevisionLink />
          <CoursePdfButton label="Tout le cours en PDF" className="min-h-11 rounded-lg px-4 text-sm" />
        </div>
        <p className="text-sm text-muted-foreground desk:col-start-1">
          Voir aussi le <Link href="/aide#lexique">lexique</Link> et le pas-à-pas de l&apos;<Link href="/aide">aide</Link>.
        </p>
        <div className="desk:col-start-1">
          <ResetProgress />
        </div>
      </div>
    </div>
  );
}
