import type { ReactNode } from "react";
import type { DiagramId } from "@/lib/help/course";

/**
 * Schémas du cours, dessinés en SVG (aucune image externe). Couleurs du thème : clair et sombre.
 * Largeur de référence 360 : lisible sur téléphone sans zoom.
 */


const C = {
  fg: "var(--foreground)",
  muted: "var(--muted-foreground)",
  line: "var(--border)",
  card: "var(--card)",
  soft: "var(--muted)",
  primary: "var(--primary)",
  in: "var(--in)",
  out: "var(--out)",
  probable: "var(--probable)",
  hyp: "var(--hypothese)",
  danger: "var(--destructive)",
};
const MONO = "var(--font-mono)";

function Box({
  x,
  y,
  w,
  h,
  color = C.line,
  fill = C.card,
  title,
  sub,
  dashed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  fill?: string;
  title?: string;
  sub?: string;
  dashed?: boolean;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={fill} stroke={color} strokeWidth={1.5} strokeDasharray={dashed ? "4 3" : undefined} />
      {title && (
        <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 4)} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.fg}>
          {title}
        </text>
      )}
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" fontSize={10} fontFamily={MONO} fill={C.muted}>
          {sub}
        </text>
      )}
    </g>
  );
}

function Arrow({ d, color = C.muted, dashed, id }: { d: string; color?: string; dashed?: string; id: string }) {
  return (
    <g>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={color} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={color} strokeWidth={1.75} strokeDasharray={dashed} markerEnd={`url(#${id})`} />
    </g>
  );
}

function Label({ x, y, children, color = C.muted, size = 10, anchor = "middle", weight }: { x: number; y: number; children: ReactNode; color?: string; size?: number; anchor?: "start" | "middle" | "end"; weight?: number }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} fontWeight={weight}>
      {children}
    </text>
  );
}

/* ---------- Schémas ---------- */

function Registre() {
  const blocks = [0, 1, 2];
  return (
    <svg viewBox="0 0 360 170">
      {blocks.map((i) => {
        const x = 8 + i * 120;
        return (
          <g key={i}>
            <rect x={x} y={20} width={100} height={110} rx={10} fill={C.card} stroke={C.primary} strokeWidth={1.5} />
            <rect x={x} y={20} width={100} height={24} rx={10} fill={C.primary} fillOpacity={0.12} />
            <Label x={x + 50} y={36} color={C.primary} size={11} weight={600}>
              Bloc {812 + i}
            </Label>
            {[0, 1, 2].map((j) => (
              <g key={j}>
                <rect x={x + 10} y={54 + j * 18} width={80} height={12} rx={3} fill={C.soft} />
                <text x={x + 14} y={63 + j * 18} fontSize={8} fontFamily={MONO} fill={C.muted}>
                  tx {["a1f…", "9c3…", "e07…"][j]} → {["0,1", "2,5", "0,03"][j]}
                </text>
              </g>
            ))}
            <text x={x + 50} y={124} textAnchor="middle" fontSize={8} fontFamily={MONO} fill={C.muted}>
              empreinte {["7d2e…", "c41a…", "05bf…"][i]}
            </text>
            {i < 2 && <Arrow id={`reg-${i}`} d={`M${x + 100},75 L${x + 118},75`} color={C.primary} />}
          </g>
        );
      })}
      <Label x={180} y={152} size={10}>
        Chaque bloc porte l&apos;empreinte du précédent.
      </Label>
      <Label x={180} y={165} size={10} color={C.in} weight={600}>
        Lisible par tous, impossible à réécrire
      </Label>
    </svg>
  );
}

function Cles() {
  const steps = [
    { t: "Phrase", s: "12 ou 24 mots", c: C.danger },
    { t: "Clé privée", s: "secrète", c: C.danger },
    { t: "Clé publique", s: "voir, vérifier", c: C.probable },
    { t: "Adresse", s: "bc1q… / 0x…", c: C.in },
  ];
  return (
    <svg viewBox="0 0 360 200">
      {steps.map((st, i) => {
        const y = 8 + i * 46;
        return (
          <g key={i}>
            <Box x={70} y={y} w={150} h={34} color={st.c} title={st.t} sub={st.s} />
            {i < 3 && <Arrow id={`cle-${i}`} d={`M145,${y + 34} L145,${y + 44}`} color={C.muted} />}
          </g>
        );
      })}
      {/* Côtés : secret / public */}
      <rect x={232} y={8} width={120} height={80} rx={8} fill={C.danger} fillOpacity={0.07} stroke={C.danger} strokeOpacity={0.4} strokeDasharray="4 3" />
      <Label x={292} y={32} color={C.danger} size={11} weight={600}>
        SECRET
      </Label>
      <Label x={292} y={48} color={C.danger}>
        Qui l&apos;a, a l&apos;argent.
      </Label>
      <Label x={292} y={62} color={C.danger}>
        À saisir, jamais
      </Label>
      <Label x={292} y={75} color={C.danger}>
        à taper en ligne.
      </Label>
      <rect x={232} y={100} width={120} height={80} rx={8} fill={C.in} fillOpacity={0.07} stroke={C.in} strokeOpacity={0.4} strokeDasharray="4 3" />
      <Label x={292} y={124} color={C.in} size={11} weight={600}>
        PUBLIC
      </Label>
      <Label x={292} y={140} color={C.in}>
        Visible sur la
      </Label>
      <Label x={292} y={153} color={C.in}>
        blockchain, comme
      </Label>
      <Label x={292} y={166} color={C.in}>
        un RIB.
      </Label>
      <text x={40} y={100} fontSize={10} fill={C.muted} transform="rotate(-90 40 100)" textAnchor="middle">
        sens unique ↓
      </text>
      <Label x={180} y={196} size={10}>
        L&apos;adresse ne révèle jamais la clé ni la phrase.
      </Label>
    </svg>
  );
}

function Utxo() {
  return (
    <svg viewBox="0 0 360 190">
      <Label x={60} y={14} size={10} weight={600}>
        ENTRÉES
      </Label>
      <Label x={300} y={14} size={10} weight={600}>
        SORTIES
      </Label>
      <Box x={4} y={24} w={112} h={40} color={C.out} title="0,30 BTC" sub="reçus le 2 mars" />
      <Box x={4} y={76} w={112} h={40} color={C.out} title="0,20 BTC" sub="reçus le 5 mars" />
      <rect x={140} y={30} width={80} height={80} rx={40} fill={C.soft} stroke={C.line} />
      <Label x={180} y={66} size={11} weight={600} color={C.fg}>
        Transaction
      </Label>
      <Label x={180} y={80} size={9}>
        signée par
      </Label>
      <Label x={180} y={92} size={9}>
        l&apos;expéditeur
      </Label>
      <Arrow id="u1" d="M116,44 L142,58" color={C.out} />
      <Arrow id="u2" d="M116,96 L142,84" color={C.out} />
      <Arrow id="u3" d="M220,58 L244,44" color={C.in} />
      <Arrow id="u4" d="M220,84 L244,96" color={C.probable} dashed="4 3" />
      <Box x={244} y={24} w={112} h={40} color={C.in} title="0,10 BTC" sub="au destinataire" />
      <Box x={244} y={76} w={112} h={40} color={C.probable} title="0,3999 BTC" sub="monnaie rendue" dashed />
      <Label x={180} y={134} size={10}>
        0,50 entrent = 0,10 + 0,3999 + 0,0001 de frais (au mineur)
      </Label>
      <rect x={30} y={146} width={300} height={36} rx={8} fill={C.probable} fillOpacity={0.08} stroke={C.probable} strokeOpacity={0.4} />
      <Label x={180} y={161} size={10} color={C.fg}>
        La monnaie rendue revient en général à l&apos;expéditeur,
      </Label>
      <Label x={180} y={175} size={10} color={C.fg}>
        sur une nouvelle adresse : c&apos;est une piste « probable ».
      </Label>
    </svg>
  );
}

function Parcours() {
  return (
    <svg viewBox="0 0 360 230">
      <Box x={8} y={10} w={110} h={40} color={C.primary} title="Victime" sub="plateforme FR" />
      <Arrow id="p1" d="M118,30 L150,30" color={C.primary} />
      <Label x={134} y={22} size={8} color={C.primary}>
        établi
      </Label>
      <Box x={152} y={10} w={110} h={40} color={C.out} title="Adresse 1" sub="donnée à la victime" />
      <Arrow id="p2" d="M207,50 L207,74" color={C.primary} />
      <Box x={152} y={76} w={110} h={40} color={C.out} title="Adresse 2" sub="regroupement" />
      <Arrow id="p3" d="M152,96 L120,130" color={C.probable} dashed="6 4" />
      <Label x={112} y={108} size={8} color={C.probable}>
        probable
      </Label>
      <Arrow id="p4" d="M262,96 L292,130" color={C.hyp} dashed="2 4" />
      <Label x={306} y={108} size={8} color={C.hyp}>
        hypothèse
      </Label>
      <Box x={40} y={132} w={120} h={44} color={C.in} fill={C.card} title="Plateforme" sub="dépôt client" />
      <Box x={236} y={132} w={116} h={44} color={C.hyp} title="Mélangeur ?" sub="point de rupture" dashed />
      <rect x={20} y={190} width={160} height={30} rx={8} fill={C.in} fillOpacity={0.1} stroke={C.in} />
      <Label x={100} y={209} color={C.in} size={11} weight={600}>
        → Réquisition : identité
      </Label>
      <Label x={290} y={200} size={9}>
        Trace perdue : chercher
      </Label>
      <Label x={290} y={212} size={9}>
        les sorties et les montants
      </Label>
    </svg>
  );
}

function Evm() {
  const nets = [
    { n: "Ethereum", c: "#627eea", x: 20, y: 18 },
    { n: "Base", c: "#0052ff", x: 240, y: 18 },
    { n: "Arbitrum", c: "#28a0f0", x: 20, y: 132 },
    { n: "Polygon", c: "#8247e5", x: 240, y: 132 },
  ];
  return (
    <svg viewBox="0 0 360 190">
      {nets.map((n, i) => (
        <g key={n.n}>
          <path d={`M${n.x + 50},${n.y + 20} L180,95`} stroke={n.c} strokeWidth={1.5} strokeDasharray="4 3" />
          <rect x={n.x} y={n.y} width={100} height={40} rx={20} fill={C.card} stroke={n.c} strokeWidth={1.75} />
          <circle cx={n.x + 18} cy={n.y + 20} r={5} fill={n.c} />
          <Label x={n.x + 58} y={n.y + 18} size={11} weight={600} color={C.fg}>
            {n.n}
          </Label>
          <Label x={n.x + 58} y={n.y + 31} size={9}>
            {["1 250 USDT", "vide", "0,2 ETH", "30 POL"][i]}
          </Label>
        </g>
      ))}
      <rect x={120} y={78} width={120} height={34} rx={8} fill={C.primary} />
      <text x={180} y={99} textAnchor="middle" fontSize={11} fontFamily={MONO} fill="#fff" fontWeight={600}>
        0xd8dA…6045
      </text>
      <Label x={180} y={186} size={10}>
        Une seule adresse, quatre comptes différents : vérifier chaque réseau.
      </Label>
    </svg>
  );
}

function Melangeur() {
  const ins = [20, 48, 76, 104, 132];
  return (
    <svg viewBox="0 0 360 190">
      {ins.map((y, i) => (
        <g key={i}>
          <circle cx={22} cy={y} r={8} fill={[C.out, C.primary, C.in, C.probable, C.hyp][i]} fillOpacity={0.85} />
          <path d={`M30,${y} C90,${y} 100,76 140,76`} fill="none" stroke={[C.out, C.primary, C.in, C.probable, C.hyp][i]} strokeWidth={1.5} strokeOpacity={0.7} />
        </g>
      ))}
      <rect x={140} y={40} width={80} height={72} rx={12} fill={C.soft} stroke={C.fg} strokeWidth={1.5} />
      <Label x={180} y={72} size={11} weight={600} color={C.fg}>
        Mélangeur
      </Label>
      <Label x={180} y={88} size={9}>
        montants égaux
      </Label>
      {ins.map((y, i) => (
        <g key={i}>
          <path d={`M220,76 C260,76 270,${y} 330,${y}`} fill="none" stroke={C.muted} strokeWidth={1.5} strokeDasharray="3 3" />
          <circle cx={338} cy={y} r={8} fill={C.muted} fillOpacity={0.5} />
          <text x={338} y={y + 3} textAnchor="middle" fontSize={9} fill={C.fg} fontWeight={700}>
            ?
          </text>
        </g>
      ))}
      <Label x={70} y={160} size={10}>
        5 personnes déposent
      </Label>
      <Label x={290} y={160} size={10}>
        5 sorties : qui est qui ?
      </Label>
      <Label x={180} y={182} size={10} color={C.hyp} weight={600}>
        Le lien entrée → sortie est cassé : point de rupture
      </Label>
    </svg>
  );
}

function Gel() {
  return (
    <svg viewBox="0 0 360 180">
      <Box x={10} y={20} w={120} h={46} color={C.out} title="Adresse suspecte" sub="12 400 USDT" />
      <Box x={230} y={20} w={120} h={46} color={C.in} title="Tether" sub="émetteur de l'USDT" />
      <Arrow id="g1" d="M290,66 C290,110 200,120 136,60" color={C.in} />
      <Label x={250} y={112} size={9} color={C.in}>
        inscrit l&apos;adresse
      </Label>
      <Label x={250} y={124} size={9} color={C.in}>
        sur sa liste noire
      </Label>
      <g transform="translate(58,82)">
        <rect x={0} y={12} width={24} height={20} rx={4} fill={C.danger} />
        <path d="M5,12 V7 a7,7 0 0 1 14,0 V12" fill="none" stroke={C.danger} strokeWidth={3} />
      </g>
      <Label x={70} y={132} size={11} color={C.danger} weight={600}>
        Fonds bloqués
      </Label>
      <rect x={20} y={144} width={320} height={30} rx={8} fill={C.primary} fillOpacity={0.08} stroke={C.primary} strokeOpacity={0.4} />
      <Label x={180} y={163} size={10} color={C.fg}>
        Possible pour USDT / USDC, impossible pour le bitcoin : agir vite.
      </Label>
    </svg>
  );
}

function EthTx() {
  const rows = [
    { k: "From", v: "0x7e2d…951f", n: "qui envoie et paie les frais", c: C.out },
    { k: "To", v: "0xdAC1…1ec7", n: "le contrat USDT, pas le destinataire !", c: C.probable },
    { k: "Value", v: "0 ETH", n: "normal pour un envoi de jeton", c: C.muted },
    { k: "Token Transfers", v: "1 250 USDT → 0x9f3b…", n: "le vrai mouvement est ici", c: C.in },
  ];
  return (
    <svg viewBox="0 0 360 200">
      <rect x={4} y={4} width={352} height={192} rx={10} fill={C.card} stroke={C.line} />
      <rect x={4} y={4} width={352} height={24} rx={10} fill={C.soft} />
      <Label x={14} y={20} anchor="start" size={10} weight={600} color={C.fg}>
        Fiche de transaction (type Etherscan)
      </Label>
      {rows.map((r, i) => {
        const y = 44 + i * 38;
        return (
          <g key={r.k}>
            <Label x={14} y={y} anchor="start" size={10} weight={600} color={C.fg}>
              {r.k}
            </Label>
            <text x={118} y={y} fontSize={10} fontFamily={MONO} fill={C.fg}>
              {r.v}
            </text>
            <rect x={14} y={y + 6} width={4} height={14} rx={2} fill={r.c} />
            <Label x={24} y={y + 17} anchor="start" size={9} color={r.c}>
              {r.n}
            </Label>
          </g>
        );
      })}
    </svg>
  );
}

function CexDex() {
  return (
    <svg viewBox="0 0 360 190">
      <rect x={6} y={6} width={168} height={178} rx={10} fill={C.in} fillOpacity={0.06} stroke={C.in} strokeOpacity={0.5} />
      <Label x={90} y={26} size={12} weight={600} color={C.in}>
        CEX (Binance…)
      </Label>
      <Box x={30} y={40} w={120} h={30} title="Société" />
      <Box x={30} y={80} w={120} h={30} title="Pièce d'identité" />
      <Box x={30} y={120} w={120} h={30} title="Comptes clients" />
      <Label x={90} y={172} size={10} color={C.in} weight={600}>
        ✓ Réquisition possible
      </Label>
      <rect x={186} y={6} width={168} height={178} rx={10} fill={C.hyp} fillOpacity={0.06} stroke={C.hyp} strokeOpacity={0.5} />
      <Label x={270} y={26} size={12} weight={600} color={C.hyp}>
        DEX (Uniswap…)
      </Label>
      <Box x={210} y={40} w={120} h={30} title="Contrat" sub="" />
      <Box x={210} y={80} w={120} h={30} title="Aucune identité" dashed />
      <Box x={210} y={120} w={120} h={30} title="Swap visible" />
      <Label x={270} y={172} size={10} color={C.hyp} weight={600}>
        ✗ Suivre le jeton obtenu
      </Label>
    </svg>
  );
}

const DIAGRAMS: Record<DiagramId, () => ReactNode> = {
  registre: Registre,
  cles: Cles,
  utxo: Utxo,
  parcours: Parcours,
  evm: Evm,
  melangeur: Melangeur,
  gel: Gel,
  "eth-tx": EthTx,
  "cex-dex": CexDex,
};

export function Diagram({ id, caption }: { id: DiagramId; caption: string }) {
  const D = DIAGRAMS[id];
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="dot-grid px-3 pt-3 pb-1">
        <div className="mx-auto max-w-md [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={caption}>
          <D />
        </div>
      </div>
      <figcaption className="border-t border-border bg-muted/40 px-3.5 py-2 text-[13px] text-muted-foreground">
        <span className="eyebrow mr-1.5 !text-primary">Schéma</span>
        {caption}
      </figcaption>
    </figure>
  );
}
