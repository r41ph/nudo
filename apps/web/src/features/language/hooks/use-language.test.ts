import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, waitFor } from '@testing-library/react';
import { graphql, http, HttpResponse } from 'msw';
import { useAuth } from '@web/features/auth/hooks/use-auth';
import { useLogout } from '@web/features/auth/hooks/use-logout';
import { tokenAtom, userAtom } from '@web/features/auth/state/auth.store';
import { useLanguage } from '@web/features/language/hooks/use-language';
import { getStoredUser, setStoredUser, setToken } from '@web/shared/lib/auth';
import { i18n } from '@web/shared/lib/i18n';
import { MOCK_TOKEN, MOCK_USER } from '@web/test/mocks/fixtures';
import { server } from '@web/test/mocks/server';
import { createStore, renderHookWithProviders } from '@web/test/test-utils';

function useSession() {
  useLanguage();
  return { ...useAuth(), ...useLogout() };
}

function serveLocale(locale: string | null) {
  server.use(
    graphql.query('GetUserLocale', () =>
      HttpResponse.json({ data: { userById: { id: MOCK_USER.id, locale } } })
    )
  );
}

function renderSignedIn(locale: string | null) {
  const user = { ...MOCK_USER, locale };
  setToken(MOCK_TOKEN);
  setStoredUser(user);
  const store = createStore();
  store.set(tokenAtom, MOCK_TOKEN);
  store.set(userAtom, user);
  return renderHookWithProviders(() => useSession(), { store });
}

beforeEach(() => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-GB']);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useLanguage', () => {
  it("applies the account's choice on signing in", async () => {
    serveLocale('es-ES');
    server.use(
      http.post('*/auth/login', () =>
        HttpResponse.json({
          token: MOCK_TOKEN,
          user: { ...MOCK_USER, locale: 'es-ES' },
        })
      )
    );
    const { result } = renderHookWithProviders(() => useSession());
    expect(i18n.language).toBe('en-GB');

    act(() =>
      result.current.login.mutate({
        email: 'test@example.com',
        password: 'password123',
      })
    );

    await waitFor(() => expect(i18n.language).toBe('es-ES'));
  });

  it("goes back to the browser's language on signing out", async () => {
    serveLocale('es-ES');
    const { result } = renderSignedIn('es-ES');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));

    act(() => result.current.logout());

    expect(i18n.language).toBe('en-GB');
    expect(getStoredUser()).toBeNull();
  });

  it.each([
    ['es-ES', null, 'es-ES'],
    [null, 'es-ES', 'en-GB'],
  ])(
    'applies %s, saved on another device, over %s',
    async (saved, stored, expected) => {
      serveLocale(saved);
      renderSignedIn(stored);

      await waitFor(() => expect(getStoredUser()?.locale).toBe(saved));
      expect(i18n.language).toBe(expected);
    }
  );

  it('keeps the stored choice when the read fails', async () => {
    server.use(
      graphql.query('GetUserLocale', () =>
        HttpResponse.json({ errors: [{ message: 'boom' }] })
      )
    );
    const { queryClient } = renderSignedIn('es-ES');

    await waitFor(() =>
      expect(
        queryClient.getQueryState(['userLocale', MOCK_USER.id])?.status
      ).toBe('error')
    );
    expect(i18n.language).toBe('es-ES');
    expect(getStoredUser()?.locale).toBe('es-ES');
  });

  it('asks for nothing while signed out', async () => {
    const asked = vi.fn();
    server.use(
      graphql.query('GetUserLocale', () => {
        asked();
        return HttpResponse.json({ data: { userById: null } });
      })
    );
    const { queryClient } = renderHookWithProviders(() => useSession());

    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(asked).not.toHaveBeenCalled();
  });
});
