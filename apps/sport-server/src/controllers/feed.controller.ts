import type { RequestHandler } from 'express';

import { getUpcomingFeedService } from '../services/feed.service';

export const getUpcomingFeedController: RequestHandler = async (req, res, next) => {
  try {
    const { sport, from, to, location } = req.query as {
      sport?: string;
      from?: string;
      to?: string;
      location?: string;
    };
    const list = await getUpcomingFeedService({ sport, from, to, location });
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

