import type { RequestHandler } from 'express';

import {
  createTeamService,
  createTeamJoinRequestService,
  createTournamentTeamApplicationService,
  inviteToTeamService,
  listMyTeamJoinRequestsService,
  listMyInvitesService,
  listMyTeamsService,
  listOutgoingTeamJoinRequestsService,
  respondTeamJoinRequestService,
  respondInviteService,
} from '../services/teams.service';
import { getTeamPublicService } from '../services/teams.public.service';
import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';

export const createTeamController: RequestHandler = async (req, res, next) => {
  try {
    const { name, description, imageUrl } = req.body as { name: string; description?: string | null; imageUrl?: string | null };
    const team = await createTeamService({ name, description, imageUrl, captainUserId: req.userId! });
    return res.status(201).json(team);
  } catch (err) {
    return next(err);
  }
};

export const createTournamentTeamApplicationController: RequestHandler = async (req, res, next) => {
  try {
    const { name, description, imageUrl, tournamentId } = req.body as {
      name: string;
      description?: string | null;
      imageUrl?: string | null;
      tournamentId: string;
    };
    const result = await createTournamentTeamApplicationService({
      name,
      description,
      imageUrl,
      tournamentId,
      captainUserId: req.userId!,
    });
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};

export const listMyTeamsController: RequestHandler = async (req, res, next) => {
  try {
    const teams = await listMyTeamsService(req.userId!);
    return res.json(teams);
  } catch (err) {
    return next(err);
  }
};

export const getTeamPublicController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const team = await getTeamPublicService(id);
    return res.json(team);
  } catch (err) {
    return next(err);
  }
};

export const inviteToTeamController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { email } = req.body as { email: string };
    const invite = await inviteToTeamService({ teamId: id, invitedByUserId: req.userId!, email });
    return res.status(201).json(invite);
  } catch (err) {
    return next(err);
  }
};

export const listMyInvitesController: RequestHandler = async (req, res, next) => {
  try {
    const me = await db.findUserById(req.userId!);
    if (!me) throw new HttpError(404, 'User not found');
    const invites = await listMyInvitesService(me.email);
    return res.json(invites);
  } catch (err) {
    return next(err);
  }
};

export const respondInviteController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { status } = req.body as { status: 'accepted' | 'declined' };
    const result = await respondInviteService({ inviteId: id, status, userId: req.userId! });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

export const createTeamJoinRequestController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { tournamentId } = req.body as { tournamentId: string };
    const request = await createTeamJoinRequestService({ teamId: id, tournamentId, userId: req.userId! });
    return res.status(201).json(request);
  } catch (err) {
    return next(err);
  }
};

export const listMyTeamJoinRequestsController: RequestHandler = async (req, res, next) => {
  try {
    const requests = await listMyTeamJoinRequestsService(req.userId!);
    return res.json(requests);
  } catch (err) {
    return next(err);
  }
};

export const listOutgoingTeamJoinRequestsController: RequestHandler = async (req, res, next) => {
  try {
    const requests = await listOutgoingTeamJoinRequestsService(req.userId!);
    return res.json(requests);
  } catch (err) {
    return next(err);
  }
};

export const respondTeamJoinRequestController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { status } = req.body as { status: 'accepted' | 'declined' };
    const result = await respondTeamJoinRequestService({ requestId: id, status, captainUserId: req.userId! });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

