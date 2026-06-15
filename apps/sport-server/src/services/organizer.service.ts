import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';
import {
  isStrapiOrganizerSyncEnabled,
  pushOrganizerVerificationToStrapi,
  StrapiOrganizerSyncError,
} from './strapiSync.service';

export async function submitOrganizerVerificationService({
  userId,
  organizationName,
  note,
}: {
  userId: string;
  organizationName: string;
  note: string;
}) {
  const user = await db.findUserById(userId);
  if (!user) throw new HttpError(404, 'Пользователь не найден');
  if (user.role !== 'organizer') {
    throw new HttpError(400, 'Запрос на верификацию доступен только для аккаунтов с ролью «организатор»');
  }
  const latest = await db.getOrganizerVerificationByUserId(userId);
  if (latest?.status === 'verified') {
    throw new HttpError(400, 'Ваш аккаунт уже верифицирован');
  }
  if (latest?.status === 'submitted' || latest?.status === 'under_review') {
    throw new HttpError(409, 'Заявка уже отправлена и ожидает рассмотрения');
  }
  const created = await db.createOrganizerVerification({ userId, organizationName, note });

  if (isStrapiOrganizerSyncEnabled()) {
    try {
      await pushOrganizerVerificationToStrapi(created, { email: user.email, name: user.name });
    } catch (err) {
      await db.deleteOrganizerVerificationById(created.id);
      if (err instanceof StrapiOrganizerSyncError) {
        throw new HttpError(
          502,
          'Не удалось отправить заявку в Strapi. Проверьте STRAPI_URL, STRAPI_API_TOKEN и в админке Strapi права токена на создание «Organizer Verification Request».',
        );
      }
      throw err;
    }
  }

  return created;
}

export async function myOrganizerVerificationStatusService(userId: string) {
  return db.getOrganizerVerificationByUserId(userId);
}

export async function listOrganizerVerificationsService() {
  return db.listOrganizerVerifications();
}

export async function reviewOrganizerVerificationService({
  verificationId,
  approve,
  rejectionReason,
}: {
  verificationId: string;
  approve: boolean;
  rejectionReason?: string;
}) {
  const next = await db.updateOrganizerVerificationStatus({
    verificationId,
    status: approve ? 'verified' : 'rejected',
    rejectionReason,
  });
  if (approve) {
    await db.updateUser(next.userId, { organizerVerified: true });
    await db.createNotification({
      userId: next.userId,
      title: 'Верификация организатора',
      message: 'Заявка одобрена. Теперь вы можете создавать турниры.',
    });
  } else {
    await db.updateUser(next.userId, { organizerVerified: false });
    await db.createNotification({
      userId: next.userId,
      title: 'Верификация организатора',
      message: rejectionReason?.trim()
        ? `Заявка отклонена: ${rejectionReason.trim()}`
        : 'Заявка на верификацию отклонена. При необходимости подайте новую.',
    });
  }
  return next;
}

