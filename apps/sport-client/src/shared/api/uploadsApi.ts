import { apiClient } from '@shared/api/apiClient';

export async function uploadAvatar(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const res = await apiClient.post<{ url: string }>('/uploads/avatar', body);
  return res.data.url;
}

export async function uploadEventCover(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const res = await apiClient.post<{ url: string }>('/uploads/event-cover', body);
  return res.data.url;
}

export async function uploadTeamLogo(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const res = await apiClient.post<{ url: string }>('/uploads/team-logo', body);
  return res.data.url;
}

export async function uploadTournamentPoster(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const res = await apiClient.post<{ url: string }>('/uploads/tournament-poster', body);
  return res.data.url;
}
