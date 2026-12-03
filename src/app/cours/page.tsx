import type { Metadata } from "next";
import Link from "next/link";
import { PartsNav, ProgressLine } from "@/components/cours/chapter-nav";
import { PageHeader } from "@/components/ui/card";
import { COURSE } from "@/lib/help/course";

export const metadata: Metadata = { title: "Cours — Kryptoflux" };

export default function CoursePage() {
  const minutes = COURSE.reduce((n, c) => n + c.minutes, 0);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Cours" title="Les cryptomonnaies pour l'enquêteur">
        Pour partir de zéro : {COURSE.length} chapitres courts (environ {Math.round(minutes / 5) * 5} minutes en tout), chacun suivi
        d&apos;un petit quiz. Les mots soulignés en pointillés s&apos;expliquent d&apos;un toucher.
      </PageHeader>
      <ProgressLine />
      <Link
        href={`/cours/${COURSE[0].slug}`}
        className="inline-flex min-h-11 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background"
      >
        Commencer le cours →
      </Link>
      <ul className="flex flex-wrap gap-1.5 text-xs" aria-label="Au programme">
        {["Schémas", "Cartes mémoire", "Cas pratiques", "Quiz"].map((t) => (
          <li key={t} className="rounded-full border border-border bg-card px-2.5 py-1 font-medium">
            {t}
          </li>
        ))}
      </ul>
      <nav aria-label="Chapitres du cours">
        <PartsNav />
      </nav>
      <p className="text-sm text-muted-foreground">
        Voir aussi le <Link href="/aide#lexique">lexique</Link> et le pas-à-pas de l&apos;<Link href="/aide">aide</Link>.
      </p>
    </div>
  );
}
