import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';

describe('registrations.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('createRegistrationService creates solo registration for open tournament', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const tournament = store.seedTournament({
      title: 'Solo Cup',
      organizerUserId: organizer.id,
      isTeamSport: false,
      status: 'registration_open',
    });
    const { createRegistrationService } = await import('../../services/registrations.service');
    const reg = await createRegistrationService({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: participant.id,
      mode: 'solo',
    });
    assert.equal(reg.status, 'pending');
    assert.equal(reg.mode, 'solo');
  });

  test('createRegistrationService rejects when registration is closed', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const tournament = store.seedTournament({
      title: 'Closed',
      organizerUserId: organizer.id,
      status: 'finished',
    });
    const { createRegistrationService } = await import('../../services/registrations.service');
    await assert.rejects(
      () =>
        createRegistrationService({
          targetType: 'tournament',
          targetId: tournament.id,
          userId: participant.id,
          mode: 'team',
          teamId: 'team-1',
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('createRegistrationService requires captain for team registration', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store, { email: 'captain@test.local' });
    const other = seedParticipant(store, { email: 'other@test.local' });
    const tournament = store.seedTournament({ title: 'Team Cup', organizerUserId: organizer.id });
    const team = store.seedTeam({ name: 'Wolves', captainUserId: captain.id });
    const { createRegistrationService } = await import('../../services/registrations.service');
    await assert.rejects(
      () =>
        createRegistrationService({
          targetType: 'tournament',
          targetId: tournament.id,
          userId: other.id,
          teamId: team.id,
          mode: 'team',
        }),
      (err: HttpError) => err.statusCode === 403,
    );
  });

  test('createRegistrationService throws 409 on duplicate registration', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const tournament = store.seedTournament({ title: 'Dup Cup', organizerUserId: organizer.id, isTeamSport: false });
    const { createRegistrationService } = await import('../../services/registrations.service');
    await createRegistrationService({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: participant.id,
      mode: 'solo',
    });
    await assert.rejects(
      () =>
        createRegistrationService({
          targetType: 'tournament',
          targetId: tournament.id,
          userId: participant.id,
          mode: 'solo',
        }),
      (err: HttpError) => err.statusCode === 409,
    );
  });

  test('createRegistrationService auto-approves organizer on own tournament', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'Own Cup', organizerUserId: organizer.id, isTeamSport: false });
    const { createRegistrationService } = await import('../../services/registrations.service');
    const reg = await createRegistrationService({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: organizer.id,
      mode: 'solo',
    });
    assert.equal(reg.status, 'approved');
  });

  test('reviewRegistrationService approves team and enforces maxTeams', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'Limited', organizerUserId: organizer.id, maxTeams: 1 });
    const captain = seedParticipant(store, { email: 'c1@test.local' });
    const team = store.seedTeam({ name: 'A', captainUserId: captain.id });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: captain.id,
      teamId: team.id,
      mode: 'team',
    });
    const { reviewRegistrationService } = await import('../../services/registrations.service');
    const approved = await reviewRegistrationService({
      registrationId: reg.id,
      approve: true,
      reviewerUserId: organizer.id,
    });
    assert.equal(approved.status, 'approved');
    const captain2 = seedParticipant(store, { email: 'c2@test.local' });
    const team2 = store.seedTeam({ name: 'B', captainUserId: captain2.id });
    const reg2 = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: captain2.id,
      teamId: team2.id,
      mode: 'team',
    });
    await assert.rejects(
      () =>
        reviewRegistrationService({
          registrationId: reg2.id,
          approve: true,
          reviewerUserId: organizer.id,
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('cancelMyRegistrationService cancels own registration', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const tournament = store.seedTournament({ title: 'Cancel Cup', organizerUserId: organizer.id, isTeamSport: false });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: participant.id,
      mode: 'solo',
    });
    const { cancelMyRegistrationService } = await import('../../services/registrations.service');
    const cancelled = await cancelMyRegistrationService({ registrationId: reg.id, userId: participant.id });
    assert.equal(cancelled.status, 'cancelled');
  });

  test('createRegistrationService rejects expired deadline', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const tournament = store.seedTournament({
      title: 'Expired',
      organizerUserId: organizer.id,
      isTeamSport: false,
      registrationDeadline: new Date(Date.now() - 86_400_000).toISOString(),
    });
    const { createRegistrationService } = await import('../../services/registrations.service');
    await assert.rejects(
      () =>
        createRegistrationService({
          targetType: 'tournament',
          targetId: tournament.id,
          userId: participant.id,
          mode: 'solo',
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('reviewRegistrationService rejects wrong organizer', async () => {
    const organizer = seedOrganizer(store);
    const other = seedOrganizer(store, { email: 'other-org@test.local' });
    const participant = seedParticipant(store);
    const tournament = store.seedTournament({ title: 'Review ACL', organizerUserId: organizer.id, isTeamSport: false });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: participant.id,
      mode: 'solo',
    });
    const { reviewRegistrationService } = await import('../../services/registrations.service');
    await assert.rejects(
      () =>
        reviewRegistrationService({
          registrationId: reg.id,
          approve: true,
          reviewerUserId: other.id,
        }),
      (err: HttpError) => err.statusCode === 403,
    );
  });

  test('reviewRegistrationService rejects registration with reason', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const tournament = store.seedTournament({ title: 'Reject Cup', organizerUserId: organizer.id, isTeamSport: false });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: participant.id,
      mode: 'solo',
    });
    const { reviewRegistrationService } = await import('../../services/registrations.service');
    const rejected = await reviewRegistrationService({
      registrationId: reg.id,
      approve: false,
      rejectionReason: 'Full',
      reviewerUserId: organizer.id,
    });
    assert.equal(rejected.status, 'rejected');
    assert.equal(rejected.rejectionReason, 'Full');
  });
});
