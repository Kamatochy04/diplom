import type { ErrorRequestHandler } from 'express';

import { HttpError } from '../utils/httpError';
import { env } from '../config/env';
import { logger } from '../logging/logger';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const requestId = String((_req.headers?.[env.requestIdHeader] as string) ?? '');

  const statusCode = err instanceof HttpError ? err.statusCode : 500;
  const message = err instanceof HttpError ? err.message : 'Внутренняя ошибка сервера. Попробуйте позже.';

  if (env.enableRequestLogging) {
    logger.error({ err, statusCode, message, requestId }, 'API error');
  } else {
    logger.error({ statusCode, message, requestId }, 'API error');
  }

  res.status(statusCode).json({
    message,
    requestId: requestId || undefined,
  });
};

