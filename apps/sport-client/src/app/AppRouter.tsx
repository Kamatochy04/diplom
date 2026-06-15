import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactElement } from 'react';
import { useEffect } from 'react';
import { Footer } from '@widgets/Footer/Footer';
import { TopBar } from '@widgets/TopBar/TopBar';

import { HomePage } from '@pages/Home/index';
import { ProfilePage } from '@pages/Profile/index';
import { ProfileEventsPage } from '@pages/ProfileEvents';
import { ProfileRequestsPage } from '@pages/ProfileRequests';
import { ProfileTeamsPage } from '@pages/ProfileTeams';
import { ProfileTournamentMatchesPage } from '@pages/ProfileTournamentMatches';
import { RegisterPage } from '@pages/Register';
import { LoginPage } from '@pages/Login';
import { TournamentsListPage } from '@pages/Tournaments';
import { CreateTournamentPage } from '@pages/CreateTournament';
import { TournamentPage } from '@pages/Tournament';
import { TeamPage } from '@pages/Team';
import { PublicUserPage } from '@pages/PublicUser';
import { MatchesPage } from '@pages/Matches';
import { MatchPage } from '@pages/Match';
import { NotificationsPage } from '@pages/Notifications';
import { ArticlesPage } from '@pages/Articles';
import { ArticlePage } from '@pages/Article';
import { LiveTournamentsPage } from '@pages/LiveTournaments';
import { LiveTournamentPage } from '@pages/LiveTournament';
import { useAuthStore } from '@shared/state/authStore';
import { canCreateEvents } from '@shared/lib/canCreateEvents';
import { ToastProvider } from '@shared/ui/ToastProvider';

function RequireAuth({ children }: { children: ReactElement }) {
  const { token } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function RequireVerifiedOrganizer({ children }: { children: ReactElement }) {
  const { token, user } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  if (!user) return <Navigate to="/login" replace />;
  if (canCreateEvents(user)) return children;
  return <Navigate to="/profile" replace />;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

function AppLayout() {
  const { pathname } = useLocation();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {!isAuthPage ? <TopBar /> : null}
      <div className={isAuthPage ? 'flex-1 bg-slate-950' : 'flex-1'}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/articles" element={<ArticlesPage />} />
          <Route path="/articles/:slug" element={<ArticlePage />} />
          <Route path="/live-tournaments" element={<LiveTournamentsPage />} />
          <Route path="/live-tournaments/:id" element={<LiveTournamentPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/profile"
            element={
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            }
          />
          <Route
            path="/profile/tournaments"
            element={
              <RequireAuth>
                <ProfileEventsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/profile/teams"
            element={
              <RequireAuth>
                <ProfileTeamsPage />
              </RequireAuth>
            }
          />
          <Route path="/profile/my-teams" element={<Navigate to="/profile/teams" replace />} />
          <Route
            path="/profile/requests"
            element={
              <RequireAuth>
                <ProfileRequestsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/profile/tournament-matches"
            element={
              <RequireAuth>
                <ProfileTournamentMatchesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <NotificationsPage />
              </RequireAuth>
            }
          />
          <Route path="/tournaments" element={<TournamentsListPage />} />
          <Route
            path="/tournaments/create"
            element={
              <RequireVerifiedOrganizer>
                <CreateTournamentPage />
              </RequireVerifiedOrganizer>
            }
          />
          <Route path="/tournaments/:id" element={<TournamentPage />} />
          <Route path="/teams/:id" element={<TeamPage />} />
          <Route path="/users/:id" element={<PublicUserPage />} />
          <Route path="/matches" element={<MatchesPage />} />
          <Route path="/matches/:id" element={<MatchPage />} />
          <Route path="*" element={<Navigate to="/tournaments" replace />} />
        </Routes>
      </div>
      {!isAuthPage ? <Footer /> : null}
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <ScrollToTop />
        <AppLayout />
      </ToastProvider>
    </BrowserRouter>
  );
}

