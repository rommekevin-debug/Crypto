"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/lib/help/course";
import { cn } from "@/lib/utils";
import { Rich } from "./inline";
import { recordAnswer } from "./mistakes";
import { markDone } from "./progress";
import { ScoreRing } from "./score-ring";

export type RunnerQuestion = QuizQuestion & { slug: string; chapter?: string };

/**
 * Quiz en cartes : une question à la fois. Bonne réponse : la carte s'illumine en vert ; mauvaise : elle
 * tremble légèrement, la bonne réponse et l'explication s'affichent. La carte suivante arrive en glissant.
 * À la fin : le score dans un anneau qui se remplit. Les réponses ratées vont dans « Réviser mes erreurs »
 * (gardé dans cet appareil).
 */
export function QuizRunner({
  questions,
  title,
  onFinish,
  finishNote,
}: {
  questions: RunnerQuestion[];
  title: string;
  onFinish?: (score: number) => void;
  finishNote?: (score: number) => React.ReactNode;
}) {
  const [k, setK] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [over, setOver] = useState(false);
  const n = questions.length;
  const q = questions[k];
  const p = picked[k];
  const score = picked.filter((x, i) => x === questions[i]?.answer).length;

  const choose = (oi: number) => {
    if (p !== null) return;
    const next = picked.map((x, i) => (i === k ? oi : x));
    setPicked(next);
    recordAnswer(q.slug, q.q, oi === q.answer);
    if (next.every((x) => x !== null)) onFinish?.(next.filter((x, i) => x === questions[i].answer).length);
  };
  const advance = () => {
    if (k + 1 < n) setK(k + 1);
    else setOver(true);
  };
  const restart = () => {
    setPicked(questions.map(() => null));
    setK(0);
    setOver(false);
  };

  if (!n) return null;

  if (over) {
    return (
      <section
        aria-labelledby="quiz-titre"
        className="step-in-right space-y-4 rounded-xl border border-border bg-card p-4 text-center sm:p-5"
        role="status"
      >
        <h2 id="quiz-titre" className="text-lg font-semibold">
          {title} : terminé
        </h2>
        <ScoreRing score={score} total={n} />
        {finishNote?.(score)}
        <ul className="space-y-1.5 text-left text-sm">
          {questions.map((x, i) => {
            const ok = picked[i] === x.answer;
            return (
              <li key={i} className="flex gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-background",
                    ok ? "bg-in" : "bg-destructive",
                  )}
                  aria-label={ok ? "juste" : "faux"}
                >
                  {ok ? "✓" : "✗"}
                </span>
                <span className={cn(ok && "text-muted-foreground")}>{x.q}</span>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={restart}
          className="min-h-11 rounded-lg border-[1.5px] border-primary/75 bg-card px-4 text-sm font-semibold text-primary active:scale-[0.97]"
        >
          Recommencer
        </button>
      </section>
    );
  }

  const state = p === null ? "idle" : p === q.answer ? "good" : "bad";
  return (
    <section aria-labelledby="quiz-titre" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="quiz-titre" className="text-lg font-semibold">
          {title}
        </h2>
        <span className="mono text-xs text-muted-foreground">
          {k + 1} / {n}
        </span>
      </div>
      <div className="flex gap-1" aria-hidden>
        {questions.map((x, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-300",
              i === k
                ? "bg-primary"
                : picked[i] === null
                  ? "bg-muted"
                  : picked[i] === x.answer
                    ? "bg-in"
                    : "bg-destructive/70",
            )}
          />
        ))}
      </div>
      <div className="relative">
        {k + 1 < n && (
          <span
            className="absolute inset-x-3 -bottom-2 h-6 rounded-b-xl border border-t-0 border-border bg-muted"
            aria-hidden
          />
        )}
        <fieldset
          key={k}
          className={cn(
            "step-in-right relative space-y-2 rounded-xl border bg-card p-4 shadow-[var(--shadow)] transition-colors duration-300 sm:p-5",
            state === "good"
              ? "quiz-good border-in/60"
              : state === "bad"
                ? "quiz-bad border-destructive/50"
                : "border-border",
          )}
        >
          <legend className="sr-only">Question {k + 1}</legend>
          {q.chapter && <p className="eyebrow">{q.chapter}</p>}
          <p className="pb-1 text-[16px] font-medium leading-snug">{q.q}</p>
          {q.options.map((o, oi) => {
            const isAnswer = oi === q.answer;
            const st = p === null ? "idle" : isAnswer ? "good" : p === oi ? "bad" : "dim";
            return (
              <button
                key={oi}
                type="button"
                onClick={() => choose(oi)}
                aria-pressed={p === oi}
                disabled={p !== null}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-[background-color,border-color,opacity,scale] duration-200 active:scale-[0.98]",
                  st === "idle" && "border-border hover:border-primary/50 hover:bg-primary-soft",
                  st === "good" && "border-in/60 bg-in/10 font-medium",
                  st === "bad" && "border-destructive/50 bg-destructive/10",
                  st === "dim" && "border-border opacity-50",
                )}
              >
                <span
                  className={cn(
                    "mono flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                    st === "good"
                      ? "border-in bg-in text-background"
                      : st === "bad"
                        ? "border-destructive bg-destructive text-background"
                        : "border-border text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {st === "good" ? "✓" : st === "bad" ? "✗" : String.fromCharCode(65 + oi)}
                </span>
                <span>{o}</span>
              </button>
            );
          })}
          {p !== null && (
            <div className="fade-in space-y-3 pt-1" aria-live="polite">
              <p className={cn("text-sm font-semibold", state === "good" ? "text-in" : "text-destructive")}>
                {state === "good" ? "Bonne réponse." : "Ce n'est pas ça."}
              </p>
              <p className="text-sm text-muted-foreground">
                <Rich text={q.why} />
              </p>
              <button
                type="button"
                onClick={advance}
                autoFocus
                className="min-h-11 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_2px_8px_-2px_color-mix(in_oklab,var(--primary)_55%,transparent)] active:scale-[0.98] sm:w-auto"
              >
                {k + 1 < n ? "Question suivante →" : "Voir mon score"}
              </button>
            </div>
          )}
        </fieldset>
      </div>
    </section>
  );
}

/** Quiz de fin de chapitre : le chapitre est noté « terminé » quand toutes les questions ont une réponse. */
export function Quiz({ slug, questions }: { slug: string; questions: QuizQuestion[] }) {
  return (
    <QuizRunner
      title="Vérifiez vos acquis"
      questions={questions.map((q) => ({ ...q, slug }))}
      onFinish={() => markDone(slug)}
      finishNote={(s) => (
        <p className="text-sm text-muted-foreground">
          {s === questions.length
            ? "Sans faute : chapitre terminé."
            : "Chapitre terminé. Les questions ratées sont à revoir dans « Réviser mes erreurs », depuis le sommaire du cours."}
        </p>
      )}
    />
  );
}
