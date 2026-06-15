import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';
import { authHeaderForUser } from '../helpers/authHeader';

describe('registrations.routes', () => {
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

  test('POST /registrations creates solo registration', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store, { email: 'reg-route@test.local' });
    const tournament = store.seedTournament({
      title: 'Reg Route Cup',
      organizerUserId: organizer.id,
      isTeamSport: false,
    });
    const headers = await authHeaderForUser(store, participant.id);
    const res = await request(app)
      .post('/registrations')
      .set(headers)
      .send({ targetType: 'tournament', targetId: tournament.id, mode: 'solo' })
      .expect(201);
    assert.equal(res.body.mode, 'solo');
    assert.equal(res.body.status, 'pending');
  });

  test('PATCH /registrations/:id/review approves registration', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store, { email: 'review-route@test.local' });
    const tournament = store.seedTournament({
      title: 'Review Route Cup',
      organizerUserId: organizer.id,
      isTeamSport: false,
    });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: participant.id,
      mode: 'solo',
    });
    const headers = await authHeaderForUser(store, organizer.id);
    const res = await request(app)
      .patch(`/registrations/${reg.id}/review`)
      .set(headers)
      .send({ approve: true })
      .expect(200);
    assert.equal(res.body.status, 'approved');
  });
});
