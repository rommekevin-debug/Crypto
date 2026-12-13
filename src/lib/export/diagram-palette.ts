/**
 * Couleurs d'impression (encre sur papier blanc) pour dessiner les schémas du cours dans le PDF : une image
 * isolée ne connaît pas les variables CSS, et l'écran est en thème sombre. Chaque variable remplacée doit
 * exister dans `:root` de `globals.css` (un test le vérifie).
 */
export const LIGHT_PALETTE: Record<string, string> = {
  "--foreground": "#111111",
  "--muted-foreground": "#4e4c46",
  "--border": "#d0cdc2",
  "--card": "#ffffff",
  "--muted": "#eeede7",
  "--in": "#1e6b45",
  "--out": "#8d3a2a",
  "--probable": "#8a6412",
  "--hypothese": "#5b4a8b",
  "--destructive": "#9b1c1c",
};

export const SANS = "Helvetica, Arial, sans-serif";
export const MONO_FONTS = "Menlo, Consolas, 'Liberation Mono', monospace";

/**
 * Rend un SVG autonome : variables CSS remplacées par leur valeur, police explicite, dimensions fixées.
 * Renvoie null si une variable inconnue subsiste (le schéma serait mal coloré).
 */
export function standaloneSvg(markup: string, scale: number): { svg: string; width: number; height: number } | null {
  const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(markup);
  if (!markup.startsWith("<svg") || !vb) return null;
  const width = Math.round(Number(vb[1]) * scale);
  const height = Math.round(Number(vb[2]) * scale);
  let svg = markup
    .replace(/var\(--font-mono\)/g, MONO_FONTS)
    .replace(/var\((--[a-z0-9-]+)\)/g, (m, name: string) => LIGHT_PALETTE[name] ?? m);
  if (svg.includes("var(--")) return null;
  const ns = svg.includes('xmlns="http://www.w3.org/2000/svg"') ? "" : ' xmlns="http://www.w3.org/2000/svg"';
  svg = svg.replace(/^<svg/, `<svg${ns} width="${width}" height="${height}" font-family="${SANS}"`);
  return { svg, width, height };
}
