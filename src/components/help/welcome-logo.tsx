/**
 * Logo K animé du message de bienvenue. Le K est un schéma de flux : un tronc (l'adresse de départ)
 * qui se divise vers deux adresses. Le logo se dessine, puis en boucle : le tronc s'illumine, des fonds
 * partent l'un après l'autre sur les deux branches et chaque adresse « reçoit » avec une onde. SVG en ligne ; immobile si l'appareil
 * demande moins d'animations.
 */

const LOOP = 2.5;
const BEGIN = 1.4;
/** Les deux branches du K, depuis leur départ sur le tronc. */
const UP = "M10.5 17 L21.5 8.5";
const DOWN = "M10.5 17 L14.2 14 L21.5 23";
/**
 * Déroulé d'un cycle (fractions de LOOP) : le tronc s'allume, puis les fonds partent l'un après l'autre,
 * d'abord sur la branche haute, puis sur la branche basse.
 */
const LIT = "0;0.1;0.26;0.42;1"; // tronc : allumage, maintien, extinction
const HIGH = { go: 0.22, arrive: 0.56 };
const LOW = { go: 0.42, arrive: 0.8 };
type Leg = { go: number; arrive: number };

const loop = { dur: `${LOOP}s`, begin: `${BEGIN}s`, repeatCount: "indefinite" } as const;

function StemGlow() {
  return (
    <g opacity="0">
      <animate attributeName="opacity" values="0;1;1;0;0" keyTimes={LIT} {...loop} />
      <path d="M10 7.5v17" stroke="#f6b73c" strokeWidth="5" strokeLinecap="round" opacity="0.45" filter="url(#wl-glow)" />
      <path d="M10 7.5v17" stroke="#f6b73c" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M10 7.5v17" stroke="#fff6dc" strokeWidth="0.8" strokeLinecap="round" opacity="0.9" />
    </g>
  );
}

function Coin({ path, leg: { go, arrive } }: { path: string; leg: Leg }) {
  return (
    <g opacity="0">
      <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes={`0;${go - 0.02};${go + 0.03};${arrive - 0.02};${arrive + 0.06};1`} {...loop} />
      <animateMotion path={path} keyPoints="0;0;1;1" keyTimes={`0;${go};${arrive};1`} calcMode="linear" {...loop} />
      <circle r="3" fill="#f6b73c" opacity="0.35" filter="url(#wl-glow)" />
      <circle r="1.5" fill="#f6b73c" />
      <circle r="0.6" fill="#fff6dc" />
    </g>
  );
}

function Ripple({ cx, cy, arrive }: { cx: number; cy: number; arrive: number }) {
  return (
    <circle cx={cx} cy={cy} r="2.6" fill="none" stroke="#f6b73c" strokeWidth="0.8" opacity="0">
      <animate attributeName="r" values="2.6;2.6;7" keyTimes={`0;${arrive - 0.02};1`} {...loop} />
      <animate attributeName="opacity" values="0;0;0.9;0" keyTimes={`0;${arrive - 0.03};${arrive};1`} {...loop} />
    </circle>
  );
}

export function WelcomeLogo() {
  return (
    <div className="relative flex h-32 items-center justify-center overflow-hidden">
      <div className="wl-halo absolute size-40 rounded-full" aria-hidden />
      <svg viewBox="0 0 32 32" className="wl relative size-[88px] text-foreground drop-shadow-xl" role="img" aria-label="Logo Kryptoflux">
        <defs>
          <filter id="wl-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="0.8" />
          </filter>
          <clipPath id="wl-clip">
            <rect width="32" height="32" rx="4" />
          </clipPath>
        </defs>
        <rect className="wl-box" width="32" height="32" rx="4" fill="currentColor" />
        <g clipPath="url(#wl-clip)">
          <path className="wl-stem" d="M10 7.5v17" pathLength={1} stroke="var(--chrome)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path className="wl-branch" d="M10.5 17 21.5 8.5" pathLength={1} stroke="var(--chrome)" strokeWidth="2" strokeLinecap="round" opacity="0.85" fill="none" />
          <path className="wl-branch wl-b2" d="M14.2 14 21.5 23" pathLength={1} stroke="var(--chrome)" strokeWidth="2" strokeLinecap="round" opacity="0.85" fill="none" />
          <g className="wl-flow">
            <StemGlow />
            <Coin path={UP} leg={HIGH} />
            <Coin path={DOWN} leg={LOW} />
            <Ripple cx={22} cy={8.5} arrive={HIGH.arrive} />
            <Ripple cx={22} cy={23.5} arrive={LOW.arrive} />
          </g>
          <circle className="wl-node" cx="22" cy="8.5" r="2.6" fill="var(--chrome)" />
          <circle className="wl-node wl-n2" cx="22" cy="23.5" r="2.6" fill="var(--chrome)" />
          <rect className="wl-shine" x="-12" y="-4" width="8" height="40" fill="var(--chrome)" opacity="0.18" transform="rotate(20 16 16)" />
        </g>
      </svg>
    </div>
  );
}
