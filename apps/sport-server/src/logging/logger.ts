import pino from 'pino';

import { env } from '../config/env';

const usePretty =
  process.env.NODE_ENV !== 'production' && process.env.PINO_PRETTY === 'true';

export const logger = pino({
  level: env.logLevel,
  base: { service: env.serviceName },
  ...(usePretty
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard' },
        },
      }
    : {}),
});
