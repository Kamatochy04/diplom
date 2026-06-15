import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
  listMyPendingRegistrations,
  reviewRegistration,
  type OrganizerPendingRegistration,
} from '@shared/api/registrationsApi';
import {
  createTournamentMatch,
  getTournamentRegistrationsPublic,
  listTournamentMatches,
  listTournaments,
  openTournamentRegistration,
  deleteTournament,
  recordTournamentMatchResult,
  type Tournament,
  type TournamentMatch,
  type TournamentRegistrationsPublic,
} from '@shared/api/tournamentsApi';
import { formatDateTime } from '@shared/lib/dateTime';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { canCreateEvents } from '@shared/lib/canCreateEvents';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { canOpenTournamentRegistration, tournamentStatusLabel } from '@shared/lib/tournamentStatusLabel';
import { useAuthStore } from '@shared/state/authStore';

function toDatetimeLocal(iso: string) {
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

type MatchDraft = {
  homeParticipantId: string;
  awayParticipantId: string;
  homeScore: string;
  awayScore: string;
  startsAt: string;
};

export function ProfileEventsPage() {
  const { user } = useAuthStore();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [pendingRegistrations, setPendingRegistrations] = useState<OrganizerPendingRegistration[]>([]);
  const [tournamentsLoading, setTournamentsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [rejectingRegistrationId, setRejectingRegistrationId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [matchModalTournament, setMatchModalTournament] = useState<Tournament | null>(null);
  const [matchModalRegistrations, setMatchModalRegistrations] = useState<TournamentRegistrationsPublic | null>(null);
  const [matchModalMatches, setMatchModalMatches] = useState<TournamentMatch[]>([]);
  const [matchModalLoading, setMatchModalLoading] = useState(false);
  const [matchModalSaving, setMatchModalSaving] = useState(false);
  const [matchModalError, setMatchModalError] = useState<string | null>(null);
  const [matchModalMessage, setMatchModalMessage] = useState<string | null>(null);
  const [matchDraft, setMatchDraft] = useState<MatchDraft>({
    homeParticipantId: '',
    awayParticipantId: '',
    homeScore: '',
    awayScore: '',
    startsAt: toDatetimeLocal(new Date().toISOString()),
  });

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    setTournamentsLoading(true);
    listTournaments()
      .then((list) => {
        if (!mounted) return;
        const mine = user.role === 'admin' ? list : list.filter((tournament) => tournament.organizerUserId === user.id);
        setTournaments(mine.sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt)));
      })
      .catch((err: unknown) => {
        if (mounted) setError(getApiErrorMessage(err, 'Не удалось загрузить турниры'));
      })
      .finally(() => {
        if (mounted) setTournamentsLoading(false);
      });
    listMyPendingRegistrations()
      .then((list) => {
        if (mounted) setPendingRegistrations(list);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [user]);

  const tournamentParticipants = (matchModalRegistrations?.team ?? []).map((item) => ({ id: item.team.id, name: item.team.name }));
  const matchParticipantName = (id: string | null | undefined) => {
    if (!id) return 'Участник';
    return tournamentParticipants.find((participant) => participant.id === id)?.name ?? id;
  };

  if (!user) return <Navigate to="/login" replace />;
  if (!canCreateEvents(user)) return <Navigate to="/profile" replace />;

  async function reloadPendingRegistrations() {
    try {
      setPendingRegistrations(await listMyPendingRegistrations());
    } catch {
    }
  }

  async function reviewTeamApplication(id: string, approve: boolean, reason?: string) {
    setError(null);
    setActionMessage(null);
    try {
      await reviewRegistration(id, { approve, rejectionReason: reason });
      setActionMessage(approve ? 'Заявка одобрена.' : 'Заявка отклонена.');
      setRejectingRegistrationId(null);
      setRejectionReason('');
      await reloadPendingRegistrations();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось рассмотреть заявку'));
    }
  }

  async function openRegistration(tournament: Tournament) {
    setError(null);
    setActionMessage(null);
    try {
      const updated = await openTournamentRegistration(tournament.id);
      setTournaments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setActionMessage('Регистрация на турнир открыта.');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось открыть регистрацию'));
    }
  }

  async function removeTournament(tournament: Tournament) {
    if (!window.confirm(`Удалить турнир «${tournament.title}»? Заявки и матчи будут удалены.`)) return;
    setError(null);
    setActionMessage(null);
    try {
      await deleteTournament(tournament.id);
      setTournaments((prev) => prev.filter((item) => item.id !== tournament.id));
      setPendingRegistrations((prev) => prev.filter((item) => item.targetId !== tournament.id));
      setActionMessage('Турнир удалён.');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось удалить турнир'));
    }
  }

  async function openMatchModal(tournament: Tournament) {
    setMatchModalTournament(tournament);
    setMatchModalRegistrations(null);
    setMatchModalMatches([]);
    setMatchModalError(null);
    setMatchModalMessage(null);
    setMatchModalLoading(true);
    setMatchDraft({
      homeParticipantId: '',
      awayParticipantId: '',
      homeScore: '',
      awayScore: '',
      startsAt: toDatetimeLocal(new Date().toISOString()),
    });
    try {
      const [registrations, matches] = await Promise.all([
        getTournamentRegistrationsPublic(tournament.id),
        listTournamentMatches(tournament.id),
      ]);
      const participants = registrations.team.map((item) => ({ id: item.team.id, name: item.team.name }));
      setMatchModalRegistrations(registrations);
      setMatchModalMatches(matches);
      setMatchDraft({
        homeParticipantId: participants[0]?.id ?? '',
        awayParticipantId: participants[1]?.id ?? '',
        homeScore: '',
        awayScore: '',
        startsAt: toDatetimeLocal(new Date().toISOString()),
      });
    } catch (err: unknown) {
      setMatchModalError(getApiErrorMessage(err, 'Не удалось загрузить данные турнира'));
    } finally {
      setMatchModalLoading(false);
    }
  }

  function closeMatchModal() {
    setMatchModalTournament(null);
    setMatchModalRegistrations(null);
    setMatchModalMatches([]);
    setMatchModalError(null);
    setMatchModalMessage(null);
  }

  async function saveTournamentMatch() {
    if (!matchModalTournament) return;
    if (!matchDraft.homeParticipantId || !matchDraft.awayParticipantId || !matchDraft.startsAt) return;
    if (matchDraft.homeParticipantId === matchDraft.awayParticipantId) {
      setMatchModalError('Выберите разных участников.');
      return;
    }
    if (matchDraft.homeScore === '' || matchDraft.awayScore === '') {
      setMatchModalError('Укажите счёт обеих сторон.');
      return;
    }

    setMatchModalSaving(true);
    setMatchModalError(null);
    setMatchModalMessage(null);
    try {
      const created = await createTournamentMatch(matchModalTournament.id, {
        homeTeamId: matchDraft.homeParticipantId,
        awayTeamId: matchDraft.awayParticipantId,
        startsAt: new Date(matchDraft.startsAt).toISOString(),
      });
      const updated = await recordTournamentMatchResult(matchModalTournament.id, created.id, {
        homeScore: Number(matchDraft.homeScore),
        awayScore: Number(matchDraft.awayScore),
      });
      setMatchModalMatches((prev) => [...prev, updated].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)));
      setMatchDraft((prev) => ({ ...prev, homeScore: '', awayScore: '' }));
      setMatchModalMessage('Матч создан, результат сохранён.');
    } catch (err: unknown) {
      setMatchModalError(getApiErrorMessage(err, 'Не удалось сохранить матч'));
    } finally {
      setMatchModalSaving(false);
    }
  }

  return (
    <main className="container py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Профиль / турниры</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Мои турниры</h1>
          <p className="mt-2 text-sm text-slate-600">Управляйте турнирами и добавляйте сыгранные игры со счётом.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/profile" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Назад в профиль
          </Link>
          <Link to="/tournaments/create" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            Создать турнир
          </Link>
        </div>
      </div>

      {error ? <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}
      {actionMessage ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{actionMessage}</div>
      ) : null}
      {tournamentsLoading ? <p className="mt-8 text-sm text-slate-500">Загрузка турниров...</p> : null}

      <section className="mt-8">
        {!tournamentsLoading && tournaments.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
            <h3 className="text-lg font-black text-slate-900">Вы ещё не создавали турниры</h3>
            <p className="mt-2 text-sm text-slate-500">Создайте турнир, одобрите участников и добавляйте матчи здесь.</p>
          </div>
        ) : null}

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {tournaments.map((tournament) => {
            const hasStarted = new Date(tournament.startsAt).getTime() <= Date.now();
            const teamApplications = pendingRegistrations.filter(
              (request) =>
                request.targetType === 'tournament' &&
                request.targetId === tournament.id &&
                request.mode === 'team',
            );
            const statusLabel = tournamentStatusLabel(tournament.status);
            return (
              <article key={tournament.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${hasStarted ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                    {hasStarted ? 'Уже начался' : 'Ожидает дату'}
                  </span>
                  <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-800">
                    Командный
                  </span>
                  {statusLabel ? (
                    <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">{statusLabel}</span>
                  ) : null}
                </div>
                <h3 className="mt-3 text-xl font-black text-slate-900">{tournament.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{tournament.description || 'Описание не указано.'}</p>
                <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Старт</div>
                    {formatDateTime(tournament.startsAt)}
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Команд</div>
                    до {tournament.maxTeams}
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Где</div>
                    {tournament.location}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/tournaments/${tournament.id}`} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-white">
                    Открыть турнир
                  </Link>
                  {canOpenTournamentRegistration(tournament.status) ? (
                    <button
                      type="button"
                      onClick={() => void openRegistration(tournament)}
                      className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Открыть регистрацию
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void openMatchModal(tournament)}
                    className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700"
                  >
                    Создать матч
                  </button>
                  <button
                    type="button"
                    disabled={tournament.status === 'running' || tournament.status === 'finished'}
                    onClick={() => void removeTournament(tournament)}
                    className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Удалить
                  </button>
                </div>

                {teamApplications.length > 0 ? (
                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                    <h4 className="text-sm font-black text-slate-900">Заявки команд ({teamApplications.length})</h4>
                    <div className="mt-3 grid gap-3">
                      {teamApplications.map((request) => (
                        <div key={request.id} className="rounded-xl border border-white bg-white p-3">
                          <div className="flex gap-3">
                            {request.teamImageUrl ? (
                              <img
                                src={resolveMediaUrl(request.teamImageUrl) ?? ''}
                                alt=""
                                className="h-12 w-12 shrink-0 rounded-xl object-cover"
                              />
                            ) : null}
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-slate-900">{request.team?.name ?? 'Команда'}</div>
                              <p className="mt-1 text-xs text-slate-500">
                                Капитан: {request.user?.name ?? 'Участник'}
                              </p>
                              {request.teamDescription ? (
                                <p className="mt-2 text-xs text-slate-600 whitespace-pre-line">{request.teamDescription}</p>
                              ) : null}
                            </div>
                          </div>
                          {rejectingRegistrationId === request.id ? (
                            <div className="mt-3 grid gap-2">
                              <textarea
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                rows={2}
                                placeholder="Причина отклонения (необязательно)"
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                              />
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => void reviewTeamApplication(request.id, false, rejectionReason.trim() || undefined)}
                                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-rose-700"
                                >
                                  Подтвердить отклонение
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectingRegistrationId(null);
                                    setRejectionReason('');
                                  }}
                                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600"
                                >
                                  Отмена
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => void reviewTeamApplication(request.id, true)}
                                className="rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"
                              >
                                Принять
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingRegistrationId(request.id);
                                  setRejectionReason('');
                                }}
                                className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                Отклонить
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      {matchModalTournament ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-slate-400">Матч турнира</p>
                <h2 className="mt-1 text-2xl font-black text-slate-900">{matchModalTournament.title}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Выберите две одобренные команды, укажите счёт и сохраните результат.
                </p>
              </div>
              <button
                type="button"
                onClick={closeMatchModal}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Закрыть
              </button>
            </div>

            {matchModalLoading ? <p className="mt-5 text-sm text-slate-500">Загрузка участников...</p> : null}
            {matchModalMessage ? <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{matchModalMessage}</p> : null}
            {matchModalError ? <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{matchModalError}</p> : null}

            {!matchModalLoading ? (
              <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_0.9fr]">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <h3 className="text-sm font-black text-slate-900">Новый матч</h3>
                  {tournamentParticipants.length < 2 ? (
                    <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                      Нужно минимум две одобренные команды.
                    </p>
                  ) : (
                    <div className="mt-4 grid gap-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="grid gap-1 text-sm font-semibold text-slate-700">
                          Команда A
                          <select
                            value={matchDraft.homeParticipantId}
                            onChange={(e) => setMatchDraft((prev) => ({ ...prev, homeParticipantId: e.target.value }))}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                          >
                            {tournamentParticipants.map((participant) => (
                              <option key={participant.id} value={participant.id}>{participant.name}</option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1 text-sm font-semibold text-slate-700">
                          Команда B
                          <select
                            value={matchDraft.awayParticipantId}
                            onChange={(e) => setMatchDraft((prev) => ({ ...prev, awayParticipantId: e.target.value }))}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                          >
                            {tournamentParticipants.map((participant) => (
                              <option key={participant.id} value={participant.id}>{participant.name}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label className="grid gap-1 text-sm font-semibold text-slate-700">
                        Дата и время
                        <input
                          type="datetime-local"
                          value={matchDraft.startsAt}
                          onChange={(e) => setMatchDraft((prev) => ({ ...prev, startsAt: e.target.value }))}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                        />
                      </label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="grid gap-1 text-sm font-semibold text-slate-700">
                          Счёт A
                          <input
                            type="number"
                            min="0"
                            value={matchDraft.homeScore}
                            onChange={(e) => setMatchDraft((prev) => ({ ...prev, homeScore: e.target.value }))}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                          />
                        </label>
                        <label className="grid gap-1 text-sm font-semibold text-slate-700">
                          Счёт B
                          <input
                            type="number"
                            min="0"
                            value={matchDraft.awayScore}
                            onChange={(e) => setMatchDraft((prev) => ({ ...prev, awayScore: e.target.value }))}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        disabled={matchModalSaving || tournamentParticipants.length < 2}
                        onClick={() => void saveTournamentMatch()}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                      >
                        {matchModalSaving ? 'Сохраняем...' : 'Создать матч и сохранить счёт'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <h3 className="text-sm font-black text-slate-900">Матчи турнира</h3>
                  <div className="mt-4 grid gap-3">
                    {matchModalMatches.length === 0 ? <p className="text-sm text-slate-500">Матчи пока не добавлены.</p> : null}
                    {matchModalMatches.map((match) => {
                      const homeId = match.homeTeamId;
                      const awayId = match.awayTeamId;
                      const winnerId = match.winnerTeamId;
                      return (
                        <article key={match.id} className="rounded-2xl bg-slate-50 p-3 text-sm">
                          <div className="font-black text-slate-900">
                            {matchParticipantName(homeId)} против {matchParticipantName(awayId)}
                          </div>
                          <div className="mt-1 text-xs text-slate-500">{formatDateTime(match.startsAt)}</div>
                          <div className="mt-2 font-bold text-slate-700">
                            {match.status === 'finished' ? `${match.homeScore ?? 0} : ${match.awayScore ?? 0}` : 'Запланирован'}
                          </div>
                          {winnerId ? <div className="mt-1 text-xs font-semibold text-emerald-700">Победитель: {matchParticipantName(winnerId)}</div> : null}
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </main>
  );
}
