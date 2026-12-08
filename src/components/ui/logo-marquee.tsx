import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bandeau de logos qui défile en boucle (sur le modèle du composant « logo-cloud-3 » de 21st.dev,
 * réécrit pour Kryptoflux, sans bibliothèque). La liste est écrite deux fois à la suite : quand la piste
 * a parcouru la moitié de sa longueur, elle revient au début sans que l'œil le voie. La seconde copie est
 * cachée aux lecteurs d'écran. Pause au survol, au focus et pendant un appui du doigt ; immobile, sur
 * plusieurs lignes, si l'appareil limite les animations.
 */
export function LogoMarquee({
  items,
  label,
  reverse = false,
  seconds = 36,
  className,
}: {
  items: { key: string; node: ReactNode }[];
  /** Nom de la liste pour les lecteurs d'écran. */
  label: string;
  /** true : défile vers la droite (sinon vers la gauche). */
  reverse?: boolean;
  /** Durée d'un tour complet, en secondes. */
  seconds?: number;
  className?: string;
}) {
  return (
    <div className={cn("logo-marquee relative overflow-hidden", className)}>
      <div
        className={cn("logo-marquee-track flex w-max", reverse && "logo-marquee-reverse")}
        style={{ animationDuration: `${seconds}s` }}
      >
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0" aria-label={copy ? undefined : label} aria-hidden={copy ? true : undefined}>
            {items.map((it) => (
              <li key={it.key} className="shrink-0 pr-2">
                {it.node}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
