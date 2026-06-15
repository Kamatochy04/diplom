import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { getUserPublic, type ParticipationHistoryItem, type UserPublicResponse } from '@shared/api/usersApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { formatLongDateTime } from '@shared/lib/dateTime';
import { UserAvatar } from '@shared/ui/UserAvatar';

const HISTORY_PAGE_SIZE = 25;

function displayName(u: { name: string; firstName?: string | null; lastName?: string | null }) {
  const fn = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
  return fn || u.name;
}

function formatHistoryDate(iso: string) {
  try {
    return formatLongDateTime(iso);
  } catch {
    return iso;
  }
}

function historyTypeLabel(type: ParticipationHistoryItem['type']) {
  switch (type) {
    case 'tournament':
      return 'Tournament';
    case 'match':
      return 'Match';
    default:
      return type;
  }
}

function HistoryRow({ item, hideTypeLabel }: { item: ParticipationHistoryItem; hideTypeLabel?: boolean }) {
  const modeSuffix = item.mode ? ` · ${item.mode}` : '';
  const loc = item.location ? ` · ${item.location}` : '';

  const metaLine = hideTypeLabel ? (
    <>
      {item.mode ? <span className="text-slate-600">{item.mode}</span> : null}
      {item.mode ? <span className="text-slate-400"> · </span> : null}
      <span className="text-slate-400">{formatHistoryDate(item.date)}</span>
      {item.location ? (
        <>
          <span className="text-slate-400"> · </span>
          <span className="text-slate-400">{item.location}</span>
        </>
      ) : null}
    </>
  ) : (
    <>
      <span className="font-semibold text-slate-600">{historyTypeLabel(item.type)}</span>
      {modeSuffix}
      <span className="text-slate-400"> · {formatHistoryDate(item.date)}</span>
      {loc ? <span className="text-slate-400">{loc}</span> : null}
    </>
  );

  const inner = (
    <>
      <div className="font-medium text-slate-900">{item.title}</div>
      <div className="mt-0.5 text-xs text-slate-500">{metaLine}</div>
    </>
  );

  if (item.type === 'tournament') {
    return (
      <li className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
        <Link to={`/tournaments/${item.id}`} className="block hover:opacity-90">
          {inner}
        </Link>
      </li>
    );
  }

  if (item.type === 'match') {
    return (
      <li className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
        <Link to={`/matches/${item.id}`} className="block hover:opacity-90">
          {inner}
        </Link>
      </li>
    );
  }

  return null;
}

export function PublicUserPage() {
  const { id } = useParams();
  const [profileBlock, setProfileBlock] = useState<UserPublicResponse['profile'] | null>(null);
  const [historyItems, setHistoryItems] = useState<ParticipationHistoryItem[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uid = id ?? '';

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      if (!uid) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const res = await getUserPublic(uid, {
          historyLimit: HISTORY_PAGE_SIZE,
          historyOffset: offset,
        });
        setProfileBlock(res.profile);
        setHistoryTotal(res.history.total);
        setHistoryHasMore(res.history.hasMore);
        setHistoryItems((prev) => (append ? [...prev, ...res.history.items] : res.history.items));
        setError(null);
      } catch (err: unknown) {
        if (!append) setError(getApiErrorMessage(err, 'Пользователь не найден'));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [uid],
  );

  useEffect(() => {
    if (!uid) return;
    void loadPage(0, false);
  }, [uid, loadPage]);

  if (!uid) return <Navigate to="/tournaments" replace />;

  if (loading && !profileBlock) {
    return (
      <main className="container py-10">
        <p className="text-sm text-slate-500">Loading…</p>
      </main>
    );
  }

  if (error || !profileBlock) {
    return (
      <main className="container py-10">
        <p className="text-sm text-rose-600">{error ?? 'Не найдено'}</p>
      </main>
    );
  }

  const profile = profileBlock;
  const hasContacts = Boolean(profile.phone || profile.telegram);
  const tournamentItems = historyItems.filter((i) => i.type === 'tournament');
  const matchItems = historyItems.filter((i) => i.type === 'match');

  return (
    <main className="container py-8">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <UserAvatar
          name={displayName(profile)}
          avatarUrl={profile.avatarUrl}
          seed={profile.id}
          className="h-28 w-28 text-3xl shadow-md"
        />
        <div>
          <h1 className="text-3xl font-black text-slate-900">{displayName(profile)}</h1>
          <p className="text-sm text-slate-500">{profile.name}</p>
          {hasContacts ? (
            <div className="mt-3 text-sm text-slate-700">
              {profile.phone ? <div>Phone: {profile.phone}</div> : null}
              {profile.telegram ? <div>Telegram: {profile.telegram}</div> : null}
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-400">Contacts are not shown publicly.</p>
          )}
        </div>
      </div>

      <section className="mt-10 space-y-10">
        <div>
          <h2 className="text-lg font-black text-slate-900">Participation history</h2>
          <p className="mt-1 text-sm text-slate-500">
            Tournaments and matches — newest first ({historyTotal} total). Load more to fetch the next
            chunk across all types.
          </p>
        </div>

        {historyItems.length === 0 && !loading ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            No public participation history yet.
          </p>
        ) : null}

        <div>
          <h3 className="text-sm font-bold text-slate-900">Tournaments</h3>
          <ul className="mt-2 space-y-3">
            {tournamentItems.length === 0 && historyItems.length > 0 ? (
              <li className="text-sm text-slate-500">No tournaments in loaded history yet — try &quot;Load more&quot;.</li>
            ) : null}
            {tournamentItems.map((item, idx) => (
              <HistoryRow
                key={`t-${item.id}-${item.date}-${item.mode ?? 'm'}-${idx}`}
                item={item}
                hideTypeLabel
              />
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900">Matches</h3>
          <ul className="mt-2 space-y-3">
            {matchItems.length === 0 && historyItems.length > 0 ? (
              <li className="text-sm text-slate-500">No matches in loaded history yet — try &quot;Load more&quot;.</li>
            ) : null}
            {matchItems.map((item, idx) => (
              <HistoryRow key={`m-${item.id}-${item.date}-${item.mode ?? 'm'}-${idx}`} item={item} hideTypeLabel />
            ))}
          </ul>
        </div>

        {historyHasMore ? (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void loadPage(historyItems.length, true)}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
            >
              {loadingMore ? 'Loading…' : 'Load more'}
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
