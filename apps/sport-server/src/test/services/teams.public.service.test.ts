import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedParticipant } from '../helpers/testUsers';

describe('teams.public.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('getTeamPublicService returns team with captain and members', async () => {
    const captain = seedParticipant(store, { email: 'pubcap@test.local', name: 'Captain' });
    const member = seedParticipant(store, { email: 'member@test.local', name: 'Member' });
    const team = store.seedTeam({
      name: 'Public FC',
      captainUserId: captain.id,
      memberUserIds: [captain.id, member.id],
    });
    const { getTeamPublicService } = await import('../../services/teams.public.service');
    const result = await getTeamPublicService(team.id);
    assert.equal(result.name, 'Public FC');
    assert.equal(result.captain.name, 'Captain');
    assert.equal(result.members.length, 2);
  });

  test('getTeamPublicService throws 404 for missing team', async () => {
    const { getTeamPublicService } = await import('../../services/teams.public.service');
    await assert.rejects(
      () => getTeamPublicService('missing-team'),
      (err: HttpError) => err.statusCode === 404,
    );
  });
});
