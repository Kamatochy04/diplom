import { Router } from 'express';
import { z } from 'zod';

import { requireAuth } from '../middlewares/requireAuth';
import { requireVerifiedOrganizer } from '../middlewares/requireRole';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  createMatchController,
  getMatchController,
  listMatchesController,
  recordMatchResultController,
  transitionMatchController,
} from '../controllers/matches.controller';

export const matchesRouter = Router();

matchesRouter.get('/', listMatchesController);
matchesRouter.get('/:id', validateParams(z.object({ id: z.string().min(1) })), getMatchController);
matchesRouter.post(
  '/',
  requireAuth,
  requireVerifiedOrganizer,
  validateBody(
    z.object({
      title: z.string().min(1),
      description: z.string().default(''),
      sport: z.string().min(1),
      date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date'),
      location: z.string().min(1),
      format: z.enum(['solo', 'team', 'both']),
      capacity: z.number().int().positive(),
    }),
  ),
  createMatchController,
);
matchesRouter.patch(
  '/:id/status',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(
    z.object({
      status: z.enum(['draft', 'published', 'registration_open', 'full', 'in_progress', 'finished', 'cancelled']),
    }),
  ),
  transitionMatchController,
);
matchesRouter.patch(
  '/:id/result',
  requireAuth,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(
    z.object({
      homeScore: z.number().int().min(0),
      awayScore: z.number().int().min(0),
    }),
  ),
  recordMatchResultController,
);

