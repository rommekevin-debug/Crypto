// Variables injectées au démarrage : équivalent local des variables d'environnement Vercel.
function readKeys(): Record<string, string> {
  try {
    const raw = localStorage.getItem("kryptoflux:cles-api");
    const o = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const out: Record<string, string> = {};
    for (const k of ["TRONGRID_API_KEY", "BLOCKSCOUT_API_KEY", "ETHERSCAN_API_KEY", "ANKR_API_KEY", "TONCENTER_API_KEY"]) {
      if (typeof o[k] === "string" && o[k]) out[k] = o[k] as string;
    }
    return out;
  } catch {
    return {};
  }
}

function randomSecret(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export const process = {
  env: {
    NODE_ENV: "production",
    // Aucun usage de signature dans la version locale : valeur aléatoire uniquement pour satisfaire la configuration.
    APP_SECRET: randomSecret(),
    // Le nœud public de la Solana Foundation refuse les appels venant d'un navigateur : nœud public PublicNode à la place.
    SOLANA_RPC_BASE: "https://solana-rpc.publicnode.com",
    ...readKeys(),
  } as Record<string, string | undefined>,
};

const HEX = /^[0-9a-f]*$/i;
function b64urlEncode(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** Sous-ensemble de Buffer utilisé par le code (hex, base64url, utf8). */
class LocalBuffer extends Uint8Array {
  static from(input: string | ArrayLike<number>, enc?: string): LocalBuffer {
    if (typeof input !== "string") return new LocalBuffer(Array.from(input));
    if (enc === "hex") {
      const clean = HEX.test(input) ? input : "";
      const out = new LocalBuffer(Math.floor(clean.length / 2));
      for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
      return out;
    }
    if (enc === "base64url" || enc === "base64") {
      const d = b64urlDecode(input);
      const out = new LocalBuffer(d.length);
      out.set(d);
      return out;
    }
    const d = new TextEncoder().encode(input);
    const out = new LocalBuffer(d.length);
    out.set(d);
    return out;
  }
  toString(enc?: string): string {
    if (enc === "hex") return Array.from(this, (x) => x.toString(16).padStart(2, "0")).join("");
    if (enc === "base64url") return b64urlEncode(this);
    if (enc === "base64") return btoa(String.fromCharCode(...this));
    return new TextDecoder().decode(this);
  }
}
export const Buffer = LocalBuffer;
