/**
 * Illustration décorative de la page d'accueil : une adresse de départ, des flux qui se ramifient
 * jusqu'à une plateforme (point de réquisition). SVG en ligne, aucune ressource externe.
 */
export function FlowIllustration({ className }: { className?: string }) {
  const nodes = [
    { x: 40, y: 110, r: 15, c: "var(--foreground)", label: "Départ" },
    { x: 150, y: 52, r: 10, c: "var(--out)" },
    { x: 150, y: 168, r: 10, c: "var(--out)" },
    { x: 255, y: 30, r: 8, c: "var(--hypothese)" },
    { x: 255, y: 98, r: 8, c: "var(--probable)" },
    { x: 255, y: 190, r: 8, c: "var(--hypothese)" },
    { x: 350, y: 110, r: 17, c: "var(--in)", label: "Plateforme" },
  ];
  const edges: [number, number, string, boolean][] = [
    [0, 1, "var(--out)", false],
    [0, 2, "var(--out)", false],
    [1, 3, "var(--hypothese)", true],
    [1, 4, "var(--probable)", false],
    [2, 5, "var(--hypothese)", true],
    [4, 6, "var(--in)", false],
    [5, 6, "var(--in)", true],
  ];
  return (
    <svg viewBox="0 0 390 220" className={className} role="img" aria-label="Schéma : des fonds suivis d'adresse en adresse jusqu'à une plateforme">
      <defs>
        <radialGradient id="halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--foreground)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--foreground)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="350" cy="110" r="52" fill="url(#halo)" className="node-pulse" />
      <circle cx="40" cy="110" r="40" fill="url(#halo)" />
      {edges.map(([a, b, c, dashed], i) => {
        const A = nodes[a];
        const B = nodes[b];
        const mx = (A.x + B.x) / 2;
        const d = `M${A.x},${A.y} C${mx},${A.y} ${mx},${B.y} ${B.x},${B.y}`;
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={c} strokeOpacity="0.22" strokeWidth="5" strokeLinecap="round" />
            <path d={d} fill="none" stroke={c} strokeWidth="1.75" strokeDasharray={dashed ? "4 8" : "8 4"} className="flow-anim" />
          </g>
        );
      })}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r={n.r + 4} fill="var(--card)" stroke={n.c} strokeOpacity="0.35" />
          <circle cx={n.x} cy={n.y} r={n.r} fill={n.c} fillOpacity="0.16" stroke={n.c} strokeWidth="1.75" />
          {n.label && (
            <text x={n.x} y={n.y + n.r + 18} textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--muted-foreground)">
              {n.label}
            </text>
          )}
        </g>
      ))}
      {/* Pictogrammes : portefeuille au départ, bâtiment à l'arrivée. */}
      <path d="M33 104h14v12H33z M41 110h6" fill="none" stroke="var(--foreground)" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M341 117h18 M343 115v-8 M350 115v-8 M357 115v-8 M340 106l10-6 10 6z" fill="none" stroke="var(--in)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
