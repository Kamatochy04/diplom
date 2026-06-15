import type { RequestHandler } from 'express';
import { z } from 'zod';

import { getMeService, getUserParticipationPublicService, updateMeService } from '../services/users.service';
import { HttpError } from '../utils/httpError';

const userPublicQuerySchema = z.object({
  historyLimit: z.coerce.number().int().min(1).max(100).optional(),
  historyOffset: z.coerce.number().int().min(0).optional(),
});

export const getMeController: RequestHandler = async (req, res, next) => {
  try {
    const me = await getMeService(req.userId!);
    return res.json(me);
  } catch (err) {
    return next(err);
  }
};

export const updateMeController: RequestHandler = async (req, res, next) => {
  try {
    const body = req.body as {
      name?: string;
      firstName?: string | null;
      lastName?: string | null;
      avatarUrl?: string | null;
      phone?: string | null;
      telegram?: string | null;
      showContactsPublic?: boolean;
    };
    const me = await updateMeService(req.userId!, body);
    return res.json(me);
  } catch (err) {
    return next(err);
  }
};

export const getUserPublicController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const parsed = userPublicQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return next(new HttpError(400, first?.message ?? 'Invalid query'));
    }
    const data = await getUserParticipationPublicService(id, {
      historyLimit: parsed.data.historyLimit,
      historyOffset: parsed.data.historyOffset,
    });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
};
