import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChapterNav } from "@/components/cours/chapter-nav";
import { Quiz } from "@/components/cours/quiz";
import { Blocks } from "@/components/cours/rich";
import { COURSE, COURSE_BY_SLUG, partOf } from "@/lib/help/course";

export const dynamicParams = false;

export function generateStaticParams() {
  return COURSE.map((c) => ({ chapitre: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ chapitre: string }> }): Promise<Metadata> {
  const c = COURSE_BY_SLUG[(await params).chapitre];
  return { title: c ? `${c.title} — Cours — Kryptoflux` : "Cours — Kryptoflux" };
}

export default async function ChapterPage({ params }: { params: Promise<{ chapitre: string }> }) {
  const { chapitre } = await params;
  const c = COURSE_BY_SLUG[chapitre];
  if (!c) notFound();
  const i = COURSE.indexOf(c);
  const prev = COURSE[i - 1];
  const next = COURSE[i + 1];
  const part = partOf(c.slug);
  return (
    <div className="md:grid md:grid-cols-[15rem_1fr] md:gap-8">
      <aside className="hidden md:block">
        <nav aria-label="Chapitres du cours" className="sticky top-20 space-y-2">
          <Link href="/cours" className="eyebrow block px-2.5">
            ← Sommaire du cours
          </Link>
          <ChapterNav current={c.slug} compact />
        </nav>
      </aside>
      <article className="min-w-0 space-y-6">
        <header
          className="space-y-1 rounded-xl border border-border p-4"
          style={part ? { background: `color-mix(in srgb, ${part.color} 8%, var(--card))`, borderColor: `color-mix(in srgb, ${part.color} 35%, var(--border))` } : undefined}
        >
          {part && (
            <p className="text-xs font-semibold" style={{ color: part.color }}>
              Partie {part.index + 1} · {part.title}
            </p>
          )}
          <p className="eyebrow">
            <Link href="/cours" className="md:hidden">
              Cours
            </Link>
            <span className="md:hidden"> · </span>
            Chapitre {i + 1} sur {COURSE.length} · {c.minutes} min
          </p>
          <h1 className="text-2xl font-semibold">{c.title}</h1>
          <p className="text-sm text-muted-foreground">{c.summary}</p>
        </header>
        <Blocks blocks={c.blocks} />
        {c.sources && c.sources.length > 0 && (
          <aside className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
            <p className="eyebrow mb-1">Sources</p>
            <ul className="list-disc space-y-1 pl-4">
              {c.sources.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </aside>
        )}
        <Quiz key={c.slug} slug={c.slug} questions={c.quiz} />
        <nav aria-label="Chapitre précédent ou suivant" className="grid grid-cols-2 gap-2">
          {prev ? (
            <Link href={`/cours/${prev.slug}`} className="rounded-lg border border-border p-3 text-sm hover:bg-muted">
              <span className="block text-xs text-muted-foreground">← Précédent</span>
              {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/cours/${next.slug}`} className="rounded-lg border border-border p-3 text-right text-sm hover:bg-muted">
              <span className="block text-xs text-muted-foreground">Suivant →</span>
              {next.title}
            </Link>
          ) : (
            <Link href="/cours/attestation" className="rounded-lg border border-border p-3 text-right text-sm hover:bg-muted">
              <span className="block text-xs text-muted-foreground">Fin du cours →</span>
              Évaluation finale et attestation
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
