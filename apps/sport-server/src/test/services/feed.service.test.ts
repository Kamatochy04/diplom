import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer } from '../helpers/testUsers';

describe('feed.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('getUpcomingFeedService filters by sport and location', async () => {
    const organizer = seedOrganizer(store);
    store.seedMatch({
      title: 'Football Grodno',
      organizerUserId: organizer.id,
      sport: 'Football',
      location: 'Grodno Arena',
      status: 'published',
      date: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    });
    store.seedMatch({
      title: 'Basket Minsk',
      organizerUserId: organizer.id,
      sport: 'Basketball',
      location: 'Minsk',
      status: 'published',
      date: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    });
    const { getUpcomingFeedService } = await import('../../services/feed.service');
    const filtered = await getUpcomingFeedService({ sport: 'Football', location: 'Grodno' });
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]?.title, 'Football Grodno');
  });

  test('getUpcomingFeedService excludes draft matches', async () => {
    const organizer = seedOrganizer(store);
    store.seedMatch({
      title: 'Draft Hidden',
      organizerUserId: organizer.id,
      status: 'draft',
      date: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    });
    const { getUpcomingFeedService } = await import('../../services/feed.service');
    const list = await getUpcomingFeedService({});
    assert.equal(list.some((m) => m.title === 'Draft Hidden'), false);
  });
});
