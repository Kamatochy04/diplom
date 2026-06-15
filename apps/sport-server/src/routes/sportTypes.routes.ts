import { Router } from 'express';

import { listSportTypesController } from '../controllers/sportTypes.controller';

export const sportTypesRouter = Router();

sportTypesRouter.get('/', listSportTypesController);
