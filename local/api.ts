// Les routes API du site s'exécutent ici, dans le navigateur : le code des pages est inchangé (il appelle toujours « /api/… »).
import * as fiche from "@/app/api/adresse/fiche/route";
import * as reseaux from "@/app/api/adresse/reseaux/route";
import * as transactions from "@/app/api/adresse/transactions/route";
import * as cours from "@/app/api/cours/route";
import * as etiquettes from "@/app/api/etiquettes/route";
import * as transaction from "@/app/api/transaction/route";

type Handler = (req: Request) => Promise<Response> | Response;
const ROUTES: Record<string, Partial<Record<string, Handler>>> = {
  "/api/adresse/fiche": fiche as never,
  "/api/adresse/reseaux": reseaux as never,
  "/api/adresse/transactions": transactions as never,
  "/api/cours": cours as never,
  "/api/etiquettes": etiquettes as never,
  "/api/transaction": transaction as never,
};

export function installLocalApi() {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (typeof url === "string" && url.startsWith("/api/")) {
      const path = url.split(/[?#]/)[0];
      const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
      const handler = ROUTES[path]?.[method];
      if (!handler) return Response.json({ error: "Fonction indisponible dans la version locale.", code: "local" }, { status: 404 });
      const { cache: _c, ...rest } = init ?? {};
      const req = new Request(`https://kryptoflux.local${url}`, rest);
      return handler(req);
    }
    return realFetch(input, init);
  };
}
