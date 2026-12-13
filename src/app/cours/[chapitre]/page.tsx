import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChapterNav } from "@/components/cours/chapter-nav";
import { Quiz } from "@/components/cours/quiz";
import { CoursePdfButton } from "@/components/cours/pdf-button";
import { plainText } from "@/components/cours/plain";
import { ChapterToc, NextChapterCard, ReadingAids, RevealOnScroll } from "@/components/cours/reading";
import { Blocks, sectionId } from "@/components/cours/rich";
import { SourceList } from "@/components/cours/sources";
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
  const nextPart = next ? partOf(next.slug) : null;
  const toc = [
    ...c.blocks.flatMap((b, k) => (b.type === "h" ? [{ id: sectionId(k), title: plainText(b.text) }] : [])),
    { id: "quiz-section", title: "Vérifiez vos acquis (quiz)" },
  ];
  return (
    <div className="md:grid md:grid-cols-[15rem_1fr] md:gap-8 desk:grid-cols-[16rem_minmax(0,54rem)] desk:justify-center desk:gap-14">
      <aside className="hidden md:block">
        <nav
          aria-label="Chapitres du cours"
          className="sticky top-20 max-h-[calc(100dvh-6rem)] space-y-5 overflow-y-auto pb-4"
        >
          <Link href="/cours" className="eyebrow block px-2.5">
            ← Sommaire du cours
          </Link>
          <ChapterToc toc={toc} />
          <details className="plain">
            <summary className="eyebrow px-2.5">Tous les chapitres ▾</summary>
            <ChapterNav current={c.slug} compact />
          </details>
        </nav>
      </aside>
      <article id="chapitre" className="min-w-0 space-y-6">
        <ReadingAids articleId="chapitre" minutes={c.minutes} toc={toc} />
        <RevealOnScroll rootId="chapitre" />
        <header
          className="space-y-1 rounded-xl border border-border p-4"
          style={
            part
              ? {
                  background: `color-mix(in srgb, ${part.color} 8%, var(--card))`,
                  borderColor: `color-mix(in srgb, ${part.color} 35%, var(--border))`,
                }
              : undefined
          }
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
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
            </div>
            <CoursePdfButton slug={c.slug} />
          </div>
          <h1 className="text-2xl font-semibold">{c.title}</h1>
          <p className="text-sm text-muted-foreground">{c.summary}</p>
        </header>
        <Blocks blocks={c.blocks} />
        {c.sources && c.sources.length > 0 && (
          <aside className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
            <p className="eyebrow mb-1">Sources</p>
            <SourceList refs={c.sources} />
          </aside>
        )}
        <div id="quiz-section" className="scroll-mt-20">
          <Quiz key={c.slug} slug={c.slug} questions={c.quiz} />
        </div>
        <nav aria-label="Chapitre précédent ou suivant" className="space-y-2">
          {next ? (
            <NextChapterCard
              href={`/cours/${next.slug}`}
              eyebrow={`Chapitre suivant · ${i + 2} sur ${COURSE.length}`}
              title={next.title}
              color={nextPart?.color}
            />
          ) : (
            <NextChapterCard
              href="/cours/evaluation"
              eyebrow="Fin du cours"
              title="Évaluation finale"
              color="var(--in)"
            />
          )}
          {prev && (
            <Link
              href={`/cours/${prev.slug}`}
              className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground"
            >
              ← Chapitre précédent : {prev.title}
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
