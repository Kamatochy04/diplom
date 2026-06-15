import { Router } from 'express';
import { z } from 'zod';

import { requireAuth } from '../middlewares/requireAuth';
import { requireRole } from '../middlewares/requireRole';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  listOrganizerVerificationsController,
  myOrganizerVerificationStatusController,
  reviewOrganizerVerificationController,
  submitOrganizerVerificationController,
} from '../controllers/organizer.controller';

export const organizerRouter = Router();

organizerRouter.post(
  '/verification',
  requireAuth,
  validateBody(
    z.object({
      organizationName: z.string().min(1, 'Укажите название организации или проекта'),
      note: z.string().min(1, 'Кратко опишите, чем вы занимаетесь'),
    }),
  ),
  submitOrganizerVerificationController,
);
organizerRouter.get('/verification/me', requireAuth, myOrganizerVerificationStatusController);

organizerRouter.get('/verification', requireAuth, requireRole(['admin']), listOrganizerVerificationsController);
organizerRouter.patch(
  '/verification/:id',
  requireAuth,
  requireRole(['admin']),
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(z.object({ approve: z.boolean(), rejectionReason: z.string().optional() })),
  reviewOrganizerVerificationController,
);

