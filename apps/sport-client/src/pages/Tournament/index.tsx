import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import {
  deleteTournament,
  getTournament,
  getTournamentRegistrationsPublic,
  listTournamentMatches,
  openTournamentRegistration,
  type Tournament,
  type TournamentMatch,
} from '@shared/api/tournamentsApi';
import { listMyRegistrations, type MyRegistration } from '@shared/api/registrationsApi';
import { createTeamJoinRequest, createTournamentTeamApplication, listOutgoingTeamJoinRequests, type TeamJoinRequest } from '@shared/api/teamsApi';
import { uploadTeamLogo } from '@shared/api/uploadsApi';
import { formatDateTime } from '@shared/lib/dateTime';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { canOpenTournamentRegistration, tournamentStatusLabel } from '@shared/lib/tournamentStatusLabel';
import { useAuthStore } from '@shared/state/authStore';
import { useToast } from '@shared/ui/ToastProvider';

export function TournamentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const [t, setT] = useState<Tournament | null>(null);
  const [regs, setRegs] = useState<Awaited<ReturnType<typeof getTournamentRegistrationsPublic>> | null>(null);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [joinTeamId, setJoinTeamId] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDescription, setNewTeamDescription] = useState('');
  const [newTeamLogoFile, setNewTeamLogoFile] = useState<File | null>(null);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [joinMode, setJoinMode] = useState<'join' | 'create'>('join');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [myRegistrations, setMyRegistrations] = useState<MyRegistration[]>([]);
  const [outgoingJoinRequests, setOutgoingJoinRequests] = useState<TeamJoinRequest[]>([]);

  const tid = id ?? '';

  async function reloadUserStatus() {
    if (!user || !tid) return;
    const [regsList, outgoing] = await Promise.all([listMyRegistrations(), listOutgoingTeamJoinRequests()]);
    setMyRegistrations(regsList);
    setOutgoingJoinRequests(outgoing);
  }

  useEffect(() => {
    if (!tid) return;
    let m = true;
    setLoading(true);
    Promise.all([getTournament(tid), getTournamentRegistrationsPublic(tid), listTournamentMatches(tid)])
      .then(([tournament, r, matchList]) => {
        if (m) {
          setT(tournament);
          setRegs(r);
          setMatches(matchList);
        }
      })
      .catch((err: unknown) => {
        if (m) setError(getApiErrorMessage(err, 'Не удалось загрузить турнир'));
      })
      .finally(() => {
        if (m) setLoading(false);
      });
    return () => {
      m = false;
    };
  }, [tid]);

  useEffect(() => {
    if (!user || !tid) {
      setMyRegistrations([]);
      setOutgoingJoinRequests([]);
      return;
    }
    void reloadUserStatus().catch(() => {});
  }, [user, tid]);

  useEffect(() => {
    if (regs?.team[0]) setJoinTeamId(regs.team[0].team.id);
  }, [regs]);

  async function requestJoinTeam() {
    if (!user || !tid || !joinTeamId) return;
    setActionErr(null);
    setActionMsg(null);
    setBusy(true);
    try {
      await createTeamJoinRequest({ tournamentId: tid, teamId: joinTeamId });
      setActionMsg('Заявка капитану команды отправлена.');
      showToast({ kind: 'success', message: 'Заявка капитану команды отправлена.' });
      setJoinModalOpen(false);
      setRegs(await getTournamentRegistrationsPublic(tid));
      await reloadUserStatus();
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Не удалось отправить заявку');
      setActionErr(message);
      showToast({ kind: 'error', message });
    } finally {
      setBusy(false);
    }
  }

  async function createTeamForTournament() {
    if (!user || !tid || !newTeamName.trim()) return;
    setActionErr(null);
    setActionMsg(null);
    setBusy(true);
    try {
      const imageUrl = newTeamLogoFile ? await uploadTeamLogo(newTeamLogoFile) : null;
      await createTournamentTeamApplication({
        tournamentId: tid,
        name: newTeamName.trim(),
        description: newTeamDescription.trim() || null,
        imageUrl,
      });
      setNewTeamName('');
      setNewTeamDescription('');
      setNewTeamLogoFile(null);
      setActionMsg(
        isOrganizer
          ? 'Команда создана. Вы участвуете в турнире.'
          : 'Команда создана. Заявка отправлена организатору турнира.',
      );
      showToast({
        kind: 'success',
        message: isOrganizer
          ? 'Команда создана. Вы участвуете в турнире.'
          : 'Команда создана. Заявка отправлена организатору турнира.',
      });
      setJoinModalOpen(false);
      setRegs(await getTournamentRegistrationsPublic(tid));
      await reloadUserStatus();
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Не удалось создать команду');
      setActionErr(message);
      showToast({ kind: 'error', message });
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenRegistration() {
    if (!tid) return;
    setActionErr(null);
    setActionMsg(null);
    setBusy(true);
    try {
      const updated = await openTournamentRegistration(tid);
      setT(updated);
      setActionMsg('Регистрация на турнир открыта.');
      showToast({ kind: 'success', message: 'Регистрация на турнир открыта.' });
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Не удалось открыть регистрацию');
      setActionErr(message);
      showToast({ kind: 'error', message });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTournament() {
    if (!tid) return;
    if (!window.confirm('Удалить турнир? Все заявки и матчи будут удалены без возможности восстановления.')) return;
    setActionErr(null);
    setBusy(true);
    try {
      await deleteTournament(tid);
      showToast({ kind: 'success', message: 'Турнир удалён.' });
      navigate('/profile/tournaments', { replace: true });
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Не удалось удалить турнир');
      setActionErr(message);
      showToast({ kind: 'error', message });
    } finally {
      setBusy(false);
    }
  }

  if (!tid) return <Navigate to="/tournaments" replace />;

  if (loading) {
    return (
      <main className="container py-10">
        <p className="text-sm text-slate-500">Загрузка…</p>
      </main>
    );
  }

  if (error || !t) {
    return (
      <main className="container py-10">
        <p className="text-sm text-rose-600">{error ?? 'Не найдено'}</p>
        <Link to="/tournaments" className="mt-4 inline-block text-sm font-semibold text-sky-700">
          К списку турниров
        </Link>
      </main>
    );
  }

  const teamNameById = new Map((regs?.team ?? []).map((row) => [row.team.id, row.team.name]));

  const myTournamentReg = myRegistrations.find((r) => r.targetType === 'tournament' && r.targetId === tid);
  const myJoinRequest = outgoingJoinRequests.find((r) => r.tournamentId === tid);
  const registrationOpen = t.status === 'registration_open';
  const myTeamInTournament = user
    ? regs?.team.find((row) => row.captain.id === user.id || row.members.some((m) => m.id === user.id))
    : undefined;
  const isParticipant = myTournamentReg?.status === 'approved' || Boolean(myTeamInTournament);
  const hasPendingTeamReg = myTournamentReg?.status === 'pending';
  const hasPendingJoin = myJoinRequest?.status === 'pending';
  const canShowApplyButton =
    registrationOpen && !isParticipant && !hasPendingTeamReg && !hasPendingJoin;
  const canJoinExistingTeam =
    registrationOpen && !isParticipant && !hasPendingTeamReg && !hasPendingJoin && (regs?.team.length ?? 0) > 0;
  const isOrganizer = Boolean(user && t.organizerUserId === user.id);
  const statusLabel = tournamentStatusLabel(t.status);

  return (
    <main className="container py-8">
      <nav className="text-xs text-slate-500">
        <Link to="/tournaments" className="font-semibold text-sky-700 hover:text-sky-800">
          Турниры
        </Link>
        <span className="mx-1">/</span>
        <span>{t.title}</span>
      </nav>
      <section className="mt-4 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
        <div className="relative min-h-72 bg-slate-950">
          {t.posterUrl ? (
            <img src={resolveMediaUrl(t.posterUrl) ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.45),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.35),transparent_30%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
          <div className="relative z-10 flex min-h-72 flex-col justify-end p-6 text-white sm:p-8">
            <div className="flex flex-wrap gap-2 text-xs font-black uppercase tracking-wide">
              <span className="rounded-full bg-emerald-400 px-3 py-1 text-slate-950">{t.sport}</span>
              {statusLabel ? (
                <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur">{statusLabel}</span>
              ) : null}
            </div>
            <h1 className="mt-4 max-w-4xl text-4xl font-black tracking-tight sm:text-5xl">{t.title}</h1>
            <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-white/80">{t.description}</p>
          </div>
        </div>
      </section>
      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <dt className="text-xs font-bold uppercase text-slate-400">Вид спорта</dt>
          <dd className="font-medium text-slate-800">{t.sport}</dd>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <dt className="text-xs font-bold uppercase text-slate-400">Количество команд</dt>
          <dd className="font-medium text-slate-800">до {t.maxTeams}</dd>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <dt className="text-xs font-bold uppercase text-slate-400">Локация</dt>
          <dd className="font-medium text-slate-800">{t.location}</dd>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <dt className="text-xs font-bold uppercase text-slate-400">Дедлайн заявок</dt>
          <dd className="font-medium text-slate-800">{formatDateTime(t.registrationDeadline)}</dd>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <dt className="text-xs font-bold uppercase text-slate-400">Старт</dt>
          <dd className="font-medium text-slate-800">{formatDateTime(t.startsAt)}</dd>
        </div>
      </dl>

      {isOrganizer ? (
        <section className="mt-8 rounded-2xl border border-violet-200 bg-violet-50/50 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Управление турниром</h2>
          <p className="mt-1 text-xs text-slate-600">Организатор: откройте регистрацию, чтобы участники могли подавать заявки.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {canOpenTournamentRegistration(t.status) ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleOpenRegistration()}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Открыть регистрацию
              </button>
            ) : null}
            {t.status === 'registration_open' ? (
              <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
                Регистрация открыта
              </span>
            ) : null}
            <Link
              to="/profile/tournaments"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Мои турниры
            </Link>
            <button
              type="button"
              disabled={busy || t.status === 'running' || t.status === 'finished'}
              onClick={() => void handleDeleteTournament()}
              className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              Удалить турнир
            </button>
          </div>
        </section>
      ) : null}

      {user ? (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">{isOrganizer ? 'Участие организатора' : 'Ваша заявка'}</h2>
          {isOrganizer && registrationOpen && !isParticipant && !hasPendingTeamReg && !hasPendingJoin ? (
            <p className="mt-1 text-xs text-slate-500">
              Вы можете подать заявку от своей команды. Заявка будет одобрена автоматически.
            </p>
          ) : null}
          {myTournamentReg?.status === 'pending' ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Заявка команды «{myTournamentReg.team?.name ?? 'Команда'}» на рассмотрении организатором турнира.
            </p>
          ) : null}
          {myTournamentReg?.status === 'approved' && myTournamentReg.team ? (
            <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Ваша команда{' '}
              <Link to={`/teams/${myTournamentReg.team.id}`} className="font-bold underline hover:text-emerald-900">
                «{myTournamentReg.team.name}»
              </Link>{' '}
              участвует в турнире.
            </p>
          ) : null}
          {myTeamInTournament && !myTournamentReg ? (
            <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Вы участвуете в турнире в команде{' '}
              <Link to={`/teams/${myTeamInTournament.team.id}`} className="font-bold underline hover:text-emerald-900">
                «{myTeamInTournament.team.name}»
              </Link>
              .
            </p>
          ) : null}
          {myTournamentReg?.status === 'rejected' ? (
            <p className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
              Заявка команды отклонена организатором.
              {myTournamentReg.rejectionReason ? ` Причина: ${myTournamentReg.rejectionReason}` : ''}
            </p>
          ) : null}
          {hasPendingJoin ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Заявка на вступление в команду «{myJoinRequest?.team?.name ?? 'Команда'}» на рассмотрении капитаном.
            </p>
          ) : null}
          {myJoinRequest?.status === 'declined' ? (
            <p className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
              Капитан отклонил вашу заявку в команду «{myJoinRequest.team?.name ?? 'Команда'}». Можете выбрать другую команду.
            </p>
          ) : null}

          {!registrationOpen && !isParticipant ? (
            <p className="mt-3 text-sm text-slate-600">
              Регистрация на турнир ещё не открыта или уже закрыта.
            </p>
          ) : null}

          {canShowApplyButton ? (
            <div className="mt-4">
              <p className="text-xs text-slate-500">
                Выберите в модальном окне: присоединиться к существующей команде или создать новую.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setJoinMode(canJoinExistingTeam ? 'join' : 'create');
                  setJoinModalOpen(true);
                }}
                className="mt-3 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                Присоединиться к турниру
              </button>
            </div>
          ) : null}

          {actionMsg ? <p className="mt-3 text-sm text-emerald-700">{actionMsg}</p> : null}
          {actionErr ? <p className="mt-3 text-sm text-rose-600">{actionErr}</p> : null}
        </section>
      ) : (
        <p className="mt-8 text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-sky-700">
            Войдите
          </Link>
          , чтобы подать заявку.
        </p>
      )}

      {regs ? (
        <section className="mt-10 space-y-6">
          <h2 className="text-lg font-bold text-slate-900">Заявившиеся (одобрено)</h2>
          <div>
            <h3 className="text-xs font-bold uppercase text-slate-400">Команды</h3>
            <ul className="mt-2 space-y-4">
              {regs.team.length === 0 ? (
                <li className="text-sm text-slate-500">Пока нет.</li>
              ) : (
                regs.team.map((row) => (
                  <li key={row.registrationId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <Link to={`/teams/${row.team.id}`} className="text-base font-bold text-sky-800 hover:underline">
                      {row.team.name}
                    </Link>
                    <Link to={`/teams/${row.team.id}`} className="ml-2 text-xs font-bold text-sky-600 hover:text-sky-800">
                      Открыть команду
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">
                      Капитан:{' '}
                      <Link to={`/users/${row.captain.id}`} className="font-semibold text-slate-700 hover:text-sky-700">
                        {displayName(row.captain)}
                      </Link>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {row.members.map((m) => (
                        <Link
                          key={m.id}
                          to={`/users/${m.id}`}
                          className="rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:bg-sky-50"
                        >
                          {displayName(m)}
                        </Link>
                      ))}
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>
        </section>
      ) : null}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Расписание</p>
            <h2 className="mt-1 text-lg font-black text-slate-900">Матчи и результаты</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
            {matches.length} матчей
          </span>
        </div>
        <div className="mt-4 grid gap-3">
          {matches.length === 0 ? <p className="text-sm text-slate-500">Организатор ещё не добавил матчи.</p> : null}
          {matches.map((match) => {
            const homeParticipantId = match.homeTeamId;
            const awayParticipantId = match.awayTeamId;
            const homeName = homeParticipantId ? teamNameById.get(homeParticipantId) ?? 'Команда A' : 'Команда A';
            const awayName = awayParticipantId ? teamNameById.get(awayParticipantId) ?? 'Команда B' : 'Команда B';
            const winnerId = match.winnerTeamId;
            const loserId = match.loserTeamId;
            const winnerName = winnerId ? teamNameById.get(winnerId) : null;
            const loserName = loserId ? teamNameById.get(loserId) : null;
            return (
              <article key={match.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-slate-500">{formatDateTime(match.startsAt)}</div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${match.status === 'finished' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}`}>
                    {match.status === 'finished' ? 'Завершён' : 'Запланирован'}
                  </span>
                </div>
                <div className="mt-4 grid items-center gap-3 text-center sm:grid-cols-[1fr_auto_1fr]">
                  {match.homeTeamId ? (
                    <Link to={`/teams/${match.homeTeamId}`} className="rounded-xl bg-white px-4 py-3 text-sm font-black text-slate-900 hover:text-sky-700">
                      {homeName}
                    </Link>
                  ) : (
                    <div className="rounded-xl bg-white px-4 py-3 text-sm font-black text-slate-900">{homeName}</div>
                  )}
                  <div className="text-2xl font-black text-slate-900">
                    {match.status === 'finished' ? `${match.homeScore ?? 0} : ${match.awayScore ?? 0}` : 'vs'}
                  </div>
                  {match.awayTeamId ? (
                    <Link to={`/teams/${match.awayTeamId}`} className="rounded-xl bg-white px-4 py-3 text-sm font-black text-slate-900 hover:text-sky-700">
                      {awayName}
                    </Link>
                  ) : (
                    <div className="rounded-xl bg-white px-4 py-3 text-sm font-black text-slate-900">{awayName}</div>
                  )}
                </div>
                {match.status === 'finished' ? (
                  <p className="mt-3 text-center text-sm text-slate-600">
                    {winnerName ? (
                      <>
                        Победитель: <span className="font-bold text-emerald-700">{winnerName}</span>. Проигравший:{' '}
                        <span className="font-bold text-rose-700">{loserName}</span>.
                      </>
                    ) : (
                      'Ничья, победитель не выбран.'
                    )}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
      {joinModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-900">Присоединиться к турниру</h2>
                <p className="mt-1 text-sm text-slate-500">Выберите, хотите ли вы вступить в команду или создать свою.</p>
              </div>
              <button
                type="button"
                onClick={() => setJoinModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Закрыть
              </button>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {canJoinExistingTeam ? (
                <button
                  type="button"
                  onClick={() => setJoinMode('join')}
                  className={`rounded-2xl border p-4 text-left transition ${
                    joinMode === 'join' ? 'border-sky-300 bg-sky-50 text-sky-900' : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="text-sm font-bold">Присоединиться к команде</span>
                  <span className="mt-1 block text-xs">Капитан команды примет или отклонит заявку.</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setJoinMode('create')}
                className={`rounded-2xl border p-4 text-left transition ${
                  joinMode === 'create' ? 'border-sky-300 bg-sky-50 text-sky-900' : 'border-slate-200 bg-slate-50 text-slate-700'
                } ${!canJoinExistingTeam ? 'sm:col-span-2' : ''}`}
              >
                <span className="text-sm font-bold">Создать свою команду</span>
                <span className="mt-1 block text-xs">Организатор турнира рассмотрит заявку новой команды.</span>
              </button>
            </div>

            {joinMode === 'join' && canJoinExistingTeam ? (
              <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Команда на турнире
                  <select
                    value={joinTeamId}
                    onChange={(e) => setJoinTeamId(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Выберите команду</option>
                    {(regs?.team ?? []).map((row) => (
                      <option key={row.team.id} value={row.team.id}>
                        {row.team.name}
                      </option>
                    ))}
                  </select>
                </label>
                {(regs?.team ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-amber-700">Пока нет одобренных команд. Вы можете создать свою.</p>
                ) : null}
                <button
                  type="button"
                  disabled={busy || !joinTeamId}
                  onClick={() => void requestJoinTeam()}
                  className="mt-4 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {busy ? 'Отправляем...' : 'Отправить заявку капитану'}
                </button>
              </div>
            ) : (
              <div className="mt-5 grid gap-3 rounded-2xl bg-slate-50 p-4">
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Название команды
                  <input
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="Например: Гродно Stars"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </label>
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Информация о команде
                  <textarea
                    value={newTeamDescription}
                    onChange={(e) => setNewTeamDescription(e.target.value)}
                    rows={4}
                    placeholder="Опишите состав, уровень, контакты или любую информацию для организатора"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </label>
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Логотип команды
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setNewTeamLogoFile(event.target.files?.[0] ?? null)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  {newTeamLogoFile ? (
                    <span className="text-xs font-medium text-slate-500">Выбрано: {newTeamLogoFile.name}</span>
                  ) : null}
                </label>
                <button
                  type="button"
                  disabled={busy || !newTeamName.trim()}
                  onClick={() => void createTeamForTournament()}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busy ? 'Создаём...' : 'Создать команду и отправить заявку'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}

function displayName(u: { name: string; firstName?: string | null; lastName?: string | null }) {
  const fn = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
  return fn || u.name;
}
