import { Router } from 'express';
import { z } from 'zod';

import { requireAuth } from '../middlewares/requireAuth';
import { requireVerifiedOrganizer } from '../middlewares/requireRole';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  cancelMyRegistrationController,
  createRegistrationController,
  listMyPendingRegistrationsController,
  listMyRegistrationsController,
  listRegistrationsController,
  listTargetPendingRegistrationsController,
  reviewRegistrationController,
} from '../controllers/registrations.controller';

export const registrationsRouter = Router();

registrationsRouter.get('/', requireAuth, listRegistrationsController);
registrationsRouter.get('/my', requireAuth, listMyRegistrationsController);
registrationsRouter.get('/pending/my', requireAuth, requireVerifiedOrganizer, listMyPendingRegistrationsController);
registrationsRouter.get('/pending/by-target', requireAuth, requireVerifiedOrganizer, listTargetPendingRegistrationsController);
registrationsRouter.post(
  '/',
  requireAuth,
  validateBody(
    z.object({
      targetType: z.enum(['match', 'tournament']),
      targetId: z.string().min(1),
      teamId: z.string().optional(),
      mode: z.enum(['solo', 'team']),
    }),
  ),
  createRegistrationController,
);
registrationsRouter.patch(
  '/:id/cancel',
  requireAuth,
  validateParams(z.object({ id: z.string().min(1) })),
  cancelMyRegistrationController,
);
registrationsRouter.patch(
  '/:id/review',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(z.object({ approve: z.boolean(), rejectionReason: z.string().optional() })),
  reviewRegistrationController,
);

