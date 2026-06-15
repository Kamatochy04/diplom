import { Router } from 'express';

import { strapiOrganizerDecisionController } from '../controllers/strapiWebhook.controller';

export const webhooksRouter = Router();

webhooksRouter.post('/strapi/organizer-decision', strapiOrganizerDecisionController);
