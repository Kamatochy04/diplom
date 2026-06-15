import type { RequestHandler } from 'express';

import {
  getArticleBySlugService,
  listArticlesService,
} from '../services/articles.service';

export const listArticlesController: RequestHandler = async (_req, res, next) => {
  try {
    const articles = await listArticlesService();
    return res.json(articles);
  } catch (err) {
    return next(err);
  }
};

export const getArticleBySlugController: RequestHandler = async (req, res, next) => {
  try {
    const slug = String(req.params.slug ?? '');
    const article = await getArticleBySlugService(slug);
    return res.json(article);
  } catch (err) {
    return next(err);
  }
};
