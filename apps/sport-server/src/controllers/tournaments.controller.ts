import type { RequestHandler } from 'express';

import {
  createTournamentService,
  deleteTournamentService,
  getTournamentService,
  listTournamentsService,
  openTournamentRegistrationService,
  transitionTournamentStatusService,
} from '../services/tournaments.service';
import { listTournamentApprovedRegistrationsPublicService } from '../services/tournaments.public.service';

export const listTournamentsController: RequestHandler = async (_req, res, next) => {
  try {
    const list = await listTournamentsService();
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const getTournamentController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const t = await getTournamentService(id);
    return res.json(t);
  } catch (err) {
    return next(err);
  }
};

export const listTournamentRegistrationsPublicController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const data = await listTournamentApprovedRegistrationsPublicService(id);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
};

export const createTournamentController: RequestHandler = async (req, res, next) => {
  try {
    const { title, description, sportSlug, maxTeams, posterUrl, format = 'round_robin', level, location, registrationDeadline, startsAt } = req.body as {
      title: string;
      description: string;
      sportSlug: string;
      maxTeams: number;
      posterUrl?: string | null;
      format: 'round_robin' | 'single_elimination' | 'group_playoffs';
      level: 'amateur' | 'semi_pro' | 'pro';
      location: string;
      registrationDeadline: string;
      startsAt: string;
    };
    const t = await createTournamentService({
      title,
      description,
      sportSlug,
      maxTeams: Number(maxTeams),
      posterUrl: posterUrl ?? null,
      format,
      level,
      location,
      registrationDeadline,
      startsAt,
      organizerUserId: req.userId!,
    });
    return res.status(201).json(t);
  } catch (err) {
    return next(err);
  }
};

export const transitionTournamentController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { status } = req.body as {
      status: 'draft' | 'published' | 'registration_open' | 'seeded' | 'running' | 'finished' | 'cancelled';
    };
    const t = await transitionTournamentStatusService({ id, nextStatus: status, organizerUserId: req.userId! });
    return res.json(t);
  } catch (err) {
    return next(err);
  }
};

export const openTournamentRegistrationController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const t = await openTournamentRegistrationService(id, req.userId!);
    return res.json(t);
  } catch (err) {
    return next(err);
  }
};

export const deleteTournamentController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    await deleteTournamentService(id, req.userId!);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
};

