"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/lib/help/course";
import { Rich } from "./inline";
import { cn } from "@/lib/utils";
import { markDone } from "./progress";

/** Petit quiz de fin de chapitre : réponse et explication affichées dès le choix. */
export function Quiz({ slug, questions }: { slug: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const answered = picked.filter((p) => p !== null).length;
  const score = picked.filter((p, i) => p === questions[i].answer).length;

  function choose(qi: number, oi: number) {
    if (picked[qi] !== null) return;
    const next = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(next);
    if (next.every((p) => p !== null)) markDone(slug);
  }

  return (
    <section aria-labelledby="quiz" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="quiz" className="text-lg font-semibold">
          Vérifiez vos acquis
        </h2>
        {answered === questions.length && (
          <p className="text-sm font-medium" role="status">
            {score} / {questions.length}
          </p>
        )}
      </div>
      {questions.map((q, qi) => {
        const p = picked[qi];
        return (
          <fieldset key={qi} className="space-y-2">
            <legend className="mb-2 text-[15px] font-medium">
              {qi + 1}. {q.q}
            </legend>
            {q.options.map((o, oi) => {
              const isAnswer = oi === q.answer;
              const state = p === null ? "idle" : isAnswer ? "good" : p === oi ? "bad" : "dim";
              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => choose(qi, oi)}
                  aria-pressed={p === oi}
                  disabled={p !== null}
                  className={cn(
                    "block w-full rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                    state === "idle" && "border-border hover:bg-muted",
                    state === "good" && "border-in/50 bg-in/10 font-medium",
                    state === "bad" && "border-destructive/50 bg-destructive/10",
                    state === "dim" && "border-border opacity-60",
                  )}
                >
                  {state === "good" ? "✓ " : state === "bad" ? "✗ " : ""}
                  {o}
                </button>
              );
            })}
            {p !== null && (
              <p className="text-sm text-muted-foreground">
                <Rich text={q.why} />
              </p>
            )}
          </fieldset>
        );
      })}
    </section>
  );
}
