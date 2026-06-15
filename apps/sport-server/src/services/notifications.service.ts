import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';

export async function listMyNotificationsService(userId: string) {
  return db.listNotificationsByUser(userId);
}

export async function markMyNotificationReadService({
  notificationId,
  userId,
}: {
  notificationId: string;
  userId: string;
}) {
  const list = await db.listNotificationsByUser(userId);
  const mine = list.find((n) => n.id === notificationId);
  if (!mine) throw new HttpError(403, 'Forbidden');
  const notification = await db.markNotificationRead(notificationId);
  return notification;
}

