import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

import type { PublicUserSnippet } from './usersApi';

export type Tournament = {
  id: string;
  title: string;
  description: string;
  sport: string;
  sportSlug: string;
  isTeamSport: boolean;
  maxTeams: number;
  posterUrl: string | null;
  format: string;
  level: string;
  location: string;
  registrationDeadline: string;
  startsAt: string;
  organizerUserId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateTournamentRequest = {
  title: string;
  description: string;
  sportSlug: string;
  maxTeams: number;
  posterUrl?: string | null;
  level: 'amateur' | 'semi_pro' | 'pro';
  location: string;
  registrationDeadline: string;
  startsAt: string;
};

export type TournamentRegistrationsPublic = {
  solo: { registrationId: string; user: PublicUserSnippet }[];
  team: {
    registrationId: string;
    team: { id: string; name: string };
    captain: PublicUserSnippet;
    members: PublicUserSnippet[];
  }[];
};

export type TournamentMatch = {
  id: string;
  tournamentId: string;
  homeTeamId: string | null;
  awayTeamId: string | null;
  startsAt: string;
  status: 'scheduled' | 'finished';
  homeScore: number | null;
  awayScore: number | null;
  winnerTeamId: string | null;
  loserTeamId: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function listTournaments(): Promise<Tournament[]> {
  const res = await apiClient.get<unknown>('/tournaments');
  return asArray<Tournament>(res.data);
}

export async function getTournament(id: string): Promise<Tournament> {
  const res = await apiClient.get<Tournament>(`/tournaments/${id}`);
  return res.data;
}

export async function getTournamentRegistrationsPublic(id: string): Promise<TournamentRegistrationsPublic> {
  const res = await apiClient.get<TournamentRegistrationsPublic>(`/tournaments/${id}/registrations`);
  return res.data;
}

export async function listTournamentMatches(tournamentId: string): Promise<TournamentMatch[]> {
  const res = await apiClient.get<unknown>(`/tournaments/${tournamentId}/matches`);
  return asArray<TournamentMatch>(res.data);
}

export async function createTournamentMatch(
  tournamentId: string,
  payload: { homeTeamId: string; awayTeamId: string; startsAt: string },
): Promise<TournamentMatch> {
  const res = await apiClient.post<TournamentMatch>(`/tournaments/${tournamentId}/matches`, payload);
  return res.data;
}

export async function recordTournamentMatchResult(
  tournamentId: string,
  matchId: string,
  payload: { homeScore: number; awayScore: number },
): Promise<TournamentMatch> {
  const res = await apiClient.patch<TournamentMatch>(`/tournaments/${tournamentId}/matches/${matchId}/result`, payload);
  return res.data;
}

export async function createTournament(payload: CreateTournamentRequest): Promise<Tournament> {
  const res = await apiClient.post<Tournament>('/tournaments', payload);
  return res.data;
}

export async function transitionTournamentStatus(
  id: string,
  status: Tournament['status'],
): Promise<Tournament> {
  const res = await apiClient.patch<Tournament>(`/tournaments/${id}/status`, { status });
  return res.data;
}

export async function openTournamentRegistration(id: string): Promise<Tournament> {
  const res = await apiClient.post<Tournament>(`/tournaments/${id}/open-registration`);
  return res.data;
}

export async function deleteTournament(id: string): Promise<void> {
  await apiClient.post(`/tournaments/${id}/delete`);
}
