import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@shared/state/authStore';
import { canCreateEvents } from '@shared/lib/canCreateEvents';
import { defaultSiteSettings, getSiteSettings } from '@shared/api/siteSettingsApi';
import { resolveMediaUrl } from '@shared/lib/mediaUrl';

const linkClass = 'text-sm text-slate-400 transition hover:text-white';

export function Footer() {
  const year = new Date().getFullYear();
  const { token, user } = useAuthStore();
  const [settings, setSettings] = useState(defaultSiteSettings);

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

  return (
    <footer className="mt-auto border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="container py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <div className="lg:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-sm font-extrabold text-slate-900">
                {settings.logoAbbreviation}
              </span>
              {settings.siteName}
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{settings.aboutText}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {settings.footerBadges.map((badge) => (
                <span
                  key={badge}
                  className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300"
                >
                  {badge}
                </span>
              ))}
              <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
                {settings.city} · {year}
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Турниры</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link to="/tournaments" className={linkClass}>
                  Все турниры
                </Link>
              </li>
              <li>
                {token && user && canCreateEvents(user) ? (
                  <Link to="/tournaments/create" className={linkClass}>
                    Создать турнир
                  </Link>
                ) : (
                  <span className="cursor-default text-sm text-slate-500">Создание доступно организаторам</span>
                )}
              </li>
              <li>
                <Link to="/tournaments" className={linkClass}>
                  Футбол
                </Link>
              </li>
              <li>
                <Link to="/tournaments" className={linkClass}>
                  Баскетбол и волейбол
                </Link>
              </li>
              <li>
                <Link to="/live-tournaments" className={linkClass}>
                  Текущие игры
                </Link>
              </li>
              <li>
                <Link to="/articles" className={linkClass}>
                  Статьи
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Участникам</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                {!token ? (
                  <Link to="/register" className={linkClass}>
                    Регистрация
                  </Link>
                ) : (
                  <span className="cursor-default text-sm text-slate-500">Аккаунт уже создан</span>
                )}
              </li>
              <li>
                {!token ? (
                  <Link to="/login" className={linkClass}>
                    Вход в аккаунт
                  </Link>
                ) : (
                  <span className="cursor-default text-sm text-slate-500">Вы авторизованы</span>
                )}
              </li>
              <li>
                {token ? (
                  <Link to="/profile" className={linkClass}>
                    Личный кабинет
                  </Link>
                ) : (
                  <span className="cursor-default text-sm text-slate-500">Личный кабинет после входа</span>
                )}
              </li>
              <li>
                <span className="cursor-default text-sm text-slate-500">Команды и приглашения</span>
              </li>
              <li>
                <span className="cursor-default text-sm text-slate-500">Уведомления о играх</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Организаторам</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <span className="cursor-default text-sm text-slate-500">Публикация турниров</span>
              </li>
              <li>
                <span className="cursor-default text-sm text-slate-500">Турниры и сетки</span>
              </li>
              <li>
                <span className="cursor-default text-sm text-slate-500">Модерация заявок</span>
              </li>
              <li>
                <span className="cursor-default text-sm text-slate-500">Статистика посещаемости</span>
              </li>
              <li>
                {token && user && canCreateEvents(user) ? (
                  <Link to="/tournaments/create" className={linkClass}>
                    Быстрый старт
                  </Link>
                ) : (
                  <span className="cursor-default text-sm text-slate-500">Быстрый старт для организаторов</span>
                )}
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 xl:col-span-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Контакты и поддержка</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li>
                <span className="block text-xs font-semibold uppercase text-slate-500">Почта</span>
                <a href={`mailto:${settings.email}`} className="text-sky-400 hover:text-sky-300">
                  {settings.email}
                </a>
              </li>
              <li>
                <span className="block text-xs font-semibold uppercase text-slate-500">Время ответа</span>
                {settings.responseTime}
              </li>
              <li>
                <span className="block text-xs font-semibold uppercase text-slate-500">Город</span>
                {settings.city}, {settings.country}
              </li>
              <li>
                <span className="block text-xs font-semibold uppercase text-slate-500">Для партнёров</span>
                <span className="text-slate-500">{settings.partnerHint} — </span>
                <a href={`mailto:${settings.partnerEmail}`} className="text-sky-400 hover:text-sky-300">
                  {settings.partnerEmail}
                </a>
              </li>
              <li>
                <span className="block text-xs font-semibold uppercase text-slate-500">Телефон</span>
                <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="text-sky-400 hover:text-sky-300">
                  {settings.phone}
                </a>
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              {settings.socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  title={social.label}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white p-1 shadow-sm transition hover:bg-slate-100"
                >
                  <img src={resolveMediaUrl(social.icon) ?? social.icon} alt="" className="h-full w-full object-contain" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-slate-600">© {year} {settings.copyrightText}</p>
          <p className="text-xs text-slate-600">{settings.footerNote}</p>
        </div>
      </div>
    </footer>
  );
}
