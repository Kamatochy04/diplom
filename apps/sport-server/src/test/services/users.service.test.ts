import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedParticipant } from '../helpers/testUsers';

describe('users.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('toPublicUserSnippet hides contacts when showContactsPublic is false', async () => {
    const { toPublicUserSnippet } = await import('../../services/users.service');
    const user = seedParticipant(store, { email: 'hide@test.local' });
    user.phone = '+375';
    user.telegram = '@user';
    user.showContactsPublic = false;
    const snippet = toPublicUserSnippet(user, true);
    assert.equal(snippet.phone, undefined);
    assert.equal(snippet.telegram, undefined);
  });

  test('toPublicUserSnippet shows contacts when showContactsPublic is true', async () => {
    const { toPublicUserSnippet } = await import('../../services/users.service');
    const user = seedParticipant(store, { email: 'show@test.local' });
    user.phone = '+375';
    user.telegram = '@user';
    user.showContactsPublic = true;
    const snippet = toPublicUserSnippet(user, true);
    assert.equal(snippet.phone, '+375');
    assert.equal(snippet.telegram, '@user');
  });

  test('updateMeService updates profile fields', async () => {
    const { updateMeService } = await import('../../services/users.service');
    const user = seedParticipant(store);
    const updated = await updateMeService(user.id, {
      name: 'Updated Name',
      firstName: 'First',
      showContactsPublic: true,
    });
    assert.equal(updated.name, 'Updated Name');
    assert.equal(updated.firstName, 'First');
    assert.equal(updated.showContactsPublic, true);
  });

  test('getUserParticipationPublicService paginates history', async () => {
    const user = seedParticipant(store);
    const tournament = store.seedTournament({ title: 'Hist Cup', organizerUserId: user.id });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: user.id,
      mode: 'solo',
    });
    await store.db.updateRegistration(reg.id, { status: 'approved' });
    const { getUserParticipationPublicService } = await import('../../services/users.service');
    const result = await getUserParticipationPublicService(user.id, { historyLimit: 5, historyOffset: 0 });
    assert.equal(result.history.total, 1);
    assert.equal(result.history.items[0]?.title, 'Hist Cup');
  });

  test('getMeService returns current user', async () => {
    const user = seedParticipant(store, { email: 'me@test.local', name: 'Me User' });
    const { getMeService } = await import('../../services/users.service');
    const me = await getMeService(user.id);
    assert.equal(me.email, 'me@test.local');
    assert.equal(me.name, 'Me User');
  });
});
