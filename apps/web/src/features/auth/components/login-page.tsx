import { useState } from 'react';
import { Navigate, useMatch, useNavigate } from 'react-router-dom';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';
import { AuthError } from '@web/features/auth/api/auth.api';
import { isAuthenticatedAtom } from '@web/features/auth/state/auth.store';
import { useAuth } from '@web/features/auth/hooks/use-auth';
import { APP_HOME } from '@web/shared/lib/routes';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@ui/components/ui/card';

export function LoginPage() {
  const { t, i18n } = useTranslation();
  const isAuthenticated = useAtomValue(isAuthenticatedAtom);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const isRegister = useMatch('/register') !== null;
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const mutation = isRegister ? register : login;
  const { isPending, error } = mutation;

  if (isAuthenticated) return <Navigate to={APP_HOME} replace />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) {
      register.mutate({
        email,
        password,
        displayName: displayName || undefined,
        locale: i18n.language,
      });
    } else {
      login.mutate({ email, password });
    }
  };

  const errorReason = error instanceof AuthError ? error.reason : 'generic';

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-center text-2xl">
            {isRegister ? t('auth.createAccount') : t('auth.signIn')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <div
              role="alert"
              className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {t(`errors.${errorReason}`)}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t('auth.email')}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t('auth.password')}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {isRegister && (
              <div className="space-y-2">
                <Label htmlFor="displayName">{t('auth.displayName')}</Label>
                <Input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            )}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending
                ? t('common.loading')
                : isRegister
                  ? t('auth.register')
                  : t('auth.signIn')}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isRegister ? t('auth.hasAccount') : t('auth.noAccount')}{' '}
            <button
              type="button"
              onClick={() => navigate(isRegister ? '/login' : '/register')}
              className="text-primary hover:underline"
            >
              {isRegister ? t('auth.signIn') : t('auth.register')}
            </button>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
