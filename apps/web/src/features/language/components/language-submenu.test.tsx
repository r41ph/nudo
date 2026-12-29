import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { Toaster } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { useLogout } from '@web/features/auth/hooks/use-logout';
import { tokenAtom, userAtom } from '@web/features/auth/state/auth.store';
import { LanguageSubmenu } from '@web/features/language/components/language-submenu';
import { useLanguage } from '@web/features/language/hooks/use-language';
import { getStoredUser, setStoredUser, setToken } from '@web/shared/lib/auth';
import { i18n } from '@web/shared/lib/i18n';
import { MOCK_TOKEN, MOCK_USER } from '@web/test/mocks/fixtures';
import { server } from '@web/test/mocks/server';
import { createStore, renderWithProviders } from '@web/test/test-utils';

function Shell() {
  useLanguage();
  const { logout } = useLogout();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger>Account</DropdownMenuTrigger>
        <DropdownMenuContent>
          <LanguageSubmenu />
        </DropdownMenuContent>
      </DropdownMenu>
      <button onClick={logout}>Leave</button>
      <Toaster />
    </>
  );
}

function renderSignedIn(locale: string | null) {
  const user = { ...MOCK_USER, locale };
  setToken(MOCK_TOKEN);
  setStoredUser(user);
  const store = createStore();
  store.set(tokenAtom, MOCK_TOKEN);
  store.set(userAtom, user);
  return renderWithProviders(<Shell />, { store });
}

function serveLocale(locale: string | null) {
  server.use(
    graphql.query('GetUserLocale', () =>
      HttpResponse.json({ data: { userById: { id: MOCK_USER.id, locale } } })
    )
  );
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => (resolve = r));
  return { promise, resolve };
}

// Saves wait for release(), in the order they arrive.
function holdSaves() {
  const received: (string | null)[] = [];
  const gates: ReturnType<typeof deferred>[] = [];
  const failing = new Set<string | null>();
  server.use(
    graphql.mutation('SetLocale', async ({ variables }) => {
      const gate = deferred();
      gates.push(gate);
      received.push(variables.locale);
      await gate.promise;
      if (failing.has(variables.locale)) {
        return HttpResponse.json({ errors: [{ message: 'boom' }] });
      }
      return HttpResponse.json({
        data: {
          setLocale: { user: { id: MOCK_USER.id, locale: variables.locale } },
        },
      });
    })
  );
  return {
    received,
    fail: (locale: string | null) => failing.add(locale),
    release: async (index: number) => {
      await waitFor(() => expect(gates.length).toBeGreaterThan(index));
      gates[index].resolve();
    },
  };
}

async function openLanguages() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Account' }));
  (
    await screen.findByRole('menuitem', { name: /^(Language|Idioma)$/ })
  ).focus();
  await user.keyboard('{ArrowRight}');
  await screen.findAllByRole('menuitemradio');
  return user;
}

async function pick(name: string) {
  const user = await openLanguages();
  screen.getByRole('menuitemradio', { name }).focus();
  await user.keyboard('{Enter}');
}

beforeEach(() => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-GB']);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('LanguageSubmenu', () => {
  it('names each language in itself and marks the saved one', async () => {
    serveLocale('es-ES');
    renderSignedIn('es-ES');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));

    await openLanguages();

    const english = screen.getByRole('menuitemradio', { name: 'English' });
    const spanish = screen.getByRole('menuitemradio', { name: 'Español' });
    expect(english).toHaveAttribute('lang', 'en-GB');
    expect(english).not.toBeChecked();
    expect(spanish).toHaveAttribute('lang', 'es-ES');
    expect(spanish).toBeChecked();
  });

  it('marks Browser default when the saved language is not supported', async () => {
    serveLocale('fr-FR');
    renderSignedIn('fr-FR');

    await openLanguages();

    expect(
      screen.getByRole('menuitemradio', { name: 'Browser default' })
    ).toBeChecked();
  });

  it('changes the interface before the save finishes, then stores it', async () => {
    const saves = holdSaves();
    renderSignedIn(null);

    await pick('Español');

    await waitFor(() => expect(i18n.language).toBe('es-ES'));
    await waitFor(() => expect(saves.received).toEqual(['es-ES']));
    expect(getStoredUser()?.locale).toBeNull();

    await saves.release(0);

    await waitFor(() => expect(getStoredUser()?.locale).toBe('es-ES'));
    expect(i18n.language).toBe('es-ES');
  });

  it('saves null for Browser default', async () => {
    serveLocale('es-ES');
    const saves = holdSaves();
    renderSignedIn('es-ES');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));

    await pick('Idioma del navegador');
    await waitFor(() => expect(i18n.language).toBe('en-GB'));
    await saves.release(0);

    await waitFor(() => expect(getStoredUser()?.locale).toBeNull());
    expect(saves.received).toEqual([null]);
  });

  it('goes back to the saved language and says so when the save fails', async () => {
    const saves = holdSaves();
    saves.fail('es-ES');
    renderSignedIn(null);

    await pick('Español');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));
    await saves.release(0);

    expect(
      await screen.findByText("Couldn't save your language. Please try again.")
    ).toBeInTheDocument();
    expect(i18n.language).toBe('en-GB');
    expect(getStoredUser()?.locale).toBeNull();
  });

  it('keeps the pick when the read on app start answers late', async () => {
    const read = deferred();
    const answered = vi.fn();
    server.use(
      graphql.query('GetUserLocale', async () => {
        await read.promise;
        answered();
        return HttpResponse.json({
          data: { userById: { id: MOCK_USER.id, locale: null } },
        });
      })
    );
    const saves = holdSaves();
    renderSignedIn(null);

    await pick('Español');
    await saves.release(0);
    await waitFor(() => expect(getStoredUser()?.locale).toBe('es-ES'));
    read.resolve();
    await waitFor(() => expect(answered).toHaveBeenCalled());
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(i18n.language).toBe('es-ES');
    expect(getStoredUser()?.locale).toBe('es-ES');
  });

  it('sends two quick picks one at a time and ends on the second', async () => {
    serveLocale('es-ES');
    const saves = holdSaves();
    renderSignedIn('es-ES');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));

    await pick('English');
    await waitFor(() => expect(i18n.language).toBe('en-GB'));
    await pick('Español');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));
    expect(saves.received).toEqual(['en-GB']);

    await saves.release(0);
    await waitFor(() => expect(saves.received).toEqual(['en-GB', 'es-ES']));
    expect(i18n.language).toBe('es-ES');
    await saves.release(1);

    await waitFor(() => expect(getStoredUser()?.locale).toBe('es-ES'));
    expect(i18n.language).toBe('es-ES');
  });

  it('goes back to the first of two quick picks when the second fails', async () => {
    const saves = holdSaves();
    saves.fail(null);
    renderSignedIn(null);

    await pick('Español');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));
    await pick('Idioma del navegador');
    await waitFor(() => expect(i18n.language).toBe('en-GB'));
    await saves.release(0);
    await saves.release(1);

    expect(
      await screen.findByText(
        'No se ha podido guardar el idioma. Inténtalo de nuevo.'
      )
    ).toBeInTheDocument();
    expect(i18n.language).toBe('es-ES');
    expect(getStoredUser()?.locale).toBe('es-ES');
  });

  it('says nothing about a failed pick that a newer one replaced', async () => {
    const saves = holdSaves();
    saves.fail('es-ES');
    renderSignedIn(null);

    await pick('Español');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));
    await pick('English');
    await saves.release(0);
    await saves.release(1);

    await waitFor(() => expect(getStoredUser()?.locale).toBe('en-GB'));
    expect(i18n.language).toBe('en-GB');
    expect(screen.queryByText(/Couldn't save/)).not.toBeInTheDocument();
  });

  it("uses the browser's language after signing out during a save", async () => {
    holdSaves();
    renderSignedIn(null);
    await pick('Español');
    await waitFor(() => expect(i18n.language).toBe('es-ES'));

    await userEvent.click(screen.getByRole('button', { name: 'Leave' }));

    await waitFor(() => expect(i18n.language).toBe('en-GB'));
  });
});
