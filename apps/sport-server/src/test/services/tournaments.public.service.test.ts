import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';

describe('tournaments.public.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('listTournamentApprovedRegistrationsPublicService returns solo and team', async () => {
    const organizer = seedOrganizer(store);
    const solo = seedParticipant(store, { email: 'solo@test.local' });
    const captain = seedParticipant(store, { email: 'teamcap@test.local' });
    const tournament = store.seedTournament({ title: 'Public Cup', organizerUserId: organizer.id });
    const soloReg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: solo.id,
      mode: 'solo',
    });
    await store.db.updateRegistration(soloReg.id, { status: 'approved' });
    const team = store.seedTeam({ name: 'Public Team', captainUserId: captain.id });
    const teamReg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: captain.id,
      teamId: team.id,
      mode: 'team',
    });
    await store.db.updateRegistration(teamReg.id, { status: 'approved' });
    const { listTournamentApprovedRegistrationsPublicService } = await import('../../services/tournaments.public.service');
    const result = await listTournamentApprovedRegistrationsPublicService(tournament.id);
    assert.equal(result.solo.length, 1);
    assert.equal(result.team.length, 1);
  });
});
