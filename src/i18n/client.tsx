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

/** next/link that keeps the visitor in their language.
 *  Prefetch is off by default: it preloads the styles and photos of pages the visitor may never open,
 *  which fills the console with warnings and wasted requests. Links still navigate at once on click. */
export function Link({ href, prefetch = false, ...rest }: ComponentProps<typeof NextLink>) {
  const { lang } = useContext(Ctx);
  return <NextLink href={typeof href === "string" ? localePath(lang, href) : href} prefetch={prefetch} {...rest} />;
}

/** router.push that keeps the visitor in their language. */
export function useLocaleRouter() {
  const { lang } = useContext(Ctx);
  const r = useRouter();
  // Stable between renders, so it is safe in effect dependencies.
  return useMemo(() => ({ push: (href: string) => r.push(localePath(lang, href)) }), [r, lang]);
}
