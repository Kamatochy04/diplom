import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  listTournamentMatches,
  listTournaments,
  type Tournament,
  type TournamentMatch,
} from '@shared/api/tournamentsApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { formatDateTime } from '@shared/lib/dateTime';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';

type TournamentCard = {
  tournament: Tournament;
  matches: TournamentMatch[];
};

function statusLabel(status: string) {
  if (status === 'running') return 'Идёт сейчас';
  if (status === 'finished') return 'Завершён';
  if (status === 'registration_open') return 'Регистрация открыта';
  return status;
}

function nextMatch(matches: TournamentMatch[]) {
  return matches.find((match) => match.status === 'scheduled') ?? null;
}

function finishedMatchesCount(matches: TournamentMatch[]) {
  return matches.filter((match) => match.status === 'finished').length;
}

export function LiveTournamentsPage() {
  const [items, setItems] = useState<TournamentCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    listTournaments()
      .then(async (tournaments) => {
        const now = Date.now();
        const sorted = [...tournaments]
          .filter((tournament) => new Date(tournament.startsAt).getTime() <= now)
          .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
        const data = await Promise.all(
          sorted.map(async (tournament) => ({
            tournament,
            matches: await listTournamentMatches(tournament.id).catch(() => []),
          })),
        );
        if (mounted) setItems(data);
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
  }, []);

  const featured = useMemo(() => items[0] ?? null, [items]);
  const other = useMemo(() => items.slice(1), [items]);
  const featuredNextMatch = featured ? nextMatch(featured.matches) : null;

  return (
    <main className="container py-8">
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-950 text-white shadow-xl">
        <div className="grid lg:grid-cols-[1.2fr_0.8fr]">
          <div className="relative min-h-[360px] overflow-hidden bg-gradient-to-br from-slate-950 via-sky-950 to-emerald-800">
            {featured?.tournament.posterUrl ? (
              <img src={resolveMediaUrl(featured.tournament.posterUrl) ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : null}
            <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.22),transparent_30%)]" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
            <div className="relative z-10 flex min-h-[360px] flex-col justify-end p-6 sm:p-8">
              <div className="flex flex-wrap gap-2 text-xs font-black uppercase tracking-wide">
                <span className="rounded-full bg-emerald-400 px-3 py-1 text-slate-950">Турниры</span>
                {featured ? <span className="rounded-full bg-white/15 px-3 py-1 text-white backdrop-blur">{statusLabel(featured.tournament.status)}</span> : null}
              </div>
              <h1 className="mt-4 max-w-3xl text-4xl font-black tracking-tight sm:text-6xl">
                {featured?.tournament.title ?? 'Турниры сейчас'}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
                {featured?.tournament.description ?? 'Когда организаторы создадут турниры, они появятся на этой странице.'}
              </p>
              {featured ? (
                <div className="mt-5 flex flex-wrap gap-2 text-sm font-semibold text-white/80">
                  <span>{featured.tournament.location}</span>
                  <span className="text-white/30">/</span>
                  <span>{new Date(featured.tournament.startsAt).toLocaleDateString()}</span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="border-t border-white/10 p-6 sm:p-8 lg:border-l lg:border-t-0">
            <p className="text-xs font-black uppercase tracking-wide text-emerald-300">Следующий матч</p>
            {featuredNextMatch ? (
              <div className="mt-4 rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="text-sm font-semibold text-white/65">{formatDateTime(featuredNextMatch.startsAt)}</div>
                <div className="mt-3 text-2xl font-black leading-tight">Матч турнира</div>
                <div className="mt-3 text-sm text-white/60">Команды и результат видны на странице турнира.</div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-white/60">Матчи пока не добавлены.</p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-white/10 px-3 py-4">
                <div className="text-2xl font-black">{items.length}</div>
                <div className="text-[11px] font-semibold text-white/55">турниров</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-3 py-4">
                <div className="text-2xl font-black">{featured ? finishedMatchesCount(featured.matches) : 0}</div>
                <div className="text-[11px] font-semibold text-white/55">сыграно</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {loading ? <p className="mt-6 text-sm text-slate-500">Загрузка турниров...</p> : null}
      {error ? <p className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{error}</p> : null}
      {!loading && !error && items.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
          Турниров пока нет. Турнир появится здесь, когда наступит указанная дата начала.
        </p>
      ) : null}

      <section className="mt-6 grid gap-5 lg:grid-cols-2">
        {other.map(({ tournament, matches }) => (
          <article key={tournament.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
            <div className="relative h-44 bg-gradient-to-br from-slate-900 via-sky-900 to-emerald-700 p-5 text-white">
              {tournament.posterUrl ? (
                <img src={resolveMediaUrl(tournament.posterUrl) ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <div className="relative z-10">
                <div className="text-xs font-black uppercase tracking-wide text-white/65">{statusLabel(tournament.status)}</div>
                <h2 className="mt-3 text-2xl font-black tracking-tight">{tournament.title}</h2>
              </div>
            </div>
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-800">{new Date(tournament.startsAt).toLocaleDateString()}</span>
                <span>{tournament.sport}</span>
                <span>{tournament.location}</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{tournament.description}</p>
              <div className="mt-4 text-sm font-semibold text-slate-500">{matches.length} матчей, {finishedMatchesCount(matches)} сыграно</div>
              <Link
                to={`/live-tournaments/${tournament.id}`}
                className="mt-5 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-sky-700"
              >
                Открыть турнир
              </Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
