import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

export type SportType = {
  id: string;
  name: string;
  slug: string;
  isTeamSport: boolean;
};

function normalizeSportTypes(payload: unknown): SportType[] {
  const data = asArray<unknown>(payload);

  return data.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const raw = item as Record<string, unknown>;
    const attrs = raw.attributes && typeof raw.attributes === 'object' ? (raw.attributes as Record<string, unknown>) : raw;
    const name = attrs.name;
    const slug = attrs.slug;
    const isTeamSport = attrs.isTeamSport;
    if (typeof name !== 'string' || typeof slug !== 'string' || typeof isTeamSport !== 'boolean') return [];
    return [
      {
        id: String(raw.documentId ?? raw.id ?? slug),
        name,
        slug,
        isTeamSport,
      },
    ];
  });
}

export async function listSportTypes(): Promise<SportType[]> {
  const res = await apiClient.get<unknown>('/sport-types');
  return normalizeSportTypes(res.data);
}
