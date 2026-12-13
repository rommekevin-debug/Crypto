import { LOGO } from "@/components/ui/icons";

/**
 * Logo K animé du message de bienvenue. Le K est un schéma de flux : un tronc (l'adresse de départ)
 * qui se divise vers deux adresses. Le logo se dessine, puis en boucle : le tronc s'illumine, des fonds
 * partent l'un après l'autre sur les deux branches et chaque adresse « reçoit » avec une onde. SVG en ligne ; immobile si l'appareil
 * demande moins d'animations.
 */

const LOOP = 2.5;
const BEGIN = 1.4;
/** Les deux branches du K, depuis leur départ sur le tronc. */
const UP = "M11.19 17.06 L20.78 9.97";
const DOWN = "M11.19 17.06 L14.53 14.38 L20.78 21.97";
/**
 * Déroulé d'un cycle (fractions de LOOP) : le tronc s'allume, puis les fonds partent l'un après l'autre,
 * d'abord sur la branche haute, puis sur la branche basse.
 */
const LIT = "0;0.1;0.26;0.42;1"; // tronc : allumage, maintien, extinction
const HIGH = { go: 0.22, arrive: 0.56 };
const LOW = { go: 0.42, arrive: 0.8 };
type Leg = { go: number; arrive: number };

/** Bleu du logo de l'application, et son reflet clair. */
const BLUE = LOGO.blue;
const SPARK = "#dbe5ff";

const loop = { dur: `${LOOP}s`, begin: `${BEGIN}s`, repeatCount: "indefinite" } as const;

function StemGlow() {
  return (
    <g opacity="0">
      <animate attributeName="opacity" values="0;1;1;0;0" keyTimes={LIT} {...loop} />
      <path
        d="M11.19 9.19v13.56"
        stroke={BLUE}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.45"
        filter="url(#wl-glow)"
      />
      <path d="M11.19 9.19v13.56" stroke={BLUE} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M11.19 9.19v13.56" stroke={SPARK} strokeWidth="0.8" strokeLinecap="round" opacity="0.9" />
    </g>
  );
}

function Coin({ path, leg: { go, arrive } }: { path: string; leg: Leg }) {
  return (
    <g opacity="0">
      <animate
        attributeName="opacity"
        values="0;0;1;1;0;0"
        keyTimes={`0;${go - 0.02};${go + 0.03};${arrive - 0.02};${arrive + 0.06};1`}
        {...loop}
      />
      <animateMotion path={path} keyPoints="0;0;1;1" keyTimes={`0;${go};${arrive};1`} calcMode="linear" {...loop} />
      <circle r="3" fill={BLUE} opacity="0.35" filter="url(#wl-glow)" />
      <circle r="1.5" fill={BLUE} />
      <circle r="0.6" fill={SPARK} />
    </g>
  );
}

function Ripple({ cx, cy, arrive }: { cx: number; cy: number; arrive: number }) {
  return (
    <circle cx={cx} cy={cy} r="2.03" fill="none" stroke={BLUE} strokeWidth="0.8" opacity="0">
      <animate attributeName="r" values="2.03;2.03;7" keyTimes={`0;${arrive - 0.02};1`} {...loop} />
      <animate attributeName="opacity" values="0;0;0.9;0" keyTimes={`0;${arrive - 0.03};${arrive};1`} {...loop} />
    </circle>
  );
}

export function WelcomeLogo() {
  return (
    <div className="relative flex h-32 items-center justify-center overflow-hidden">
      <div className="wl-halo absolute size-40 rounded-full" aria-hidden />
      <svg
        viewBox="0 0 32 32"
        className="wl relative size-[88px] drop-shadow-xl"
        role="img"
        aria-label="Logo Kryptoflux"
      >
        <defs>
          <filter id="wl-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="0.8" />
          </filter>
          <clipPath id="wl-clip">
            <rect width="32" height="32" rx="7" />
          </clipPath>
        </defs>
        <rect className="wl-box" width="32" height="32" rx="7" fill={LOGO.bg} />
        <g clipPath="url(#wl-clip)">
          <path
            className="wl-stem"
            d="M11.19 9.19v13.56"
            pathLength={1}
            stroke={LOGO.ink}
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            className="wl-branch"
            d="M11.19 17.06 20.78 9.97"
            pathLength={1}
            stroke={LOGO.branch}
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            className="wl-branch wl-b2"
            d="M14.53 14.38 20.78 21.97"
            pathLength={1}
            stroke={LOGO.branch}
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
          <g className="wl-flow">
            <StemGlow />
            <Coin path={UP} leg={HIGH} />
            <Coin path={DOWN} leg={LOW} />
            <Ripple cx={20.78} cy={9.97} arrive={HIGH.arrive} />
            <Ripple cx={20.78} cy={21.97} arrive={LOW.arrive} />
          </g>
          <circle className="wl-node" cx="14.53" cy="14.38" r="1.47" fill={LOGO.ink} />
          <circle className="wl-node" cx="20.78" cy="9.97" r="2.03" fill={LOGO.blue} />
          <circle className="wl-node wl-n2" cx="20.78" cy="21.97" r="2.03" fill={LOGO.ink} />
          <rect
            className="wl-shine"
            x="-12"
            y="-4"
            width="8"
            height="40"
            fill="#ffffff"
            opacity="0.1"
            transform="rotate(20 16 16)"
          />
        </g>
      </svg>
    </div>
  );
}
