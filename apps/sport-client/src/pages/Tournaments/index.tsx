import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import type { Tournament } from '@shared/api/tournamentsApi';
import { listTournaments } from '@shared/api/tournamentsApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { canCreateEvents } from '@shared/lib/canCreateEvents';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { useAuthStore } from '@shared/state/authStore';
import { EmptyState } from '@widgets/EmptyState/EmptyState';

export function TournamentsListPage() {
  const { user } = useAuthStore();
  const [list, setList] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    listTournaments()
      .then((data) => {
        if (mounted) setList(data);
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

  return (
    <main className="container py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Турниры</h1>
          <p className="mt-1 text-sm text-slate-600">Одобренные заявки и составы доступны всем.</p>
        </div>
        {canCreateEvents(user) ? (
          <Link to="/tournaments/create" className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700">
            Создать турнир
          </Link>
        ) : null}
      </div>
      {loading ? <p className="mt-6 text-sm text-slate-500">Загрузка…</p> : null}
      {error ? <p className="mt-6 text-sm text-rose-600">{error}</p> : null}
      {!loading && !error ? (
        <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.length === 0 ? (
            <li className="list-none">
              <EmptyState title="Пока нет турниров" description="Новые турниры появятся здесь." actionLabel="На главную" actionTo="/" />
            </li>
          ) : (
            list.map((t) => (
              <li key={t.id}>
                <Link
                  to={`/tournaments/${t.id}`}
                  className="group block overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-xl"
                >
                  <div className="relative h-48 bg-slate-950">
                    {t.posterUrl ? (
                      <img src={resolveMediaUrl(t.posterUrl) ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-sky-900 to-emerald-700" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-slate-950">
                        {t.status}
                      </span>
                      <h2 className="mt-3 line-clamp-2 text-2xl font-black tracking-tight text-white">{t.title}</h2>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-500">
                      <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-800">{t.sport}</span>
                      <span className="rounded-full bg-slate-100 px-3 py-1">{new Date(t.startsAt).toLocaleDateString()}</span>
                    </div>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">{t.description}</p>
                    <div className="mt-4 flex items-center justify-between gap-3 text-xs font-bold text-slate-500">
                      <span>{t.location}</span>
                      <span>до {t.maxTeams} команд</span>
                    </div>
                  </div>
                </Link>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </main>
  );
}
