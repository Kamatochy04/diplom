import { env } from '../config/env';
import { logger } from '../logging/logger';
import type { SportType } from '../models/sportType';

type StrapiSportType = {
  id?: number | string;
  documentId?: string;
  attributes?: {
    name?: unknown;
    slug?: unknown;
    isTeamSport?: unknown;
    isActive?: unknown;
  };
  name?: unknown;
  slug?: unknown;
  isTeamSport?: unknown;
  isActive?: unknown;
};

const fallbackSportTypes: SportType[] = [
  { id: 'football', name: 'Футбол', slug: 'football', isTeamSport: true },
  { id: 'volleyball', name: 'Волейбол', slug: 'volleyball', isTeamSport: true },
  { id: 'basketball', name: 'Баскетбол', slug: 'basketball', isTeamSport: true },
  { id: 'tennis', name: 'Теннис', slug: 'tennis', isTeamSport: false },
  { id: 'running', name: 'Бег', slug: 'running', isTeamSport: false },
  { id: 'cycling', name: 'Велоспорт', slug: 'cycling', isTeamSport: false },
];

function valueFrom<T extends keyof NonNullable<StrapiSportType['attributes']>>(
  item: StrapiSportType,
  key: T,
): NonNullable<StrapiSportType['attributes']>[T] | StrapiSportType[T] {
  return item.attributes?.[key] ?? item[key];
}

function normalizeSportType(item: StrapiSportType): SportType | null {
  const name = valueFrom(item, 'name');
  const slug = valueFrom(item, 'slug');
  const isTeamSport = valueFrom(item, 'isTeamSport');
  if (typeof name !== 'string' || typeof slug !== 'string' || typeof isTeamSport !== 'boolean') return null;
  return {
    id: String(item.documentId ?? item.id ?? slug),
    name,
    slug,
    isTeamSport,
  };
}

export function isStrapiSportsEnabled(): boolean {
  return Boolean(env.strapiUrl?.trim());
}

export async function listSportTypesService(): Promise<SportType[]> {
  if (!isStrapiSportsEnabled()) {
    logger.warn('STRAPI_URL/STRAPI_API_TOKEN не заданы — используются резервные виды спорта для турниров');
    return fallbackSportTypes;
  }

  const base = env.strapiUrl.replace(/\/+$/, '');
  const params = new URLSearchParams({
    'filters[isActive][$eq]': 'true',
    'sort[0]': 'name:asc',
    'pagination[pageSize]': '100',
  });

  try {
    const headers: Record<string, string> = {};
    if (env.strapiApiToken?.trim()) {
      headers.Authorization = `Bearer ${env.strapiApiToken}`;
    }

    const res = await fetch(`${base}/api/sport-types?${params.toString()}`, { headers });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      logger.warn({ status: res.status, text: text.slice(0, 1000) }, 'Strapi: не удалось загрузить виды спорта — используем fallback');
      return fallbackSportTypes;
    }

    const body = (await res.json()) as { data?: StrapiSportType[] };
    const sports = (body.data ?? []).map(normalizeSportType).filter((item): item is SportType => Boolean(item));
    return sports.length > 0 ? sports : fallbackSportTypes;
  } catch (err) {
    logger.warn({ err }, 'Strapi: ошибка сети при загрузке видов спорта — используем fallback');
    return fallbackSportTypes;
  }
}

export async function getSportTypeBySlugService(slug: string): Promise<SportType | null> {
  const sports = await listSportTypesService();
  return sports.find((sport) => sport.slug === slug) ?? null;
}
