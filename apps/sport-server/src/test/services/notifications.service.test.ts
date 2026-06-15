import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedParticipant } from '../helpers/testUsers';

describe('notifications.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('listMyNotificationsService returns user notifications', async () => {
    const user = seedParticipant(store);
    await store.db.createNotification({ userId: user.id, title: 'Hello', message: 'World' });
    const { listMyNotificationsService } = await import('../../services/notifications.service');
    const list = await listMyNotificationsService(user.id);
    assert.equal(list.length, 1);
    assert.equal(list[0]?.title, 'Hello');
  });

  test('markMyNotificationReadService marks notification read', async () => {
    const user = seedParticipant(store);
    const n = await store.db.createNotification({ userId: user.id, title: 'Read me', message: 'Please' });
    const { markMyNotificationReadService } = await import('../../services/notifications.service');
    const updated = await markMyNotificationReadService({ notificationId: n.id, userId: user.id });
    assert.equal(updated.read, true);
  });

  test('markMyNotificationReadService throws 403 for other user notification', async () => {
    const owner = seedParticipant(store, { email: 'owner@test.local' });
    const other = seedParticipant(store, { email: 'other@test.local' });
    const n = await store.db.createNotification({ userId: owner.id, title: 'Private', message: 'Secret' });
    const { markMyNotificationReadService } = await import('../../services/notifications.service');
    await assert.rejects(
      () => markMyNotificationReadService({ notificationId: n.id, userId: other.id }),
      (err: HttpError) => err.statusCode === 403,
    );
  });
});
