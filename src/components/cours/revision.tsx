"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { COURSE } from "@/lib/help/course";
import { EmptyState } from "@/components/ui/empty-state";
import { IconCheck } from "@/components/ui/icons";
import { clearMistakes, useMistakes } from "./mistakes";
import { QuizRunner, type RunnerQuestion } from "./quiz";

/** Lien du sommaire « Réviser mes erreurs (n) », affiché seulement s'il y a des questions ratées. */
export function RevisionLink() {
  const list = useMistakes();
  if (!list.length) return null;
  return (
    <Link href="/cours/revision" className={buttonVariants({ variant: "outline" })}>
      Réviser mes erreurs
      <span className="mono ml-1 rounded-full bg-destructive px-1.5 text-[11px] leading-5 text-background">
        {list.length}
      </span>
    </Link>
  );
}

/** Révision : uniquement les questions ratées ; une bonne réponse les retire de la liste. */
export function RevisionView() {
  const list = useMistakes();
  const [round, setRound] = useState(0);
  // Liste figée au début de chaque série : répondre juste ne fait pas disparaître la carte en cours.
  const [frozen, setFrozen] = useState<{ round: number; qs: RunnerQuestion[] } | null>(null);
  const live = useMemo(
    () =>
      list.flatMap((m) => {
        const c = COURSE.find((x) => x.slug === m.slug);
        const q = c?.quiz.find((x) => x.q === m.q);
        return c && q ? [{ ...q, slug: c.slug, chapter: `Chapitre ${COURSE.indexOf(c) + 1} · ${c.title}` }] : [];
      }),
    [list],
  );
  const qs = frozen && frozen.round === round ? frozen.qs : live;
  if (!frozen || frozen.round !== round) {
    if (live.length) setFrozen({ round, qs: live });
  }

  if (!qs.length)
    return (
      <EmptyState
        icon={IconCheck}
        tone="var(--in)"
        title="Aucune erreur à revoir"
        action={
          <Link href="/cours" className={buttonVariants()}>
            Retour au cours
          </Link>
        }
      >
        Les questions ratées dans les quiz et l&apos;évaluation finale apparaîtront ici.
      </EmptyState>
    );

  return (
    <div className="space-y-4">
      <QuizRunner
        key={round}
        title="Mes erreurs"
        questions={qs}
        finishNote={(s) => (
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              {s === qs.length
                ? "Toutes corrigées : elles sortent de la liste."
                : `${qs.length - s} question${qs.length - s > 1 ? "s restent" : " reste"} à revoir.`}
            </p>
            {s < qs.length && (
              <button
                type="button"
                onClick={() => setRound((r) => r + 1)}
                className="font-medium text-primary underline underline-offset-4"
              >
                Nouvelle série avec les erreurs restantes
              </button>
            )}
          </div>
        )}
      />
      <button
        type="button"
        onClick={clearMistakes}
        className="min-h-10 text-xs font-medium text-muted-foreground underline underline-offset-4"
      >
        Vider la liste des erreurs
      </button>
    </div>
  );
}
