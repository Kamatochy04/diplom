import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
  listMyTeamJoinRequests,
  listMyTeams,
  respondTeamJoinRequest,
  type Team,
  type TeamJoinRequest,
} from '@shared/api/teamsApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { useAuthStore } from '@shared/state/authStore';

function displayName(user: TeamJoinRequest['user']) {
  if (!user) return 'Пользователь';
  return [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.name;
}

export function ProfileTeamsPage() {
  const { user } = useAuthStore();
  const [teams, setTeams] = useState<Team[]>([]);
  const [requests, setRequests] = useState<TeamJoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [myTeams, joinRequests] = await Promise.all([listMyTeams(), listMyTeamJoinRequests()]);
      setTeams(myTeams);
      setRequests(joinRequests);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось загрузить команды'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const captainTeamIds = useMemo(
    () => new Set(teams.filter((team) => team.captainUserId === user?.id).map((team) => team.id)),
    [teams, user?.id],
  );
  const createdTeams = teams.filter((team) => team.captainUserId === user?.id);
  const memberTeams = teams.filter((team) => team.captainUserId !== user?.id);
  const pendingRequests = requests.filter((request) => request.status === 'pending');
  const archivedRequests = requests.filter((request) => request.status !== 'pending');
  const pendingCountByTeam = useMemo(() => {
    const map = new Map<string, number>();
    for (const request of pendingRequests) {
      map.set(request.teamId, (map.get(request.teamId) ?? 0) + 1);
    }
    return map;
  }, [pendingRequests]);

  async function onRespond(requestId: string, status: 'accepted' | 'declined') {
    setSavingId(requestId);
    setError(null);
    setMessage(null);
    try {
      const updated = await respondTeamJoinRequest(requestId, status);
      setRequests((prev) => prev.map((request) => (request.id === requestId ? updated : request)));
      if (status === 'accepted') await load();
      setMessage(status === 'accepted' ? 'Игрок добавлен в команду.' : 'Заявка отклонена.');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось рассмотреть заявку'));
    } finally {
      setSavingId(null);
    }
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="container py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">Профиль / команды</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Мои команды</h1>
          <p className="mt-2 text-sm text-slate-600">
            Здесь видны команды, которые вы создали или в которых участвуете. Капитаны принимают заявки игроков здесь.
          </p>
        </div>
        <Link to="/profile" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Назад в профиль
        </Link>
      </div>

      {loading ? <p className="mt-8 text-sm text-slate-500">Загрузка...</p> : null}
      {message ? <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</p> : null}
      {error ? <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p> : null}

      {!loading ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-slate-900">Команды, которые вы создали</h2>
              {createdTeams.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  Вы пока не создавали команды. Создать команду можно при заявке на турнир.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {createdTeams.map((team) => (
                    <TeamCard
                      key={team.id}
                      team={team}
                      isCaptain
                      pendingJoinCount={pendingCountByTeam.get(team.id) ?? 0}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-slate-900">Команды, где вы участник</h2>
              {memberTeams.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  Вы пока не состоите в других командах.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {memberTeams.map((team) => (
                    <TeamCard
                      key={team.id}
                      team={team}
                      isCaptain={captainTeamIds.has(team.id)}
                      pendingJoinCount={pendingCountByTeam.get(team.id) ?? 0}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-black text-slate-900">Заявки в команду</h2>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-black text-amber-800">
                  {pendingRequests.length}
                </span>
              </div>
              {pendingRequests.length === 0 ? (
                <p className="mt-4 text-sm text-slate-600">Новых заявок пока нет.</p>
              ) : (
                <div className="mt-4 grid gap-3">
                  {pendingRequests.map((request) => (
                    <JoinRequestCard
                      key={request.id}
                      request={request}
                      saving={savingId === request.id}
                      onRespond={onRespond}
                    />
                  ))}
                </div>
              )}
            </section>

            {archivedRequests.length > 0 ? (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-black text-slate-900">Рассмотренные заявки</h2>
                <div className="mt-3 grid gap-2">
                  {archivedRequests.slice(0, 6).map((request) => (
                    <div key={request.id} className="rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span className="font-bold text-slate-900">{displayName(request.user)}</span> в команду{' '}
                      <span className="font-bold">{request.team?.name ?? 'Команда'}</span>: {request.status === 'accepted' ? 'принято' : 'отклонено'}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      ) : null}
    </main>
  );
}

function TeamCard({
  team,
  isCaptain,
  pendingJoinCount = 0,
}: {
  team: Team;
  isCaptain: boolean;
  pendingJoinCount?: number;
}) {
  return (
    <Link to={`/teams/${team.id}`} className="group rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-sky-200 hover:bg-white hover:shadow-sm">
      <div className="flex items-start gap-3">
        {team.imageUrl ? (
          <img src={resolveMediaUrl(team.imageUrl) ?? ''} alt="" className="h-14 w-14 rounded-2xl object-cover" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200 text-lg font-black text-slate-500">
            {team.name.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-base font-black text-slate-900 group-hover:text-sky-700">{team.name}</div>
          <div className="mt-1 text-xs font-semibold text-slate-500">
            {isCaptain ? 'Вы капитан' : 'Вы участник'} · {team.memberUserIds.length} игроков
            {isCaptain && pendingJoinCount > 0 ? (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                {pendingJoinCount} заявок
              </span>
            ) : null}
          </div>
          {team.description ? <p className="mt-2 line-clamp-2 text-sm text-slate-600">{team.description}</p> : null}
        </div>
      </div>
    </Link>
  );
}

function JoinRequestCard({
  request,
  saving,
  onRespond,
}: {
  request: TeamJoinRequest;
  saving: boolean;
  onRespond: (requestId: string, status: 'accepted' | 'declined') => Promise<void>;
}) {
  return (
    <article className="rounded-2xl border border-amber-100 bg-white p-4">
      <div className="text-sm font-black text-slate-900">{displayName(request.user)}</div>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Хочет вступить в команду <span className="font-bold">{request.team?.name ?? 'Команда'}</span>
        {request.tournament ? (
          <>
            {' '}
            для турнира <span className="font-bold">«{request.tournament.title}»</span>
          </>
        ) : null}
        .
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {request.user ? (
          <Link to={`/users/${request.user.id}`} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-white">
            Профиль игрока
          </Link>
        ) : null}
        <button
          type="button"
          disabled={saving}
          onClick={() => void onRespond(request.id, 'accepted')}
          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          Принять
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void onRespond(request.id, 'declined')}
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
        >
          Отклонить
        </button>
      </div>
    </article>
  );
}
