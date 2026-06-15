import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedAdmin, seedOrganizer, seedParticipant } from '../helpers/testUsers';

describe('matches.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('createMatchService creates match in draft status', async () => {
    const organizer = seedOrganizer(store);
    const { createMatchService } = await import('../../services/matches.service');
    const match = await createMatchService({
      title: 'Friendly',
      description: 'Desc',
      sport: 'Football',
      date: new Date(Date.now() + 86_400_000).toISOString(),
      location: 'Grodno',
      format: 'solo',
      capacity: 10,
      organizerUserId: organizer.id,
    });
    assert.equal(match.status, 'draft');
    assert.equal(match.title, 'Friendly');
  });

  test('updateMatchStatusService allows draft to published', async () => {
    const organizer = seedOrganizer(store);
    const match = store.seedMatch({ title: 'FSM Match', organizerUserId: organizer.id, status: 'draft' });
    const { updateMatchStatusService } = await import('../../services/matches.service');
    const next = await updateMatchStatusService({ id: match.id, nextStatus: 'published' });
    assert.equal(next.status, 'published');
  });

  test('updateMatchStatusService rejects invalid transition', async () => {
    const organizer = seedOrganizer(store);
    const match = store.seedMatch({ title: 'Bad Match', organizerUserId: organizer.id, status: 'draft' });
    const { updateMatchStatusService } = await import('../../services/matches.service');
    await assert.rejects(
      () => updateMatchStatusService({ id: match.id, nextStatus: 'finished' }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('recordMatchResultService allows organizer to record result', async () => {
    const organizer = seedOrganizer(store);
    const match = store.seedMatch({ title: 'Result Match', organizerUserId: organizer.id, status: 'in_progress' });
    const { recordMatchResultService } = await import('../../services/matches.service');
    const next = await recordMatchResultService({
      matchId: match.id,
      actorUserId: organizer.id,
      actorRole: 'organizer',
      homeScore: 2,
      awayScore: 1,
    });
    assert.equal(next.status, 'finished');
    assert.equal(next.homeScore, 2);
  });

  test('recordMatchResultService rejects participant', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const match = store.seedMatch({ title: 'Forbidden', organizerUserId: organizer.id, status: 'in_progress' });
    const { recordMatchResultService } = await import('../../services/matches.service');
    await assert.rejects(
      () =>
        recordMatchResultService({
          matchId: match.id,
          actorUserId: participant.id,
          actorRole: 'participant',
          homeScore: 1,
          awayScore: 0,
        }),
      (err: HttpError) => err.statusCode === 403,
    );
  });

  test('recordMatchResultService allows admin', async () => {
    const organizer = seedOrganizer(store);
    const admin = seedAdmin(store);
    const match = store.seedMatch({ title: 'Admin Result', organizerUserId: organizer.id, status: 'in_progress' });
    const { recordMatchResultService } = await import('../../services/matches.service');
    const next = await recordMatchResultService({
      matchId: match.id,
      actorUserId: admin.id,
      actorRole: 'admin',
      homeScore: 3,
      awayScore: 3,
    });
    assert.equal(next.status, 'finished');
  });

  test('getMatchService throws 404 for missing match', async () => {
    const { getMatchService } = await import('../../services/matches.service');
    await assert.rejects(
      () => getMatchService('missing-match'),
      (err: HttpError) => err.statusCode === 404,
    );
  });

  test('recordMatchResultService rejects cancelled match', async () => {
    const organizer = seedOrganizer(store);
    const match = store.seedMatch({ title: 'Cancelled', organizerUserId: organizer.id, status: 'cancelled' });
    const { recordMatchResultService } = await import('../../services/matches.service');
    await assert.rejects(
      () =>
        recordMatchResultService({
          matchId: match.id,
          actorUserId: organizer.id,
          actorRole: 'organizer',
          homeScore: 1,
          awayScore: 0,
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('listMatchesService returns all matches', async () => {
    const organizer = seedOrganizer(store);
    store.seedMatch({ title: 'Listed', organizerUserId: organizer.id });
    const { listMatchesService } = await import('../../services/matches.service');
    const list = await listMatchesService();
    assert.ok(list.some((m) => m.title === 'Listed'));
  });
});
