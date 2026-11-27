"use client";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, type ComponentProps, type ReactNode } from "react";
import { localePath, tr, type Locale } from "./config";

const Ctx = createContext<Locale>("en");
export const LangProvider = ({ lang, children }: { lang: Locale; children: ReactNode }) => <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
export const useLang = () => useContext(Ctx);

/** t("English sentence") in the visitor's language. */
export function useT() {
  const lang = useContext(Ctx);
  return useCallback((s: string, vars?: Record<string, string | number>) => tr(lang, s, vars), [lang]);
}

/** <T>English sentence</T> — translates plain text; anything else passes through untouched. */
export function T({ children, vars }: { children?: ReactNode; vars?: Record<string, string | number> }) {
  const lang = useContext(Ctx);
  if (typeof children === "string") return <>{tr(lang, children, vars)}</>;
  return <>{children}</>;
}

/** next/link that keeps the visitor in their language. */
export function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const lang = useContext(Ctx);
  return <NextLink href={typeof href === "string" ? localePath(lang, href) : href} {...rest} />;
}

/** router.push that keeps the visitor in their language. */
export function useLocaleRouter() {
  const lang = useContext(Ctx);
  const r = useRouter();
  return { push: (href: string) => r.push(localePath(lang, href)) };
}
