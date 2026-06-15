import type { RequestHandler } from 'express';

import { getSiteSettingsService } from '../services/siteSettings.service';

export const getSiteSettingsController: RequestHandler = async (_req, res, next) => {
  try {
    return res.json(await getSiteSettingsService());
  } catch (err) {
    return next(err);
  }
};
