import type { User } from '@entities/user/model/types';

import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

export type MeUser = User & {
  email: string;
  role: 'participant' | 'organizer' | 'admin';
  organizerVerified: boolean;
  createdAt: string;
  showContactsPublic: boolean;
};

export type PatchMeBody = Partial<{
  name: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  phone: string | null;
  telegram: string | null;
  showContactsPublic: boolean;
}>;

export async function getMe(): Promise<MeUser> {
  const res = await apiClient.get<MeUser>('/users/me');
  return res.data;
}

export async function patchMe(body: PatchMeBody): Promise<MeUser> {
  const res = await apiClient.patch<MeUser>('/users/me', body);
  return res.data;
}

export type PublicUserSnippet = {
  id: string;
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  telegram?: string | null;
};

export type ParticipationHistoryItem = {
  type: 'tournament' | 'match';
  id: string;
  title: string;
  mode: 'solo' | 'team' | null;
  date: string;
  location: string | null;
};

export type UserPublicResponse = {
  profile: PublicUserSnippet;
  history: {
    items: ParticipationHistoryItem[];
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  tournaments: { id: string; title: string; mode: 'solo' | 'team' }[];
  matches: { id: string; title: string; mode: 'solo' | 'team' }[];
};

export type GetUserPublicParams = {
  historyLimit?: number;
  historyOffset?: number;
};

export async function getUserPublic(userId: string, params?: GetUserPublicParams): Promise<UserPublicResponse> {
  const res = await apiClient.get<UserPublicResponse>(`/users/${userId}/public`, { params });
  return {
    ...res.data,
    history: {
      ...res.data.history,
      items: asArray<ParticipationHistoryItem>(res.data.history?.items),
    },
    tournaments: asArray(res.data.tournaments),
    matches: asArray(res.data.matches),
  };
}
