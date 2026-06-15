import type { RequestHandler } from 'express';

import { HttpError } from '../utils/httpError';

export function requireRole(roles: Array<'participant' | 'organizer' | 'admin'>): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'Unauthorized'));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Forbidden'));
    return next();
  };
}

export const requireVerifiedOrganizer: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Unauthorized'));
  if (req.user.role !== 'organizer') return next(new HttpError(403, 'Forbidden'));
  return next();
};

