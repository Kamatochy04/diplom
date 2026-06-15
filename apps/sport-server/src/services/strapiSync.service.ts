import { env } from '../config/env';
import { logger } from '../logging/logger';
import type { OrganizerVerification } from '../models/organizerVerification';

export function isStrapiOrganizerSyncEnabled(): boolean {
  return Boolean(env.strapiUrl?.trim() && env.strapiApiToken?.trim());
}

export class StrapiOrganizerSyncError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly responseBody: string,
  ) {
    super(message);
    this.name = 'StrapiOrganizerSyncError';
  }
}

export async function pushOrganizerVerificationToStrapi(
  verification: OrganizerVerification,
  submitter: { email: string; name: string },
): Promise<void> {
  const base = env.strapiUrl.replace(/\/+$/, '');
  const token = env.strapiApiToken;

  const url = `${base}/api/organizer-verification-requests`;
  const body = {
    data: {
      sportVerificationId: verification.id,
      sportUserId: verification.userId,
      submitterName: submitter.name,
      userEmail: submitter.email,
      organizationName: verification.organizationName,
      note: verification.note,
      reviewStatus: 'pending',
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    logger.warn({ status: res.status, text: text.slice(0, 2000) }, 'Strapi: не удалось создать заявку');
    throw new StrapiOrganizerSyncError('Strapi отклонил создание заявки', res.status, text);
  }

  logger.info({ verificationId: verification.id }, 'Strapi: заявка на верификацию организатора создана');
}
