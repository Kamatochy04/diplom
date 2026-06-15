import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import express from 'express';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedParticipant } from '../helpers/testUsers';

function runMiddleware(handler: express.RequestHandler, req: Partial<express.Request>) {
  return new Promise<{ err?: unknown; req: express.Request }>((resolve) => {
    const request = req as express.Request;
    const res = {} as express.Response;
    const next = (err?: unknown) => resolve({ err, req: request });
    void handler(request, res, next);
  });
}

describe('requireAuth', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('returns 401 when Bearer token is missing', async () => {
    const { requireAuth } = await import('../../middlewares/requireAuth');
    const { err } = await runMiddleware(requireAuth, { headers: {} });
    assert.ok(err instanceof HttpError);
    assert.equal((err as HttpError).statusCode, 401);
  });

  test('returns 401 for invalid token', async () => {
    const { requireAuth } = await import('../../middlewares/requireAuth');
    const { err } = await runMiddleware(requireAuth, {
      headers: { authorization: 'Bearer bad-token' },
    });
    assert.ok(err instanceof HttpError);
    assert.equal((err as HttpError).statusCode, 401);
  });

  test('sets req.userId for valid token', async () => {
    const user = seedParticipant(store);
    const { accessToken } = await store.createTokenForUser(user.id);
    const { requireAuth } = await import('../../middlewares/requireAuth');
    const { err, req } = await runMiddleware(requireAuth, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    assert.equal(err, undefined);
    assert.equal(req.userId, user.id);
    assert.equal(req.user?.role, 'participant');
  });
});
