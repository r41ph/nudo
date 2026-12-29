import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { userIdAtom } from '@web/features/auth/state/auth.store';
import {
  SET_LOCALE,
  setLocaleMutationKey,
  userLocaleQueryKey,
  type UserLocaleData,
} from '@web/features/language/api/language.api';
import { graphqlClient } from '@web/shared/lib/graphql-client';

// A component, not a string: the toast opens just before the interface goes
// back to the previous language, and has to follow it.
function SaveError() {
  const { t } = useTranslation();
  return t('language.saveError');
}

export function useSetLocale() {
  const queryClient = useQueryClient();
  const userId = useAtomValue(userIdAtom) ?? undefined;
  const mutationKey = setLocaleMutationKey(userId);

  return useMutation({
    mutationKey,
    // One at a time, so quick picks are saved in the order they were made.
    scope: { id: 'set-locale' },
    mutationFn: (locale: string | null) =>
      graphqlClient.request(SET_LOCALE, { locale }),
    onSuccess: async (_data, locale) => {
      if (!userId) return;
      const queryKey = userLocaleQueryKey(userId);
      // A read still on its way may hold the language from before this save.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<UserLocaleData>(queryKey, {
        userById: { id: userId, locale },
      });
    },
    onError: () => {
      // This save still counts as pending here. Any other is a newer pick,
      // which makes this failure irrelevant to the user.
      if (queryClient.isMutating({ mutationKey }) > 1) return;
      toast.error(<SaveError />, { id: 'language-save-error' });
    },
  });
}
