import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import express from 'express';
import { z } from 'zod';

import { HttpError } from '../../utils/httpError';
import { validateBody } from '../../middlewares/validate';

function runValidate(schema: z.ZodType, body: unknown) {
  return new Promise<{ err?: unknown; body?: unknown }>((resolve) => {
    const req = { body } as express.Request;
    const res = {} as express.Response;
    const next = (err?: unknown) => resolve({ err, body: req.body });
    validateBody(schema)(req, res, next);
  });
}

describe('validate', () => {
  const schema = z.object({
    email: z.string().email('Укажите корректный email'),
    password: z.string().min(6, 'Пароль должен быть не короче 6 символов'),
  });

  test('validateBody returns 400 for invalid body', async () => {
    const { err } = await runValidate(schema, { email: 'bad', password: '1' });
    assert.ok(err instanceof HttpError);
    assert.equal((err as HttpError).statusCode, 400);
  });

  test('validateBody passes parsed data', async () => {
    const { err, body } = await runValidate(schema, { email: 'a@test.local', password: 'secret12' });
    assert.equal(err, undefined);
    assert.deepEqual(body, { email: 'a@test.local', password: 'secret12' });
  });
});
