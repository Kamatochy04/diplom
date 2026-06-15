import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

export type Match = {
  id: string;
  title: string;
  description: string;
  sport: string;
  date: string;
  location: string;
  format: 'solo' | 'team' | 'both';
  capacity: number;
  organizerUserId: string;
  participantUserIds: string[];
  teamIds: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
  homeScore?: number | null;
  awayScore?: number | null;
  resultRecordedAt?: string | null;
};

export async function listMatches(): Promise<Match[]> {
  const res = await apiClient.get<unknown>('/matches');
  return asArray<Match>(res.data);
}

export async function getMatch(id: string): Promise<Match> {
  const res = await apiClient.get<Match>(`/matches/${id}`);
  return res.data;
}

export async function patchMatchResult(id: string, homeScore: number, awayScore: number): Promise<Match> {
  const res = await apiClient.patch<Match>(`/matches/${id}/result`, { homeScore, awayScore });
  return res.data;
}
