import { createBrowserRouter } from 'react-router';

import { GuestRoute } from '@/components/shared/GuestRoute';
import { NotFoundPage } from '@/components/shared/NotFoundPage';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { AppLayout } from '@/layout/ProtectedLayout';
import { LoginPage } from '@/pages/auth/Login';
import { RegisterPage } from '@/pages/auth/Register';
import { PageDetailPage } from '@/pages/page/PageDetail';
import { WorkspacePage } from '@/pages/workspace/Workspace';

export const router = createBrowserRouter([
  {
    element: <GuestRoute />,
    children: [
      {
        path: '/login',
        element: <LoginPage />,
      },
      {
        path: '/register',
        element: <RegisterPage />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: '/',
            element: <WorkspacePage />,
          },
          {
            path: '/pages/:pageId',
            element: <PageDetailPage />,
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
