import type { RequestHandler } from 'express';

import {
  createMatchService,
  getMatchService,
  listMatchesService,
  recordMatchResultService,
  updateMatchStatusService,
} from '../services/matches.service';

export const listMatchesController: RequestHandler = async (_req, res, next) => {
  try {
    const list = await listMatchesService();
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const createMatchController: RequestHandler = async (req, res, next) => {
  try {
    const { title, description, sport, date, location, format, capacity } = req.body as {
      title: string;
      description: string;
      sport: string;
      date: string;
      location: string;
      format: 'solo' | 'team' | 'both';
      capacity: number;
    };
    const match = await createMatchService({
      title,
      description,
      sport,
      date,
      location,
      format,
      capacity,
      organizerUserId: req.userId!,
    });
    return res.status(201).json(match);
  } catch (err) {
    return next(err);
  }
};

export const getMatchController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const match = await getMatchService(id);
    return res.json(match);
  } catch (err) {
    return next(err);
  }
};

export const transitionMatchController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { status } = req.body as { status: 'draft' | 'published' | 'registration_open' | 'full' | 'in_progress' | 'finished' | 'cancelled' };
    const match = await updateMatchStatusService({ id, nextStatus: status });
    return res.json(match);
  } catch (err) {
    return next(err);
  }
};

export const recordMatchResultController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { homeScore, awayScore } = req.body as { homeScore: number; awayScore: number };
    const role = req.user?.role ?? 'participant';
    const match = await recordMatchResultService({
      matchId: id,
      actorUserId: req.userId!,
      actorRole: role,
      homeScore,
      awayScore,
    });
    return res.json(match);
  } catch (err) {
    return next(err);
  }
};

