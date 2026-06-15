import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import {
  listMyPendingRegistrations,
  reviewRegistration,
  type OrganizerPendingRegistration,
} from '@shared/api/registrationsApi';
import { getMe, patchMe } from '@shared/api/usersApi';
import { uploadAvatar } from '@shared/api/uploadsApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { canCreateEvents } from '@shared/lib/canCreateEvents';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { useAuthStore } from '@shared/state/authStore';
import { UserAvatar } from '@shared/ui/UserAvatar';

function roleHint(role: string | undefined) {
  if (role === 'organizer') {
    return 'Вы можете создавать турниры, принимать команды и вести результаты игр.';
  }
  if (role === 'admin') return 'Полный доступ к модерации и настройкам платформы.';
  return 'Ищите игры, записывайтесь и собирайте команду — всё из одного профиля.';
}

function mapMeToStoreUser(me: Awaited<ReturnType<typeof getMe>>) {
  return {
    id: me.id,
    name: me.name,
    email: me.email,
    role: me.role,
    organizerVerified: me.organizerVerified,
    firstName: me.firstName,
    lastName: me.lastName,
    avatarUrl: me.avatarUrl,
    phone: me.phone,
    telegram: me.telegram,
    showContactsPublic: me.showContactsPublic,
    createdAt: me.createdAt,
  };
}

export function ProfilePage() {
  const { token, user, clearAuth, setAuth } = useAuthStore();
  const [pendingTournamentRequests, setPendingTournamentRequests] = useState<OrganizerPendingRegistration[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [requestsMessage, setRequestsMessage] = useState<string | null>(null);
  const [profileDraft, setProfileDraft] = useState({
    name: '',
    firstName: '',
    lastName: '',
    phone: '',
    telegram: '',
    showContactsPublic: false,
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    getMe()
      .then((me) => {
        if (!cancelled) setAuth(token, mapMeToStoreUser(me));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token, setAuth]);

  useEffect(() => {
    if (!user) return;
    setProfileDraft({
      name: user.name,
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      phone: user.phone ?? '',
      telegram: user.telegram ?? '',
      showContactsPublic: Boolean(user.showContactsPublic),
    });
  }, [user]);

  const role = user?.role ?? 'participant';
  const allowCreate = user ? canCreateEvents(user) : false;
  const isOrganizer = role === 'organizer' || role === 'admin';

  async function loadOrganizerRequests() {
    if (!isOrganizer) return;
    setRequestsLoading(true);
    setRequestsError(null);
    try {
      const requests = await listMyPendingRegistrations();
      const safeRequests = Array.isArray(requests) ? requests : [];
      setPendingTournamentRequests(safeRequests.filter((request) => request.targetType === 'tournament'));
    } catch (err: unknown) {
      setRequestsError(getApiErrorMessage(err, 'Не удалось загрузить заявки на турниры'));
    } finally {
      setRequestsLoading(false);
    }
  }

  useEffect(() => {
    void loadOrganizerRequests();
  }, [isOrganizer]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !user) return;
    setProfileErr(null);
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const me = await patchMe({
        name: profileDraft.name,
        firstName: profileDraft.firstName || null,
        lastName: profileDraft.lastName || null,
        phone: profileDraft.phone || null,
        telegram: profileDraft.telegram || null,
        showContactsPublic: profileDraft.showContactsPublic,
      });
      setAuth(token, mapMeToStoreUser(me));
      setProfileMsg('Профиль сохранён.');
    } catch (err: unknown) {
      setProfileErr(getApiErrorMessage(err, 'Ошибка сохранения профиля'));
    } finally {
      setProfileSaving(false);
    }
  }

  async function onAvatarChange(f: File | null) {
    if (!f || !token || !user) return;
    setProfileErr(null);
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const url = await uploadAvatar(f);
      const me = await patchMe({ avatarUrl: url });
      setAuth(token, mapMeToStoreUser(me));
      setProfileMsg('Аватар обновлён.');
    } catch (err: unknown) {
      setProfileErr(getApiErrorMessage(err, 'Не удалось загрузить фото'));
    } finally {
      setProfileSaving(false);
    }
  }

  async function reviewTournamentRequest(id: string, approve: boolean) {
    setRequestsError(null);
    setRequestsMessage(null);
    try {
      await reviewRegistration(id, { approve });
      setRequestsMessage(approve ? 'Заявка на турнир одобрена.' : 'Заявка на турнир отклонена.');
      await loadOrganizerRequests();
    } catch (err: unknown) {
      setRequestsError(getApiErrorMessage(err, 'Не удалось рассмотреть заявку'));
    }
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="container py-8 sm:py-10">
      <div className="w-full">
        <div className="grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="h-1.5 bg-gradient-to-r from-sky-500 via-emerald-500 to-violet-500" />
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <UserAvatar name={user.name} avatarUrl={user.avatarUrl} seed={user.id} className="h-14 w-14 text-xl" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-black text-slate-900">{user.name}</div>
                    <div className="truncate text-xs text-slate-500">{user.email}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                    {role}
                  </span>
                </div>

                <nav className="mt-5 grid gap-1 border-t border-slate-100 pt-4 text-sm font-semibold">
                  <a href="#profile-info" className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50">
                    Профиль и контакты
                  </a>
                  <Link to="/profile/teams" className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50">
                    Мои команды
                  </Link>
                  {allowCreate ? (
                    <Link to="/profile/tournaments" className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50">
                      Мои турниры
                    </Link>
                  ) : null}
                  {isOrganizer ? (
                    <Link to="/profile/tournament-matches" className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50">
                      Матчи турниров
                    </Link>
                  ) : null}
                  <Link to="/profile/requests" className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50">
                    Заявки
                  </Link>
                </nav>

                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(true)}
                  className="mt-5 w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  Выйти из аккаунта
                </button>
              </div>
            </div>
          </aside>

          <div className="space-y-6">
            <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Личный кабинет</p>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Привет, {user.name}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{roleHint(role)}</p>
            </header>

            {isOrganizer ? (
              <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Заявки на турниры</h2>
                    <p className="mt-1 text-xs text-slate-600">
                      Здесь появляются команды, которые хотят присоединиться к вашим турнирам.
                    </p>
                  </div>
                  <Link
                    to="/profile/requests"
                    className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                  >
                    Все заявки
                  </Link>
                </div>
                {requestsLoading ? <p className="mt-4 text-sm text-slate-500">Загрузка заявок…</p> : null}
                {requestsMessage ? <p className="mt-4 text-sm font-semibold text-emerald-700">{requestsMessage}</p> : null}
                {requestsError ? <p className="mt-4 text-sm font-semibold text-rose-700">{requestsError}</p> : null}
                {!requestsLoading && pendingTournamentRequests.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">Новых заявок на турниры пока нет.</p>
                ) : null}
                {pendingTournamentRequests.length > 0 ? (
                  <div className="mt-4 grid gap-3">
                    {pendingTournamentRequests.slice(0, 3).map((request) => (
                      <article key={request.id} className="rounded-2xl border border-amber-100 bg-white p-4">
                        <div className="text-sm font-bold text-slate-900">
                          {request.mode === 'team'
                            ? request.team?.name ?? 'Команда'
                            : request.user?.name ?? 'Участник'}
                        </div>
                        {request.teamImageUrl ? (
                          <img
                            src={resolveMediaUrl(request.teamImageUrl) ?? ''}
                            alt=""
                            className="mt-3 h-24 w-24 rounded-2xl object-cover"
                          />
                        ) : null}
                        <p className="mt-1 text-xs text-slate-600">
                          {request.mode === 'team' ? 'Команда хочет участвовать' : 'Пользователь хочет присоединиться'} к турниру «
                          {request.target.title}».
                        </p>
                        {request.teamDescription ? (
                          <p className="mt-2 whitespace-pre-line rounded-xl bg-amber-50 px-3 py-2 text-xs text-slate-600">
                            {request.teamDescription}
                          </p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void reviewTournamentRequest(request.id, true)}
                            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                          >
                            Принять
                          </button>
                          <button
                            type="button"
                            onClick={() => void reviewTournamentRequest(request.id, false)}
                            className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Отклонить
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </section>
            ) : null}

        <section id="profile-info" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-sm font-bold text-slate-900">Профиль и контакты</h2>
          <p className="mt-1 text-xs text-slate-500">
            ФИО и аватар видны другим; телефон и Telegram — только если включите показ в публичном профиле.
          </p>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center gap-2">
              <UserAvatar name={user.name} avatarUrl={user.avatarUrl} seed={user.id} className="h-24 w-24 text-2xl" />
              <label className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                Загрузить аватар
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void onAvatarChange(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            <form onSubmit={saveProfile} className="min-w-0 flex-1 space-y-3">
              <input
                value={profileDraft.name}
                onChange={(e) => setProfileDraft((d) => ({ ...d, name: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                placeholder="Отображаемое имя"
                required
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={profileDraft.firstName}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, firstName: e.target.value }))}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  placeholder="Имя"
                />
                <input
                  value={profileDraft.lastName}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, lastName: e.target.value }))}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  placeholder="Фамилия"
                />
              </div>
              <input
                value={profileDraft.phone}
                onChange={(e) => setProfileDraft((d) => ({ ...d, phone: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                placeholder="Телефон"
              />
              <input
                value={profileDraft.telegram}
                onChange={(e) => setProfileDraft((d) => ({ ...d, telegram: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                placeholder="Telegram"
              />
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={profileDraft.showContactsPublic}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, showContactsPublic: e.target.checked }))}
                  className="rounded border-slate-300"
                />
                Показывать телефон и Telegram на публичной странице
              </label>
              <button
                type="submit"
                disabled={profileSaving}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {profileSaving ? 'Сохранение…' : 'Сохранить профиль'}
              </button>
              {profileMsg ? <p className="text-sm text-emerald-700">{profileMsg}</p> : null}
              {profileErr ? <p className="text-sm text-rose-600">{profileErr}</p> : null}
            </form>
          </div>
        </section>

          </div>
        </div>
      </div>
      {logoutConfirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <h2 className="text-lg font-black text-slate-900">Выйти из аккаунта?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Вы действительно хотите выйти? После выхода нужно будет снова войти в аккаунт.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={clearAuth}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
