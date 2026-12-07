// Routeur local : la page est dans « ?p=/chemin », le « # » reste libre pour les paramètres des pages (comme sur le site).
type Listener = () => void;
const listeners = new Set<Listener>();

export function currentPath(): string {
  const p = new URLSearchParams(window.location.search).get("p");
  return p && p.startsWith("/") ? p : "/";
}

export function isInternal(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/** "/adresse#bc1…" → "?p=/adresse#bc1…" ; les liens externes et « #… » ne changent pas. */
export function localHref(href: string): string {
  if (!isInternal(href)) return href;
  const i = href.indexOf("#");
  const pathAndQuery = i >= 0 ? href.slice(0, i) : href;
  const hash = i >= 0 ? href.slice(i) : "";
  const path = pathAndQuery.split("?")[0] || "/";
  return `?p=${encodeURI(path)}${hash}`;
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

function emit() {
  for (const l of [...listeners]) l();
}

window.addEventListener("popstate", emit);

export function navigateTo(href: string, opts: { replace?: boolean; scroll?: boolean } = {}) {
  if (!isInternal(href)) {
    if (href.startsWith("#")) {
      window.location.hash = href.slice(1);
      return;
    }
    window.location.assign(href);
    return;
  }
  const before = currentPath();
  const oldHash = window.location.hash;
  const url = localHref(href);
  if (opts.replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  const after = currentPath();
  emit();
  if (after === before) {
    if (window.location.hash !== oldHash) window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else if (opts.scroll !== false) {
    window.scrollTo(0, 0);
  }
}

/** Liens internes écrits en <a href="/…"> (hors composant Link) : même comportement que sur le site. */
function onAnchor(e: MouseEvent) {
  if (e.defaultPrevented) return;
  const a = (e.target as Element | null)?.closest?.("a");
  if (!a) return;
  const raw = a.getAttribute("href");
  if (!raw || !isInternal(raw)) return;
  if (a.hasAttribute("download")) return;
  e.preventDefault();
  const newTab = a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1;
  if (newTab) window.open(localHref(raw), "_blank", "noopener");
  else if (e.button === 0) navigateTo(raw);
}
document.addEventListener("click", onAnchor);
document.addEventListener("auxclick", onAnchor);
Object.assign(window, { __kfNavigate: navigateTo });
