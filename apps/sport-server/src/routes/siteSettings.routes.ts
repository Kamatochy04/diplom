import { Router } from 'express';

import { getSiteSettingsController } from '../controllers/siteSettings.controller';

export const siteSettingsRouter = Router();

siteSettingsRouter.get('/', getSiteSettingsController);
