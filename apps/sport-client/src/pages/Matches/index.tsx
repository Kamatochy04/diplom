import { useEffect, useState } from 'react';

import { listMatches, patchMatchResult, type Match } from '@shared/api/matchesApi';
import { formatDateTime } from '@shared/lib/dateTime';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@shared/state/authStore';
import { EmptyState } from '@widgets/EmptyState/EmptyState';

export function MatchesPage() {
  const { user } = useAuthStore();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, { h: string; a: string }>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [scoreErr, setScoreErr] = useState<string | null>(null);

  useEffect(() => {
    let m = true;
    listMatches()
      .then((list) => {
        if (m) setMatches(list);
      })
      .catch((err: unknown) => {
        if (m) setError(getApiErrorMessage(err, 'Не удалось загрузить матчи'));
      })
      .finally(() => {
        if (m) setLoading(false);
      });
    return () => {
      m = false;
    };
  }, []);

  async function saveResult(id: string) {
    const s = scores[id];
    if (!s) return;
    const homeScore = Number(s.h);
    const awayScore = Number(s.a);
    if (Number.isNaN(homeScore) || Number.isNaN(awayScore)) return;
    setMsg(null);
    setScoreErr(null);
    try {
      const updated = await patchMatchResult(id, homeScore, awayScore);
      setMatches((prev) => prev.map((x) => (x.id === id ? updated : x)));
      setMsg('Счёт сохранён.');
    } catch (e: unknown) {
      setScoreErr(getApiErrorMessage(e, 'Не удалось сохранить счёт'));
    }
  }

  return (
    <main className="container py-8">
      <h1 className="text-2xl font-black text-slate-900">Matches</h1>
      <p className="mt-1 text-sm text-slate-600">Organizers can record scores (sets status to finished).</p>
      {loading ? <p className="mt-4 text-sm text-slate-500">Loading…</p> : null}
      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
      {scoreErr ? <p className="mt-4 text-sm text-rose-600">{scoreErr}</p> : null}
      {msg ? <p className="mt-4 text-sm text-emerald-700">{msg}</p> : null}
      {!loading && !error && matches.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Нет матчей" description="Матчи появятся после публикации организаторами." actionLabel="Турниры" actionTo="/tournaments" />
        </div>
      ) : null}
      <ul className="mt-6 space-y-4">
        {matches.map((m) => {
          const canEdit = user && (user.role === 'admin' || m.organizerUserId === user.id);
          const sh = scores[m.id]?.h ?? String(m.homeScore ?? '');
          const sa = scores[m.id]?.a ?? String(m.awayScore ?? '');
          return (
            <li key={m.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <Link to={`/matches/${m.id}`} className="font-bold text-slate-900 hover:underline">
                {m.title}
              </Link>
              <div className="text-xs text-slate-500">
                {m.location} · {formatDateTime(m.date)} · {m.status}
              </div>
              {m.homeScore != null && m.awayScore != null ? (
                <div className="mt-2 text-lg font-black text-slate-800">
                  {m.homeScore} : {m.awayScore}
                </div>
              ) : (
                <div className="mt-2 text-sm text-slate-500">No score yet</div>
              )}
              {canEdit && m.status !== 'cancelled' ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    className="w-20 rounded border border-slate-200 px-2 py-1 text-sm"
                    placeholder="Home"
                    value={sh}
                    onChange={(e) => setScores((prev) => ({ ...prev, [m.id]: { h: e.target.value, a: sa } }))}
                  />
                  <span className="text-slate-400">:</span>
                  <input
                    type="number"
                    min={0}
                    className="w-20 rounded border border-slate-200 px-2 py-1 text-sm"
                    placeholder="Away"
                    value={sa}
                    onChange={(e) => setScores((prev) => ({ ...prev, [m.id]: { h: sh, a: e.target.value } }))}
                  />
                  <button
                    type="button"
                    onClick={() => void saveResult(m.id)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Save result
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
