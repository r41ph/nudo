import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enGB from '@web/locales/en-GB.json';

export const DEFAULT_LOCALE = 'en-GB';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof enGB };
  }
}

void i18n.use(initReactI18next).init({
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  resources: { [DEFAULT_LOCALE]: { translation: enGB } },
  // Strings must be ready for the first render, not after a timeout.
  initAsync: false,
  // React already escapes what it renders.
  interpolation: { escapeValue: false },
});

export { i18n };
