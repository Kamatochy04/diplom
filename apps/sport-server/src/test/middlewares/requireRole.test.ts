import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import express from 'express';

import { HttpError } from '../../utils/httpError';
import { requireRole, requireVerifiedOrganizer } from '../../middlewares/requireRole';

function runMiddleware(handler: express.RequestHandler, req: Partial<express.Request>) {
  return new Promise<{ err?: unknown }>((resolve) => {
    const request = req as express.Request;
    const res = {} as express.Response;
    const next = (err?: unknown) => resolve({ err });
    void handler(request, res, next);
  });
}

describe('requireRole', () => {
  test('requireRole returns 401 without user', async () => {
    const { err } = await runMiddleware(requireRole(['admin']), {});
    assert.ok(err instanceof HttpError);
    assert.equal((err as HttpError).statusCode, 401);
  });

  test('requireRole returns 403 for wrong role', async () => {
    const { err } = await runMiddleware(requireRole(['admin']), {
      user: { id: 'u1', role: 'participant', organizerVerified: false },
    });
    assert.ok(err instanceof HttpError);
    assert.equal((err as HttpError).statusCode, 403);
  });

  test('requireRole allows matching role', async () => {
    const { err } = await runMiddleware(requireRole(['organizer']), {
      user: { id: 'u1', role: 'organizer', organizerVerified: true },
    });
    assert.equal(err, undefined);
  });

  test('requireVerifiedOrganizer allows organizer role', async () => {
    const { err } = await runMiddleware(requireVerifiedOrganizer, {
      user: { id: 'u1', role: 'organizer', organizerVerified: false },
    });
    assert.equal(err, undefined);
  });

  test('requireVerifiedOrganizer rejects participant', async () => {
    const { err } = await runMiddleware(requireVerifiedOrganizer, {
      user: { id: 'u1', role: 'participant', organizerVerified: false },
    });
    assert.ok(err instanceof HttpError);
    assert.equal((err as HttpError).statusCode, 403);
  });
});
