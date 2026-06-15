import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
  createTournamentMatch,
  getTournamentRegistrationsPublic,
  listTournamentMatches,
  listTournaments,
  recordTournamentMatchResult,
  type Tournament,
  type TournamentMatch,
  type TournamentRegistrationsPublic,
} from '@shared/api/tournamentsApi';
import { formatDateTime } from '@shared/lib/dateTime';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { useAuthStore } from '@shared/state/authStore';

type ResultDraft = Record<string, { homeScore: string; awayScore: string }>;

function toDatetimeLocal(iso: string) {
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function ProfileTournamentMatchesPage() {
  const { user } = useAuthStore();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState('');
  const [registrations, setRegistrations] = useState<TournamentRegistrationsPublic | null>(null);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [homeParticipantId, setHomeParticipantId] = useState('');
  const [awayParticipantId, setAwayParticipantId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [resultDraft, setResultDraft] = useState<ResultDraft>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isOrganizer = user?.role === 'organizer' || user?.role === 'admin';

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    listTournaments()
      .then((list) => {
        if (!mounted || !user) return;
        const mine = user.role === 'admin' ? list : list.filter((tournament) => tournament.organizerUserId === user.id);
        setTournaments(mine);
        setSelectedTournamentId(mine[0]?.id ?? '');
      })
      .catch((err: unknown) => {
        if (mounted) setError(getApiErrorMessage(err, 'Не удалось загрузить турниры'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!selectedTournamentId) {
      setRegistrations(null);
      setMatches([]);
      return;
    }
    let mounted = true;
    setError(null);
    Promise.all([
      getTournamentRegistrationsPublic(selectedTournamentId),
      listTournamentMatches(selectedTournamentId),
    ])
      .then(([regs, matchList]) => {
        if (!mounted) return;
        setRegistrations(regs);
        setMatches(matchList);
        const firstList = regs.team.map((item) => item.team.id);
        setHomeParticipantId(firstList[0] ?? '');
        setAwayParticipantId(firstList[1] ?? '');
        setStartsAt(toDatetimeLocal(new Date().toISOString()));
        setResultDraft(
          Object.fromEntries(
            matchList.map((match) => [
              match.id,
              {
                homeScore: match.homeScore == null ? '' : String(match.homeScore),
                awayScore: match.awayScore == null ? '' : String(match.awayScore),
              },
            ]),
          ),
        );
      })
      .catch((err: unknown) => {
        if (mounted) setError(getApiErrorMessage(err, 'Не удалось загрузить матчи турнира'));
      });
    return () => {
      mounted = false;
    };
  }, [selectedTournamentId]);

  const selectedTournament = tournaments.find((tournament) => tournament.id === selectedTournamentId) ?? null;
  const teams = registrations?.team ?? [];
  const participants = teams.map((item) => ({ id: item.team.id, name: item.team.name }));
  const teamNameById = useMemo(() => new Map(teams.map((item) => [item.team.id, item.team.name])), [teams]);
  const participantName = (match: TournamentMatch, side: 'home' | 'away') => {
    const id = side === 'home' ? match.homeTeamId : match.awayTeamId;
    if (!id) return side === 'home' ? 'Команда A' : 'Команда B';
    return teamNameById.get(id) ?? id;
  };
  const winnerName = (match: TournamentMatch) => {
    const id = match.winnerTeamId;
    return id ? teamNameById.get(id) ?? id : null;
  };
  const loserName = (match: TournamentMatch) => {
    const id = match.loserTeamId;
    return id ? teamNameById.get(id) ?? id : null;
  };

  if (!user) return <Navigate to="/login" replace />;
  if (!isOrganizer) return <Navigate to="/profile" replace />;

  async function refreshMatches() {
    if (!selectedTournamentId) return;
    const matchList = await listTournamentMatches(selectedTournamentId);
    setMatches(matchList);
  }

  async function createMatch(e: FormEvent) {
    e.preventDefault();
    if (!selectedTournament || !selectedTournamentId || !homeParticipantId || !awayParticipantId || !startsAt) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const created = await createTournamentMatch(selectedTournamentId, {
        homeTeamId: homeParticipantId,
        awayTeamId: awayParticipantId,
        startsAt: new Date(startsAt).toISOString(),
      });
      setMatches((prev) => [...prev, created].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)));
      setResultDraft((prev) => ({ ...prev, [created.id]: { homeScore: '', awayScore: '' } }));
      setMessage('Матч турнира создан.');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось создать матч'));
    } finally {
      setSaving(false);
    }
  }

  async function saveResult(match: TournamentMatch) {
    const draft = resultDraft[match.id];
    if (!selectedTournamentId || !draft) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await recordTournamentMatchResult(selectedTournamentId, match.id, {
        homeScore: Number(draft.homeScore),
        awayScore: Number(draft.awayScore),
      });
      setMatches((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setMessage('Результат матча сохранён.');
      await refreshMatches();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось сохранить результат'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container py-8">
      <Link to="/profile" className="text-sm font-semibold text-sky-700 hover:text-sky-800">
        Назад в профиль
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">Профиль / матчи турниров</p>
          <h1 className="mt-1 text-3xl font-black text-slate-900">Статистика матчей турнира</h1>
              <p className="mt-2 text-sm text-slate-600">Выберите турнир, создайте матч между командами и внесите итоговый счёт.</p>
        </div>
      </div>

      {loading ? <p className="mt-6 text-sm text-slate-500">Загрузка...</p> : null}
      {message ? <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</p> : null}
      {error ? <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p> : null}

      {!loading && tournaments.length === 0 ? (
        <section className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          У вас пока нет турниров для управления матчами.
        </section>
      ) : null}

      {tournaments.length > 0 ? (
        <section className="mt-6 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="grid gap-2 text-sm font-bold text-slate-700">
              Турнир
              <select
                value={selectedTournamentId}
                onChange={(e) => setSelectedTournamentId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                {tournaments.map((tournament) => (
                  <option key={tournament.id} value={tournament.id}>
                    {tournament.title}
                  </option>
                ))}
              </select>
            </label>
            {selectedTournament ? (
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <div className="font-black text-slate-900">{selectedTournament.sport}</div>
                <div className="mt-1">{selectedTournament.location}</div>
                <div className="mt-1">{formatDateTime(selectedTournament.startsAt)}</div>
              </div>
            ) : null}
          </aside>

          <div className="grid gap-5">
            <form onSubmit={(e) => void createMatch(e)} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-slate-900">Создать матч</h2>
              <p className="mt-1 text-xs text-slate-500">
                Доступны только команды, которых организатор уже одобрил в турнире.
              </p>
              {participants.length < 2 ? (
                <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
                  Нужно минимум две одобренные команды.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">
                    Команда A
                    <select value={homeParticipantId} onChange={(e) => setHomeParticipantId(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      {participants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">
                    Команда B
                    <select value={awayParticipantId} onChange={(e) => setAwayParticipantId(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      {participants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-slate-700 md:col-span-2">
                    Дата и время матча
                    <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                  </label>
                  <button type="submit" disabled={saving} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50 md:col-span-2">
                    Создать матч
                  </button>
                </div>
              )}
            </form>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-slate-900">Матчи и результаты</h2>
              <div className="mt-4 grid gap-4">
                {matches.length === 0 ? <p className="text-sm text-slate-500">Матчи ещё не созданы.</p> : null}
                {matches.map((match) => {
                  const winName = winnerName(match);
                  const loseName = loserName(match);
                  return (
                    <article key={match.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-black text-slate-900">
                            {participantName(match, 'home')} против {participantName(match, 'away')}
                          </div>
                          <div className="mt-1 text-xs font-semibold text-slate-500">{formatDateTime(match.startsAt)}</div>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${match.status === 'finished' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}`}>
                          {match.status === 'finished' ? 'Завершён' : 'Запланирован'}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                        <label className="grid gap-1 text-xs font-bold uppercase text-slate-400">
                          Счёт A
                          <input
                            type="number"
                            min="0"
                            value={resultDraft[match.id]?.homeScore ?? ''}
                            onChange={(e) => setResultDraft((prev) => ({ ...prev, [match.id]: { ...(prev[match.id] ?? { awayScore: '' }), homeScore: e.target.value } }))}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-bold uppercase text-slate-400">
                          Счёт B
                          <input
                            type="number"
                            min="0"
                            value={resultDraft[match.id]?.awayScore ?? ''}
                            onChange={(e) => setResultDraft((prev) => ({ ...prev, [match.id]: { ...(prev[match.id] ?? { homeScore: '' }), awayScore: e.target.value } }))}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                          />
                        </label>
                        <button type="button" disabled={saving} onClick={() => void saveResult(match)} className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                          Сохранить счёт
                        </button>
                      </div>

                      {match.status === 'finished' ? (
                        <div className="mt-3 rounded-xl bg-white px-3 py-2 text-sm text-slate-600">
                          {winName ? <>Победитель: <span className="font-bold text-emerald-700">{winName}</span>. Проигравший: <span className="font-bold text-rose-700">{loseName}</span>.</> : 'Ничья, победитель не выбран.'}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        </section>
      ) : null}
    </main>
  );
}
