import type { RequestHandler } from 'express';
import { z } from 'zod';
import { HttpError } from '../utils/httpError';

export function validateBody<T>(schema: z.ZodType<T>) {
  const handler: RequestHandler = (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return next(new HttpError(400, first?.message ?? 'Некорректные данные запроса'));
    }
    req.body = parsed.data;
    return next();
  };
  return handler;
}

export function validateParams<T>(schema: z.ZodType<T>) {
  const handler: RequestHandler = (req, _res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return next(new HttpError(400, first?.message ?? 'Некорректные параметры запроса'));
    }
    req.params = parsed.data as any;
    return next();
  };
  return handler;
}

