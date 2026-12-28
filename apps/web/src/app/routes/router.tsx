import { lazy, Suspense } from 'react';
import { Navigate, Routes, Route, Outlet } from 'react-router-dom';
import { AppLayout } from '@web/layouts/app-layout';
import { WorkspaceLayout } from '@web/layouts/workspace-layout';
import { LoginPage } from '@web/features/auth/components/login-page';
import { ProjectLayout } from '@web/features/project/components/project-layout';
import { ProjectRedirect } from '@web/features/project/components/project-redirect';
import { APP_HOME } from '@web/shared/lib/routes';

const DocumentPage = lazy(() =>
  import('@web/features/document/components/document-page').then((m) => ({
    default: m.DocumentPage,
  }))
);

const PlotPage = lazy(() =>
  import('@web/features/plot/components/plot-page').then((m) => ({
    default: m.PlotPage,
  }))
);

const HomePage = lazy(() =>
  import('@web/features/home/components/home-page').then((m) => ({
    default: m.HomePage,
  }))
);

function AppShell() {
  return (
    <ProjectLayout>
      <AppLayout>
        <WorkspaceLayout>
          <Suspense>
            <Outlet />
          </Suspense>
        </WorkspaceLayout>
      </AppLayout>
    </ProjectLayout>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<LoginPage />} />
      <Route path={APP_HOME} element={<ProjectRedirect />} />
      <Route path="/" element={<Navigate to={APP_HOME} replace />} />
      <Route path="/project/:projectId" element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="document/:documentId" element={<DocumentPage />} />
        <Route path="plot" element={<PlotPage />} />
      </Route>
    </Routes>
  );
}
