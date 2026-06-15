import type { CorsOptions } from 'cors';

export function parseCorsOrigins(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function buildCorsOptions(opts: { isProduction: boolean; corsOriginEnv: string | undefined }): CorsOptions {
  if (!opts.isProduction) {
    return { origin: true, credentials: true };
  }
  if (!opts.corsOriginEnv?.trim() || opts.corsOriginEnv.trim() === '*') {
    return { origin: true, credentials: true };
  }
  const allowed = parseCorsOrigins(opts.corsOriginEnv);
  return {
    credentials: true,
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (allowed.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Not allowed by CORS'));
    },
  };
}
