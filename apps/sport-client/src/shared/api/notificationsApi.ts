import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

export type AppNotification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
};

export async function getMyNotifications(): Promise<AppNotification[]> {
  const res = await apiClient.get<unknown>('/notifications/my');
  return asArray<AppNotification>(res.data);
}

export async function markNotificationRead(id: string): Promise<AppNotification> {
  const res = await apiClient.patch<AppNotification>(`/notifications/${id}/read`);
  return res.data;
}
