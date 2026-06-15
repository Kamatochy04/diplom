import { env, strapiEnvMismatchMessage, validateProductionEnv } from './config/env';
import { createApp } from './createApp';
import { initMySql } from './db/mysql';
import { logger } from './logging/logger';
import { db } from './models/inMemoryDb';

validateProductionEnv();

const app = createApp();

async function bootstrap() {
  await initMySql();
  await db.seedAdmin();
  app.listen(env.port, () => {
    const strapiHint = strapiEnvMismatchMessage();
    if (strapiHint) logger.warn(strapiHint);
    logger.info({ port: env.port }, 'Server listening');
  });
}

bootstrap().catch((err) => {
  const details = err instanceof Error ? { message: err.message, stack: err.stack, name: err.name } : { err };
  logger.fatal({ err: details }, 'Failed to start server');
  console.error('Failed to start server:', details);
  process.exit(1);
});

export { app };
