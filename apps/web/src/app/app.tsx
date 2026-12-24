import { useTranslation } from 'react-i18next';
import AppRoutes from '@web/app/routes/router';
import { Toaster } from 'sonner';
import { useApplyTheme } from '@web/shared/hooks/use-theme';

function App() {
  const { t } = useTranslation();
  useApplyTheme();

  return (
    <>
      <AppRoutes />
      <Toaster
        position="top-center"
        containerAriaLabel={t('common.notifications')}
        toastOptions={{
          classNames: {
            error: '!text-red-600 border-red-200',
          },
        }}
      />
    </>
  );
}

export default App;
