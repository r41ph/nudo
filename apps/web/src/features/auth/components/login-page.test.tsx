import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useLocation, useNavigate } from 'react-router-dom';
import { LoginPage } from '@web/features/auth/components/login-page';
import { renderWithProviders, createStore } from '@web/test/test-utils';
import { tokenAtom, userAtom } from '@web/features/auth/state/auth.store';
import { i18n } from '@web/shared/lib/i18n';
import { server } from '@web/test/mocks/server';

describe('LoginPage', () => {
  it('renders the sign-in form by default', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Display Name/)).not.toBeInTheDocument();
  });

  it('puts the form in the main landmark', () => {
    renderWithProviders(<LoginPage />);
    expect(
      within(screen.getByRole('main')).getByRole('button', { name: 'Sign In' })
    ).toBeInTheDocument();
  });

  it('toggles between the forms through the address, keeping what was typed', async () => {
    const user = userEvent.setup();
    function Address() {
      const navigate = useNavigate();
      return (
        <>
          <output>{useLocation().pathname}</output>
          <button onClick={() => navigate(-1)}>Back</button>
        </>
      );
    }
    renderWithProviders(
      <>
        <LoginPage />
        <Address />
      </>,
      { initialRoute: '/login' }
    );
    await user.type(screen.getByLabelText('Email'), 'test@example.com');

    await user.click(screen.getByRole('button', { name: 'Register' }));
    expect(screen.getByRole('status')).toHaveTextContent('/register');
    expect(screen.getByText('Create Account')).toBeInTheDocument();
    expect(screen.getByLabelText(/Display Name/)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('test@example.com');

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('status')).toHaveTextContent('/login');
    expect(screen.queryByText('Create Account')).not.toBeInTheDocument();
  });

  it('submits login and updates atoms on success', async () => {
    const user = userEvent.setup();
    const store = createStore();
    renderWithProviders(<LoginPage />, { store, initialRoute: '/login' });

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(store.get(tokenAtom)).toBe('fake-jwt-token-for-testing');
    });
    expect(store.get(userAtom)).toMatchObject({
      email: 'test@example.com',
    });
  });

  async function submit(button: 'Sign In' | 'Register') {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);
    if (button === 'Register') await user.click(screen.getByText('Register'));
    await user.type(screen.getByLabelText('Email'), 'wrong@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: button }));
  }

  it.each([
    ['missing_credentials', 400, 'Email and password are required'],
    ['invalid_credentials', 401, 'Invalid credentials'],
    ['rate_limited', 429, 'Too many requests, please try again later'],
    ['internal_error', 500, 'Something went wrong'],
    ['a_code_from_the_future', 400, 'Something went wrong'],
  ])('shows a message for the %s error', async (error, status, message) => {
    server.use(
      http.post('*/auth/login', () => HttpResponse.json({ error }, { status }))
    );

    await submit('Sign In');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('says so when the email is already registered', async () => {
    server.use(
      http.post('*/auth/register', () =>
        HttpResponse.json({ error: 'email_taken' }, { status: 409 })
      )
    );

    await submit('Register');

    expect(
      await screen.findByText('Email already registered')
    ).toBeInTheDocument();
  });

  it('registers with the language of the page', async () => {
    await i18n.changeLanguage('es-ES');
    const sent = vi.fn();
    server.use(
      http.post('*/auth/register', async ({ request }) => {
        sent(await request.json());
        return HttpResponse.json({ error: 'internal_error' }, { status: 500 });
      })
    );
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.click(screen.getByText('Registrarse'));
    await user.type(
      screen.getByLabelText('Correo electrónico'),
      'nueva@example.com'
    );
    await user.type(screen.getByLabelText('Contraseña'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Registrarse' }));

    await waitFor(() =>
      expect(sent).toHaveBeenCalledWith({
        email: 'nueva@example.com',
        password: 'password123',
        locale: 'es-ES',
      })
    );
  });

  it('shows the generic message when the response is not JSON', async () => {
    server.use(
      http.post('*/auth/login', () =>
        HttpResponse.html('<h1>Bad Gateway</h1>', { status: 502 })
      )
    );

    await submit('Sign In');

    expect(await screen.findByText('Something went wrong')).toBeInTheDocument();
  });

  it('shows our own message when the API cannot be reached', async () => {
    server.use(http.post('*/auth/login', () => HttpResponse.error()));

    await submit('Sign In');

    expect(
      await screen.findByText(
        "Couldn't reach nudo. Check your connection and try again."
      )
    ).toBeInTheDocument();
  });

  it('shows loading state while submitting', async () => {
    server.use(
      http.post('*/auth/login', async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return HttpResponse.json({
          token: 'tok',
          user: { id: '1', email: 'a@b.com', displayName: null },
        });
      })
    );

    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });
});
