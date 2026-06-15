import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import type { Match } from '@shared/api/matchesApi';
import { getMatch } from '@shared/api/matchesApi';
import { getTeamPublic, type TeamPublic } from '@shared/api/teamsApi';
import { getUserPublic, type UserPublicResponse, type PublicUserSnippet } from '@shared/api/usersApi';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { formatDateTime } from '@shared/lib/dateTime';
import { Spinner } from '@shared/ui/Spinner/Spinner';
import { UserAvatar } from '@shared/ui/UserAvatar';

type SideRoster = {
  team: TeamPublic | null;
  players: PublicUserSnippet[];
};

function displayName(u: { name: string; firstName?: string | null; lastName?: string | null }) {
  const fn = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
  return fn || u.name;
}

export function MatchPage() {
  const { id } = useParams();
  const matchId = id ?? '';
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [homeRoster, setHomeRoster] = useState<SideRoster>({ team: null, players: [] });
  const [awayRoster, setAwayRoster] = useState<SideRoster>({ team: null, players: [] });

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!matchId) return;
      setLoading(true);
      setError(null);
      try {
        const m = await getMatch(matchId);
        if (!mounted) return;
        setMatch(m);

        const homeTeamId = m.teamIds[0] ?? null;
        const awayTeamId = m.teamIds[1] ?? null;

        const participantIds = m.participantUserIds ?? [];
        const split = Math.max(1, Math.ceil(participantIds.length / 2));
        const homeSoloPlayers = participantIds.slice(0, split);
        const awaySoloPlayers = participantIds.slice(split);

        const [homeTeam, awayTeam] = await Promise.all([
          homeTeamId ? getTeamPublic(homeTeamId).catch(() => null) : Promise.resolve(null),
          awayTeamId ? getTeamPublic(awayTeamId).catch(() => null) : Promise.resolve(null),
        ]);

        const homePlayers = homeTeam
          ? [homeTeam.captain, ...homeTeam.members].filter(Boolean)
          : homeSoloPlayers.map((pid) => ({ id: pid, name: pid, avatarUrl: null }));

        const awayPlayers = awayTeam
          ? [awayTeam.captain, ...awayTeam.members].filter(Boolean)
          : awaySoloPlayers.map((pid) => ({ id: pid, name: pid, avatarUrl: null }));

        const missingHomeIds = homeSoloPlayers.filter(
          (pid) => !homeTeam || (!homeTeam.members.some((x) => x.id === pid) && homeTeam.captain.id !== pid),
        );
        const missingAwayIds = awaySoloPlayers.filter(
          (pid) => !awayTeam || (!awayTeam.members.some((x) => x.id === pid) && awayTeam.captain.id !== pid),
        );

        let missingProfiles: Array<UserPublicResponse | null> = [];
        if (missingHomeIds.length + missingAwayIds.length > 0) {
          const allMissing = [...new Set([...missingHomeIds, ...missingAwayIds])];
          missingProfiles = await Promise.all(allMissing.map((uid) => getUserPublic(uid).catch(() => null)));
        }

        if (!mounted) return;

        const profileById = new Map<string, UserPublicResponse>();
        for (const r of missingProfiles.filter(Boolean) as UserPublicResponse[]) {
          profileById.set(r.profile.id, r);
        }

        const replaceMissing = (list: PublicUserSnippet[]) =>
          list.map((p) => {
            const real = profileById.get(p.id);
            return real?.profile ?? p;
          });

        setHomeRoster({ team: homeTeam, players: replaceMissing(homePlayers) });
        setAwayRoster({ team: awayTeam, players: replaceMissing(awayPlayers) });
      } catch (e: unknown) {
        if (!mounted) return;
        setError(getApiErrorMessage(e, 'Не удалось загрузить матч'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [matchId]);

  if (!matchId) return <Navigate to="/matches" replace />;

  return (
    <main className="container py-6">
      <div className="mb-4 text-sm text-slate-600">
        <Link to="/matches" className="font-semibold text-sky-700 hover:text-sky-800">
          Матчи
        </Link>{' '}
        / <span className="font-semibold text-slate-900">{match?.title ?? 'Матч'}</span>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : match ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h1 className="text-3xl font-black text-slate-900">{match.title}</h1>
                <p className="mt-2 text-sm text-slate-600 whitespace-pre-line">{match.description || ''}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
                  <span>{match.location}</span>
                  <span>·</span>
                  <span>{formatDateTime(match.date)}</span>
                  <span>·</span>
                  <span>ID: {match.id.slice(0, 8)}</span>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Статус</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{match.status}</div>
                {match.homeScore != null && match.awayScore != null ? (
                  <div className="mt-3 text-3xl font-black text-slate-900">
                    {match.homeScore} : {match.awayScore}
                  </div>
                ) : (
                  <div className="mt-3 text-sm text-slate-500">Счёт будет после завершения</div>
                )}
              </div>
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <TeamSideCard title={homeRoster.team?.name ?? 'Команда (соло)'} roster={homeRoster.players} isCaptain={(pid) => homeRoster.team?.captain.id === pid} />
            <TeamSideCard title={awayRoster.team?.name ?? 'Соперник'} roster={awayRoster.players} isCaptain={(pid) => awayRoster.team?.captain.id === pid} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Сводка</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Формат</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{match.format}</div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Лимит мест</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{match.capacity}</div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Игроки (из match)</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{match.participantUserIds.length}</div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Команды (из match)</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{match.teamIds.length}</div>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">Матч не найден</div>
      )}
    </main>
  );
}

function TeamSideCard({
  title,
  roster,
  isCaptain,
}: {
  title: string;
  roster: PublicUserSnippet[];
  isCaptain: (playerId: string) => boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
          {roster.length} игроков
        </span>
      </div>
      <div className="mt-4 grid gap-3">
        {roster.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-500">
            Пока нет состава для отображения.
          </div>
        ) : (
          roster.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
              <Link to={`/users/${p.id}`} className="flex items-center gap-3 min-w-0">
                <UserAvatar name={displayName(p)} avatarUrl={p.avatarUrl} seed={p.id} className="h-10 w-10 text-sm" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">{displayName(p)}</div>
                  {isCaptain(p.id) ? <div className="text-xs font-semibold text-amber-700">Капитан</div> : null}
                </div>
              </Link>
              <div className="shrink-0 text-xs text-slate-500">{p.id.slice(0, 6)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
