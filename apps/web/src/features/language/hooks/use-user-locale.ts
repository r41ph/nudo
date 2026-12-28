import { useMutationState, useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import {
  isAuthenticatedAtom,
  userAtom,
} from '@web/features/auth/state/auth.store';
import {
  GET_USER_LOCALE,
  setLocaleMutationKey,
  userLocaleQueryKey,
  type UserLocaleData,
} from '@web/features/language/api/language.api';
import { graphqlClient } from '@web/shared/lib/graphql-client';

// `saved` is undefined until the server answers. `choice` is what to show now.
export function useUserLocale() {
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
  const saved = data?.userById?.locale;

  // Read from the save itself, not written to the cache early: a failed save
  // then falls back to the last saved language with nothing to undo.
  const picks = useMutationState({
    filters: {
      mutationKey: setLocaleMutationKey(user?.id),
      status: 'pending',
    },
    select: (mutation) => mutation.state.variables as string | null,
  });

  const known = saved === undefined ? user?.locale : saved;
  const choice = picks.length > 0 ? picks[picks.length - 1] : known;

  return { choice, saved };
}
