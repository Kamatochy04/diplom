import { Router } from 'express';

import { getUpcomingFeedController } from '../controllers/feed.controller';

export const feedRouter = Router();

feedRouter.get('/upcoming', getUpcomingFeedController);

