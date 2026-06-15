import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { getMyNotifications } from '@shared/api/notificationsApi';
import { defaultSiteSettings, getSiteSettings } from '@shared/api/siteSettingsApi';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';
import { useAuthStore } from '@shared/state/authStore';
import { UserAvatar } from '@shared/ui/UserAvatar';

const tickerItems = defaultSiteSettings.tickerItems;

export function TopBar() {
  const { token, user } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [settings, setSettings] = useState(defaultSiteSettings);
  const socialLinks = settings.socials;
  const tickerLines = settings.tickerItems.length > 0 ? settings.tickerItems : tickerItems;
  const headerInfo = [
    { label: 'Город', value: settings.city },
    { label: 'Телефон', value: settings.phone },
    { label: 'Email', value: settings.email },
    { label: 'График', value: settings.schedule },
    { label: 'Партнёрам', value: settings.partnerEmail },
  ];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive ? 'bg-sky-100 text-sky-700' : 'text-slate-700 hover:bg-slate-100'
    }`;

  useEffect(() => {
    let mounted = true;
    getSiteSettings()
      .then((data) => {
        if (mounted) setSettings(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!token || !user) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    const loadUnread = async () => {
      try {
        const notifications = await getMyNotifications();
        if (!cancelled) setUnreadCount(notifications.filter((item) => !item.read).length);
      } catch {
        if (!cancelled) setUnreadCount(0);
      }
    };

    void loadUnread();
    const timer = window.setInterval(loadUnread, 30_000);
    window.addEventListener('sport-notifications-updated', loadUnread);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('sport-notifications-updated', loadUnread);
    };
  }, [token, user]);

  const notificationBadge = unreadCount > 0 ? (
    <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-black leading-none text-white">
      {unreadCount > 9 ? '9+' : unreadCount}
    </span>
  ) : null;
  const bellIcon = (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M15 17H9m10-2-1.4-1.4A2 2 0 0 1 17 12.2V10a5 5 0 0 0-10 0v2.2a2 2 0 0 1-.6 1.4L5 15h14Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="hidden border-b border-slate-100 bg-slate-950 text-white lg:block">
          <div className="container grid gap-2 py-2 text-[11px] font-semibold text-white/80 sm:grid-cols-2 lg:flex lg:items-center lg:justify-between">
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:flex sm:flex-wrap lg:gap-x-5">
              {headerInfo.slice(0, 4).map((item) => (
                <span key={item.label} className="min-w-0">
                  <span className="text-white/45">{item.label}: </span>
                  <span className="break-words text-white/85">{item.value}</span>
                </span>
              ))}
            </div>
            <div className="hidden min-w-0 items-center justify-end gap-3 text-right lg:flex">
              {headerInfo.slice(4).map((item) => (
                <span key={item.label}>
                  <span className="text-white/45">{item.label}: </span>
                  <span className="text-white/85">{item.value}</span>
                </span>
              ))}
              <span className="h-4 w-px bg-white/15" />
              <span className="flex items-center gap-1.5">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    title={social.label}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white p-1 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <img src={resolveMediaUrl(social.icon) ?? social.icon} alt="" className="h-full w-full object-contain" />
                  </a>
                ))}
              </span>
            </div>
          </div>
        </div>

        <div className="container flex flex-wrap items-center gap-3 py-3 lg:flex-nowrap lg:gap-4">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="group inline-flex items-center gap-3 text-slate-900">
            <span className="relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-sky-500 via-emerald-500 to-violet-600 text-xs font-black text-white shadow-lg shadow-sky-500/20 transition group-hover:scale-105 sm:h-11 sm:w-11 sm:text-sm">
              <span className="absolute -right-2 -top-2 h-5 w-5 rounded-full bg-white/25" />
              <span className="absolute -bottom-2 -left-2 h-6 w-6 rounded-full bg-slate-950/20" />
              {settings.logoAbbreviation}
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-black tracking-tight sm:text-base">{settings.siteName}</span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600 sm:text-[11px]">
                {settings.siteTagline}
              </span>
            </span>
          </Link>

          <nav className="hidden flex-1 flex-wrap items-center gap-2 lg:flex">
            <NavLink
              to="/tournaments"
              className={navLinkClass}
            >
              Турниры
            </NavLink>
            <NavLink
              to="/articles"
              className={navLinkClass}
            >
              Статьи
            </NavLink>
            <NavLink
              to="/live-tournaments"
              className={navLinkClass}
            >
              Турниры сейчас
            </NavLink>
          </nav>

          <div className="ml-auto hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link
                  to="/notifications"
                  aria-label="Открыть уведомления"
                  title={unreadCount > 0 ? `Новых уведомлений: ${unreadCount}` : 'Уведомления'}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
                >
                  {bellIcon}
                  {notificationBadge}
                </Link>
                <Link
                  to="/profile"
                  aria-label="Открыть профиль"
                  title="Профиль"
                  className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm font-black text-slate-700 shadow-sm transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
                >
                  <UserAvatar name={user.name} avatarUrl={user.avatarUrl} seed={user.id} className="h-full w-full text-sm" />
                </Link>
              </>
            ) : (
              <Link to="/login" className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800">
                Войти
              </Link>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 lg:hidden">
            {user ? (
              <>
                <Link
                  to="/notifications"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Открыть уведомления"
                  title={unreadCount > 0 ? `Новых уведомлений: ${unreadCount}` : 'Уведомления'}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
                >
                  {bellIcon}
                  {notificationBadge}
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Открыть профиль"
                  title="Профиль"
                  className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm font-black text-slate-700 shadow-sm transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
                >
                  <UserAvatar name={user.name} avatarUrl={user.avatarUrl} seed={user.id} className="h-full w-full text-sm" />
                </Link>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-sm transition hover:bg-slate-50"
            >
              <span className="grid gap-1">
                <span className={`h-0.5 w-5 rounded-full bg-current transition ${mobileMenuOpen ? 'translate-y-1.5 rotate-45' : ''}`} />
                <span className={`h-0.5 w-5 rounded-full bg-current transition ${mobileMenuOpen ? 'opacity-0' : ''}`} />
                <span className={`h-0.5 w-5 rounded-full bg-current transition ${mobileMenuOpen ? '-translate-y-1.5 -rotate-45' : ''}`} />
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="absolute left-0 right-0 top-full border-t border-slate-200 bg-white shadow-xl lg:hidden">
            <div className="container grid max-h-[calc(100vh-76px)] gap-5 overflow-y-auto py-5">
              <nav className="grid gap-2">
                <NavLink to="/tournaments" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                  Турниры
                </NavLink>
                <NavLink to="/articles" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                  Статьи
                </NavLink>
                <NavLink to="/live-tournaments" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                  Турниры сейчас
                </NavLink>
                {user ? (
                  <>
                    <NavLink to="/profile" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                      Профиль
                    </NavLink>
                    <NavLink to="/notifications" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                      Уведомления{unreadCount > 0 ? ` (${unreadCount})` : ''}
                    </NavLink>
                  </>
                ) : (
                  <NavLink to="/login" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                    Вход
                  </NavLink>
                )}
              </nav>

              <div className="rounded-2xl bg-slate-950 p-4 text-sm text-white">
                <div className="text-xs font-black uppercase tracking-wide text-white/45">Контакты</div>
                <div className="mt-3 grid gap-2">
                  {headerInfo.map((item) => (
                    <div key={item.label} className="flex justify-between gap-3 border-b border-white/10 pb-2 last:border-b-0 last:pb-0">
                      <span className="shrink-0 text-white/45">{item.label}</span>
                      <span className="text-right font-semibold text-white/90">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-black uppercase tracking-wide text-slate-400">Соцсети</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                      title={social.label}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white p-1.5 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
                    >
                      <img src={resolveMediaUrl(social.icon) ?? social.icon} alt="" className="h-full w-full object-contain" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <div className="overflow-hidden border-b border-slate-200 bg-sky-50">
        <div className="tickerTrack py-2 text-xs font-semibold text-sky-800 [@media(max-width:640px)]:text-[11px]">
          {[0, 1].map((copy) => (
            <div key={copy} className="tickerGroup" aria-hidden={copy === 1}>
              {tickerLines.map((item) => (
                <span key={`${copy}-${item}`} className="mx-4 whitespace-nowrap">
                  {item}
                  <span className="ml-4 text-sky-300">•</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

