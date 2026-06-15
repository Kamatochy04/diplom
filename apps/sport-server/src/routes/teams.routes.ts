import { Router } from 'express';
import { z } from 'zod';

import { requireAuth } from '../middlewares/requireAuth';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  createTeamController,
  createTeamJoinRequestController,
  createTournamentTeamApplicationController,
  getTeamPublicController,
  inviteToTeamController,
  listMyTeamJoinRequestsController,
  listMyInvitesController,
  listMyTeamsController,
  listOutgoingTeamJoinRequestsController,
  respondTeamJoinRequestController,
  respondInviteController,
} from '../controllers/teams.controller';

export const teamsRouter = Router();

teamsRouter.post(
  '/',
  requireAuth,
  validateBody(
    z.object({
      name: z.string().min(1),
      description: z.string().optional().nullable(),
      imageUrl: z.string().optional().nullable(),
    }),
  ),
  createTeamController,
);
teamsRouter.post(
  '/tournament-applications',
  requireAuth,
  validateBody(
    z.object({
      name: z.string().min(1),
      description: z.string().optional().nullable(),
      imageUrl: z.string().optional().nullable(),
      tournamentId: z.string().min(1),
    }),
  ),
  createTournamentTeamApplicationController,
);
teamsRouter.get('/my', requireAuth, listMyTeamsController);
teamsRouter.get('/join-requests/my', requireAuth, listMyTeamJoinRequestsController);
teamsRouter.get('/join-requests/outgoing', requireAuth, listOutgoingTeamJoinRequestsController);
teamsRouter.post(
  '/join-requests/:id/respond',
  requireAuth,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(z.object({ status: z.enum(['accepted', 'declined']) })),
  respondTeamJoinRequestController,
);
teamsRouter.get('/invites/my', requireAuth, listMyInvitesController);
teamsRouter.post(
  '/invites/:id/respond',
  requireAuth,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(z.object({ status: z.enum(['accepted', 'declined']) })),
  respondInviteController,
);
teamsRouter.get('/:id', validateParams(z.object({ id: z.string().min(1) })), getTeamPublicController);
teamsRouter.post(
  '/:id/invite',
  requireAuth,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(z.object({ email: z.string().email() })),
  inviteToTeamController,
);
teamsRouter.post(
  '/:id/join-requests',
  requireAuth,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(z.object({ tournamentId: z.string().min(1) })),
  createTeamJoinRequestController,
);

