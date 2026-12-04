"use client";

import { useEffect, useRef, useState } from "react";
import type { VideoId } from "@/lib/help/course";
import { C, MONO } from "./diagram-kit";

/**
 * « Vidéos » du cours : schémas animés en plusieurs plans, avec un commentaire par plan.
 * Rien n'est téléchargé (dessin SVG dans la page) ; lecture à la demande, pause, retour en arrière.
 * Si l'appareil demande moins d'animations, les plans changent sans mouvement.
 */

interface Video {
  title: string;
  scenes: string[];
  draw: (step: number) => React.ReactNode;
}

const SCENE_MS = 5200;

/** Élément qui apparaît à partir d'un plan donné. */
function At({ from, to, step, children }: { from: number; to?: number; step: number; children: React.ReactNode }) {
  const on = step >= from && (to === undefined || step <= to);
  return (
    <g className="vid-fade" style={{ opacity: on ? 1 : 0 }} aria-hidden={!on}>
      {children}
    </g>
  );
}

function Node({ x, y, w = 92, h = 44, color = C.line, title, sub, tint }: { x: number; y: number; w?: number; h?: number; color?: string; title: string; sub?: string; tint?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={9} fill={tint ? color : C.card} fillOpacity={tint ? 0.12 : 1} stroke={color} strokeWidth={1.6} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 4)} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={C.fg}>
        {title}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" fontSize={9.5} fontFamily={MONO} fill={C.muted}>
          {sub}
        </text>
      )}
    </g>
  );
}

/** Trajet tracé progressivement. */
function Path({ d, step, from, color = C.muted, dashed }: { d: string; step: number; from: number; color?: string; dashed?: boolean }) {
  const on = step >= from;
  return (
    <path
      d={d}
      pathLength={1}
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      className="vid-draw"
      style={dashed ? { opacity: on ? 1 : 0 } : { strokeDasharray: 1, strokeDashoffset: on ? 0 : 1, opacity: on ? 1 : 0 }}
      strokeDasharray={dashed ? "4 4" : undefined}
    />
  );
}

/** Pièce qui se déplace d'un point à l'autre selon le plan. */
function Coin({ step, at, color = C.probable, label, r = 11 }: { step: number; at: Record<number, [number, number] | null>; color?: string; label?: string; r?: number }) {
  let pos: [number, number] | null = null;
  for (const k of Object.keys(at)
    .map(Number)
    .sort((a, b) => a - b))
    if (step >= k) pos = at[k];
  return (
    <g className="vid-move" style={{ transform: pos ? `translate(${pos[0]}px, ${pos[1]}px)` : undefined, opacity: pos ? 1 : 0 }}>
      <circle r={r} fill={color} stroke={C.card} strokeWidth={2} />
      {label && (
        <text y={3.5} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#fff">
          {label}
        </text>
      )}
    </g>
  );
}

const VIDEOS: Record<VideoId, Video> = {
  "video-transaction": {
    title: "Une transaction bitcoin, pas à pas",
    scenes: [
      "Le portefeuille d'Alice ne contient pas « un solde » : il contient deux pièces reçues auparavant, de 0,3 et 0,5 BTC (des UTXO).",
      "Alice veut payer 0,6 BTC à Bob. Aucune pièce ne suffit seule : la transaction consomme les deux en entrée (0,8 BTC au total).",
      "La transaction crée de nouvelles sorties : 0,6 BTC pour Bob et 0,19 BTC de « monnaie » qui revient à Alice, sur une nouvelle adresse.",
      "La différence (0,01 BTC) n'apparaît nulle part en sortie : ce sont les frais, empochés par le mineur qui inclut la transaction.",
      "La transaction entre dans un bloc, ajouté à la chaîne. Elle est désormais publique et consultable par tous, pour toujours.",
      "Pour l'enquêteur : une sortie « monnaie » revient souvent au payeur. La repérer permet de continuer à suivre ses fonds.",
    ],
    draw: (s) => (
      <>
        <Node x={14} y={20} w={110} h={150} color={C.primary} title="" tint />
        <text x={69} y={38} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={C.fg}>
          Portefeuille d&apos;Alice
        </text>
        <Node x={30} y={52} w={78} h={36} title="0,3 BTC" color={s >= 1 ? C.out : C.line} />
        <Node x={30} y={100} w={78} h={36} title="0,5 BTC" color={s >= 1 ? C.out : C.line} />
        <At from={1} step={s}>
          <Node x={176} y={60} w={100} h={72} color={C.fg} title="Transaction" sub="entrées 0,8" />
        </At>
        <Path d="M108 70 C 140 70, 150 86, 176 86" step={s} from={1} color={C.out} />
        <Path d="M108 118 C 140 118, 150 106, 176 106" step={s} from={1} color={C.out} />
        <At from={2} step={s}>
          <Node x={334} y={22} w={100} h={40} color={C.in} title="Bob" sub="0,6 BTC" tint />
          <Node x={334} y={78} w={100} h={40} color={C.primary} title="Alice (monnaie)" sub="0,19 BTC" tint />
        </At>
        <Path d="M276 80 C 300 80, 306 42, 334 42" step={s} from={2} color={C.in} />
        <Path d="M276 98 L 334 98" step={s} from={2} color={C.primary} />
        <At from={3} step={s}>
          <Node x={334} y={134} w={100} h={40} color={C.probable} title="Mineur" sub="frais 0,01" tint />
        </At>
        <Path d="M276 118 C 300 118, 306 154, 334 154" step={s} from={3} color={C.probable} dashed />
        <Coin step={s} at={{ 0: null, 1: [276, 60], 2: [434, 22], 4: null }} color={C.in} label="0,6" r={13} />
        <At from={4} step={s}>
          {[0, 1, 2, 3].map((k) => (
            <g key={k}>
              <rect x={150 + k * 66} y={196} width={54} height={30} rx={5} fill={k === 3 ? C.primary : C.card} fillOpacity={k === 3 ? 0.15 : 1} stroke={k === 3 ? C.primary : C.line} strokeWidth={1.5} />
              <text x={177 + k * 66} y={215} textAnchor="middle" fontSize={9.5} fontFamily={MONO} fill={C.muted}>
                {k === 3 ? "nouveau" : `bloc ${k + 1}`}
              </text>
              {k > 0 && <line x1={150 + k * 66 - 12} y1={211} x2={150 + k * 66} y2={211} stroke={C.line} strokeWidth={1.5} />}
            </g>
          ))}
        </At>
        <At from={5} step={s}>
          <rect x={330} y={74} width={108} height={48} rx={11} fill="none" stroke={C.danger} strokeWidth={2} strokeDasharray="5 4" />
          <text x={60} y={214} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={C.danger}>
            Suivre la monnaie →
          </text>
        </At>
      </>
    ),
  },
  "video-escroquerie": {
    title: "Le trajet de l'argent d'une escroquerie",
    scenes: [
      "La victime achète des cryptos sur une plateforme française, où elle est identifiée. C'est le point de départ, à prouver par ses relevés.",
      "Persuadée d'investir, elle envoie ses fonds à l'adresse donnée par le faux conseiller. Cette adresse appartient à l'escroc.",
      "L'escroc fait transiter les fonds par plusieurs adresses intermédiaires pour brouiller la piste. Chaque saut reste visible sur la blockchain.",
      "Une partie passe par un mélangeur : la trace devient très incertaine. C'est un point de rupture, à signaler comme tel.",
      "L'autre partie arrive sur une plateforme d'échange. Là, l'argent rencontre une identité : celle du titulaire du compte.",
      "La réquisition à la plateforme permet d'identifier le titulaire et de demander le gel des fonds. C'est l'objectif du traçage.",
    ],
    draw: (s) => (
      <>
        <Node x={10} y={88} w={92} h={46} color={C.in} title="Victime" sub="plateforme FR" tint />
        <At from={1} step={s}>
          <Node x={128} y={88} w={86} h={46} color={C.danger} title="Escroc" sub="0x7a3…" />
        </At>
        <Path d="M102 111 L 128 111" step={s} from={1} color={C.danger} />
        <At from={2} step={s}>
          <Node x={240} y={44} w={66} h={36} title="Relais 1" />
          <Node x={240} y={142} w={66} h={36} title="Relais 2" />
        </At>
        <Path d="M214 100 C 228 90, 226 62, 240 62" step={s} from={2} />
        <Path d="M214 122 C 228 132, 226 160, 240 160" step={s} from={2} />
        <At from={3} step={s}>
          <Node x={336} y={14} w={96} h={46} color={C.probable} title="Mélangeur" sub="rupture" tint />
        </At>
        <Path d="M306 56 C 320 50, 320 37, 336 37" step={s} from={3} color={C.probable} dashed />
        <At from={4} step={s}>
          <Node x={336} y={150} w={96} h={46} color={C.out} title="Plateforme" sub="compte client" tint />
        </At>
        <Path d="M306 160 C 320 166, 320 173, 336 173" step={s} from={4} color={C.out} />
        <Coin step={s} at={{ 0: [102, 88], 1: [214, 88], 2: [306, 142], 4: [432, 150] }} color={C.in} label="€" />
        <Coin step={s} at={{ 0: null, 2: [306, 44], 3: [432, 16] }} color={C.in} label="€" r={8} />
        <At from={3} step={s}>
          <text x={384} y={78} textAnchor="middle" fontSize={10} fill={C.probable} fontWeight={600}>
            ? trace incertaine
          </text>
        </At>
        <At from={5} step={s}>
          <rect x={150} y={204} width={190} height={30} rx={8} fill={C.out} fillOpacity={0.12} stroke={C.out} strokeWidth={1.5} />
          <text x={245} y={223} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.fg}>
            Réquisition : identité + gel
          </text>
          <Path d="M340 219 C 384 219, 384 210, 384 196" step={s} from={5} color={C.out} />
        </At>
      </>
    ),
  },
  "video-saisie": {
    title: "Saisir par transfert vers l'Agrasc",
    scenes: [
      "En perquisition, on découvre un support : application de portefeuille, Ledger, ou phrase de récupération écrite sur papier.",
      "Avant tout geste : contacter l'Agrasc et le magistrat. Ils confirment que la saisie est possible et fournissent l'adresse de réception.",
      "Avec les codes ou la phrase, on ouvre le portefeuille du mis en cause et on prépare le retrait vers l'adresse de l'Agrasc.",
      "Les fonds partent directement vers l'Agrasc, jamais par un portefeuille d'attente. Le réseau prélève des frais au passage.",
      "On vérifie l'arrivée sur un explorateur public, puis on rédige le PV : adresses, montants, frais, identifiant de transaction, captures.",
    ],
    draw: (s) => (
      <>
        <Node x={14} y={70} w={100} h={60} color={C.danger} title="Mis en cause" sub="portefeuille" tint />
        <At from={0} step={s}>
          <rect x={30} y={146} width={68} height={42} rx={4} fill={C.card} stroke={C.line} strokeWidth={1.5} />
          <text x={64} y={162} textAnchor="middle" fontSize={8.5} fontFamily={MONO} fill={C.muted}>
            abandon tiger
          </text>
          <text x={64} y={175} textAnchor="middle" fontSize={8.5} fontFamily={MONO} fill={C.muted}>
            orbit … (24)
          </text>
        </At>
        <At from={1} step={s}>
          <Node x={176} y={10} w={110} h={44} color={C.primary} title="Magistrat + Agrasc" sub="accord, adresse" />
          <Node x={330} y={70} w={104} h={60} color={C.in} title="Agrasc" sub="adresse de saisie" tint />
        </At>
        <Path d="M286 32 C 382 32, 382 50, 382 70" step={s} from={1} color={C.primary} dashed />
        <At from={2} step={s}>
          <rect x={176} y={82} width={110} height={36} rx={8} fill={C.card} stroke={C.fg} strokeWidth={1.5} />
          <text x={231} y={104} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.fg}>
            Retrait préparé
          </text>
        </At>
        <Path d="M114 100 L 176 100" step={s} from={3} color={C.in} />
        <Path d="M286 100 L 330 100" step={s} from={3} color={C.in} />
        <Coin step={s} at={{ 0: [114, 70], 3: [434, 70] }} color={C.in} label="₿" r={12} />
        <At from={3} step={s}>
          <text x={231} y={138} textAnchor="middle" fontSize={10} fill={C.probable} fontWeight={600}>
            − frais du réseau
          </text>
        </At>
        <At from={4} step={s}>
          <rect x={150} y={168} width={150} height={52} rx={6} fill={C.card} stroke={C.fg} strokeWidth={1.5} />
          <text x={225} y={186} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.fg}>
            PV de saisie
          </text>
          <text x={225} y={201} textAnchor="middle" fontSize={9} fill={C.muted}>
            adresses · montants · frais
          </text>
          <text x={225} y={213} textAnchor="middle" fontSize={9} fill={C.muted}>
            txid · heure · captures
          </text>
          <text x={382} y={150} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={C.in}>
            ✓ vérifié
          </text>
        </At>
      </>
    ),
  },
};

export const VIDEO_TITLES: Record<VideoId, string> = Object.fromEntries(Object.entries(VIDEOS).map(([k, v]) => [k, v.title])) as Record<VideoId, string>;

export function VideoDiagram({ id }: { id: VideoId }) {
  const v = VIDEOS[id];
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const last = v.scenes.length - 1;
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      const t = setTimeout(() => setPlaying(false), SCENE_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((k) => k + 1), SCENE_MS);
    return () => clearTimeout(t);
  }, [playing, step, last]);

  // Pause quand la vidéo sort de l'écran.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setPlaying(false);
    });
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const play = () => {
    setStarted(true);
    if (step >= last) setStep(0);
    setPlaying(true);
  };

  return (
    <figure ref={box} className="overflow-hidden rounded-xl border border-border bg-card" aria-label={`Vidéo : ${v.title}`}>
      <figcaption className="flex items-center gap-2 border-b border-border px-3.5 py-2">
        <span className="rounded bg-foreground px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-background">Vidéo</span>
        <span className="text-sm font-semibold">{v.title}</span>
        <span className="ml-auto whitespace-nowrap text-xs text-muted-foreground">{Math.round(((last + 1) * SCENE_MS) / 1000)} s</span>
      </figcaption>
      <div className="relative">
        <svg viewBox="0 0 448 240" className="vid-anim block w-full" role="img" aria-label={v.scenes[step]}>
          {v.draw(step)}
        </svg>
        {!started && (
          <button type="button" onClick={play} className="absolute inset-0 grid place-items-center bg-background/55 backdrop-blur-[1px]" aria-label={`Lire la vidéo : ${v.title}`}>
            <span className="grid size-14 place-items-center rounded-full bg-foreground text-background shadow-lg">
              <svg viewBox="0 0 24 24" className="ml-1 size-6" aria-hidden>
                <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <div className="space-y-2.5 border-t border-border px-3.5 py-3">
        <p className="min-h-[3.75rem] text-sm leading-snug" aria-live="polite">
          <span className="mr-1.5 font-semibold text-muted-foreground">
            {step + 1}/{last + 1}
          </span>
          {v.scenes[step]}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (playing ? setPlaying(false) : play())}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background"
            aria-label={playing ? "Pause" : step >= last && started ? "Revoir" : "Lecture"}
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              {playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /> : <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />}
            </svg>
          </button>
          <button type="button" onClick={() => (setStarted(true), setStep(Math.max(0, step - 1)))} disabled={step === 0} className="grid size-9 shrink-0 place-items-center rounded-full border border-border disabled:opacity-40" aria-label="Plan précédent">
            ‹
          </button>
          <button type="button" onClick={() => (setStarted(true), setStep(Math.min(last, step + 1)))} disabled={step === last} className="grid size-9 shrink-0 place-items-center rounded-full border border-border disabled:opacity-40" aria-label="Plan suivant">
            ›
          </button>
          <div className="flex flex-1 gap-1" role="group" aria-label="Plans de la vidéo">
            {v.scenes.map((_, k) => (
              <button
                key={k}
                type="button"
                onClick={() => (setStarted(true), setStep(k))}
                className="relative h-6 flex-1"
                aria-label={`Plan ${k + 1}`}
                aria-current={k === step ? "step" : undefined}
              >
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-muted">
                  <span
                    key={`${k}-${step}-${playing}`}
                    className={k < step ? "block h-full w-full bg-foreground" : k === step && playing ? "vid-progress block h-full bg-foreground" : k === step ? "block h-full w-1/2 bg-foreground/60" : "block h-full w-0"}
                    style={k === step && playing ? { animationDuration: `${SCENE_MS}ms` } : undefined}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
