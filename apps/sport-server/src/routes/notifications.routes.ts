import { Router } from 'express';
import { z } from 'zod';

import { requireAuth } from '../middlewares/requireAuth';
import { validateParams } from '../middlewares/validate';
import {
  listMyNotificationsController,
  markMyNotificationReadController,
} from '../controllers/notifications.controller';

export const notificationsRouter = Router();

notificationsRouter.get('/my', requireAuth, listMyNotificationsController);
notificationsRouter.patch(
  '/:id/read',
  requireAuth,
  validateParams(z.object({ id: z.string().min(1) })),
  markMyNotificationReadController,
);

