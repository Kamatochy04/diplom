import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildCorsOptions, parseCorsOrigins } from '../../config/corsConfig';

test('parseCorsOrigins splits comma-separated values', () => {
  assert.deepEqual(parseCorsOrigins('http://a.com, http://b.com '), ['http://a.com', 'http://b.com']);
});

test('parseCorsOrigins returns empty for blank', () => {
  assert.deepEqual(parseCorsOrigins(undefined), []);
  assert.deepEqual(parseCorsOrigins('   '), []);
});

test('buildCorsOptions allows dynamic origins in production when CORS_ORIGIN is empty', () => {
  const opts = buildCorsOptions({ isProduction: true, corsOriginEnv: undefined });

  assert.equal(opts.origin, true);
  assert.equal(opts.credentials, true);
});
