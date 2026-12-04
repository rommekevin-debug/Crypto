"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/export/deliver";
import { certificateInput, certificatePdf, examQuestions, passMark } from "@/lib/help/certificate";
import { COURSE } from "@/lib/help/course";
import { cn } from "@/lib/utils";
import { useDone } from "./progress";

/** Résultat de l'évaluation, gardé dans ce navigateur seulement (pour réimprimer l'attestation). */
const KEY = "kryptoflux-attestation";
interface Passed {
  score: number;
  total: number;
  date: string;
}

function readPassed(): Passed | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Passed | null;
    return v && typeof v.score === "number" && typeof v.total === "number" && /^\d{4}-\d{2}-\d{2}$/.test(v.date) ? v : null;
  } catch {
    return null;
  }
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function Exam() {
  const done = useDone();
  const [attempt, setAttempt] = useState(0);
  const questions = useMemo(() => examQuestions(attempt), [attempt]);
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const [passed, setPassed] = useState<Passed | null>(null);
  const [retake, setRetake] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setPassed(readPassed()), 0);
    return () => clearTimeout(t);
  }, []);

  const answered = picked.filter((p) => p !== null).length;
  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const need = passMark(questions.length);

  function submit() {
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (score >= need) {
      const r = { score, total: questions.length, date: today() };
      setPassed(r);
      try {
        localStorage.setItem(KEY, JSON.stringify(r));
      } catch {
        // stockage indisponible : l'attestation reste imprimable maintenant
      }
    }
  }

  function again() {
    const next = attempt + 1;
    setAttempt(next);
    setPicked(examQuestions(next).map(() => null));
    setSubmitted(false);
    setRetake(true);
    window.scrollTo({ top: 0 });
  }

  if (passed && !retake && !submitted) {
    return (
      <div className="space-y-4">
        <Certificate passed={passed} />
        <button type="button" onClick={again} className="text-sm text-muted-foreground underline underline-offset-4">
          Repasser l&apos;évaluation
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!submitted && (
        <div className="rounded-xl border border-border bg-card p-4 text-sm">
          <p>
            <strong>{questions.length} questions</strong>, une par chapitre. Il faut <strong>{need} bonnes réponses</strong> (80 %) pour obtenir l&apos;attestation. Les corrections
            s&apos;affichent à la fin.
          </p>
          {done.size < COURSE.length && (
            <p className="mt-2 text-muted-foreground">
              Vous avez terminé {done.size} chapitre(s) sur {COURSE.length}. Vous pouvez tenter l&apos;évaluation maintenant, ou{" "}
              <Link href="/cours">finir le cours d&apos;abord</Link>.
            </p>
          )}
        </div>
      )}

      {submitted && (
        <div
          role="status"
          className={cn("rounded-xl border p-4", score >= need ? "border-in/40 bg-in/10" : "border-probable/40 bg-probable/10")}
        >
          <p className="display text-[28px] leading-none">
            {score} / {questions.length}
          </p>
          <p className="mt-1.5 text-sm">
            {score >= need
              ? "Évaluation réussie. Votre attestation est prête ci-dessous."
              : `Il manque ${need - score} bonne(s) réponse(s). Relisez les chapitres indiqués, puis réessayez : les questions changent à chaque tentative.`}
          </p>
          {score < need && (
            <Button className="mt-3" onClick={again}>
              Nouvelle tentative
            </Button>
          )}
        </div>
      )}

      {submitted && score >= need && passed && <Certificate passed={passed} />}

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
                    {q.why}{" "}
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
            {answered} / {questions.length} répondue(s)
          </span>
          <Button onClick={submit} disabled={answered < questions.length}>
            Valider mes réponses
          </Button>
        </div>
      )}
    </div>
  );
}

/** Formulaire de l'attestation : rien n'est envoyé, le PDF est fabriqué dans le téléphone. */
function Certificate({ passed }: { passed: Passed }) {
  const [nom, setNom] = useState("");
  const [grade, setGrade] = useState("");
  const [unite, setUnite] = useState("");
  const [error, setError] = useState<string | null>(null);

  function make() {
    const r = certificateInput.safeParse({ nom, grade, unite, ...passed });
    if (!r.success) {
      setError(r.error.issues[0]?.message ?? "Saisie invalide");
      return;
    }
    setError(null);
    const bytes = certificatePdf(r.data);
    const slug = r.data.nom
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
    download({ filename: `attestation-kryptoflux-${slug || "cours"}.pdf`, content: new Uint8Array(bytes), mime: "application/pdf" });
  }

  return (
    <section aria-labelledby="attestation" className="space-y-3 rounded-xl border border-in/40 bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="attestation" className="text-lg font-semibold">
          Votre attestation
        </h2>
        <span className="text-sm text-muted-foreground">
          {passed.score}/{passed.total} · {new Date(`${passed.date}T12:00:00`).toLocaleDateString("fr-FR")}
        </span>
      </div>
      <p className="text-sm text-muted-foreground">Le nom saisi sert seulement à fabriquer le PDF dans cet appareil : il n&apos;est ni envoyé ni enregistré.</p>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Nom et prénom</span>
        <Input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={80} autoComplete="name" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Grade (facultatif)</span>
          <Input value={grade} onChange={(e) => setGrade(e.target.value)} maxLength={60} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Unité (facultatif)</span>
          <Input value={unite} onChange={(e) => setUnite(e.target.value)} maxLength={120} />
        </label>
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button onClick={make}>Télécharger l&apos;attestation (PDF)</Button>
      <p className="text-xs text-muted-foreground">Attestation d&apos;auto-formation : ce n&apos;est ni un diplôme ni une habilitation officielle.</p>
    </section>
  );
}
