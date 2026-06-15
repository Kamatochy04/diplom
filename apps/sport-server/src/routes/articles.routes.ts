import { Router } from 'express';

import {
  getArticleBySlugController,
  listArticlesController,
} from '../controllers/articles.controller';

export const articlesRouter = Router();

articlesRouter.get('/', listArticlesController);
articlesRouter.get('/:slug', getArticleBySlugController);
