import type { RequestHandler } from 'express';

import { listSportTypesService } from '../services/strapiSports.service';

export const listSportTypesController: RequestHandler = async (_req, res, next) => {
  try {
    const sports = await listSportTypesService();
    return res.json(sports);
  } catch (err) {
    return next(err);
  }
};
