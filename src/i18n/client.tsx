"use client";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, type ComponentProps, type ReactNode, useMemo } from "react";
import { localePath, translate, type Book, type Locale } from "./config";

const Ctx = createContext<{ lang: Locale; book: Book }>({ lang: "en", book: {} });
export const LangProvider = ({ lang, book, children }: { lang: Locale; book: Book; children: ReactNode }) => <Ctx.Provider value={{ lang, book }}>{children}</Ctx.Provider>;
export const useLang = () => useContext(Ctx).lang;

/** t("English sentence") in the visitor's language. */
export function useT() {
  const { book } = useContext(Ctx);
  return useCallback((s: string, vars?: Record<string, string | number>) => translate(book, s, vars), [book]);
}

/** <T>English sentence</T> — translates plain text; anything else passes through untouched. */
export function T({ children, vars }: { children?: ReactNode; vars?: Record<string, string | number> }) {
  const { book } = useContext(Ctx);
  if (typeof children === "string") return <>{translate(book, children, vars)}</>;
  return <>{children}</>;
}

/** Pages already fetched ahead of a tap, so a page is never asked for twice. */
const warmed = new Set<string>();

/** next/link that keeps the visitor in their language.
 *  Next's own prefetch stays off, so pages nobody opens are never downloaded.
 *  Instead the page is fetched the moment a finger or a pointer aims at the link,
 *  which makes the move feel instant and keeps the console quiet. */
export function Link({ href, prefetch = false, onMouseEnter, onFocus, onTouchStart, ...rest }: ComponentProps<typeof NextLink>) {
  const { lang } = useContext(Ctx);
  const router = useRouter();
  const url = typeof href === "string" ? localePath(lang, href) : href;
  const warm = useCallback(() => {
    if (prefetch || typeof url !== "string" || !url.startsWith("/")) return;
    const path = url.split("#")[0];
    // One fetch for each page, however often the pointer crosses the link.
    if (!path || warmed.has(path)) return;
    warmed.add(path);
    router.prefetch(path);
  }, [prefetch, url, router]);
  return (
    <NextLink
      href={url}
      prefetch={prefetch}
      onMouseEnter={(e) => { warm(); onMouseEnter?.(e); }}
      onFocus={(e) => { warm(); onFocus?.(e); }}
      onTouchStart={(e) => { warm(); onTouchStart?.(e); }}
      {...rest}
    />
  );
}

/** router.push that keeps the visitor in their language. */
export function useLocaleRouter() {
  const { lang } = useContext(Ctx);
  const r = useRouter();
  // Stable between renders, so it is safe in effect dependencies.
  return useMemo(() => ({ push: (href: string) => r.push(localePath(lang, href)) }), [r, lang]);
}
