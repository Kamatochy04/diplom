import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer } from '../helpers/testUsers';

describe('tournaments.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('createTournamentService creates team tournament for football', async () => {
    const organizer = seedOrganizer(store);
    const { createTournamentService } = await import('../../services/tournaments.service');
    const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const t = await createTournamentService({
      title: 'Football Cup',
      description: 'Desc',
      sportSlug: 'football',
      maxTeams: 4,
      format: 'round_robin',
      level: 'amateur',
      location: 'Grodno',
      registrationDeadline: future,
      startsAt: future,
      organizerUserId: organizer.id,
    });
    assert.equal(t.sportSlug, 'football');
    assert.equal(t.isTeamSport, true);
    assert.equal(t.maxTeams, 4);
  });

  test('createTournamentService rejects non-team sport', async () => {
    const organizer = seedOrganizer(store);
    const { createTournamentService } = await import('../../services/tournaments.service');
    const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
    await assert.rejects(
      () =>
        createTournamentService({
          title: 'Tennis Cup',
          description: 'Desc',
          sportSlug: 'tennis',
          maxTeams: 4,
          format: 'round_robin',
          level: 'amateur',
          location: 'Grodno',
          registrationDeadline: future,
          startsAt: future,
          organizerUserId: organizer.id,
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('transitionTournamentStatusService allows draft to published', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'FSM', organizerUserId: organizer.id, status: 'draft' });
    const { transitionTournamentStatusService } = await import('../../services/tournaments.service');
    const next = await transitionTournamentStatusService({
      id: tournament.id,
      nextStatus: 'published',
      organizerUserId: organizer.id,
    });
    assert.equal(next.status, 'published');
  });

  test('transitionTournamentStatusService rejects invalid transition', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'Bad FSM', organizerUserId: organizer.id, status: 'draft' });
    const { transitionTournamentStatusService } = await import('../../services/tournaments.service');
    await assert.rejects(
      () =>
        transitionTournamentStatusService({
          id: tournament.id,
          nextStatus: 'running',
          organizerUserId: organizer.id,
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('openTournamentRegistrationService opens from draft', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'Open Reg', organizerUserId: organizer.id, status: 'draft' });
    const { openTournamentRegistrationService } = await import('../../services/tournaments.service');
    const opened = await openTournamentRegistrationService(tournament.id, organizer.id);
    assert.equal(opened.status, 'registration_open');
  });

  test('deleteTournamentService rejects running tournament', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'Running', organizerUserId: organizer.id, status: 'running' });
    const { deleteTournamentService } = await import('../../services/tournaments.service');
    await assert.rejects(
      () => deleteTournamentService(tournament.id, organizer.id),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('deleteTournamentService removes draft tournament', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'Delete Me', organizerUserId: organizer.id, status: 'draft' });
    const { deleteTournamentService } = await import('../../services/tournaments.service');
    await deleteTournamentService(tournament.id, organizer.id);
    assert.equal(await store.db.getTournamentById(tournament.id), null);
  });

  test('getTournamentService throws 404 for missing tournament', async () => {
    const { getTournamentService } = await import('../../services/tournaments.service');
    await assert.rejects(
      () => getTournamentService('missing-id'),
      (err: HttpError) => err.statusCode === 404,
    );
  });

  test('transitionTournamentStatusService rejects wrong organizer', async () => {
    const organizer = seedOrganizer(store);
    const other = seedOrganizer(store, { email: 't-other@test.local' });
    const tournament = store.seedTournament({ title: 'ACL Cup', organizerUserId: organizer.id, status: 'draft' });
    const { transitionTournamentStatusService } = await import('../../services/tournaments.service');
    await assert.rejects(
      () =>
        transitionTournamentStatusService({
          id: tournament.id,
          nextStatus: 'published',
          organizerUserId: other.id,
        }),
      (err: HttpError) => err.statusCode === 403,
    );
  });

  test('createTournamentService rejects maxTeams below 2', async () => {
    const organizer = seedOrganizer(store);
    const { createTournamentService } = await import('../../services/tournaments.service');
    const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
    await assert.rejects(
      () =>
        createTournamentService({
          title: 'Small',
          description: 'Desc',
          sportSlug: 'football',
          maxTeams: 1,
          format: 'round_robin',
          level: 'amateur',
          location: 'Grodno',
          registrationDeadline: future,
          startsAt: future,
          organizerUserId: organizer.id,
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });
});
