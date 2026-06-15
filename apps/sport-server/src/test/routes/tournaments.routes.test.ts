import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { installMockFetch, jsonResponse, restoreMockFetch, strapiSportTypesFixture } from '../helpers/mockFetch';
import { seedOrganizer } from '../helpers/testUsers';
import { authHeaderForUser } from '../helpers/authHeader';

describe('tournaments.routes', () => {
  const store = createTestStore();
  let app: import('express').Express;

  before(async () => {
    installMockDb(store);
    installMockFetch((url) => {
      if (url.includes('/api/sport-types')) return jsonResponse(strapiSportTypesFixture);
      return jsonResponse({}, 404);
    });
    const { createApp } = await import('../../createApp');
    app = createApp();
  });

  after(() => {
    store.reset();
    restoreMockFetch();
  });

  test('GET /tournaments returns list', async () => {
    const organizer = seedOrganizer(store);
    store.seedTournament({ title: 'Listed Cup', organizerUserId: organizer.id });
    const res = await request(app).get('/tournaments').expect(200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.some((t: { title: string }) => t.title === 'Listed Cup'));
  });

  test('POST /tournaments creates tournament for organizer', async () => {
    const organizer = seedOrganizer(store);
    const headers = await authHeaderForUser(store, organizer.id);
    const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const res = await request(app)
      .post('/tournaments')
      .set(headers)
      .send({
        title: 'HTTP Cup',
        description: 'Desc',
        sportSlug: 'football',
        maxTeams: 4,
        format: 'round_robin',
        level: 'amateur',
        location: 'Grodno',
        registrationDeadline: future,
        startsAt: future,
      })
      .expect(201);
    assert.equal(res.body.title, 'HTTP Cup');
  });

  test('POST /tournaments/:id/open-registration opens registration', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'Open HTTP', organizerUserId: organizer.id, status: 'published' });
    const headers = await authHeaderForUser(store, organizer.id);
    const res = await request(app)
      .post(`/tournaments/${tournament.id}/open-registration`)
      .set(headers)
      .expect(200);
    assert.equal(res.body.status, 'registration_open');
  });
});
