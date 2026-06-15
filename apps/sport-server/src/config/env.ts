import dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string) {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

function railwayPublicOrigin() {
  const domain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (!domain) return undefined;
  return domain.startsWith('http://') || domain.startsWith('https://') ? domain : `https://${domain}`;
}

function firstDefined(...values: Array<string | undefined>) {
  return values.find((value) => value?.trim());
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN?.trim() || railwayPublicOrigin(),
  enableMetrics: process.env.ENABLE_METRICS === 'true',
  authHeaderPrefix: 'Bearer',
  requestIdHeader: 'x-request-id',
  logLevel: process.env.LOG_LEVEL ?? 'info',
  serviceName: process.env.SERVICE_NAME ?? 'sport-api',
  enableAccessLogging: process.env.ENABLE_ACCESS_LOG !== 'false',
  enableRequestLogging: process.env.ENABLE_REQUEST_LOGGING === 'true',
  jwtLikeSecret: required('AUTH_SECRET', 'dev-secret'),
  databaseUrl: firstDefined(process.env.DATABASE_URL, process.env.MYSQL_URL),
  dbHost: required('DB_HOST', firstDefined(process.env.MYSQLHOST, process.env.MYSQL_HOST, 'localhost')),
  dbPort: Number(firstDefined(process.env.DB_PORT, process.env.MYSQLPORT, process.env.MYSQL_PORT) ?? 3306),
  dbUser: required('DB_USER', firstDefined(process.env.MYSQLUSER, process.env.MYSQL_USER, 'sport_user')),
  dbPassword: required('DB_PASSWORD', firstDefined(process.env.MYSQLPASSWORD, process.env.MYSQL_PASSWORD, 'sport_password')),
  dbName: required('DB_NAME', firstDefined(process.env.MYSQLDATABASE, process.env.MYSQL_DATABASE, 'sport_db')),
  dbConnectRetries: Number(
    process.env.DB_CONNECT_RETRIES ?? (process.env.NODE_ENV === 'production' ? 20 : 30),
  ),
  strapiUrl: (process.env.STRAPI_URL ?? '').trim(),
  strapiApiToken: (process.env.STRAPI_API_TOKEN ?? '').trim(),
  strapiWebhookSecret: (process.env.STRAPI_WEBHOOK_SECRET ?? '').trim(),
};

export function validateProductionEnv(): void {
  if (!env.isProduction) return;
}

export function strapiEnvMismatchMessage(): string | null {
  const u = Boolean(env.strapiUrl?.trim());
  const t = Boolean(env.strapiApiToken?.trim());
  if (u && !t) return 'STRAPI_URL задан без STRAPI_API_TOKEN — заявки не дублируются в Strapi';
  if (t && !u) return 'STRAPI_API_TOKEN задан без STRAPI_URL — заявки не дублируются в Strapi';
  if (!u && !t) {
    return 'STRAPI_URL и STRAPI_API_TOKEN не заданы — заявки на верификацию видны только в Sport, в Strapi не создаются. Задайте оба в server/.env (см. strapi-cms/README.md).';
  }
  return null;
}
