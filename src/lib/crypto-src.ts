/**
 * Adresse d'une icône de réseau ou de jeton (fichiers de public/crypto).
 * La version locale (fichier HTML unique) remplace ce module pour embarquer les icônes dans le fichier.
 */
export const cryptoSrc = (name: string) => `/crypto/${name}.svg`;
