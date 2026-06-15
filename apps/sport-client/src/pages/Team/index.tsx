import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { getTeamPublic, listMyTeamJoinRequests, type TeamPublic } from '@shared/api/teamsApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { useAuthStore } from '@shared/state/authStore';
import { UserAvatar } from '@shared/ui/UserAvatar';

function displayName(u: { name: string; firstName?: string | null; lastName?: string | null }) {
  const fn = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
  return fn || u.name;
}

export function TeamPage() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const [team, setTeam] = useState<TeamPublic | null>(null);
  const [pendingJoinCount, setPendingJoinCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tid = id ?? '';

  useEffect(() => {
    if (!tid) return;
    let m = true;
    getTeamPublic(tid)
      .then((data) => {
        if (m) setTeam(data);
      })
      .catch((err: unknown) => {
        if (m) setError(getApiErrorMessage(err, 'Команда не найдена'));
      })
      .finally(() => {
        if (m) setLoading(false);
      });
    return () => {
      m = false;
    };
  }, [tid]);

  useEffect(() => {
    if (!user || !team || team.captain.id !== user.id) {
      setPendingJoinCount(0);
      return;
    }
    let m = true;
    listMyTeamJoinRequests()
      .then((requests) => {
        if (!m) return;
        setPendingJoinCount(
          requests.filter((request) => request.status === 'pending' && request.teamId === team.id).length,
        );
      })
      .catch(() => {
        if (m) setPendingJoinCount(0);
      });
    return () => {
      m = false;
    };
  }, [user, team]);

  if (!tid) return <Navigate to="/tournaments" replace />;

  if (loading) {
    return (
      <main className="container py-10">
        <p className="text-sm text-slate-500">Загрузка команды...</p>
      </main>
    );
  }

  if (error || !team) {
    return (
      <main className="container py-10">
        <p className="text-sm text-rose-600">{error ?? 'Не найдено'}</p>
      </main>
    );
  }

  return (
    <main className="container py-8">
      <nav className="text-xs text-slate-500">
        <Link to="/tournaments" className="font-semibold text-sky-700 hover:text-sky-800">
          Турниры
        </Link>
        <span className="mx-1">/</span>
        <span>{team.name}</span>
      </nav>

      <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="h-2 bg-gradient-to-r from-sky-500 via-emerald-500 to-violet-500" />
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[180px_minmax(0,1fr)]">
          <div>
            {team.imageUrl ? (
              <img
                src={resolveMediaUrl(team.imageUrl) ?? ''}
                alt=""
                className="h-36 w-36 rounded-3xl object-cover shadow-lg ring-1 ring-slate-200 sm:h-44 sm:w-44"
              />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-100 to-emerald-100 text-5xl font-black text-sky-800 shadow-inner sm:h-44 sm:w-44">
                {team.name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Команда</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{team.name}</h1>
            <p className="mt-2 text-sm text-slate-500">Создана {new Date(team.createdAt).toLocaleDateString()}</p>
            {team.description ? (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">{team.description}</p>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-slate-500">Команда пока не добавила описание.</p>
            )}
            <Link
              to={`/users/${team.captain.id}`}
              className="mt-5 inline-flex items-center gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm transition hover:border-amber-200 hover:bg-amber-100"
            >
              <UserAvatar
                name={displayName(team.captain)}
                avatarUrl={team.captain.avatarUrl}
                seed={team.captain.id}
                className="h-10 w-10 text-sm"
              />
              <span>
                <span className="block text-xs font-bold uppercase tracking-wide text-amber-700">Капитан</span>
                <span className="font-bold text-slate-900">{displayName(team.captain)}</span>
              </span>
            </Link>
            {user?.id === team.captain.id && pendingJoinCount > 0 ? (
              <Link
                to="/profile/requests"
                className="mt-4 inline-flex rounded-xl bg-amber-100 px-4 py-2 text-sm font-bold text-amber-900 hover:bg-amber-200"
              >
                Заявки на вступление ({pendingJoinCount})
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900">Игроки</h2>
            <p className="mt-1 text-xs text-slate-500">Нажмите на игрока, чтобы открыть его профиль.</p>
          </div>
          <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
            {team.members.length} участников
          </span>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.members.map((mem) => (
            <li key={mem.id}>
              <Link
                to={`/users/${mem.id}`}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 transition hover:border-sky-200 hover:bg-white hover:shadow-md"
              >
                <UserAvatar name={displayName(mem)} avatarUrl={mem.avatarUrl} seed={mem.id} className="h-12 w-12 text-sm" />
                <div>
                  <div className="font-semibold text-slate-900">{displayName(mem)}</div>
                  {mem.id === team.captain.id ? (
                    <div className="text-xs font-bold text-amber-700">Капитан</div>
                  ) : (
                    <div className="text-xs text-slate-500">Игрок команды</div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
