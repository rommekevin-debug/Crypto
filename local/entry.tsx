import "./router";
import { Component, Suspense, use, useEffect, type ReactElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { navigateTo } from "./router";
import { NotFoundSignal, RedirectSignal, usePathname } from "./shims/next-navigation";
import { installLocalApi } from "./api";

import RootLayout from "@/app/layout";
import * as Home from "@/app/page";
import * as Adresse from "@/app/adresse/page";
import * as Aide from "@/app/aide/page";
import * as Cours from "@/app/cours/page";
import * as CoursEvaluation from "@/app/cours/evaluation/page";
import * as CoursRevision from "@/app/cours/revision/page";
import * as CoursChapitre from "@/app/cours/[chapitre]/page";
import * as Dossiers from "@/app/dossiers/page";
import * as Graphe from "@/app/graphe/page";
import * as Parametres from "@/app/parametres/page";
import * as Procedure from "@/app/procedure/page";
import * as Recherche from "@/app/recherche/page";
import * as Requisition from "@/app/requisition/page";
import * as Surveillance from "@/app/surveillance/page";
import * as Transaction from "@/app/transaction/page";

installLocalApi();

type PageModule = {
  default: (props: { params: Promise<Record<string, string>> }) => ReactNode | Promise<ReactNode>;
  metadata?: { title?: unknown };
  generateMetadata?: (a: { params: Promise<Record<string, string>> }) => Promise<{ title?: unknown }>;
};

const STATIC: Record<string, PageModule> = {
  "/": Home as unknown as PageModule,
  "/adresse": Adresse as unknown as PageModule,
  "/aide": Aide as unknown as PageModule,
  "/cours": Cours as unknown as PageModule,
  "/cours/evaluation": CoursEvaluation as unknown as PageModule,
  "/cours/revision": CoursRevision as unknown as PageModule,
  "/dossiers": Dossiers as unknown as PageModule,
  "/graphe": Graphe as unknown as PageModule,
  "/parametres": Parametres as unknown as PageModule,
  "/procedure": Procedure as unknown as PageModule,
  "/recherche": Recherche as unknown as PageModule,
  "/requisition": Requisition as unknown as PageModule,
  "/surveillance": Surveillance as unknown as PageModule,
  "/transaction": Transaction as unknown as PageModule,
  "/connexion": Recherche as unknown as PageModule, // pas de connexion en version locale : retour à l'accueil
};

const DEFAULT_TITLE = "Kryptoflux — analyse de flux crypto";

function match(path: string): { mod: PageModule; params: Record<string, string> } | null {
  const clean = path.replace(/\/+$/, "") || "/";
  if (STATIC[clean]) return { mod: STATIC[clean], params: {} };
  const m = /^\/cours\/([^/]+)$/.exec(clean);
  if (m) return { mod: CoursChapitre as unknown as PageModule, params: { chapitre: decodeURIComponent(m[1]) } };
  return null;
}

const rendered = new Map<string, ReactNode | Promise<ReactNode>>();

function NotFound() {
  return (
    <div className="space-y-3 py-10 text-center">
      <h1 className="text-2xl">Page introuvable</h1>
      <a href="/" className="text-primary underline">
        Retour à l&apos;accueil
      </a>
    </div>
  );
}

function Redirect({ to }: { to: string }) {
  useEffect(() => navigateTo(to, { replace: true }), [to]);
  return null;
}

function Resolve({ value }: { value: ReactNode | Promise<ReactNode> }) {
  return <>{value instanceof Promise ? use(value) : value}</>;
}

class Boundary extends Component<{ children: ReactNode; path: string }, { err: unknown }> {
  state = { err: null as unknown };
  static getDerivedStateFromError(err: unknown) {
    return { err };
  }
  componentDidUpdate(prev: { path: string }) {
    if (prev.path !== this.props.path && this.state.err) this.setState({ err: null });
  }
  render() {
    const e = this.state.err;
    if (!e) return this.props.children;
    if (e instanceof RedirectSignal) return <Redirect to={e.to} />;
    if (e instanceof NotFoundSignal) return <NotFound />;
    return (
      <div role="alert" className="rounded-xl border border-destructive p-4 text-sm">
        Erreur d&apos;affichage de cette page. Rechargez le fichier ; si le problème persiste, signalez-le.
      </div>
    );
  }
}

function Page({ path }: { path: string }) {
  const hit = match(path);
  useEffect(() => {
    if (!hit) {
      document.title = DEFAULT_TITLE;
      return;
    }
    const params = Promise.resolve(hit.params);
    const t = hit.mod.metadata?.title;
    if (typeof t === "string") document.title = t;
    else if (hit.mod.generateMetadata)
      hit.mod
        .generateMetadata({ params })
        .then((md) => (document.title = typeof md.title === "string" ? md.title : DEFAULT_TITLE))
        .catch(() => (document.title = DEFAULT_TITLE));
    else document.title = DEFAULT_TITLE;
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!hit) return <NotFound />;
  let value = rendered.get(path);
  if (value === undefined) {
    value = hit.mod.default({ params: Promise.resolve(hit.params) });
    if (value instanceof Promise) rendered.set(path, value);
  }
  return <Resolve value={value} />;
}

function Router() {
  const path = usePathname();
  return (
    <Boundary path={path}>
      <Suspense fallback={null}>
        <Page key={path} path={path} />
      </Suspense>
    </Boundary>
  );
}

type El = ReactElement<{ children?: ReactNode; className?: string }>;
function Shell() {
  const html = RootLayout({ children: <Router /> } as never) as El;
  const body = html.props.children as El;
  useEffect(() => {
    if (body.props.className) document.body.className = body.props.className;
  }, [body.props.className]);
  return <>{body.props.children}</>;
}

const host = document.getElementById("kryptoflux")!;
createRoot(host).render(<Shell />);
