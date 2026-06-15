import type { RequestHandler } from 'express';

import { env } from '../config/env';
import { HttpError } from '../utils/httpError';
import { db } from '../models/inMemoryDb';

function extractBearerToken(authHeader: string | undefined) {
  if (!authHeader) return null;
  const prefix = env.authHeaderPrefix;
  if (!authHeader.startsWith(prefix + ' ')) return null;
  return authHeader.slice(prefix.length + 1).trim();
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return next(new HttpError(401, 'Unauthorized'));

  const userId = await db.getUserIdByToken(token);
  if (!userId) return next(new HttpError(401, 'Unauthorized'));
  const user = await db.findUserById(userId);
  if (!user) return next(new HttpError(401, 'Unauthorized'));

  req.userId = userId;
  req.user = { id: user.id, role: user.role, organizerVerified: user.organizerVerified };
  return next();
};

export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return next();
  const userId = await db.getUserIdByToken(token);
  if (!userId) return next();
  const user = await db.findUserById(userId);
  if (!user) return next();
  req.userId = userId;
  req.user = { id: user.id, role: user.role, organizerVerified: user.organizerVerified };
  return next();
};

