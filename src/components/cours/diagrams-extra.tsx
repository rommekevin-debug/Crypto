import type { ReactNode } from "react";
import type { ExtraDiagramId } from "@/lib/help/course";
import { Arrow, Box, C, Card, Label, Lines, MONO, Num } from "./diagram-kit";

/**
 * Schémas ajoutés lors de l'approfondissement du cours (notions de base expliquées pas à pas).
 * Même grammaire que les autres schémas : SVG de 360 de large, couleurs du thème.
 */

/** Petit ordinateur (nœud) avec sa copie du registre. */
function Node({ x, y, color = C.primary, bad }: { x: number; y: number; color?: string; bad?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={54} height={38} rx={6} fill={C.card} stroke={bad ? C.danger : color} strokeWidth={1.5} />
      {[0, 1, 2].map((k) => (
        <rect
          key={k}
          x={x + 8}
          y={y + 8 + k * 8}
          width={38}
          height={4}
          rx={2}
          fill={bad && k === 1 ? C.danger : C.soft}
        />
      ))}
      <rect x={x + 20} y={y + 38} width={14} height={5} fill={bad ? C.danger : color} fillOpacity={0.5} />
    </g>
  );
}

/** Banque (un seul registre) contre cryptomonnaie (le même registre chez tout le monde). */
function BanqueRegistre() {
  return (
    <svg viewBox="0 0 360 214">
      <Label x={86} y={14} size={11} weight={600} color={C.fg}>
        Banque : un seul registre
      </Label>
      <rect
        x={46}
        y={26}
        width={80}
        height={56}
        rx={8}
        fill={C.primary}
        fillOpacity={0.08}
        stroke={C.primary}
        strokeWidth={1.5}
      />
      <Lines x={86} y={46} lines={["Registre", "de la banque"]} size={10} color={C.fg} weight={600} gap={13} />
      {[0, 1, 2].map((k) => {
        const cx = 28 + k * 58;
        return (
          <g key={k}>
            <circle cx={cx} cy={140} r={13} fill={C.card} stroke={C.line} strokeWidth={1.5} />
            <Label x={cx} y={144} size={9}>
              {["Alice", "Bob", "Carl"][k]}
            </Label>
            <Arrow id={`br-a${k}`} d={`M${cx},126 L${70 + k * 8},86`} />
          </g>
        );
      })}
      <Lines x={86} y={176} lines={["La banque tient les comptes,", "peut bloquer ou annuler."]} size={9.5} gap={12} />

      <line x1={176} y1={20} x2={176} y2={200} stroke={C.line} strokeDasharray="4 4" />

      <Label x={270} y={14} size={11} weight={600} color={C.fg}>
        Crypto : le registre partout
      </Label>
      {[
        [200, 28],
        [286, 28],
        [186, 90],
        [300, 90],
        [243, 118],
      ].map(([x, y], k) => (
        <Node key={k} x={x} y={y} color={C.in} />
      ))}
      {["M254,47 L284,47", "M227,70 L215,88", "M313,70 L325,88", "M235,112 L250,118", "M300,112 L290,118"].map(
        (d, k) => (
          <path key={k} d={d} stroke={C.in} strokeWidth={1.2} strokeDasharray="3 3" fill="none" />
        ),
      )}
      <Lines
        x={270}
        y={176}
        lines={["Chaque ordinateur a la même copie,", "nul ne peut bloquer ni annuler."]}
        size={9.5}
        gap={12}
      />
    </svg>
  );
}

/** Les nœuds comparent leurs copies : une copie falsifiée est rejetée. */
function Noeuds() {
  const pos: [number, number][] = [
    [30, 22],
    [150, 8],
    [270, 22],
    [30, 108],
    [270, 108],
  ];
  return (
    <svg viewBox="0 0 360 214">
      {pos.map(([x, y], k) => (
        <path
          key={k}
          d={`M${x + 27},${y + 22} L180,${86}`}
          stroke={k === 4 ? C.danger : C.line}
          strokeWidth={1.3}
          strokeDasharray={k === 4 ? "3 3" : undefined}
        />
      ))}
      {/* Fond opaque : les traits ne doivent pas passer sous le texte. */}
      <circle cx={180} cy={86} r={30} fill={C.card} />
      <circle cx={180} cy={86} r={30} fill={C.in} fillOpacity={0.1} stroke={C.in} strokeWidth={1.5} />
      <Lines x={180} y={82} lines={["Bloc 812", "identique ?"]} size={10} color={C.fg} weight={600} gap={13} />
      {pos.map(([x, y], k) => (
        <Node key={k} x={x} y={y} color={C.in} bad={k === 4} />
      ))}
      <Label x={297} y={164} size={10} color={C.danger} weight={600}>
        Copie modifiée
      </Label>
      <Label x={297} y={177} size={9.5} color={C.danger}>
        rejetée par les autres
      </Label>
      <Label x={70} y={164} size={10} color={C.in} weight={600}>
        Copies identiques
      </Label>
      <Label x={70} y={177} size={9.5} color={C.in}>
        acceptées
      </Label>
      <Lines
        x={180}
        y={198}
        lines={["Chaque nœud vérifie lui-même chaque bloc : tricher seul ne sert à rien."]}
        size={9.5}
      />
    </svg>
  );
}

/** La vie d'une transaction : signée, diffusée, en attente, dans un bloc, confirmée. */
function VieTx() {
  const steps = [
    { t: "Signée", s: ["par le détenteur", "de la clé privée"], c: C.primary },
    { t: "Diffusée", s: ["envoyée aux", "nœuds du réseau"], c: C.primary },
    { t: "En attente", s: ["dans la mempool,", "visible de tous"], c: C.probable },
    { t: "Dans un bloc", s: ["1 confirmation"], c: C.in },
  ];
  return (
    <svg viewBox="0 0 360 214">
      {steps.map((st, i) => {
        const x = 4 + i * 89;
        return (
          <g key={st.t}>
            <rect
              x={x}
              y={14}
              width={82}
              height={70}
              rx={8}
              fill={st.c}
              fillOpacity={0.08}
              stroke={st.c}
              strokeWidth={1.5}
            />
            <Num x={x + 41} y={30} n={i + 1} color={st.c} />
            <Label x={x + 41} y={53} size={10.5} weight={600} color={C.fg}>
              {st.t}
            </Label>
            <Lines x={x + 41} y={67} lines={st.s} size={8.5} gap={10} />
            {i < 3 && <Arrow id={`vt-${i}`} d={`M${x + 82},49 L${x + 89},49`} color={C.muted} />}
          </g>
        );
      })}
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const x = 30 + k * 52;
        return (
          <g key={k}>
            <rect
              x={x}
              y={112}
              width={40}
              height={30}
              rx={5}
              fill={k === 0 ? C.in : C.card}
              fillOpacity={k === 0 ? 0.15 : 1}
              stroke={C.in}
              strokeWidth={1.3}
            />
            <text x={x + 20} y={131} textAnchor="middle" fontSize={9} fontFamily={MONO} fill={C.fg}>
              {k === 0 ? "tx" : `+${k}`}
            </text>
            {k > 0 && <line x1={x - 12} y1={127} x2={x} y2={127} stroke={C.in} strokeWidth={1.3} />}
          </g>
        );
      })}
      <Label x={180} y={160} size={10} color={C.in} weight={600}>
        Chaque nouveau bloc ajoute une confirmation
      </Label>
      <Lines
        x={180}
        y={180}
        lines={[
          "Plus il y a de blocs au-dessus, plus la transaction est impossible à défaire.",
          "Avant le bloc : « en attente » (0 confirmation).",
        ]}
        size={9.5}
      />
    </svg>
  );
}

/** Pseudonymat : une seule adresse identifiée rend lisible tout l'historique qui y mène. */
function Pseudonyme() {
  const addr: { x: number; y: number; t: string }[] = [
    { x: 8, y: 30, t: "bc1q…7xf" },
    { x: 8, y: 110, t: "bc1q…k2p" },
    { x: 128, y: 70, t: "bc1q…a9d" },
    { x: 248, y: 30, t: "3J98…WLy" },
  ];
  return (
    <svg viewBox="0 0 360 214">
      <Arrow id="ps-1" d="M104,46 L126,78" color={C.out} />
      <Arrow id="ps-2" d="M104,126 L126,96" color={C.out} />
      <Arrow id="ps-3" d="M224,80 L246,52" color={C.out} />
      <Arrow id="ps-4" d="M224,92 L246,124" color={C.out} />
      {addr.map((a) => (
        <Box key={a.t} x={a.x} y={a.y} w={96} h={34} title={a.t} />
      ))}
      <rect
        x={248}
        y={108}
        width={104}
        height={48}
        rx={8}
        fill={C.in}
        fillOpacity={0.1}
        stroke={C.in}
        strokeWidth={1.8}
      />
      <Lines x={300} y={126} lines={["Plateforme", "titulaire connu"]} size={10} color={C.in} weight={600} gap={13} />
      <text x={300} y={170} textAnchor="middle" fontSize={9} fill={C.in}>
        réquisition → identité
      </text>
      <Lines
        x={180}
        y={190}
        lines={[
          "On voit des adresses, jamais de noms. Mais dès qu'une adresse est",
          "rattachée à une personne, tout son historique devient parlant.",
        ]}
        size={9.5}
      />
    </svg>
  );
}

/** Un jeton n'est pas « dans » l'adresse : c'est une ligne du registre tenu par son contrat. */
function ContratJeton() {
  const rows = [
    ["TQn9…bLSE", "12 500"],
    ["TXa4…9kPq", "830"],
    ["TFz1…mM2r", "0"],
  ];
  return (
    <svg viewBox="0 0 360 214">
      <rect
        x={110}
        y={8}
        width={140}
        height={128}
        rx={10}
        fill={C.out}
        fillOpacity={0.06}
        stroke={C.out}
        strokeWidth={1.5}
      />
      <Label x={180} y={26} size={11} weight={600} color={C.out}>
        Contrat USDT (Tether)
      </Label>
      <text x={124} y={44} fontSize={8.5} fill={C.muted}>
        adresse
      </text>
      <text x={236} y={44} fontSize={8.5} fill={C.muted} textAnchor="end">
        solde USDT
      </text>
      {rows.map(([a, v], k) => (
        <g key={a}>
          <rect x={120} y={50 + k * 20} width={120} height={16} rx={3} fill={C.card} stroke={C.line} />
          <text x={125} y={61 + k * 20} fontSize={8.5} fontFamily={MONO} fill={C.fg}>
            {a}
          </text>
          <text x={235} y={61 + k * 20} fontSize={8.5} fontFamily={MONO} fill={C.fg} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      <rect x={120} y={112} width={120} height={16} rx={3} fill={C.danger} fillOpacity={0.1} stroke={C.danger} />
      <text x={180} y={123} fontSize={8.5} fill={C.danger} textAnchor="middle" fontWeight={600}>
        liste noire : adresses gelées
      </text>
      <Card
        x={4}
        y={34}
        w={96}
        h={68}
        color={C.primary}
        title="Envoyer"
        lines={["= demander au", "contrat de changer", "deux lignes"]}
      />
      <Arrow id="cj-1" d="M100,68 L118,68" color={C.primary} />
      <Card
        x={260}
        y={34}
        w={96}
        h={68}
        color={C.danger}
        title="Geler"
        lines={["Tether inscrit", "l'adresse : plus", "rien ne bouge"]}
      />
      <Arrow id="cj-2" d="M260,68 L242,118" color={C.danger} />
      <Lines
        x={180}
        y={160}
        lines={[
          "Le jeton n'est pas stocké dans le portefeuille : c'est une ligne",
          "dans le registre du contrat. Les frais se paient en TRX (ou ETH),",
          "la monnaie du réseau.",
        ]}
        size={9.5}
        gap={13}
      />
    </svg>
  );
}

/** Qui garde les clés : plateforme (compte) ou soi-même (portefeuille personnel). */
function Garde() {
  return (
    <svg viewBox="0 0 360 214">
      <rect
        x={4}
        y={8}
        width={170}
        height={140}
        rx={10}
        fill={C.in}
        fillOpacity={0.06}
        stroke={C.in}
        strokeWidth={1.5}
      />
      <Label x={89} y={28} size={11} weight={600} color={C.in}>
        Compte sur une plateforme
      </Label>
      <Box x={24} y={40} w={130} h={32} title="La plateforme" sub="garde les clés" color={C.in} />
      <Box x={24} y={84} w={130} h={32} title="Le client" sub="mot de passe" />
      <Lines x={89} y={132} lines={["Identité connue (KYC) · gel possible"]} size={9} color={C.in} />

      <rect
        x={186}
        y={8}
        width={170}
        height={140}
        rx={10}
        fill={C.out}
        fillOpacity={0.06}
        stroke={C.out}
        strokeWidth={1.5}
      />
      <Label x={271} y={28} size={11} weight={600} color={C.out}>
        Portefeuille personnel
      </Label>
      <Box x={206} y={40} w={130} h={32} title="Le détenteur" sub="ses propres clés" color={C.out} />
      <Box x={206} y={84} w={130} h={32} title="Phrase 12 ou 24 mots" sub="= tous les fonds" />
      <Lines x={271} y={132} lines={["Personne à requérir · saisir les clés"]} size={9} color={C.out} />

      <Lines
        x={180}
        y={170}
        lines={[
          "Qui détient les clés détient les fonds. Sur une plateforme, c'est elle :",
          "on la requiert. Sinon, il faut trouver la phrase, l'appareil ou le code.",
        ]}
        size={9.5}
        gap={13}
      />
    </svg>
  );
}

/** Chaîne d'épluchage (« peel chain ») : à chaque saut, une petite part part vers une plateforme, le gros continue. */
function Peel() {
  const hops = [0, 1, 2, 3];
  return (
    <svg viewBox="0 0 360 214">
      {hops.map((k) => {
        const x = 6 + k * 88;
        const amount = ["10 BTC", "9,2 BTC", "8,5 BTC", "7,9 BTC"][k];
        return (
          <g key={k}>
            <Box x={x} y={30} w={72} h={40} title={amount} sub={`adresse ${k + 1}`} color={C.out} />
            {k < 3 && <Arrow id={`peel-${k}`} d={`M${x + 72},50 L${x + 86},50`} color={C.out} />}
            {k > 0 && (
              <g>
                <Arrow id={`peel-d${k}`} d={`M${x + 36},70 L${x + 36},108`} color={C.in} dashed="3 3" />
                <text x={x + 40} y={92} fontSize={8.5} fontFamily={MONO} fill={C.in}>
                  {["", "0,8", "0,7", "0,6"][k]}
                </text>
                <rect
                  x={x + 6}
                  y={110}
                  width={60}
                  height={30}
                  rx={6}
                  fill={C.in}
                  fillOpacity={0.1}
                  stroke={C.in}
                  strokeWidth={1.3}
                />
                <Lines
                  x={x + 36}
                  y={122}
                  lines={["plateforme", ["A", "B", "C"][k - 1]]}
                  size={8.5}
                  color={C.in}
                  gap={10}
                />
              </g>
            )}
          </g>
        );
      })}
      <Label x={180} y={18} size={10} weight={600} color={C.out}>
        Le gros montant continue, saut après saut…
      </Label>
      <Lines
        x={180}
        y={166}
        lines={[
          "…et à chaque saut une petite part est « épluchée » vers une plateforme.",
          "Suivre la grosse sortie, et requérir chaque plateforme touchée.",
        ]}
        size={9.5}
        gap={13}
      />
    </svg>
  );
}

/** Autorisation malveillante : la victime signe « approve », le contrat de l'escroc vide ensuite ses jetons. */
function Drainer() {
  return (
    <svg viewBox="0 0 360 214">
      <Card
        x={4}
        y={14}
        w={104}
        h={74}
        color={C.primary}
        title="1. Faux site"
        lines={["« Réclamez votre", "airdrop » : la victime", "signe un message"]}
      />
      <Arrow id="dr-1" d="M108,51 L126,51" color={C.danger} />
      <Card
        x={128}
        y={14}
        w={104}
        h={74}
        color={C.danger}
        title="2. approve"
        lines={["« J'autorise le", "contrat X à dépenser", "mes USDT »"]}
        tint
      />
      <Arrow id="dr-2" d="M232,51 L250,51" color={C.danger} />
      <Card
        x={252}
        y={14}
        w={104}
        h={74}
        color={C.danger}
        title="3. transferFrom"
        lines={["Plus tard, X vide", "le portefeuille", "sans autre signature"]}
        tint
      />
      <rect
        x={10}
        y={108}
        width={340}
        height={40}
        rx={8}
        fill={C.probable}
        fillOpacity={0.1}
        stroke={C.probable}
        strokeWidth={1.3}
      />
      <Lines
        x={180}
        y={124}
        lines={[
          "Sur l'explorateur : chercher la transaction « approve »",
          "et l'adresse « spender » autorisée : c'est le contrat de l'escroc",
        ]}
        size={9.5}
        color={C.fg}
        gap={12}
      />
      <Lines
        x={180}
        y={170}
        lines={[
          "La victime n'a jamais « envoyé » ses fonds : elle a signé une autorisation.",
          "Révoquer les autorisations restantes protège ce qui reste.",
        ]}
        size={9.5}
        gap={13}
      />
    </svg>
  );
}

export const EXTRA_DIAGRAMS: Record<ExtraDiagramId, () => ReactNode> = {
  "banque-registre": BanqueRegistre,
  noeuds: Noeuds,
  "vie-tx": VieTx,
  pseudonyme: Pseudonyme,
  "contrat-jeton": ContratJeton,
  garde: Garde,
  peel: Peel,
  drainer: Drainer,
};
