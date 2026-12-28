import { useEffect, useLayoutEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import {
  isAuthenticatedAtom,
  userAtom,
} from '@web/features/auth/state/auth.store';
import {
  GET_USER_LOCALE,
  userLocaleQueryKey,
  type UserLocaleData,
} from '@web/features/language/api/language.api';
import { setStoredLocale } from '@web/shared/lib/auth';
import { graphqlClient } from '@web/shared/lib/graphql-client';
import { i18n } from '@web/shared/lib/i18n';
import { pickLocale } from '@web/shared/lib/locale';

// Keeps the interface in the signed-in user's language, or the browser's.
export function useLanguage() {
  const isAuthenticated = useAtomValue(isAuthenticatedAtom);
  const user = useAtomValue(userAtom);

  // Picks up a choice made on another device. If it fails, the stored choice
  // stays in use, so there is nothing to tell the user.
  const { data } = useQuery({
    queryKey: userLocaleQueryKey(user?.id),
    queryFn: () =>
      graphqlClient.request<UserLocaleData>(GET_USER_LOCALE, { id: user?.id }),
    enabled: isAuthenticated && !!user,
  });

  const saved = data?.userById;
  const locale = pickLocale(saved ? saved.locale : user?.locale);

  // The next visit reads this before its first render.
  useEffect(() => {
    if (saved) setStoredLocale(saved.locale);
  }, [saved]);

  // Layout effect: signing in or out never paints the previous language.
  useLayoutEffect(() => {
    void i18n.changeLanguage(locale);
  }, [locale]);
}
