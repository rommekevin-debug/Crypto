import type { ReactNode } from "react";
import type { MoreDiagramId } from "@/lib/help/course";
import { Arrow, Box, C, Card, Label, Lines, MONO, Num } from "./diagram-kit";

/**
 * Schémas ajoutés avec les modules de formation (chiffrement, Bitcoin, Ethereum, DeFi, perquisition, saisie).
 * Reproduits avec le style du site, en SVG, largeur de référence 360.
 */

function Gear({ x, y, label = "SHA-256" }: { x: number; y: number; label?: string }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={64}
        height={34}
        rx={17}
        fill={C.primary}
        fillOpacity={0.12}
        stroke={C.primary}
        strokeWidth={1.5}
      />
      <text x={x + 32} y={y + 21} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.primary}>
        {label}
      </text>
    </g>
  );
}

function Hachage() {
  const rows = [
    { a: "Même phrase,", b: "même résultat", out: ["f67921aaf4faad41", "…b53d1e8f204c3af6"], c: C.in },
    { a: "Même phrase,", b: "Même résultat", out: ["36d56f5c15535a87", "…4325f1e1b898708d"], c: C.out },
  ];
  const pills = [
    { t: "Irréversible", c: C.primary },
    { t: "Déterministe", c: C.danger },
    { t: "Sans collision", c: C.hyp },
    { t: "Sensible", c: C.in },
  ];
  return (
    <svg viewBox="0 0 360 214">
      {rows.map((r, i) => {
        const y = 10 + i * 62;
        return (
          <g key={i}>
            <rect x={4} y={y} width={112} height={44} rx={8} fill={C.card} stroke={C.line} strokeWidth={1.5} />
            <text x={60} y={y + 19} textAnchor="middle" fontSize={11} fill={C.fg}>
              {r.a}
            </text>
            <text x={60} y={y + 34} textAnchor="middle" fontSize={11} fill={C.fg}>
              {i === 1 ? (
                <>
                  <tspan fill={C.out} fontWeight={700}>
                    M
                  </tspan>
                  ême résultat
                </>
              ) : (
                r.b
              )}
            </text>
            <Arrow id={`hach-a${i}`} d={`M118,${y + 22} L136,${y + 22}`} />
            <Gear x={138} y={y + 5} />
            <Arrow id={`hach-b${i}`} d={`M204,${y + 22} L222,${y + 22}`} />
            <rect
              x={224}
              y={y}
              width={132}
              height={44}
              rx={8}
              fill={r.c}
              fillOpacity={0.08}
              stroke={r.c}
              strokeWidth={1.5}
            />
            <Lines x={290} y={y + 19} lines={r.out} size={10} mono color={C.fg} gap={14} />
          </g>
        );
      })}
      <Label x={180} y={136} size={10}>
        Une seule majuscule change toute l&apos;empreinte (64 caractères, taille fixe).
      </Label>
      {pills.map((p, i) => (
        <g key={p.t}>
          <rect
            x={4 + i * 89}
            y={150}
            width={84}
            height={26}
            rx={13}
            fill={p.c}
            fillOpacity={0.12}
            stroke={p.c}
            strokeWidth={1.2}
          />
          <Label x={46 + i * 89} y={167} size={10} color={p.c} weight={600}>
            {p.t}
          </Label>
        </g>
      ))}
      <Lines
        x={180}
        y={194}
        size={9.5}
        lines={[
          "Impossible de remonter à l'entrée · même entrée = même empreinte ·",
          "deux entrées n'ont jamais la même · un détail change tout",
        ]}
      />
    </svg>
  );
}

function Key({ x, y, color, label }: { x: number; y: number; color: string; label: string }) {
  return (
    <g>
      <circle cx={x + 8} cy={y + 8} r={6.5} fill="none" stroke={color} strokeWidth={2.5} />
      <path
        d={`M${x + 14},${y + 8} L${x + 30},${y + 8} M${x + 26},${y + 8} L${x + 26},${y + 13} M${x + 21},${y + 8} L${x + 21},${y + 12}`}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
      />
      <Label x={x + 16} y={y + 28} size={9.5} color={color} weight={600}>
        {label}
      </Label>
    </g>
  );
}

function Asymetrique() {
  const lane = (
    y: number,
    title: string,
    items: { t: string; s?: string; key?: [string, string] }[],
    tag: string,
    tagColor: string,
  ) => (
    <g>
      <Label x={6} y={y} size={11} weight={700} anchor="start" color={tagColor}>
        {title}
      </Label>
      {items.map((it, i) => {
        const x = 4 + i * 72;
        return (
          <g key={i}>
            {it.key ? (
              <Key x={x + 16} y={y + 16} color={it.key[0]} label={it.key[1]} />
            ) : (
              <Box x={x} y={y + 12} w={64} h={40} title={it.t} sub={it.s} color={i === 4 ? tagColor : C.line} />
            )}
            {i < 4 && <Arrow id={`asy-${tag}-${i}`} d={`M${x + 64},${y + 32} L${x + 72},${y + 32}`} />}
          </g>
        );
      })}
    </g>
  );
  return (
    <svg viewBox="0 0 360 214">
      {lane(
        14,
        "Confidentialité : chiffrer",
        [
          { t: "Texte", s: "en clair" },
          { t: "", key: [C.in, "clé publique"] },
          { t: "Chiffré", s: "illisible" },
          { t: "", key: [C.danger, "clé privée"] },
          { t: "Texte", s: "lisible" },
        ],
        "c",
        C.primary,
      )}
      {lane(
        108,
        "Authenticité : signer",
        [
          { t: "Message", s: "paiement" },
          { t: "", key: [C.danger, "clé privée"] },
          { t: "Signé", s: "signature" },
          { t: "", key: [C.in, "clé publique"] },
          { t: "Vérifié ✓", s: "valide" },
        ],
        "s",
        C.in,
      )}
      <Lines
        x={180}
        y={186}
        size={9.5}
        lines={[
          "Une paire de clés : la privée reste secrète, la publique se partage.",
          "Un paiement crypto est un message signé par la clé privée.",
        ]}
      />
    </svg>
  );
}

function FriseBtc() {
  const ev = [
    ["2008", "Livre blanc de Satoshi Nakamoto"],
    ["2009", "Premier bloc : Bitcoin démarre"],
    ["2010", "Premier achat : 2 pizzas pour 10 000 BTC"],
    ["2011", "Silk Road, marché noir du darknet"],
    ["2013", "Crise à Chypre : Bitcoin valeur refuge"],
    ["2014", "Faillite de Mt. Gox · premières cartes crypto"],
    ["2021", "Records et chutes brutales du cours"],
    ["2022", "Guerre en Ukraine : dons en crypto"],
    ["2024", "ETF Bitcoin autorisés aux États-Unis"],
  ];
  const step = 24;
  return (
    <svg viewBox={`0 0 360 ${ev.length * step + 12}`}>
      <line x1={64} y1={14} x2={64} y2={(ev.length - 1) * step + 14} stroke={C.line} strokeWidth={2} />
      {ev.map(([y, t], i) => {
        const cy = 14 + i * step;
        const c = [C.probable, C.primary, C.hyp, C.danger, C.in][i % 5];
        return (
          <g key={y}>
            <text x={50} y={cy + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={c} fontFamily={MONO}>
              {y}
            </text>
            <circle cx={64} cy={cy} r={5} fill={C.card} stroke={c} strokeWidth={2.5} />
            <text x={78} y={cy + 4} fontSize={11} fill={C.fg}>
              {t}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Minage() {
  const tries = [
    { n: "nonce 1", h: "8f3a91…", ok: false },
    { n: "nonce 2", h: "c7120e…", ok: false },
    { n: "nonce 7 431 902", h: "00000000001a19…", ok: true },
  ];
  return (
    <svg viewBox="0 0 360 206">
      <rect x={6} y={10} width={120} height={126} rx={10} fill={C.card} stroke={C.primary} strokeWidth={1.5} />
      <rect x={6} y={10} width={120} height={24} rx={10} fill={C.primary} fillOpacity={0.12} />
      <Label x={66} y={26} size={11} weight={600} color={C.primary}>
        Bloc candidat
      </Label>
      <text x={14} y={50} fontSize={9.5} fill={C.muted} fontFamily={MONO}>
        préc. : 0000…c41a
      </text>
      {["tx 1 : 50 → mineur", "tx 2 : 6 BTC", "tx 3 : 2 BTC"].map((t, i) => (
        <g key={i}>
          <rect x={14} y={58 + i * 16} width={104} height={12} rx={3} fill={C.soft} />
          <text x={18} y={67 + i * 16} fontSize={8.5} fontFamily={MONO} fill={C.muted}>
            {t}
          </text>
        </g>
      ))}
      <rect
        x={14}
        y={110}
        width={104}
        height={18}
        rx={4}
        fill={C.danger}
        fillOpacity={0.12}
        stroke={C.danger}
        strokeWidth={1.2}
      />
      <Label x={66} y={123} size={10} weight={700} color={C.danger}>
        nonce : ? (essais)
      </Label>
      <Arrow id="min-a" d="M128,72 L146,72" />
      <Gear x={148} y={55} />
      {tries.map((t, i) => {
        const y = 16 + i * 40;
        return (
          <g key={i}>
            <Arrow
              id={`min-b${i}`}
              d={`M212,72 L230,${y + 14}`}
              color={t.ok ? C.in : C.muted}
              dashed={t.ok ? undefined : "3 3"}
            />
            <rect
              x={232}
              y={y}
              width={124}
              height={30}
              rx={6}
              fill={t.ok ? C.in : C.card}
              fillOpacity={t.ok ? 0.1 : 1}
              stroke={t.ok ? C.in : C.line}
              strokeWidth={1.5}
            />
            <text x={238} y={y + 12} fontSize={8.5} fill={C.muted}>
              {t.n}
            </text>
            <text
              x={238}
              y={y + 24}
              fontSize={9.5}
              fontFamily={MONO}
              fill={t.ok ? C.in : C.danger}
              fontWeight={t.ok ? 700 : 400}
            >
              {t.h} {t.ok ? "✓" : "✗"}
            </text>
          </g>
        );
      })}
      <Lines
        x={180}
        y={154}
        size={10}
        lines={[
          "Le mineur change le nonce des milliards de fois",
          "jusqu'à une empreinte qui commence par assez de zéros.",
          "Le premier qui trouve gagne la récompense.",
        ]}
      />
      <Label x={180} y={200} size={9.5} color={C.primary} weight={600}>
        Difficulté réglée tous les 2 016 blocs : ≈ 1 bloc / 10 min
      </Label>
    </svg>
  );
}

function Halving() {
  const eras = [
    ["2009", 50, "50"],
    ["2012", 25, "25"],
    ["2016", 12.5, "12,5"],
    ["2020", 6.25, "6,25"],
    ["2024", 3.125, "3,125"],
    ["2028", 1.5625, "1,5625"],
  ] as const;
  const base = 150;
  return (
    <svg viewBox="0 0 360 206">
      <Label x={6} y={14} size={10.5} anchor="start" weight={600} color={C.fg}>
        Récompense par bloc (BTC créés)
      </Label>
      <line x1={8} y1={base} x2={352} y2={base} stroke={C.line} strokeWidth={1.5} />
      {eras.map(([year, v, lab], i) => {
        const h = (v / 50) * 112;
        const x = 12 + i * 57;
        return (
          <g key={year}>
            <rect
              x={x}
              y={base - h}
              width={46}
              height={h}
              rx={4}
              fill={C.probable}
              fillOpacity={i === 5 ? 0.35 : 0.85}
            />
            <text
              x={x + 23}
              y={base - h - 5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill={C.fg}
              fontFamily={MONO}
            >
              {lab}
            </text>
            <text x={x + 23} y={base + 14} textAnchor="middle" fontSize={10} fill={C.muted} fontFamily={MONO}>
              {year}
            </text>
          </g>
        );
      })}
      <Label x={180} y={182} size={10}>
        Tous les 210 000 blocs (environ 4 ans), la récompense est divisée par deux.
      </Label>
      <Label x={180} y={198} size={10} weight={700} color={C.primary}>
        Plafond : 21 millions de BTC, près de 20 millions déjà créés
      </Label>
    </svg>
  );
}

function Step({
  x,
  y,
  n,
  title,
  lines,
  color = C.primary,
}: {
  x: number;
  y: number;
  n: number;
  title: string;
  lines: string[];
  color?: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width={108} height={62} rx={8} fill={C.card} stroke={color} strokeWidth={1.5} />
      <Num x={x + 14} y={y + 14} n={n} color={color} />
      <text x={x + 28} y={y + 18} fontSize={10.5} fontWeight={700} fill={C.fg}>
        {title}
      </text>
      <Lines x={x + 54} y={y + 36} lines={lines} size={9.5} gap={12} />
    </g>
  );
}

function Cheminement() {
  return (
    <svg viewBox="0 0 360 200">
      <Step x={4} y={8} n={1} title="Création" lines={["signée avec la", "clé privée"]} />
      <Arrow id="che-1" d="M112,39 L124,39" />
      <Step x={126} y={8} n={2} title="Diffusion" lines={["les nœuds vérifient", "signature et solde"]} />
      <Arrow id="che-2" d="M234,39 L246,39" />
      <Step x={248} y={8} n={3} title="Mempool" lines={["salle d'attente", "(non confirmée)"]} color={C.probable} />
      <Arrow id="che-3" d="M302,70 L302,96" />
      <Step
        x={248}
        y={98}
        n={4}
        title="Sélection"
        lines={["mineur / validateur", "frais élevés d'abord"]}
        color={C.hyp}
      />
      <Arrow id="che-4" d="M248,129 L236,129" />
      <Step x={126} y={98} n={5} title="Nouveau bloc" lines={["ajouté à la chaîne", "1re confirmation"]} color={C.in} />
      <Arrow id="che-5" d="M126,129 L114,129" />
      <Step x={4} y={98} n={6} title="Reçu" lines={["chaque bloc suivant", "= +1 confirmation"]} color={C.in} />
      <Label x={180} y={186} size={10}>
        Bitcoin : un bloc toutes les 10 min · Ethereum : toutes les 12 s
      </Label>
    </svg>
  );
}

function Coin({ x, y, color, star }: { x: number; y: number; color: string; star?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} fill={color} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
        ₿
      </text>
      {star && (
        <text x={x + 10} y={y - 8} fontSize={11} fontWeight={700} fill={C.fg}>
          *
        </text>
      )}
    </g>
  );
}

function Fork() {
  const orange = "#f7931a";
  const green = "#2ea043";
  return (
    <svg viewBox="0 0 360 214">
      <Label x={6} y={14} size={11} weight={700} anchor="start" color={C.fg}>
        Soft fork : mise à jour compatible
      </Label>
      <line x1={20} y1={40} x2={340} y2={40} stroke={orange} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Coin key={i} x={28 + i * 60} y={40} color={orange} star={i >= 3} />
      ))}
      <line x1={178} y1={24} x2={178} y2={58} stroke={C.danger} strokeWidth={1.5} strokeDasharray="3 2" />
      <Label x={250} y={70} size={9.5}>
        * nouvelles règles, une seule chaîne
      </Label>
      <Label x={6} y={96} size={11} weight={700} anchor="start" color={C.fg}>
        Hard fork : la chaîne se sépare
      </Label>
      <line x1={20} y1={120} x2={340} y2={120} stroke={orange} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Coin key={i} x={28 + i * 60} y={120} color={orange} />
      ))}
      <path d="M148,120 C170,120 170,166 200,166 L340,166" fill="none" stroke={green} strokeWidth={2} />
      {[3, 4, 5].map((i) => (
        <Coin key={i} x={28 + i * 60} y={166} color={green} />
      ))}
      <Label x={60} y={150} size={9.5} color={C.muted}>
        bloc 478 558
      </Label>
      <Label x={60} y={162} size={9.5} color={C.muted}>
        (août 2017)
      </Label>
      <Lines
        x={180}
        y={192}
        size={10}
        lines={[
          "En haut : Bitcoin (BTC). En bas : Bitcoin Cash (BCH). Les soldes d'avant",
          "la séparation existent sur les deux chaînes.",
        ]}
      />
    </svg>
  );
}

function Arbre() {
  const cols = [154, 220, 286];
  const rows = [
    { y: 18, t: "clé privée", c: C.danger },
    { y: 74, t: "clé publique", c: C.probable },
    { y: 130, t: "adresse", c: C.in },
  ];
  return (
    <svg viewBox="0 0 360 226">
      <Box x={4} y={66} w={58} h={44} title="Seed" sub="phrase" color={C.danger} />
      <Box x={76} y={18} w={66} h={40} title="xprv" sub="maîtresse" color={C.danger} />
      <Box x={76} y={118} w={66} h={40} title="xpub" sub="maîtresse" color={C.probable} />
      <Arrow id="arb-a" d="M62,80 L74,44" />
      <Arrow id="arb-b" d="M62,96 L74,132" />
      {rows.map((r, ri) =>
        cols.map((x, ci) => (
          <g key={`${ri}-${ci}`}>
            <rect x={x} y={r.y} width={58} height={36} rx={6} fill={C.card} stroke={r.c} strokeWidth={1.4} />
            <Lines x={x + 29} y={r.y + 15} lines={[r.t, `n° ${ci}`]} size={9} gap={11} color={C.fg} />
            {ri < 2 && <Arrow id={`arb-v${ri}${ci}`} d={`M${x + 29},${r.y + 36} L${x + 29},${r.y + 54}`} />}
          </g>
        )),
      )}
      <Arrow id="arb-c" d="M142,38 L152,36" />
      <Arrow id="arb-d" d="M142,138 L152,94" />
      <text x={348} y={92} fontSize={14} fill={C.muted}>
        …
      </text>
      <Lines
        x={180}
        y={186}
        size={10}
        lines={[
          "Seed ou xprv : tout le portefeuille, fonds compris.",
          "xpub : toutes les adresses en lecture seule. Clé privée : une seule adresse.",
        ]}
      />
    </svg>
  );
}

function Gas() {
  return (
    <svg viewBox="0 0 360 206">
      <Card
        x={4}
        y={10}
        w={92}
        h={56}
        title="Gas utilisé"
        lines={["travail", "21 000 (envoi)"]}
        color={C.primary}
        tint
      />
      <Label x={106} y={44} size={16} weight={700} color={C.fg}>
        ×
      </Label>
      <Card
        x={116}
        y={10}
        w={92}
        h={56}
        title="Frais de base"
        lines={["selon l'affluence", "en gwei"]}
        color={C.danger}
        tint
      />
      <Label x={218} y={44} size={16} weight={700} color={C.fg}>
        +
      </Label>
      <Card
        x={228}
        y={10}
        w={128}
        h={56}
        title="Pourboire"
        lines={["pour passer avant", "en gwei"]}
        color={C.in}
        tint
      />
      <Arrow id="gas-a" d="M162,68 L162,92" color={C.danger} />
      <Arrow id="gas-b" d="M292,68 L292,92" color={C.in} />
      <Box x={110} y={94} w={104} h={34} title="Brûlé" sub="ETH détruit" color={C.danger} />
      <Box x={240} y={94} w={104} h={34} title="Validateur" sub="récompense" color={C.in} />
      <rect x={4} y={142} width={352} height={52} rx={8} fill={C.soft} />
      <Label x={180} y={160} size={10} weight={600} color={C.fg}>
        Exemple : envoi d&apos;ETH, frais de base 20 gwei, pourboire 1,8 gwei
      </Label>
      <text x={180} y={180} textAnchor="middle" fontSize={10} fontFamily={MONO} fill={C.fg}>
        21 000 × 21,8 = 457 800 gwei = 0,0004578 ETH
      </text>
    </svg>
  );
}

function Pool() {
  return (
    <svg viewBox="0 0 360 214">
      <Card
        x={4}
        y={14}
        w={100}
        h={62}
        title="Fournisseurs"
        lines={["déposent ETH", "et USDT, touchent", "une part des frais"]}
        color={C.in}
      />
      <ellipse
        cx={180}
        cy={92}
        rx={62}
        ry={48}
        fill={C.primary}
        fillOpacity={0.08}
        stroke={C.primary}
        strokeWidth={1.5}
      />
      <Label x={180} y={76} size={11} weight={700} color={C.primary}>
        Pool (contrat)
      </Label>
      <Label x={180} y={94} size={10} color={C.fg}>
        réserve ETH
      </Label>
      <Label x={180} y={108} size={10} color={C.fg}>
        réserve USDT
      </Label>
      <Card
        x={256}
        y={14}
        w={100}
        h={62}
        title="Utilisateur"
        lines={["échange 1 ETH", "contre des USDT", "sans inscription"]}
        color={C.hyp}
      />
      <Arrow id="pool-a" d="M104,52 L122,70" color={C.in} />
      <Arrow id="pool-b" d="M256,46 L238,66" color={C.hyp} />
      <Arrow id="pool-c" d="M238,112 L262,128" color={C.hyp} dashed="4 3" />
      <Label x={300} y={142} size={10} color={C.hyp} weight={600}>
        reçoit des USDT
      </Label>
      <Label x={296} y={102} size={9.5}>
        envoie 1 ETH
      </Label>
      <Lines
        x={180}
        y={170}
        size={10}
        lines={[
          "Sur l'explorateur : un envoi vers le contrat, puis un autre jeton",
          "qui revient. Aucun titulaire de compte : on suit le jeton obtenu.",
        ]}
      />
    </svg>
  );
}

function Pont() {
  return (
    <svg viewBox="0 0 360 214">
      <rect
        x={4}
        y={8}
        width={120}
        height={150}
        rx={10}
        fill={C.primary}
        fillOpacity={0.05}
        stroke={C.primary}
        strokeOpacity={0.5}
      />
      <Label x={64} y={26} size={11} weight={700} color={C.primary}>
        Réseau A
      </Label>
      <Box x={10} y={38} w={108} h={34} title="0xAbc…" sub="envoie 1 000 USDC" />
      <Box x={10} y={98} w={108} h={40} title="Contrat du pont" sub="USDC bloqués" color={C.primary} />
      <Arrow id="pont-a" d="M64,72 L64,96" color={C.primary} />
      <rect
        x={236}
        y={8}
        width={120}
        height={150}
        rx={10}
        fill={C.in}
        fillOpacity={0.05}
        stroke={C.in}
        strokeOpacity={0.5}
      />
      <Label x={296} y={26} size={11} weight={700} color={C.in}>
        Réseau B
      </Label>
      <Box x={242} y={98} w={108} h={40} title="Contrat du pont" sub="libère 999 USDC" color={C.in} />
      <Box x={242} y={38} w={108} h={34} title="0xAbc… ?" sub="souvent la même" />
      <Arrow id="pont-c" d="M296,96 L296,74" color={C.in} />
      <path d="M118,118 C160,118 200,118 240,118" fill="none" stroke={C.hyp} strokeWidth={2} strokeDasharray="5 4" />
      <Arrow id="pont-b" d="M216,118 L240,118" color={C.hyp} />
      <Label x={180} y={110} size={10} weight={700} color={C.hyp}>
        message du pont
      </Label>
      <Lines
        x={180}
        y={180}
        size={10}
        lines={[
          "Les fonds « sautent » d'un réseau à l'autre : chercher la transaction",
          "d'arrivée sur le réseau B (même heure, montant moins les frais).",
        ]}
      />
    </svg>
  );
}

function Nft() {
  const fields = [
    ["Créateur", "0x7a3f…91c2"],
    ["Identifiant", "contrat + n° 4521"],
    ["Contenu", "lien vers l'image"],
    ["Propriétaire", "0x3f08…be17"],
  ];
  return (
    <svg viewBox="0 0 360 206">
      <rect x={6} y={10} width={116} height={140} rx={12} fill={C.card} stroke={C.hyp} strokeWidth={1.5} />
      <rect x={16} y={20} width={96} height={86} rx={8} fill={C.hyp} fillOpacity={0.15} />
      <circle cx={88} cy={44} r={9} fill={C.probable} />
      <path d="M20,102 L50,62 L70,86 L84,72 L108,102 Z" fill={C.hyp} fillOpacity={0.55} />
      <Label x={64} y={124} size={11} weight={700} color={C.fg}>
        Œuvre #4521
      </Label>
      <Label x={64} y={140} size={9.5}>
        jeton unique
      </Label>
      {fields.map(([k, v], i) => (
        <g key={k}>
          <rect
            x={134}
            y={10 + i * 35}
            width={222}
            height={29}
            rx={6}
            fill={C.card}
            stroke={C.line}
            strokeWidth={1.2}
          />
          <text x={142} y={28 + i * 35} fontSize={10.5} fontWeight={600} fill={C.fg}>
            {k}
          </text>
          <text x={350} y={28 + i * 35} textAnchor="end" fontSize={10} fontFamily={MONO} fill={C.muted}>
            {v}
          </text>
        </g>
      ))}
      <Lines
        x={180}
        y={172}
        size={10}
        lines={[
          "Fongible : 1 USDT vaut n'importe quel autre USDT (comme un billet).",
          "Non fongible : chaque NFT est unique (comme le tableau original).",
        ]}
      />
    </svg>
  );
}

function Perquisition() {
  const around = [
    { x: 4, y: 8, t: "Applications", l: ["Ledger Live, MetaMask,", "Exodus, Trust…"] },
    { x: 236, y: 8, t: "Navigateur", l: ["extensions, favoris,", "historique, mails"] },
    { x: 4, y: 84, t: "Fichiers", l: [".txt, captures, notes", "mots de passe"] },
    { x: 236, y: 84, t: "Recherche", l: ["adresses bc1, 0x, T…", "listes de mots"] },
  ];
  const objets = [
    { t: "Papier, métal", s: "12-24 mots" },
    { t: "Ledger…", s: "code PIN" },
    { t: "QR code", s: "adresse, clé" },
    { t: "Carte crypto", s: "plateforme" },
  ];
  return (
    <svg viewBox="0 0 360 236">
      {around.map((a) => (
        <Card key={a.t} x={a.x} y={a.y} w={120} h={62} title={a.t} lines={a.l} color={C.primary} />
      ))}
      <rect x={138} y={30} width={84} height={56} rx={6} fill={C.soft} stroke={C.fg} strokeWidth={1.5} />
      <rect x={146} y={37} width={68} height={42} rx={3} fill={C.primary} fillOpacity={0.15} />
      <path d="M128,90 L232,90 L224,98 L136,98 Z" fill={C.fg} fillOpacity={0.6} />
      <Label x={180} y={62} size={10} weight={700} color={C.primary}>
        allumé ?
      </Label>
      <Label x={180} y={116} size={9.5}>
        ne pas éteindre
      </Label>
      <Label x={180} y={160} size={11} weight={700} anchor="middle" color={C.out}>
        Objets à chercher
      </Label>
      {objets.map((o, i) => (
        <Box key={o.t} x={4 + i * 89} y={170} w={84} h={40} title={o.t} sub={o.s} color={C.out} />
      ))}
      <Label x={180} y={228} size={9.5}>
        Prévenir toute l&apos;équipe avant d&apos;entrer : une feuille de mots ne doit pas être jetée.
      </Label>
    </svg>
  );
}

function Saisie() {
  const steps = [
    { t: "Contacter l'Agrasc en amont", s: "avant toute manipulation", c: C.primary },
    { t: "Adresse de réception unique", s: "créée par l'Agrasc pour le dossier", c: C.primary },
    { t: "L'ajouter comme destinataire", s: "certaines plateformes : 24 h de délai", c: C.probable },
    { t: "Transfert direct, en présence", s: "sans portefeuille d'attente · noter les frais", c: C.in },
    { t: "PV, captures, notification", s: "PV et captures envoyés à l'Agrasc", c: C.in },
  ];
  return (
    <svg viewBox="0 0 360 236">
      {steps.map((s, i) => {
        const y = 6 + i * 46;
        return (
          <g key={i}>
            <rect x={30} y={y} width={326} height={38} rx={8} fill={C.card} stroke={s.c} strokeWidth={1.5} />
            <Num x={16} y={y + 19} n={i + 1} color={s.c} />
            <text x={42} y={y + 16} fontSize={11} fontWeight={700} fill={C.fg}>
              {s.t}
            </text>
            <text x={42} y={y + 30} fontSize={9.5} fill={C.muted}>
              {s.s}
            </text>
            {i < steps.length - 1 && <line x1={16} y1={y + 28} x2={16} y2={y + 56} stroke={C.line} strokeWidth={2} />}
          </g>
        );
      })}
    </svg>
  );
}

function TroisSaisies() {
  const cols = [
    {
      t: ["Portefeuille", "personnel"],
      c: C.in,
      g: [
        ["Ledger, appli, phrase"],
        ["les enquêteurs", "transfèrent", "à l'Agrasc"],
        ["codes trouvés ou", "coopération"],
      ],
      foot: "À privilégier",
    },
    {
      t: ["Plateforme", "en France"],
      c: C.primary,
      g: [
        ["PSAN enregistré"],
        ["réquisition :", "quels actifs ?"],
        ["ordonnance ou PV", "d'OPJ, puis la", "plateforme transfère"],
      ],
      foot: "Notifier l'Agrasc",
    },
    {
      t: ["Plateforme", "à l'étranger"],
      c: C.probable,
      g: [
        ["siège hors France"],
        ["réquisition pour", "identifier"],
        ["certificat de gel", "(UE) ou entraide :", "gel sur place"],
      ],
      foot: "Magistrat seul",
    },
  ];
  const top = [80, 104, 150];
  return (
    <svg viewBox="0 0 360 226">
      {cols.map((c, i) => {
        const x = 4 + i * 119;
        return (
          <g key={c.t.join(" ")}>
            <rect
              x={x}
              y={6}
              width={114}
              height={212}
              rx={10}
              fill={c.c}
              fillOpacity={0.06}
              stroke={c.c}
              strokeWidth={1.5}
            />
            <Num x={x + 57} y={22} n={i + 1} color={c.c} />
            <Lines x={x + 57} y={46} lines={c.t} size={10.5} gap={13} weight={700} color={C.fg} />
            {c.g.map((l, k) => (
              <Lines key={k} x={x + 57} y={top[k]} lines={l} size={9.5} gap={12} color={k === 0 ? C.muted : C.fg} />
            ))}
            <rect x={x + 8} y={188} width={98} height={22} rx={11} fill={c.c} fillOpacity={0.15} />
            <Label x={x + 57} y={203} size={10} weight={700} color={c.c}>
              {c.foot}
            </Label>
          </g>
        );
      })}
    </svg>
  );
}

function Blanchiment() {
  const st = [
    {
      t: "1. Placement",
      c: C.danger,
      l: ["argent sale → crypto", "distributeur, plateforme", "peu regardante,", "prête-nom"],
    },
    {
      t: "2. Empilement",
      c: C.probable,
      l: ["brouiller les pistes", "swaps, mélangeurs,", "ponts, centaines", "d'adresses"],
    },
    {
      t: "3. Intégration",
      c: C.in,
      l: ["retour à l'économie", "carte crypto, société", "écran, achats de", "biens, NFT"],
    },
  ];
  return (
    <svg viewBox="0 0 360 196">
      {st.map((s, i) => {
        const x = 4 + i * 120;
        return (
          <g key={s.t}>
            <Card x={x} y={10} w={110} h={104} title={s.t} lines={["", ...s.l]} color={s.c} tint />
            {i < 2 && <Arrow id={`bl-${i}`} d={`M${x + 110},62 L${x + 122},62`} color={s.c} />}
          </g>
        );
      })}
      <Lines
        x={180}
        y={138}
        size={10}
        lines={[
          "Chaque étape laisse des traces : l'entrée et la sortie passent presque",
          "toujours par une société identifiable (plateforme, émetteur de carte).",
          "C'est là que se jouent la réquisition et la saisie.",
        ]}
      />
    </svg>
  );
}

export const MORE_DIAGRAMS: Record<MoreDiagramId, () => ReactNode> = {
  hachage: Hachage,
  asymetrique: Asymetrique,
  "frise-btc": FriseBtc,
  minage: Minage,
  halving: Halving,
  cheminement: Cheminement,
  fork: Fork,
  arbre: Arbre,
  gas: Gas,
  pool: Pool,
  pont: Pont,
  nft: Nft,
  perquisition: Perquisition,
  saisie: Saisie,
  "trois-saisies": TroisSaisies,
  blanchiment: Blanchiment,
};
