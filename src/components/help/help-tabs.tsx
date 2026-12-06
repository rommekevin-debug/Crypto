"use client";

import { type ReactNode, useEffect, useState } from "react";
import { AnimatedTabs } from "@/components/ui/animated-tabs";

export type HelpSection = { id: string; label: string; content: ReactNode };

/**
 * Rubriques de l'aide en onglets : une seule à l'écran au lieu d'une page interminable.
 * Le fragment de l'adresse choisit l'onglet (« /aide#lexique ») ; un fragment qui désigne un élément
 * d'une rubrique (« /aide#txid », une définition) ouvre cette rubrique puis fait défiler jusqu'à lui.
 */
export function HelpTabs({ sections }: { sections: HelpSection[] }) {
  const [active, setActive] = useState(sections[0].id);
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      if (sections.some((s) => s.id === id)) {
        setActive(id);
        setTarget(null);
        return;
      }
      const el = document.getElementById(id);
      const owner = el?.closest<HTMLElement>("[data-help-section]")?.dataset.helpSection;
      if (owner) {
        setActive(owner);
        setTarget(id);
      }
    };
    const t = setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", sync);
    };
  }, [sections]);

  useEffect(() => {
    if (!target) return;
    const t = setTimeout(() => document.getElementById(target)?.scrollIntoView({ block: "start" }), 0);
    return () => clearTimeout(t);
  }, [target, active]);

  return (
    <div className="space-y-4">
      <div className="sticky top-14 z-10 -mx-4 bg-background/90 px-4 py-2 backdrop-blur">
        <AnimatedTabs
          label="Rubriques de l'aide"
          value={active}
          onChange={(id) => {
            setActive(id);
            setTarget(null);
            history.replaceState(null, "", `#${id}`);
          }}
          items={sections.map((s) => ({ id: s.id, label: s.label }))}
        />
      </div>
      {sections.map((s) => (
        <section key={s.id} id={s.id} data-help-section={s.id} role="tabpanel" aria-label={s.label} hidden={s.id !== active}>
          {s.content}
        </section>
      ))}
    </div>
  );
}
