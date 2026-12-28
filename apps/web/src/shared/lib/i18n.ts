import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enGB from '@web/locales/en-GB.json';
import esES from '@web/locales/es-ES.json';
import { getStoredUser } from '@web/shared/lib/auth';
import {
  DEFAULT_LOCALE,
  pickLocale,
  type Locale,
} from '@web/shared/lib/locale';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof enGB };
  }
}

const resources = {
  'en-GB': { translation: enGB },
  'es-ES': { translation: esES },
} satisfies Record<Locale, unknown>;

// Before init, so it also hears the first language.
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

void i18n.use(initReactI18next).init({
  // Worked out here and not in an effect, which would paint English first.
  lng: pickLocale(getStoredUser()?.locale),
  fallbackLng: DEFAULT_LOCALE,
  resources,
  // Strings must be ready for the first render, not after a timeout.
  initAsync: false,
  // React already escapes what it renders.
  interpolation: { escapeValue: false },
});

export { i18n };
