import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  listMyPendingRegistrations,
  reviewRegistration,
  type OrganizerPendingRegistration,
} from '@shared/api/registrationsApi';
import { listMyTeamJoinRequests, respondTeamJoinRequest, type TeamJoinRequest } from '@shared/api/teamsApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { useAuthStore } from '@shared/state/authStore';

export function ProfileRequestsPage() {
  const { user } = useAuthStore();
  const [teamRequests, setTeamRequests] = useState<TeamJoinRequest[]>([]);
  const [organizerRequests, setOrganizerRequests] = useState<OrganizerPendingRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectingOrganizerId, setRejectingOrganizerId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const isOrganizer = user?.role === 'organizer' || user?.role === 'admin';

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [captainData, organizerData] = await Promise.all([
        listMyTeamJoinRequests(),
        isOrganizer ? listMyPendingRegistrations() : Promise.resolve([]),
      ]);
      setTeamRequests(Array.isArray(captainData) ? captainData : []);
      setOrganizerRequests(Array.isArray(organizerData) ? organizerData : []);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось загрузить заявки'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function reviewTeamRequest(id: string, status: 'accepted' | 'declined') {
    setError(null);
    setMessage(null);
    try {
      await respondTeamJoinRequest(id, status);
      setMessage(status === 'accepted' ? 'Участник добавлен в команду.' : 'Заявка отклонена.');
      await load();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось рассмотреть заявку'));
    }
  }

  async function reviewOrganizerRequest(id: string, approve: boolean, reason?: string) {
    setError(null);
    setMessage(null);
    try {
      await reviewRegistration(id, { approve, rejectionReason: reason });
      setMessage(approve ? 'Заявка одобрена.' : 'Заявка отклонена.');
      setRejectingOrganizerId(null);
      setRejectionReason('');
      await load();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось рассмотреть заявку'));
    }
  }

  const pendingTeamRequests = (Array.isArray(teamRequests) ? teamRequests : []).filter(
    (request) => request.status === 'pending',
  );
  const safeOrganizerRequests = Array.isArray(organizerRequests) ? organizerRequests : [];

  return (
    <main className="container py-8">
      <Link to="/profile" className="text-sm font-semibold text-sky-700 hover:text-sky-800">
        Назад в профиль
      </Link>
      <h1 className="mt-4 text-3xl font-black text-slate-900">Заявки</h1>
      <p className="mt-2 text-sm text-slate-600">
        Здесь капитан рассматривает заявки в команду, а организатор — заявки на участие команд в своих турнирах.
      </p>

      {loading ? <p className="mt-6 text-sm text-slate-500">Загрузка…</p> : null}
      {message ? <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</p> : null}
      {error ? <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p> : null}

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Заявки в мои команды</h2>
        <div className="mt-4 grid gap-3">
          {pendingTeamRequests.length === 0 ? (
            <p className="text-sm text-slate-500">Новых заявок в команды нет.</p>
          ) : (
            pendingTeamRequests.map((request) => (
                <article key={request.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="text-sm font-bold text-slate-900">{request.user?.name ?? 'Участник'}</div>
                  <p className="mt-1 text-xs text-slate-500">
                    Хочет вступить в команду «{request.team?.name ?? 'Команда'}» для турнира «{request.tournament?.title ?? 'Турнир'}».
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void reviewTeamRequest(request.id, 'accepted')}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Принять
                    </button>
                    <button
                      type="button"
                      onClick={() => void reviewTeamRequest(request.id, 'declined')}
                      className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Отклонить
                    </button>
                  </div>
                </article>
            ))
          )}
        </div>
      </section>

      {isOrganizer ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Заявки на мои турниры</h2>
          <div className="mt-4 grid gap-3">
            {safeOrganizerRequests.length === 0 ? (
              <p className="text-sm text-slate-500">Новых заявок на турниры нет.</p>
            ) : (
              safeOrganizerRequests.map((request) => (
                <article key={request.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex gap-3">
                    {request.teamImageUrl ? (
                      <img
                        src={resolveMediaUrl(request.teamImageUrl) ?? ''}
                        alt=""
                        className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900">
                        {request.mode === 'team' ? request.team?.name ?? 'Команда' : request.user?.name ?? 'Участник'}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {request.mode === 'team' ? 'Командная заявка' : 'Заявка пользователя'} на{' '}
                        турнир «{request.target.title}».
                      </p>
                      {request.teamDescription ? (
                        <p className="mt-2 whitespace-pre-line rounded-xl bg-white px-3 py-2 text-xs text-slate-600">
                          {request.teamDescription}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void reviewOrganizerRequest(request.id, true)}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Принять
                    </button>
                    {rejectingOrganizerId === request.id ? (
                      <>
                        <textarea
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          rows={2}
                          placeholder="Причина отклонения (необязательно)"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => void reviewOrganizerRequest(request.id, false, rejectionReason.trim() || undefined)}
                          className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                        >
                          Подтвердить отклонение
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingOrganizerId(null);
                            setRejectionReason('');
                          }}
                          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600"
                        >
                          Отмена
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingOrganizerId(request.id);
                          setRejectionReason('');
                        }}
                        className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Отклонить
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      ) : null}
    </main>
  );
}
