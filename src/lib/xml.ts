/** Échappe un texte avant de l'insérer dans du XML (image SVG, document .odt). */
export const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
