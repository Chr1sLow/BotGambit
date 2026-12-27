import type { RouteObject } from 'react-router';
import { AppShell } from './components/AppShell/AppShell.tsx';
import { NotFound } from './components/NotFound/NotFound.tsx';
import { AuthLayout } from './features/auth/AuthLayout/AuthLayout.tsx';
import { AuthPage } from './features/auth/AuthPage/AuthPage.tsx';
import { EnginesPage } from './features/engines/EnginesPage/EnginesPage.tsx';
import { MatchPage } from './features/match/MatchPage/MatchPage.tsx';
import { MatchesPage } from './features/matches/MatchesPage/MatchesPage.tsx';

export const routes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      { path: '/signin', element: <AuthPage key="signin" mode="signin" /> },
      { path: '/signup', element: <AuthPage key="signup" mode="signup" /> },
    ],
  },
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <MatchesPage /> },
      { path: '/engines', element: <EnginesPage /> },
      { path: '/matches/:id', element: <MatchPage /> },
      { path: '*', element: <NotFound what="Page" /> },
    ],
  },
];
