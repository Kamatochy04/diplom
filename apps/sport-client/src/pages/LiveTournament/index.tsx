import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import {
  getTournament,
  getTournamentRegistrationsPublic,
  listTournamentMatches,
  type Tournament,
  type TournamentMatch,
  type TournamentRegistrationsPublic,
} from '@shared/api/tournamentsApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { formatLongDateTime } from '@shared/lib/dateTime';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';

function statusLabel(status: string) {
  if (status === 'running') return 'Идёт сейчас';
  if (status === 'finished') return 'Завершён';
  if (status === 'registration_open') return 'Регистрация открыта';
  return status;
}

function matchStatusLabel(status: TournamentMatch['status']) {
  return status === 'finished' ? 'Сыгран' : 'Запланирован';
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

function MatchCard({ match, participantName }: { match: TournamentMatch; participantName: (id: string | null) => string }) {
  const homeName = participantName(match.homeTeamId);
  const awayName = participantName(match.awayTeamId);
  const winnerName = participantName(match.winnerTeamId);

  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
        <div>
          <div className="text-xs font-black uppercase tracking-wide text-slate-500">{matchStatusLabel(match.status)}</div>
          <div className="mt-1 text-sm font-bold text-slate-900">{formatLongDateTime(match.startsAt)}</div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px_minmax(0,1fr)] sm:items-center">
        <div className="min-w-0">
          <div className="text-lg font-black text-slate-900">{homeName}</div>
        </div>
        <div className="flex flex-col items-center justify-center rounded-3xl bg-slate-950 px-4 py-5 text-white shadow-lg">
          <div className="text-[10px] font-black uppercase tracking-[0.24em] text-white/45">
            {match.status === 'scheduled' ? 'Скоро' : 'Счёт'}
          </div>
          <div className="mt-2 text-3xl font-black tracking-tight">
            {match.status === 'finished' ? `${match.homeScore ?? 0} : ${match.awayScore ?? 0}` : 'VS'}
          </div>
        </div>
        <div className="min-w-0 text-left sm:text-right">
          <div className="text-lg font-black text-slate-900">{awayName}</div>
        </div>
      </div>

      {match.status === 'finished' ? (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {match.winnerTeamId ? (
            <>
              Победитель: <span className="font-bold text-emerald-700">{winnerName}</span>.
            </>
          ) : (
            'Ничья, победитель не выбран.'
          )}
        </p>
      ) : null}
    </article>
  );
}

export function LiveTournamentPage() {
  const { id } = useParams();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [registrations, setRegistrations] = useState<TournamentRegistrationsPublic | null>(null);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    Promise.all([
      getTournament(id),
      getTournamentRegistrationsPublic(id).catch(() => ({ solo: [], team: [] })),
      listTournamentMatches(id).catch(() => []),
    ])
      .then(([t, regs, matchList]) => {
        if (!mounted) return;
        setTournament(t);
        setRegistrations(regs);
        setMatches(matchList);
      })
      .catch((err: unknown) => {
        if (mounted) setError(getApiErrorMessage(err, 'Турнир не найден'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  const teamMap = useMemo(
    () => new Map((registrations?.team ?? []).map((item) => [item.team.id, item.team.name])),
    [registrations],
  );
  const userMap = useMemo(
    () => new Map((registrations?.solo ?? []).map((item) => [item.user.id, item.user.name])),
    [registrations],
  );
  const participantName = (id: string | null) => (id ? teamMap.get(id) ?? userMap.get(id) ?? id : 'Участник');
  const previousMatches = matches.filter((match) => match.status === 'finished');
  const upcomingMatches = matches.filter((match) => match.status === 'scheduled');

  if (!id) return <Navigate to="/live-tournaments" replace />;

  if (loading) {
    return (
      <main className="container py-10">
        <p className="text-sm text-slate-500">Загрузка турнира...</p>
      </main>
    );
  }

  if (error || !tournament) {
    return (
      <main className="container py-10">
        <Link to="/live-tournaments" className="text-sm font-semibold text-sky-700 hover:text-sky-800">
          Назад к текущим турнирам
        </Link>
        <p className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-700">
          {error ?? 'Турнир не найден.'}
        </p>
      </main>
    );
  }

  return (
    <main className="container py-8">
      <Link to="/live-tournaments" className="text-sm font-semibold text-sky-700 hover:text-sky-800">
        Назад к текущим турнирам
      </Link>

      <section className="mt-4 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div className="relative min-h-[360px] overflow-hidden bg-gradient-to-br from-slate-950 via-sky-950 to-emerald-800">
            {tournament.posterUrl ? (
              <img src={resolveMediaUrl(tournament.posterUrl) ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5">
              <span className="rounded-full bg-emerald-400 px-3 py-1 text-xs font-black uppercase tracking-wide text-slate-950">
                {statusLabel(tournament.status)}
              </span>
              <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">{tournament.title}</h1>
            </div>
          </div>
          <div className="p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
              <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-800">{tournament.sport}</span>
              <span>{tournament.location}</span>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">{tournament.description}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-black uppercase tracking-wide text-slate-400">Дата начала</div>
                <div className="mt-1 font-bold text-slate-900">{formatDate(tournament.startsAt)}</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-black uppercase tracking-wide text-slate-400">Участников</div>
                <div className="mt-1 font-bold text-slate-900">
                  {tournament.isTeamSport ? registrations?.team.length ?? 0 : registrations?.solo.length ?? 0}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-black uppercase tracking-wide text-slate-400">Матчей</div>
                <div className="mt-1 font-bold text-slate-900">{matches.length}</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-black uppercase tracking-wide text-slate-400">Сыграно</div>
                <div className="mt-1 font-bold text-slate-900">{previousMatches.length}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-black text-slate-900">{tournament.isTeamSport ? 'Команды' : 'Игроки'}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tournament.isTeamSport ? (
            <>
              {(registrations?.team ?? []).length === 0 ? <p className="text-sm text-slate-500">Одобренных команд пока нет.</p> : null}
              {(registrations?.team ?? []).map((item) => (
                <Link key={item.team.id} to={`/teams/${item.team.id}`} className="rounded-2xl border border-slate-200 p-4 text-sm font-bold text-slate-900 hover:border-sky-200 hover:text-sky-700">
                  {item.team.name}
                </Link>
              ))}
            </>
          ) : (
            <>
              {(registrations?.solo ?? []).length === 0 ? <p className="text-sm text-slate-500">Одобренных игроков пока нет.</p> : null}
              {(registrations?.solo ?? []).map((item) => (
                <Link key={item.user.id} to={`/users/${item.user.id}`} className="rounded-2xl border border-slate-200 p-4 text-sm font-bold text-slate-900 hover:border-sky-200 hover:text-sky-700">
                  {item.user.name}
                </Link>
              ))}
            </>
          )}
        </div>
      </section>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-900">Матчи турнира</h2>
            <p className="mt-1 text-sm text-slate-500">Реальные результаты и расписание, добавленные организатором.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{matches.length} матчей</span>
        </div>

        <div className="mt-5 grid gap-4">
          {matches.length === 0 ? <p className="text-sm text-slate-500">Матчи пока не добавлены.</p> : null}
          {previousMatches.map((match) => (
            <MatchCard key={match.id} match={match} participantName={participantName} />
          ))}
          {upcomingMatches.map((match) => (
            <MatchCard key={match.id} match={match} participantName={participantName} />
          ))}
        </div>
      </section>
    </main>
  );
}
