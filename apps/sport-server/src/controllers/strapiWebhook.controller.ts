import type { RequestHandler } from 'express';

import { env } from '../config/env';
import { reviewOrganizerVerificationService } from '../services/organizer.service';
import { HttpError } from '../utils/httpError';

export const strapiOrganizerDecisionController: RequestHandler = async (req, res, next) => {
  try {
    const secret = String(req.get('x-webhook-secret') ?? req.headers['x-webhook-secret'] ?? '').trim();
    const expected = (env.strapiWebhookSecret ?? '').trim();
    if (!expected || secret !== expected) {
      throw new HttpError(401, 'Неверный секрет вебхука');
    }
    const { sportVerificationId, approve, rejectionReason } = req.body as {
      sportVerificationId?: string;
      approve?: boolean;
      rejectionReason?: string;
    };
    if (!sportVerificationId || typeof approve !== 'boolean') {
      throw new HttpError(400, 'Ожидаются sportVerificationId и approve');
    }
    await reviewOrganizerVerificationService({
      verificationId: sportVerificationId,
      approve,
      rejectionReason,
    });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};
