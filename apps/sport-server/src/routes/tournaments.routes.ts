import { Router } from 'express';
import { z } from 'zod';

import { requireAuth } from '../middlewares/requireAuth';
import { requireVerifiedOrganizer } from '../middlewares/requireRole';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  createTournamentController,
  deleteTournamentController,
  getTournamentController,
  listTournamentRegistrationsPublicController,
  listTournamentsController,
  openTournamentRegistrationController,
  transitionTournamentController,
} from '../controllers/tournaments.controller';
import {
  createTournamentMatchController,
  listTournamentMatchesController,
  recordTournamentMatchResultController,
} from '../controllers/tournamentMatches.controller';

export const tournamentsRouter = Router();

tournamentsRouter.get('/', listTournamentsController);
tournamentsRouter.get(
  '/:id/registrations',
  validateParams(z.object({ id: z.string().min(1) })),
  listTournamentRegistrationsPublicController,
);
tournamentsRouter.get(
  '/:id/matches',
  validateParams(z.object({ id: z.string().min(1) })),
  listTournamentMatchesController,
);
tournamentsRouter.post(
  '/:id/matches',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(
    z.object({
      homeTeamId: z.string().min(1),
      awayTeamId: z.string().min(1),
      startsAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date'),
    }),
  ),
  createTournamentMatchController,
);
tournamentsRouter.patch(
  '/:id/matches/:matchId/result',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1), matchId: z.string().min(1) })),
  validateBody(
    z.object({
      homeScore: z.number().int().min(0),
      awayScore: z.number().int().min(0),
    }),
  ),
  recordTournamentMatchResultController,
);
tournamentsRouter.get('/:id', validateParams(z.object({ id: z.string().min(1) })), getTournamentController);
tournamentsRouter.post(
  '/',
  requireAuth,
  requireVerifiedOrganizer,
  validateBody(
    z.object({
      title: z.string().min(1),
      description: z.string().default(''),
      sportSlug: z.string().min(1),
      maxTeams: z.number().int().min(2),
      posterUrl: z.string().nullable().optional(),
      format: z.enum(['round_robin', 'single_elimination', 'group_playoffs']).default('round_robin'),
      level: z.enum(['amateur', 'semi_pro', 'pro']),
      location: z.string().min(1),
      registrationDeadline: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date'),
      startsAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date'),
    }),
  ),
  createTournamentController,
);
tournamentsRouter.patch(
  '/:id/status',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(
    z.object({
      status: z.enum(['draft', 'published', 'registration_open', 'seeded', 'running', 'finished', 'cancelled']),
    }),
  ),
  transitionTournamentController,
);
tournamentsRouter.post(
  '/:id/open-registration',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1) })),
  openTournamentRegistrationController,
);
tournamentsRouter.post(
  '/:id/delete',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1) })),
  deleteTournamentController,
);
tournamentsRouter.delete(
  '/:id',
  requireAuth,
  requireVerifiedOrganizer,
  validateParams(z.object({ id: z.string().min(1) })),
  deleteTournamentController,
);

