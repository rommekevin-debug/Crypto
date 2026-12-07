import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { isInternal, localHref, navigateTo } from "../router";

type Href = string | { pathname?: string; hash?: string; query?: Record<string, string> };
type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: Href;
  replace?: boolean;
  scroll?: boolean;
  prefetch?: boolean | null;
};

function toString(h: Href): string {
  if (typeof h === "string") return h;
  const q = h.query ? `?${new URLSearchParams(h.query).toString()}` : "";
  const hash = h.hash ? (h.hash.startsWith("#") ? h.hash : `#${h.hash}`) : "";
  return `${h.pathname ?? ""}${q}${hash}`;
}

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, replace, scroll, prefetch: _p, onClick, ...rest }, ref) {
  const h = toString(href);
  return (
    <a
      ref={ref}
      {...rest}
      href={localHref(h)}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === "_blank") return;
        if (!isInternal(h)) return;
        e.preventDefault();
        navigateTo(h, { replace, scroll });
      }}
    />
  );
});

export default Link;
