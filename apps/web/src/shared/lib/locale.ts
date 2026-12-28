export const SUPPORTED_LOCALES = ['en-GB', 'es-ES'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en-GB';

const baseLanguage = (tag: string) => tag.split('-')[0];

// Not i18next-browser-languagedetector: it saves what it detects, which would
// turn the browser's language into a fixed choice.
export function pickLocale(
  saved: string | null | undefined,
  browserLanguages: readonly string[] = navigator.languages
): Locale {
  const choice = SUPPORTED_LOCALES.find((locale) => locale === saved);
  if (choice) return choice;

  for (const language of browserLanguages) {
    const match =
      SUPPORTED_LOCALES.find((locale) => locale === language) ??
      SUPPORTED_LOCALES.find(
        (locale) => baseLanguage(locale) === baseLanguage(language)
      );
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}
