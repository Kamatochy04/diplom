import type { RequestHandler } from 'express';

import {
  createTournamentMatchService,
  listTournamentMatchesService,
  recordTournamentMatchResultService,
} from '../services/tournamentMatches.service';

export const listTournamentMatchesController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const matches = await listTournamentMatchesService(id);
    return res.json(matches);
  } catch (err) {
    return next(err);
  }
};

export const createTournamentMatchController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { homeTeamId, awayTeamId, startsAt } = req.body as {
      homeTeamId?: string;
      awayTeamId?: string;
      startsAt: string;
    };
    const match = await createTournamentMatchService({
      tournamentId: id,
      userId: req.userId!,
      homeTeamId,
      awayTeamId,
      startsAt,
    });
    return res.status(201).json(match);
  } catch (err) {
    return next(err);
  }
};

export const recordTournamentMatchResultController: RequestHandler = async (req, res, next) => {
  try {
    const { id, matchId } = req.params as { id: string; matchId: string };
    const { homeScore, awayScore } = req.body as { homeScore: number; awayScore: number };
    const match = await recordTournamentMatchResultService({
      tournamentId: id,
      matchId,
      userId: req.userId!,
      homeScore,
      awayScore,
    });
    return res.json(match);
  } catch (err) {
    return next(err);
  }
};
