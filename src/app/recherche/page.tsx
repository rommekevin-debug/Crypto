import { redirect } from "next/navigation";

/**
 * Ancienne page de recherche : la recherche est sur l'accueil (avec l'illustration des flux).
 * Gardée pour les anciens liens et les applications installées avec l'ancienne adresse de démarrage.
 */
export default function RecherchePage() {
  redirect("/");
}
