import { detectAddress, detectTxid } from "./detect";
import { detectMonero } from "./monero";

/**
 * Extrait l'adresse (ou l'identifiant de transaction) contenue dans un QR code de paiement.
 * Formats courants :
 * - adresse seule, éventuellement en MAJUSCULES (QR « bc1… » optimisés) ;
 * - BIP21 / équivalents : « bitcoin:ADRESSE?amount=… », « litecoin:… », « tron:… », « monero:… » ;
 * - EIP-681 : « ethereum:0x…@1?value=… » et, pour un jeton,
 *   « ethereum:0xCONTRAT@1/transfer?address=0xDESTINATAIRE&uint256=… » (on retient le destinataire).
 * Renvoie le texte à mettre dans la recherche, ou null si rien d'exploitable.
 */
export function addressFromQr(payload: string): string | null {
  const raw = payload.trim();
  if (!raw || raw.length > 2000) return null;

  const tryOne = (s: string): string | null => {
    const v = s.trim();
    if (!v) return null;
    for (const c of [v, v.toLowerCase()]) {
      const d = detectAddress(c);
      if (d.ok) return d.address;
    }
    // Monero : adresse reconnue (fiche explicative), somme de contrôle vérifiée.
    const x = detectMonero(v);
    if (x?.ok) return x.address;
    const t = detectTxid(v);
    return t?.ok ? t.txid : null;
  };

  const uri = /^([a-z][a-z0-9+.-]*):(?:\/\/)?([^?#]*)(?:\?([^#]*))?/i.exec(raw);
  if (uri) {
    const scheme = uri[1].toLowerCase();
    let path = decodeURIComponent(uri[2] ?? "");
    const params = new URLSearchParams(uri[3] ?? "");
    if (scheme === "ethereum" || scheme === "eth") {
      // EIP-681 : cible[@chaîne][/fonction]
      const fn = path.split("/")[1]?.toLowerCase();
      path = path.split("/")[0].split("@")[0];
      if (fn === "transfer") {
        const to = params.get("address");
        if (to) return tryOne(to);
      }
    }
    if (scheme !== "http" && scheme !== "https") {
      const found = tryOne(path) ?? tryOne(params.get("address") ?? "");
      if (found) return found;
    }
  }
  return tryOne(raw);
}
