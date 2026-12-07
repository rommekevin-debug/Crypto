import { useSyncExternalStore } from "react";
import { currentPath, navigateTo, subscribe } from "../router";

export class RedirectSignal extends Error {
  constructor(public to: string) {
    super("redirect");
  }
}
export class NotFoundSignal extends Error {
  constructor() {
    super("not-found");
  }
}

export function usePathname(): string {
  return useSyncExternalStore(subscribe, currentPath, currentPath);
}

const router = {
  push: (href: string, o?: { scroll?: boolean }) => navigateTo(href, o),
  replace: (href: string, o?: { scroll?: boolean }) => navigateTo(href, { ...o, replace: true }),
  back: () => history.back(),
  forward: () => history.forward(),
  refresh: () => undefined,
  prefetch: () => undefined,
};
export function useRouter() {
  return router;
}
export function useSearchParams() {
  return new URLSearchParams(window.location.search);
}
export function useParams() {
  return {};
}
export function redirect(to: string): never {
  throw new RedirectSignal(to);
}
export function permanentRedirect(to: string): never {
  throw new RedirectSignal(to);
}
export function notFound(): never {
  throw new NotFoundSignal();
}
