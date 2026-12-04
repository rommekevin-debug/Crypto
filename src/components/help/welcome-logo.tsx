/**
 * Logo K animé du message de bienvenue. Le K est un schéma de flux : un tronc (l'adresse de départ)
 * qui se divise vers deux adresses. Le logo se dessine, puis des fonds circulent en boucle du tronc
 * vers chaque adresse, qui « reçoit » avec une onde. SVG en ligne ; immobile si l'appareil
 * demande moins d'animations.
 */

const UP = "M10 24.5 V17 L21.5 8.5"; // tronc puis branche haute
const DOWN = "M10 24.5 V17 L14.2 14 L21.5 23"; // tronc, début de la branche haute, puis branche basse
const LOOP = 3.2;

function Coin({ path, begin }: { path: string; begin: number }) {
  return (
    <g opacity="0">
      <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.08;0.62;0.7;1" dur={`${LOOP}s`} begin={`${begin}s`} repeatCount="indefinite" />
      <animateMotion path={path} dur={`${LOOP}s`} begin={`${begin}s`} repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.66;1" calcMode="linear" />
      <circle r="3" fill="#f6b73c" opacity="0.35" filter="url(#wl-glow)" />
      <circle r="1.5" fill="#f6b73c" />
      <circle r="0.6" fill="#fff6dc" />
    </g>
  );
}

function Ripple({ cx, cy, begin }: { cx: number; cy: number; begin: number }) {
  return (
    <circle cx={cx} cy={cy} r="2.6" fill="none" stroke="#f6b73c" strokeWidth="0.8" opacity="0">
      <animate attributeName="r" values="2.6;2.6;7" keyTimes="0;0.64;1" dur={`${LOOP}s`} begin={`${begin}s`} repeatCount="indefinite" />
      <animate attributeName="opacity" values="0;0;0.9;0" keyTimes="0;0.63;0.66;1" dur={`${LOOP}s`} begin={`${begin}s`} repeatCount="indefinite" />
    </circle>
  );
}

export function WelcomeLogo() {
  return (
    <div className="relative flex h-28 items-center justify-center overflow-hidden">
      <div className="wl-halo absolute size-36 rounded-full" aria-hidden />
      <svg viewBox="0 0 32 32" className="wl relative size-[72px] text-foreground drop-shadow-xl" role="img" aria-label="Logo Kryptoflux">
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
            <Coin path={UP} begin={1.4} />
            <Coin path={DOWN} begin={1.4 + LOOP / 2} />
            <Ripple cx={22} cy={8.5} begin={1.4} />
            <Ripple cx={22} cy={23.5} begin={1.4 + LOOP / 2} />
          </g>
          <circle className="wl-node" cx="22" cy="8.5" r="2.6" fill="var(--chrome)" />
          <circle className="wl-node wl-n2" cx="22" cy="23.5" r="2.6" fill="var(--chrome)" />
          <rect className="wl-shine" x="-12" y="-4" width="8" height="40" fill="var(--chrome)" opacity="0.18" transform="rotate(20 16 16)" />
        </g>
      </svg>
    </div>
  );
}
