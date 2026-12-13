import type { SVGProps } from "react";

/** Icônes dessinées pour le projet (traits simples, couleur du texte). Aucune bibliothèque externe. */
type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const IconSearch = (p: P) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </svg>
);
export const IconFolder = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  </svg>
);
export const IconGraph = (p: P) => (
  <svg {...base(p)}>
    <circle cx="5.5" cy="12" r="2.5" />
    <circle cx="18.5" cy="5.5" r="2.5" />
    <circle cx="18.5" cy="18.5" r="2.5" />
    <path d="m7.8 10.9 8.4-4.2M7.8 13.1l8.4 4.2" />
  </svg>
);
export const IconHelp = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.7" />
    <path d="M12 17h.01" />
  </svg>
);
export const IconBook = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H5.5A1.5 1.5 0 0 1 4 18z" />
    <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5.5A1.5 1.5 0 0 0 20 18z" />
  </svg>
);
export const IconHome = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z" />
  </svg>
);
export const IconEye = (p: P) => (
  <svg {...base(p)}>
    <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);
export const IconArrowIn = (p: P) => (
  <svg {...base(p)}>
    <path d="M17 7 7 17M7 9v8h8" />
  </svg>
);
export const IconArrowOut = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);
export const IconDownload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19.5h14" />
  </svg>
);
export const IconDoc = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 3.5h7l4 4v13H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5Z" />
    <path d="M14 3.5v4h4M9 12h6M9 15.5h6M9 8.5h2.5" />
  </svg>
);
export const IconTransfer = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" />
  </svg>
);
export const IconScale = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4v16M8 20h8M5 7.5h14M12 4.5 5 7.5M12 4.5l7 3" />
    <path d="M5 7.5 2.5 13a2.5 2.5 0 0 0 5 0zM19 7.5 16.5 13a2.5 2.5 0 0 0 5 0z" />
  </svg>
);
export const IconQr = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
    <path d="M7 7h.01M17 7h.01M7 17h.01M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM20 14v1M14 19v1" />
  </svg>
);
export const IconShield = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);
export const IconExternal = (p: P) => (
  <svg {...base(p)}>
    <path d="M14 5h5v5M19 5l-8 8M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V8.5A1.5 1.5 0 0 1 6.5 7H10" />
  </svg>
);
export const IconPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

/** Marque Kryptoflux : un K formé d'un jambage et de deux branches reliant trois nœuds (le bleu = point de départ du flux). */
/**
 * Logo de l'application (le même que l'icône installée sur le téléphone) : un K en schéma de flux,
 * nœud de départ blanc, nœud d'arrivée bleu, sur fond graphite. Couleurs fixes, identiques partout.
 */
export const LOGO = { bg: "#0b0d12", ink: "#f7f8fa", branch: "#d3d5d7", blue: "#2459e8" } as const;
export const Logo = (p: P) => (
  <svg width={28} height={28} viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <rect width="32" height="32" rx="7" fill={LOGO.bg} />
    <rect x="0.5" y="0.5" width="31" height="31" rx="6.5" fill="none" stroke="#ffffff" strokeOpacity="0.1" />
    <path
      d="M11.19 17.06 20.78 9.97M14.53 14.38 20.78 21.97"
      stroke={LOGO.branch}
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path d="M11.19 9.19v13.56" stroke={LOGO.ink} strokeWidth="2" strokeLinecap="round" />
    <circle cx="14.53" cy="14.38" r="1.47" fill={LOGO.ink} />
    <circle cx="20.78" cy="9.97" r="2.03" fill={LOGO.blue} />
    <circle cx="20.78" cy="21.97" r="2.03" fill={LOGO.ink} />
  </svg>
);
export const IconWallet = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7.5a2 2 0 0 1 2-2h11.5v3" />
    <path d="M4 7.5v9.5a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9.5a1 1 0 0 0-1-1H6a2 2 0 0 1-2-1z" />
    <circle cx="16.5" cy="14" r="1" />
  </svg>
);
export const IconTag = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z" />
    <circle cx="8" cy="8" r="1.4" />
  </svg>
);
export const IconList = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 6.5h11M9 12h11M9 17.5h11" />
    <circle cx="4.75" cy="6.5" r="0.9" />
    <circle cx="4.75" cy="12" r="0.9" />
    <circle cx="4.75" cy="17.5" r="0.9" />
  </svg>
);
export const IconGlobe = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z" />
  </svg>
);
export const IconCopy = (p: P) => (
  <svg {...base(p)}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
    <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
  </svg>
);
export const IconFilter = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 5.5h16l-6.2 7.3v5.2l-3.6 1.8v-7z" />
  </svg>
);
export const IconTarget = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="12" cy="12" r="0.8" fill="currentColor" />
  </svg>
);
export const IconUndo = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 14 4.5 9.5 9 5" />
    <path d="M4.5 9.5h9.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
export const IconTrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 7h15" />
    <path d="M9.5 7V4.75h5V7" />
    <path d="M6.5 7l.9 12.25h9.2L17.5 7" />
    <path d="M10 10.5v5.5M14 10.5v5.5" />
  </svg>
);
export const IconClock = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
export const IconOffline = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 9.2a13 13 0 0 1 5-2.9M21 9.2a13 13 0 0 0-8.5-3.2M6.3 12.6a8 8 0 0 1 3.4-1.9M17.7 12.6a8 8 0 0 0-2.2-1.4M9.7 16a3.6 3.6 0 0 1 4.6 0" />
    <path d="M12 19.5h.01M3.5 3.5l17 17" />
  </svg>
);
export const IconRoute = (p: P) => (
  <svg {...base(p)}>
    <circle cx="6" cy="18" r="2.2" />
    <circle cx="18" cy="6" r="2.2" />
    <path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" />
  </svg>
);
export const IconSettings = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2.2" />
    <circle cx="9" cy="17" r="2.2" />
  </svg>
);
export const IconCamera = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 8.5a2 2 0 0 1 2-2h2.2l1.5-2h5.6l1.5 2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    <circle cx="12" cy="13" r="3.6" />
  </svg>
);
export const IconImage = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <circle cx="9" cy="9.5" r="1.6" />
    <path d="m4 17.5 5-5 3.5 3.5 2.5-2.5 5 4.5" />
  </svg>
);
