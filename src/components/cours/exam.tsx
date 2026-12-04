"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { COURSE } from "@/lib/help/course";
import { examQuestions, passMark } from "@/lib/help/exam";
import { cn } from "@/lib/utils";
import { Rich } from "./inline";
import { pl } from "@/lib/ui/format";
import { useDone } from "./progress";

/** Évaluation finale : une question par chapitre, corrections à la fin. Rien n'est enregistré. */
export function Exam() {
  const done = useDone();
  const [attempt, setAttempt] = useState(0);
  const questions = useMemo(() => examQuestions(attempt), [attempt]);
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);

  const answered = picked.filter((p) => p !== null).length;
  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const need = passMark(questions.length);

  function submit() {
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function again() {
    const next = attempt + 1;
    setAttempt(next);
    setPicked(examQuestions(next).map(() => null));
    setSubmitted(false);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="space-y-5">
      {!submitted && (
        <div className="rounded-xl border border-border bg-card p-4 text-sm">
          <p>
            <strong>{questions.length} questions</strong>, une par chapitre. Objectif : <strong>{need} bonnes réponses</strong> (80 %). Les corrections
            s&apos;affichent à la fin.
          </p>
          {done.size < COURSE.length && (
            <p className="mt-2 text-muted-foreground">
              Vous avez terminé {done.size} {pl(done.size, "chapitre", "chapitres")} sur {COURSE.length}. Vous pouvez tenter l&apos;évaluation maintenant, ou{" "}
              <Link href="/cours">finir le cours d&apos;abord</Link>.
            </p>
          )}
        </div>
      )}

      {submitted && (
        <div role="status" className={cn("rounded-xl border p-4", score >= need ? "border-in/40 bg-in/10" : "border-probable/40 bg-probable/10")}>
          <p className="display text-[28px] leading-none">
            {score} / {questions.length}
          </p>
          <p className="mt-1.5 text-sm">
            {score >= need
              ? "Objectif atteint. Les éventuelles erreurs sont corrigées ci-dessous."
              : `Il manque ${need - score} ${need - score > 1 ? "bonnes réponses" : "bonne réponse"} pour atteindre l'objectif. Relisez les chapitres indiqués, puis réessayez : les questions changent à chaque tentative.`}
          </p>
          <Button className="mt-3" variant={score >= need ? "outline" : "default"} onClick={again}>
            Nouvelle tentative
          </Button>
        </div>
      )}

      <ol className="space-y-4">
        {questions.map((q, qi) => {
          const p = picked[qi];
          return (
            <li key={`${attempt}-${qi}`}>
              <fieldset className="space-y-2 rounded-xl border border-border bg-card p-4">
                <legend className="sr-only">Question {qi + 1}</legend>
                <p className="eyebrow">
                  {qi + 1}. {q.chapter}
                </p>
                <p className="text-[15px] font-medium">{q.q}</p>
                {q.options.map((o, oi) => {
                  const state = !submitted ? (p === oi ? "picked" : "idle") : oi === q.answer ? "good" : p === oi ? "bad" : "dim";
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={submitted}
                      aria-pressed={p === oi}
                      onClick={() => setPicked(picked.map((x, i) => (i === qi ? oi : x)))}
                      className={cn(
                        "block w-full rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                        state === "idle" && "border-border hover:bg-muted",
                        state === "picked" && "border-foreground bg-muted font-medium",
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
                {submitted && p !== q.answer && (
                  <p className="text-sm text-muted-foreground">
                    <Rich text={q.why} />{" "}
                    <Link href={`/cours/${q.slug}`} className="whitespace-nowrap">
                      Revoir le chapitre →
                    </Link>
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {!submitted && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
          <span className="flex-1 text-sm text-muted-foreground">
            {answered} / {questions.length} {pl(answered, "répondue", "répondues")}
          </span>
          <Button onClick={submit} disabled={answered < questions.length}>
            Valider mes réponses
          </Button>
        </div>
      )}
    </div>
  );
}
