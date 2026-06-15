import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

import type { PublicUserSnippet } from './usersApi';
import type { Registration } from './registrationsApi';

export type Team = {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  captainUserId: string;
  memberUserIds: string[];
  createdAt: string;
};

export type TeamPublic = {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  createdAt: string;
  captain: PublicUserSnippet;
  members: PublicUserSnippet[];
};

export type TeamJoinRequest = {
  id: string;
  teamId: string;
  userId: string;
  tournamentId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  updatedAt: string;
  team: { id: string; name: string } | null;
  user: PublicUserSnippet | null;
  tournament: { id: string; title: string } | null;
};

export async function listMyTeams(): Promise<Team[]> {
  const res = await apiClient.get<unknown>('/teams/my');
  return asArray<Team>(res.data);
}

export async function getTeamPublic(id: string): Promise<TeamPublic> {
  const res = await apiClient.get<TeamPublic>(`/teams/${id}`);
  return res.data;
}

export async function createTournamentTeamApplication(payload: {
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  tournamentId: string;
}): Promise<{ team: Team; registration: Registration }> {
  const res = await apiClient.post<{ team: Team; registration: Registration }>('/teams/tournament-applications', payload);
  return res.data;
}

export async function createTeamJoinRequest(payload: { teamId: string; tournamentId: string }): Promise<TeamJoinRequest> {
  const res = await apiClient.post<TeamJoinRequest>(`/teams/${payload.teamId}/join-requests`, {
    tournamentId: payload.tournamentId,
  });
  return res.data;
}

export async function listMyTeamJoinRequests(): Promise<TeamJoinRequest[]> {
  const res = await apiClient.get<unknown>('/teams/join-requests/my');
  return asArray<TeamJoinRequest>(res.data);
}

export async function listOutgoingTeamJoinRequests(): Promise<TeamJoinRequest[]> {
  const res = await apiClient.get<unknown>('/teams/join-requests/outgoing');
  return asArray<TeamJoinRequest>(res.data);
}

export async function respondTeamJoinRequest(id: string, status: 'accepted' | 'declined'): Promise<TeamJoinRequest> {
  const res = await apiClient.post<TeamJoinRequest>(`/teams/join-requests/${id}/respond`, { status });
  return res.data;
}
