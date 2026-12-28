import { en } from '@site/i18n/en';
import { es } from '@site/i18n/es';

const STRINGS = { en, es };

export type Locale = keyof typeof STRINGS;

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
};

export const LOCALES = Object.keys(STRINGS) as Locale[];

export function getStrings(locale: Locale) {
  return STRINGS[locale];
}

/** `path` is the page's address in the default language, such as `/docs`. */
export function localePath(locale: Locale, path: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** One static page per language, for a `[...locale]` route. */
export function localeRoutes() {
  return LOCALES.map((locale) => ({
    params: { locale: locale === DEFAULT_LOCALE ? undefined : locale },
    props: { locale },
  }));
}
