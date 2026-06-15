import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';
import { authHeaderForUser } from '../helpers/authHeader';

describe('teams.routes', () => {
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

  test('POST /teams/tournament-applications creates team application', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store, { email: 'team-route@test.local' });
    const tournament = store.seedTournament({ title: 'Team Route Cup', organizerUserId: organizer.id });
    const headers = await authHeaderForUser(store, captain.id);
    const res = await request(app)
      .post('/teams/tournament-applications')
      .set(headers)
      .send({ name: 'HTTP Team', tournamentId: tournament.id })
      .expect(201);
    assert.equal(res.body.team.name, 'HTTP Team');
    assert.equal(res.body.registration.mode, 'team');
  });

  test('POST /teams/:id/join-requests creates join request', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store, { email: 'cap-route@test.local' });
    const joiner = seedParticipant(store, { email: 'join-route@test.local' });
    const tournament = store.seedTournament({ title: 'Join Route Cup', organizerUserId: organizer.id });
    const team = store.seedTeam({ name: 'Joiners', captainUserId: captain.id });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: captain.id,
      teamId: team.id,
      mode: 'team',
    });
    await store.db.updateRegistration(reg.id, { status: 'approved' });
    const headers = await authHeaderForUser(store, joiner.id);
    const res = await request(app)
      .post(`/teams/${team.id}/join-requests`)
      .set(headers)
      .send({ tournamentId: tournament.id })
      .expect(201);
    assert.equal(res.body.status, 'pending');
  });
});
