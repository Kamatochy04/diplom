import { Router } from 'express';
import { z } from 'zod';

import { requireAuth } from '../middlewares/requireAuth';
import { validateBody, validateParams } from '../middlewares/validate';
import { getMeController, getUserPublicController, updateMeController } from '../controllers/users.controller';

export const usersRouter = Router();

const patchMeSchema = z
  .object({
    name: z.string().min(1).optional(),
    firstName: z.string().nullable().optional(),
    lastName: z.string().nullable().optional(),
    avatarUrl: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    telegram: z.string().nullable().optional(),
    showContactsPublic: z.boolean().optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: 'At least one field is required' });

usersRouter.get('/me', requireAuth, getMeController);
usersRouter.patch('/me', requireAuth, validateBody(patchMeSchema), updateMeController);
usersRouter.get(
  '/:id/public',
  validateParams(z.object({ id: z.string().min(1) })),
  getUserPublicController,
);
