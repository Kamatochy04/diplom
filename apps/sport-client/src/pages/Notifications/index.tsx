import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { getMyNotifications, markNotificationRead, type AppNotification } from '@shared/api/notificationsApi';
import { formatDateTime } from '@shared/lib/dateTime';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { useToast } from '@shared/ui/ToastProvider';

export function NotificationsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getMyNotifications();
      setItems(list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)));
      window.dispatchEvent(new Event('sport-notifications-updated'));
    } catch {
      setError('Не удалось загрузить уведомления');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onMarkRead(id: string) {
    try {
      const updated = await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
      window.dispatchEvent(new Event('sport-notifications-updated'));
      showToast({ kind: 'success', message: 'Уведомление отмечено прочитанным.' });
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Не удалось отметить прочитанным');
      setError(message);
      showToast({ kind: 'error', message });
    }
  }

  return (
    <main className="container py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black text-slate-900">Уведомления</h1>
        <Link to="/profile" className="text-sm font-semibold text-sky-700 hover:underline">
          Профиль
        </Link>
      </div>
      <p className="mt-1 text-sm text-slate-600">Статусы заявок и отмены от участников.</p>

      {loading ? <p className="mt-8 text-sm text-slate-500">Загрузка…</p> : null}
      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

      {!loading && !error && items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-600">
          Пока нет уведомлений.
        </p>
      ) : null}

      <ul className="mt-6 space-y-3">
        {items.map((n) => (
          <li
            key={n.id}
            className={`rounded-xl border px-4 py-3 shadow-sm ${
              n.read ? 'border-slate-100 bg-white' : 'border-sky-200 bg-sky-50/80'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-slate-900">{n.title}</div>
                <p className="mt-1 text-sm text-slate-700">{n.message}</p>
                <div className="mt-2 text-xs text-slate-500">{formatDateTime(n.createdAt)}</div>
              </div>
              {!n.read ? (
                <button
                  type="button"
                  onClick={() => void onMarkRead(n.id)}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Прочитано
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
