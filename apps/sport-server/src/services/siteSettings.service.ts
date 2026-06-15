import { env } from '../config/env';
import { logger } from '../logging/logger';
import { HttpError } from '../utils/httpError';

export type SocialLinkDto = {
  label: string;
  href: string;
  icon: string;
};

export type SiteSettingsDto = {
  siteName: string;
  siteTagline: string;
  logoAbbreviation: string;
  aboutText: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  schedule: string;
  partnerEmail: string;
  partnerHint: string;
  responseTime: string;
  copyrightText: string;
  footerNote: string;
  tickerItems: string[];
  footerBadges: string[];
  socials: SocialLinkDto[];
};

const fallbackSettings: SiteSettingsDto = {
  siteName: 'Sport Events',
  siteTagline: 'Grodno',
  logoAbbreviation: 'SE',
  aboutText:
    'Платформа для командных турниров в Гродно и области: собирайте команды, подавайте заявки, создавайте игры турнира и следите за результатами.',
  city: 'Гродно',
  country: 'Беларусь',
  phone: '+375 29 123-45-67',
  email: 'support@sport-events.local',
  schedule: 'Пн-Вс 09:00-22:00',
  partnerEmail: 'partner@sport-events.local',
  partnerHint: 'площадки, школы, бренды',
  responseTime: 'Пн-Вс, ответ в течение 24 часов',
  copyrightText: 'Sport Events · Любительский спорт · Не является официальным сайтом спортивных федераций.',
  footerNote: 'Версия интерфейса 1.0 · Сделано для демонстрации и развития локального спортивного сообщества.',
  tickerItems: [
    'Открытые игры каждую неделю',
    'Быстрая регистрация команд на турниры',
    'Футбол, баскетбол, волейбол и тренировки',
    'Создавайте турниры от лица организации',
    'Следите за статьями и спортивными новостями',
    'Гродно и область в одном спортивном календаре',
  ],
  footerBadges: ['Бесплатная регистрация', 'Любительский уровень', 'Гродно'],
  socials: [
    { label: 'Telegram', href: 'https://t.me/sport_events_grodno', icon: 'https://cdn.simpleicons.org/telegram/26A5E4' },
    { label: 'VK', href: 'https://vk.com/sport_events_grodno', icon: 'https://cdn.simpleicons.org/vk/0077FF' },
    { label: 'Instagram', href: 'https://instagram.com/sport_events_grodno', icon: 'https://cdn.simpleicons.org/instagram/E4405F' },
    { label: 'YouTube', href: 'https://youtube.com/@sport_events_grodno', icon: 'https://cdn.simpleicons.org/youtube/FF0000' },
    { label: 'X', href: 'https://x.com/sport_events_grodno', icon: 'https://cdn.simpleicons.org/x/000000' },
  ],
};

function strapiHeaders() {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (env.strapiApiToken?.trim()) {
    headers.Authorization = `Bearer ${env.strapiApiToken}`;
  }
  return headers;
}

function absolutizeStrapiUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const base = env.strapiUrl.replace(/\/+$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${base}${path}`;
}

type StrapiMedia = {
  url?: unknown;
  formats?: Record<string, { url?: unknown }>;
};

function unwrapMedia(raw: unknown): StrapiMedia | null {
  if (!raw || typeof raw !== 'object') return null;
  const media = raw as { data?: unknown; attributes?: unknown; url?: unknown };
  if (media.data) return unwrapMedia(media.data);
  if (media.attributes && typeof media.attributes === 'object') return media.attributes as StrapiMedia;
  if (typeof media.url === 'string') return media as StrapiMedia;
  return null;
}

function mediaUrl(raw: unknown): string | null {
  const media = unwrapMedia(raw);
  if (!media) return null;
  const rawUrl =
    media.formats?.thumbnail?.url ??
    media.formats?.small?.url ??
    media.url;
  return typeof rawUrl === 'string' ? absolutizeStrapiUrl(rawUrl) : null;
}

function stringField(source: Record<string, unknown>, key: string, fallback: string): string {
  const value = source[key];
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function textList(raw: unknown, textKey = 'text'): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const value = (item as Record<string, unknown>)[textKey];
        return typeof value === 'string' ? value.trim() : '';
      }
      return '';
    })
    .filter(Boolean);
}

function normalizeSocials(raw: unknown): SocialLinkDto[] {
  if (!Array.isArray(raw)) return fallbackSettings.socials;
  const socials = raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const source = item as Record<string, unknown>;
      const label = typeof source.label === 'string' ? source.label.trim() : '';
      const href = typeof source.href === 'string' ? source.href.trim() : '';
      const icon = mediaUrl(source.icon) ?? (typeof source.iconUrl === 'string' ? source.iconUrl.trim() : '');
      if (!label || !href || !icon) return null;
      return { label, href, icon };
    })
    .filter((item): item is SocialLinkDto => Boolean(item));
  return socials.length > 0 ? socials : fallbackSettings.socials;
}

function normalizeSettings(raw: any): SiteSettingsDto {
  const source = raw?.data?.attributes ?? raw?.data ?? raw ?? {};
  const record = source as Record<string, unknown>;
  const tickerItems = textList(record.tickerItems);
  const footerBadges = textList(record.footerBadges);

  return {
    siteName: stringField(record, 'siteName', fallbackSettings.siteName),
    siteTagline: stringField(record, 'siteTagline', fallbackSettings.siteTagline),
    logoAbbreviation: stringField(record, 'logoAbbreviation', fallbackSettings.logoAbbreviation),
    aboutText: stringField(record, 'aboutText', fallbackSettings.aboutText),
    city: stringField(record, 'city', fallbackSettings.city),
    country: stringField(record, 'country', fallbackSettings.country),
    phone: stringField(record, 'phone', fallbackSettings.phone),
    email: stringField(record, 'email', fallbackSettings.email),
    schedule: stringField(record, 'schedule', fallbackSettings.schedule),
    partnerEmail: stringField(record, 'partnerEmail', fallbackSettings.partnerEmail),
    partnerHint: stringField(record, 'partnerHint', fallbackSettings.partnerHint),
    responseTime: stringField(record, 'responseTime', fallbackSettings.responseTime),
    copyrightText: stringField(record, 'copyrightText', fallbackSettings.copyrightText),
    footerNote: stringField(record, 'footerNote', fallbackSettings.footerNote),
    tickerItems: tickerItems.length > 0 ? tickerItems : fallbackSettings.tickerItems,
    footerBadges: footerBadges.length > 0 ? footerBadges : fallbackSettings.footerBadges,
    socials: normalizeSocials(record.socials),
  };
}

function siteSettingsPopulateQuery() {
  const params = new URLSearchParams();
  params.set('populate[socials][populate]', 'icon');
  params.set('populate[tickerItems]', '*');
  params.set('populate[footerBadges]', '*');
  return params.toString();
}

export async function getSiteSettingsService(): Promise<SiteSettingsDto> {
  if (!env.strapiUrl) return fallbackSettings;
  try {
    const base = env.strapiUrl.replace(/\/+$/, '');
    const res = await fetch(`${base}/api/site-setting?${siteSettingsPopulateQuery()}`, { headers: strapiHeaders() });
    if (!res.ok) return fallbackSettings;
    return normalizeSettings(await res.json());
  } catch (err) {
    logger.warn({ err }, 'Strapi: используем fallback настроек сайта');
    return fallbackSettings;
  }
}

export async function updateSiteSettingsService(input: SiteSettingsDto): Promise<SiteSettingsDto> {
  if (!env.strapiUrl || !env.strapiApiToken) {
    throw new HttpError(400, 'Для изменения настроек задайте STRAPI_URL и STRAPI_API_TOKEN');
  }
  const base = env.strapiUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/site-setting`, {
    method: 'PUT',
    headers: strapiHeaders(),
    body: JSON.stringify({
      data: {
        ...input,
        tickerItems: input.tickerItems.map((text) => ({ text })),
        footerBadges: input.footerBadges.map((text) => ({ text })),
        socials: input.socials.map((social) => ({
          label: social.label,
          href: social.href,
          iconUrl: social.icon,
        })),
      },
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    logger.warn({ status: res.status, text: text.slice(0, 1000) }, 'Strapi: не удалось обновить настройки сайта');
    throw new HttpError(502, 'Не удалось обновить настройки сайта в Strapi');
  }
  return normalizeSettings(await res.json());
}
