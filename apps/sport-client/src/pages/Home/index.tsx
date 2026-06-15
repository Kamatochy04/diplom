import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuthStore } from '@shared/state/authStore';
import { canCreateEvents } from '@shared/lib/canCreateEvents';
import { listArticles, type Article } from '@shared/api/articlesApi';
import {
  getTournamentRegistrationsPublic,
  listTournamentMatches,
  listTournaments,
  type Tournament,
  type TournamentMatch,
} from '@shared/api/tournamentsApi';
import { formatTime } from '@shared/lib/dateTime';

type HomeTournament = {
  tournament: Tournament;
  matches: TournamentMatch[];
  participants: Map<string, string>;
};

function formatArticleDate(article: Article) {
  const raw = article.publishedAt ?? article.createdAt;
  if (!raw) return 'Без даты';
  return new Date(raw).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function matchStatusLabel(status: TournamentMatch['status']) {
  if (status === 'finished') return 'Завершён';
  return 'Скоро';
}

export function HomePage() {
  const { user } = useAuthStore();

  const [articles, setArticles] = useState<Article[]>([]);
  const [homeTournaments, setHomeTournaments] = useState<HomeTournament[]>([]);

  useEffect(() => {
    let mounted = true;
    listArticles()
      .then((data) => {
        if (mounted) setArticles(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadTournaments() {
      try {
        const tournaments = await listTournaments();
        const sorted = [...tournaments].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
        const data = await Promise.all(
          sorted.map(async (tournament) => {
            const [matches, registrations] = await Promise.all([
              listTournamentMatches(tournament.id).catch(() => []),
              getTournamentRegistrationsPublic(tournament.id).catch(() => ({ solo: [], team: [] })),
            ]);
            return {
              tournament,
              matches,
              participants: new Map([
                ...registrations.team.map((item) => [item.team.id, item.team.name] as const),
              ]),
            };
          }),
        );
        if (mounted) setHomeTournaments(data);
      } catch {
        if (mounted) setHomeTournaments([]);
      }
    }
    void loadTournaments();
    return () => {
      mounted = false;
    };
  }, []);

  const homeArticles = useMemo(() => {
    const featured = articles.filter((article) => article.isFeatured);
    return [...featured, ...articles.filter((article) => !article.isFeatured)].slice(0, 5);
  }, [articles]);

  const liveGames = useMemo(
    () =>
      homeTournaments
        .filter((item) => new Date(item.tournament.startsAt).getTime() <= Date.now())
        .flatMap((item) =>
          item.matches.map((match) => ({
            tournament: item.tournament,
            match,
            home: item.participants.get(match.homeTeamId ?? '') ?? 'Команда A',
            away: item.participants.get(match.awayTeamId ?? '') ?? 'Команда B',
          })),
        )
        .sort((a, b) => {
          if (a.match.status === 'scheduled' && b.match.status !== 'scheduled') return -1;
          if (a.match.status !== 'scheduled' && b.match.status === 'scheduled') return 1;
          return +new Date(a.match.startsAt) - +new Date(b.match.startsAt);
        })
        .slice(0, 3),
    [homeTournaments],
  );

  const upcomingTournaments = useMemo(
    () =>
      homeTournaments
        .map((item) => item.tournament)
        .filter((tournament) => new Date(tournament.startsAt).getTime() <= Date.now())
        .slice(0, 3),
    [homeTournaments],
  );

  return (
    <main className="overflow-x-hidden">
      <section className="relative isolate flex min-h-screen items-center overflow-hidden bg-slate-950 text-white">
        <div className="homeHeroBg homeHeroBgOne" />
        <div className="homeHeroBg homeHeroBgTwo" />
        <div className="homeHeroBg homeHeroBgThree" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/70 to-slate-950/25" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-50 to-transparent" />

        <div className="container relative z-10 py-16">
          <div className="max-w-4xl">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-300">Sport Tournaments Grodno</p>
            <h1 className="mt-5 text-5xl font-black leading-none tracking-tight sm:text-6xl lg:text-7xl">
              Командные турниры в городе <span className="text-emerald-300">Гродно</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">
              Создавайте турниры, собирайте команды и следите за сыгранными играми со счётом.
              Всё важное видно сразу: дата старта, составы, матчи и результаты.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur">
                Live игры
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur">
                {homeTournaments.length} турниров
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur">
                Командные заявки
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur">
                Команды и турниры
              </span>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/tournaments"
                className="rounded-xl bg-white px-5 py-3 text-sm font-black text-slate-950 transition hover:-translate-y-0.5 hover:bg-emerald-100"
              >
                Смотреть турниры
              </Link>
              {user && canCreateEvents(user) ? (
                <Link
                  to="/tournaments/create"
                  className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-black text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
                >
                  Создать турнир
                </Link>
              ) : null}
            </div>

            <div className="mt-12 grid max-w-3xl gap-4 sm:grid-cols-3">
              <div>
                <div className="text-4xl font-black text-white">{homeTournaments.length}</div>
                <div className="mt-1 text-sm text-white/65">турниров в каталоге</div>
              </div>
              <div>
                <div className="text-4xl font-black text-white">15 сек</div>
                <div className="mt-1 text-sm text-white/65">до записи на игру</div>
              </div>
              <div>
                <div className="text-4xl font-black text-white">24/7</div>
                <div className="mt-1 text-sm text-white/65">доступ к расписанию</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container space-y-12 py-10">
        {homeArticles.length > 0 ? (
          <section aria-labelledby="news-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-sky-700">Редакция Sport Events</p>
                <h2 id="news-heading" className="mt-1 text-3xl font-black tracking-tight text-slate-900">
                  Главные новости спорта
                </h2>
              </div>
              <Link to="/articles" className="text-sm font-bold text-sky-700 hover:text-sky-800">
                Все статьи
              </Link>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
              <article className="group">
                <Link to={`/articles/${homeArticles[0].slug}`} className="block">
                  <div className="relative aspect-[16/9] overflow-hidden">
                    {homeArticles[0].imageUrl ? (
                      <img
                        src={homeArticles[0].imageUrl}
                        alt=""
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex flex-wrap gap-2 text-xs font-bold text-white/90">
                        <span className="bg-emerald-500 px-2.5 py-1">{homeArticles[0].category}</span>
                        <span className="bg-black/35 px-2.5 py-1 backdrop-blur">{formatArticleDate(homeArticles[0])}</span>
                      </div>
                      <h3 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
                        {homeArticles[0].title}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">{homeArticles[0].excerpt}</p>
                </Link>
              </article>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                {homeArticles.slice(1).map((article) => (
                  <article key={article.title} className="grid grid-cols-[120px_minmax(0,1fr)] gap-4 border-b border-slate-200 pb-4 last:border-b-0 last:pb-0 sm:grid-cols-1 xl:grid-cols-[120px_minmax(0,1fr)]">
                    {article.imageUrl ? <img src={article.imageUrl} alt="" className="h-24 w-full object-cover sm:h-36 xl:h-24" loading="lazy" /> : null}
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        <span className="text-sky-700">{article.category}</span>
                        <span>{formatArticleDate(article)}</span>
                      </div>
                      <Link to={`/articles/${article.slug}`} className="mt-1 block text-lg font-black leading-snug text-slate-900 hover:text-sky-700">
                        {article.title}
                      </Link>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section
          aria-labelledby="live-games-heading"
          className="relative left-1/2 w-dvw max-w-dvw -translate-x-1/2 overflow-hidden bg-slate-950 py-10 text-white"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.22),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.18),transparent_30%)]" />
          <div className="container relative">
            <div className="mb-6 flex flex-col items-start justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-300">Live</p>
                <h2 id="live-games-heading" className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
                  Текущие игры
                </h2>
              </div>
              <Link to="/live-tournaments" className="text-sm font-bold text-emerald-200 hover:text-white">
                Турниры сейчас
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {liveGames.map(({ tournament, match, home, away }) => (
                <Link
                  key={`${tournament.id}-${match.id}`}
                  to={`/live-tournaments/${tournament.id}`}
                  className="group overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl shadow-slate-950/25 backdrop-blur transition hover:-translate-y-1 hover:bg-white/[0.1] sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${
                      match.status === 'scheduled' ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-white/75'
                    }`}>
                      {matchStatusLabel(match.status)}
                    </span>
                    <span className="text-xs font-semibold text-white/55">
                      {formatTime(match.startsAt)}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
                    <div className="min-w-0 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-sm font-black text-white ring-2 ring-white/10 sm:h-14 sm:w-14">
                        {home.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="mt-2 truncate text-xs font-black text-white sm:text-sm">{home}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-[10px] font-black uppercase tracking-wide text-white/35">vs</div>
                      <div className="mt-1 rounded-2xl bg-white px-2.5 py-2 text-base font-black text-slate-950 sm:px-3 sm:text-lg">
                        {match.status === 'finished' ? `${match.homeScore ?? 0}:${match.awayScore ?? 0}` : '—'}
                      </div>
                    </div>
                    <div className="min-w-0 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-sm font-black text-white ring-2 ring-white/10 sm:h-14 sm:w-14">
                        {away.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="mt-2 truncate text-xs font-black text-white sm:text-sm">{away}</div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-1 border-t border-white/10 pt-3 text-xs text-white/65">
                    <div className="font-bold text-white/85">{tournament.title}</div>
                    <div>{tournament.location}</div>
                    <div>{new Date(match.startsAt).toLocaleDateString()} · {tournament.sport}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="tournaments-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-violet-700">Календарь</p>
              <h2 id="tournaments-heading" className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                Ближайшие турниры
              </h2>
            </div>
            <Link to="/live-tournaments" className="text-sm font-bold text-sky-700 hover:text-sky-800">
              Смотреть все
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingTournaments.map((tournament) => (
              <Link key={tournament.id} to={`/live-tournaments/${tournament.id}`} className="group">
                <div className="flex aspect-[16/10] w-full items-end bg-gradient-to-br from-slate-900 via-sky-900 to-emerald-700 p-4 text-white">
                  <span className="text-3xl font-black">{tournament.sport.slice(0, 2).toUpperCase()}</span>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-slate-500">
                  <span className="text-violet-700">{tournament.sport}</span>
                  <span>{new Date(tournament.startsAt).toLocaleDateString()}</span>
                </div>
                <h3 className="mt-1 text-xl font-black leading-tight text-slate-900 group-hover:text-sky-700">{tournament.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{tournament.location}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

