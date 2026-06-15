import { randomUUID } from 'crypto';

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import client from 'prom-client';

import { buildCorsOptions } from './config/corsConfig';
import { env } from './config/env';
import { pingMysql } from './db/mysql';
import { errorHandler } from './middlewares/errorHandler';
import { logger } from './logging/logger';
import { authRouter } from './routes/auth.routes';
import { usersRouter } from './routes/users.routes';
import { organizerRouter } from './routes/organizer.routes';
import { teamsRouter } from './routes/teams.routes';
import { matchesRouter } from './routes/matches.routes';
import { tournamentsRouter } from './routes/tournaments.routes';
import { registrationsRouter } from './routes/registrations.routes';
import { feedRouter } from './routes/feed.routes';
import { notificationsRouter } from './routes/notifications.routes';
import { uploadsRoot, uploadsRouter } from './routes/uploads.routes';
import { webhooksRouter } from './routes/webhooks.routes';
import { sportTypesRouter } from './routes/sportTypes.routes';
import { articlesRouter } from './routes/articles.routes';
import { siteSettingsRouter } from './routes/siteSettings.routes';

export function createApp(): express.Express {
  const app = express();

  app.use(helmet());
  app.use(cors(buildCorsOptions({ isProduction: env.isProduction, corsOriginEnv: env.corsOrigin })));
  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const h = env.requestIdHeader;
        const raw = req.headers[h];
        const existing = Array.isArray(raw) ? raw[0] : raw;
        if (existing && typeof existing === 'string') return existing;
        const id = randomUUID();
        res.setHeader(h, id);
        return id;
      },
      autoLogging: env.enableAccessLogging
        ? {
            ignore: (req) => {
              const p = (req as express.Request).path;
              return p === '/health' || p === '/health/ready' || p === '/metrics';
            },
          }
        : false,
    }),
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/health/ready', async (_req, res) => {
    const ok = await pingMysql();
    if (ok) res.json({ status: 'ready', database: 'ok' });
    else res.status(503).json({ status: 'not_ready', database: 'unavailable' });
  });

  if (env.enableMetrics) {
    client.collectDefaultMetrics();
    app.get('/metrics', async (_req, res) => {
      res.set('Content-Type', client.register.contentType);
      res.send(await client.register.metrics());
    });
  }

  app.use('/webhooks', webhooksRouter);
  app.use('/auth', authRouter);
  app.use('/users', usersRouter);
  app.use('/organizer', organizerRouter);
  app.use('/teams', teamsRouter);
  app.use('/matches', matchesRouter);
  app.use('/tournaments', tournamentsRouter);
  app.use('/registrations', registrationsRouter);
  app.use('/feed', feedRouter);
  app.use('/notifications', notificationsRouter);
  app.use('/sport-types', sportTypesRouter);
  app.use('/articles', articlesRouter);
  app.use('/site-settings', siteSettingsRouter);
  app.use('/uploads', uploadsRouter);
  app.use('/uploads', express.static(uploadsRoot));

  app.use(errorHandler);
  return app;
}
