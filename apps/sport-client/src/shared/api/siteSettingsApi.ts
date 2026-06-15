import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

export type SocialLinkSetting = {
  label: string;
  href: string;
  icon: string;
};

export type SiteSettings = {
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
  socials: SocialLinkSetting[];
};

export const defaultSiteSettings: SiteSettings = {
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

function normalizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object' && 'text' in item) {
        const value = (item as { text?: unknown }).text;
        return typeof value === 'string' ? value.trim() : '';
      }
      return '';
    })
    .filter(Boolean);
}

function normalizeSettings(raw: Partial<SiteSettings>): SiteSettings {
  const tickerItems = normalizeStringList(raw.tickerItems);
  const footerBadges = normalizeStringList(raw.footerBadges);
  const socials = asArray<SocialLinkSetting>(raw.socials).filter((item) => item.label && item.href && item.icon);

  return {
    ...defaultSiteSettings,
    ...raw,
    tickerItems: tickerItems.length > 0 ? tickerItems : defaultSiteSettings.tickerItems,
    footerBadges: footerBadges.length > 0 ? footerBadges : defaultSiteSettings.footerBadges,
    socials: socials.length > 0 ? socials : defaultSiteSettings.socials,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const res = await apiClient.get<Partial<SiteSettings>>('/site-settings');
  return normalizeSettings(res.data);
}
