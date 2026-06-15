import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';
import { authHeaderForUser } from '../helpers/authHeader';

describe('auth.routes', () => {
  const store = createTestStore();
  let app: import('express').Express;

  before(async () => {
    installMockDb(store);
    const { createApp } = await import('../../createApp');
    app = createApp();
  });

  after(() => {
    store.reset();
  });

  test('POST /auth/register returns 201', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({
        userName: 'Route User',
        email: 'route-user@test.local',
        password: 'secret12',
        role: 'participant',
      })
      .expect(201);
    assert.equal(res.body.user.email, 'route-user@test.local');
    assert.ok(res.body.accessToken);
  });

  test('POST /auth/login returns tokens', async () => {
    seedParticipant(store, { email: 'route-login@test.local' });
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'route-login@test.local', password: 'password123' })
      .expect(200);
    assert.ok(res.body.refreshToken);
  });

  test('POST /auth/refresh rotates token', async () => {
    const user = seedParticipant(store, { email: 'route-refresh@test.local' });
    const { refreshToken } = await store.createTokenForUser(user.id);
    const res = await request(app).post('/auth/refresh').send({ refreshToken }).expect(200);
    assert.notEqual(res.body.refreshToken, refreshToken);
  });

  test('POST /auth/logout returns 204', async () => {
    const user = seedParticipant(store, { email: 'route-logout@test.local' });
    const { refreshToken } = await store.createTokenForUser(user.id);
    await request(app).post('/auth/logout').send({ refreshToken }).expect(204);
  });

  test('POST /auth/login returns 401 for bad password', async () => {
    seedParticipant(store, { email: 'bad-login@test.local' });
    await request(app)
      .post('/auth/login')
      .send({ email: 'bad-login@test.local', password: 'wrongpass' })
      .expect(401);
  });
});
