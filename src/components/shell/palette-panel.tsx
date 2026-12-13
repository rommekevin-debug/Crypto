"use client";

import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { classify, splitItems } from "@/app/recherche/search-form";
import { useProjects } from "@/components/dossiers/use-projects";
import {
  IconBook,
  IconClock,
  IconDoc,
  IconEye,
  IconFolder,
  IconGraph,
  IconHelp,
  IconHome,
  IconSearch,
  IconSettings,
  IconShield,
  IconTag,
  IconTransfer,
  IconWallet,
} from "@/components/ui/icons";
import type { ToneIcon } from "@/components/ui/tone-logo";
import { COURSE } from "@/lib/help/course";
import { GLOSSARY } from "@/lib/help/glossary";
import { setActive } from "@/lib/local/store";
import { ago, lastSheet } from "@/lib/local/recent";
import { short } from "@/lib/ui/format";
import { cn } from "@/lib/utils";

type Entry = {
  id: string;
  group: string;
  title: string;
  sub?: string;
  /** Mots supplémentaires pris en compte dans la recherche. */
  words?: string;
  icon: ToneIcon;
  tone?: string;
  href?: string;
  run?: () => void | Promise<void>;
};

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const PAGES: Omit<Entry, "group">[] = [
  { id: "p-accueil", title: "Accueil", sub: "Recherche et tableau de bord", icon: IconHome, href: "/" },
  {
    id: "p-dossiers",
    title: "Dossiers",
    sub: "Dossier ouvert, mes dossiers, créer, importer, exporter",
    words: "procedure export import",
    icon: IconFolder,
    href: "/dossiers",
  },
  {
    id: "p-graphe",
    title: "Graphe",
    sub: "Le parcours de l'argent",
    words: "schema frise chronologique flux",
    icon: IconGraph,
    href: "/graphe",
  },
  {
    id: "p-surv",
    title: "Surveillance",
    sub: "Adresses surveillées et mouvements",
    words: "alerte",
    icon: IconEye,
    href: "/surveillance",
  },
  {
    id: "p-proc",
    title: "Procédure",
    sub: "Trames de PV pré-remplies ou vierges",
    words: "pv proces verbal saisie",
    icon: IconDoc,
    href: "/procedure",
  },
  {
    id: "p-req",
    title: "Réquisition",
    sub: "Réquisition pré-remplie à une plateforme",
    words: "requisition plateforme binance",
    icon: IconShield,
    href: "/requisition",
  },
  {
    id: "p-cours",
    title: "Cours",
    sub: "Partir de zéro, chapitre par chapitre",
    words: "formation apprendre",
    icon: IconBook,
    href: "/cours",
  },
  {
    id: "p-eval",
    title: "Évaluation finale",
    sub: "Une question par chapitre",
    words: "examen quiz test",
    icon: IconBook,
    href: "/cours/evaluation",
  },
  {
    id: "p-aide",
    title: "Aide",
    sub: "Tutoriel, exemples, questions fréquentes",
    words: "faq",
    icon: IconHelp,
    href: "/aide",
  },
  { id: "p-tuto", title: "Tutoriel pas à pas", sub: "Aide", icon: IconHelp, href: "/aide#tutoriel" },
  {
    id: "p-ex",
    title: "Adresses pour s'exercer",
    sub: "Aide",
    words: "exemples exercice",
    icon: IconHelp,
    href: "/aide#exemples",
  },
  {
    id: "p-param",
    title: "Paramètres",
    sub: "Données de cet appareil",
    words: "reglages effacer stockage",
    icon: IconSettings,
    href: "/parametres",
  },
  {
    id: "p-lex",
    title: "Lexique complet",
    sub: "Aide",
    words: "glossaire definitions",
    icon: IconTag,
    href: "/aide#lexique",
  },
];

/** Score simple : tous les mots doivent figurer ; le titre qui commence par la saisie passe devant. */
function score(e: Entry, q: string, tokens: string[]): number {
  const title = fold(e.title);
  const hay = `${title} ${fold(e.sub ?? "")} ${fold(e.words ?? "")}`;
  if (!tokens.every((t) => hay.includes(t))) return 0;
  if (title.startsWith(q)) return 3;
  if (tokens.every((t) => title.includes(t))) return 2;
  return 1;
}

/**
 * Palette de recherche : une adresse ou un txid collé ouvre sa fiche ; sinon on cherche dans les rubriques,
 * les dossiers de cet appareil, les chapitres du cours et le lexique. Tout se passe dans le navigateur :
 * la saisie n'est jamais envoyée au serveur (les fiches s'ouvrent par le fragment « # » de l'adresse).
 */
export default function PalettePanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { projects } = useProjects();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const uid = useId();
  const [recent] = useState(lastSheet);

  useEffect(() => {
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const results = useMemo(() => {
    const raw = q.trim();
    const out: Entry[] = [];
    // 1. Adresse ou txid collé : on propose d'ouvrir la fiche.
    const tokens = splitItems(raw);
    if (tokens.length === 1 && raw.length >= 20) {
      const c = classify(tokens[0]);
      if (c.kind !== "erreur")
        out.push({
          id: "consulter",
          group: "Consulter",
          title:
            c.kind === "transaction"
              ? `Ouvrir la transaction ${short(c.text, 8)}`
              : `Ouvrir la fiche de ${short(c.text, 8)}`,
          sub: c.label,
          icon: c.kind === "transaction" ? IconTransfer : IconWallet,
          tone: c.kind === "monero" ? "var(--hypothese)" : "var(--etabli)",
          href: c.href,
        });
    }
    const dossiers: Entry[] = projects.map((p) => ({
      id: `d-${p.id}`,
      group: "Dossiers",
      title: p.title || p.procedureNumber || "Dossier sans titre",
      sub: [p.procedureNumber, `${p.addresses.length} adresse${p.addresses.length > 1 ? "s" : ""}`]
        .filter(Boolean)
        .join(" · "),
      words: p.procedureNumber,
      icon: IconFolder,
      tone: "var(--in)",
      run: async () => {
        await setActive(p.id);
        router.push("/dossiers");
      },
    }));
    if (!raw) {
      if (recent)
        out.push({
          id: "recent",
          group: "Reprendre",
          title: `${recent.kind === "adresse" ? "Fiche" : "Transaction"} ${short(recent.id, 8)}`,
          sub: `Dernière ouverte, ${ago(recent.at)}`,
          icon: IconClock,
          href: `/${recent.kind}#${recent.ref}`,
        });
      out.push(...PAGES.slice(0, 9).map((p) => ({ ...p, group: "Rubriques" })));
      out.push(...dossiers.slice(0, 4));
      return out;
    }
    if (out.length) return out;
    const fq = fold(raw);
    const words = fq.split(/\s+/).filter(Boolean);
    const groups: [Entry[], number][] = [
      [PAGES.map((p) => ({ ...p, group: "Rubriques" })), 6],
      [dossiers, 5],
      [
        COURSE.map((c, i) => ({
          id: `c-${c.slug}`,
          group: "Cours",
          title: c.title,
          sub: `Chapitre ${i + 1} · ${c.summary}`,
          icon: IconBook,
          tone: "var(--hypothese)",
          href: `/cours/${c.slug}`,
        })),
        6,
      ],
      [
        GLOSSARY.map((g) => ({
          id: `g-${g.id}`,
          group: "Lexique",
          title: g.term,
          sub: g.short,
          icon: IconTag,
          tone: "var(--probable)",
          href: `/aide#${g.id}`,
        })),
        8,
      ],
    ];
    for (const [entries, max] of groups) {
      const ranked = entries
        .map((e) => [e, score(e, fq, words)] as const)
        .filter(([, s]) => s > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, max)
        .map(([e]) => e);
      out.push(...ranked);
    }
    return out;
  }, [q, projects, recent, router]);

  const current = Math.min(sel, Math.max(0, results.length - 1));

  useEffect(() => {
    list.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const choose = (e: Entry) => {
    onClose();
    if (e.run) return void e.run();
    if (!e.href) return;
    // Fiches et ancres : chargement complet, la page relit la référence après « # ».
    if (e.href.includes("#")) window.location.assign(e.href);
    else router.push(e.href);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((current + 1) % Math.max(1, results.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((current - 1 + results.length) % Math.max(1, results.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[current]) choose(results[current]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup = "";
  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[max(12px,8vh)] sm:px-4"
      role="presentation"
    >
      <div className="backdrop-in absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rechercher dans Kryptoflux"
        className="palette-in relative flex max-h-[min(560px,80dvh)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-12px_rgb(0_0_0/0.45)]"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <IconSearch width={20} height={20} className="shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={onKey}
            role="combobox"
            aria-expanded="true"
            aria-controls={`${uid}-liste`}
            aria-activedescendant={results[current] ? `${uid}-${results[current].id}` : undefined}
            aria-autocomplete="list"
            placeholder="Adresse, txid, rubrique, chapitre, mot du lexique…"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            style={{ outline: "none", boxShadow: "none" }}
            className="min-h-14 w-full min-w-0 bg-transparent text-[15px] placeholder:text-muted-foreground/75"
          />
          <button
            type="button"
            onClick={onClose}
            className="mono shrink-0 rounded-md border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
          >
            Échap
          </button>
        </div>

        <ul
          ref={list}
          id={`${uid}-liste`}
          role="listbox"
          aria-label="Résultats"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
        >
          {results.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground" role="presentation">
              Aucun résultat pour « {q.trim()} ».
              <br />
              <span className="text-xs">Une adresse ou un txid se colle en entier.</span>
            </li>
          )}
          {results.map((e, i) => {
            const Icon = e.icon;
            const head = e.group !== lastGroup;
            lastGroup = e.group;
            const on = i === current;
            return (
              <li key={e.id} role="presentation">
                {head && <p className="eyebrow px-3 pt-3 pb-1.5 first:pt-1">{e.group}</p>}
                <div
                  id={`${uid}-${e.id}`}
                  role="option"
                  aria-selected={on}
                  data-index={i}
                  onMouseMove={() => !on && setSel(i)}
                  onClick={() => choose(e)}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-100",
                    on ? "bg-primary-soft" : "hover:bg-muted",
                  )}
                >
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      color: e.tone ?? "var(--foreground)",
                      borderColor: `color-mix(in srgb, ${e.tone ?? "var(--foreground)"} 30%, var(--border))`,
                    }}
                    aria-hidden
                  >
                    <Icon width={16} height={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{e.title}</span>
                    {e.sub && <span className="block truncate text-xs text-muted-foreground">{e.sub}</span>}
                  </span>
                  {on && (
                    <span className="mono hidden shrink-0 text-[11px] text-primary sm:inline" aria-hidden>
                      Entrée ↵
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="hidden border-t border-border px-4 py-2 text-[11px] text-muted-foreground sm:block">
          ↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer · la saisie reste dans cet appareil
        </p>
      </div>
    </div>
  );
}
