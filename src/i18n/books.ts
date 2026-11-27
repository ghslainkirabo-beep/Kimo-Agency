import { translate, type Book, type Locale } from "./config";
import fr from "./fr";
import rw from "./rw";

export const books: Record<Locale, Book> = { en: {}, fr, rw };

/** Server-side translate (metadata, layouts). */
export const tr = (lang: Locale, s: string, vars?: Record<string, string | number>) => translate(books[lang], s, vars);
