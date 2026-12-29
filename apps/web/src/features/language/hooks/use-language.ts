import { useEffect, useLayoutEffect } from 'react';
import { useUserLocale } from '@web/features/language/hooks/use-user-locale';
import { setStoredLocale } from '@web/shared/lib/auth';
import { i18n } from '@web/shared/lib/i18n';
import { pickLocale } from '@web/shared/lib/locale';

// Keeps the interface in the signed-in user's language, or the browser's.
export function useLanguage() {
  const { choice, saved } = useUserLocale();
  const locale = pickLocale(choice);

  // The next visit reads this before its first render.
  useEffect(() => {
    if (saved !== undefined) setStoredLocale(saved);
  }, [saved]);

  // Layout effect: signing in or out never paints the previous language.
  useLayoutEffect(() => {
    void i18n.changeLanguage(locale);
  }, [locale]);
}
