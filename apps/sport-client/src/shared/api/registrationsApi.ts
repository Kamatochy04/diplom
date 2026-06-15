import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

export type Registration = {
  id: string;
  targetType: 'match' | 'tournament';
  targetId: string;
  userId: string;
  teamId?: string;
  mode: 'solo' | 'team';
  status: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
};

export type MyRegistration = Registration & {
  target: { id: string; title: string };
  team: { id: string; name: string; imageUrl?: string | null } | null;
  tournamentId?: string;
};

export type OrganizerPendingRegistration = Registration & {
  target: { title: string };
  user: { id: string; name: string; email: string } | null;
  team: { id: string; name: string; imageUrl?: string | null } | null;
  teamDescription?: string | null;
  teamImageUrl?: string | null;
};

export async function createRegistration(payload: {
  targetType: 'match' | 'tournament';
  targetId: string;
  mode: 'solo' | 'team';
  teamId?: string;
}): Promise<Registration> {
  const res = await apiClient.post<Registration>('/registrations', payload);
  return res.data;
}

export async function listPendingRegistrationsByTarget(payload: {
  targetType: 'match' | 'tournament';
  targetId: string;
}): Promise<Registration[]> {
  const res = await apiClient.get<unknown>('/registrations/pending/by-target', { params: payload });
  return asArray<Registration>(res.data);
}

export async function listMyRegistrations(): Promise<MyRegistration[]> {
  const res = await apiClient.get<unknown>('/registrations/my');
  return asArray<MyRegistration>(res.data);
}

export async function listMyPendingRegistrations(): Promise<OrganizerPendingRegistration[]> {
  const res = await apiClient.get<unknown>('/registrations/pending/my');
  return asArray<OrganizerPendingRegistration>(res.data);
}

export async function reviewRegistration(
  id: string,
  payload: { approve: boolean; rejectionReason?: string },
): Promise<Registration> {
  const res = await apiClient.patch<Registration>(`/registrations/${id}/review`, payload);
  return res.data;
}
