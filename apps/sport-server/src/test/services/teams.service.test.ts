import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';

describe('teams.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('createTournamentTeamApplicationService creates team and registration', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store);
    const tournament = store.seedTournament({ title: 'Apply Cup', organizerUserId: organizer.id });
    const { createTournamentTeamApplicationService } = await import('../../services/teams.service');
    const result = await createTournamentTeamApplicationService({
      name: 'Thunder',
      captainUserId: captain.id,
      tournamentId: tournament.id,
    });
    assert.equal(result.team.name, 'Thunder');
    assert.equal(result.registration.mode, 'team');
  });

  test('createTeamJoinRequestService requires approved team', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store, { email: 'cap@test.local' });
    const joiner = seedParticipant(store, { email: 'joiner@test.local' });
    const tournament = store.seedTournament({ title: 'Join Cup', organizerUserId: organizer.id });
    const team = store.seedTeam({ name: 'Lions', captainUserId: captain.id });
    const { createTeamJoinRequestService } = await import('../../services/teams.service');
    await assert.rejects(
      () =>
        createTeamJoinRequestService({
          teamId: team.id,
          userId: joiner.id,
          tournamentId: tournament.id,
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('createTeamJoinRequestService creates request for approved team', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store, { email: 'cap2@test.local' });
    const joiner = seedParticipant(store, { email: 'joiner2@test.local' });
    const tournament = store.seedTournament({ title: 'Join Cup 2', organizerUserId: organizer.id });
    const team = store.seedTeam({ name: 'Bears', captainUserId: captain.id });
    await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: captain.id,
      teamId: team.id,
      mode: 'team',
    }).then((r) => store.db.updateRegistration(r.id, { status: 'approved' }));
    const { createTeamJoinRequestService } = await import('../../services/teams.service');
    const request = await createTeamJoinRequestService({
      teamId: team.id,
      userId: joiner.id,
      tournamentId: tournament.id,
    });
    assert.equal(request.status, 'pending');
  });

  test('respondTeamJoinRequestService accepts join request', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store, { email: 'cap3@test.local' });
    const joiner = seedParticipant(store, { email: 'joiner3@test.local' });
    const tournament = store.seedTournament({ title: 'Respond Cup', organizerUserId: organizer.id });
    const team = store.seedTeam({ name: 'Eagles', captainUserId: captain.id });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: captain.id,
      teamId: team.id,
      mode: 'team',
    });
    await store.db.updateRegistration(reg.id, { status: 'approved' });
    const joinReq = await store.db.createTeamJoinRequest({
      teamId: team.id,
      userId: joiner.id,
      tournamentId: tournament.id,
    });
    const { respondTeamJoinRequestService } = await import('../../services/teams.service');
    const next = await respondTeamJoinRequestService({
      requestId: joinReq.id,
      status: 'accepted',
      captainUserId: captain.id,
    });
    assert.equal(next.status, 'accepted');
    const updatedTeam = await store.db.getTeamById(team.id);
    assert.ok(updatedTeam?.memberUserIds.includes(joiner.id));
  });

  test('createTeamJoinRequestService throws 409 on duplicate request', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store, { email: 'cap4@test.local' });
    const joiner = seedParticipant(store, { email: 'joiner4@test.local' });
    const tournament = store.seedTournament({ title: 'Dup Join', organizerUserId: organizer.id });
    const team = store.seedTeam({ name: 'Foxes', captainUserId: captain.id });
    const reg = await store.db.createRegistration({
      targetType: 'tournament',
      targetId: tournament.id,
      userId: captain.id,
      teamId: team.id,
      mode: 'team',
    });
    await store.db.updateRegistration(reg.id, { status: 'approved' });
    const { createTeamJoinRequestService } = await import('../../services/teams.service');
    await createTeamJoinRequestService({ teamId: team.id, userId: joiner.id, tournamentId: tournament.id });
    await assert.rejects(
      () => createTeamJoinRequestService({ teamId: team.id, userId: joiner.id, tournamentId: tournament.id }),
      (err: HttpError) => err.statusCode === 409,
    );
  });

  test('createTeamService creates standalone team', async () => {
    const captain = seedParticipant(store, { email: 'standalone@test.local' });
    const { createTeamService } = await import('../../services/teams.service');
    const team = await createTeamService({ name: 'Standalone', captainUserId: captain.id });
    assert.equal(team.name, 'Standalone');
    assert.ok(team.memberUserIds.includes(captain.id));
  });

  test('inviteToTeamService requires captain', async () => {
    const captain = seedParticipant(store, { email: 'inv-cap@test.local' });
    const other = seedParticipant(store, { email: 'inv-other@test.local' });
    const team = store.seedTeam({ name: 'Invite FC', captainUserId: captain.id });
    const { inviteToTeamService } = await import('../../services/teams.service');
    await assert.rejects(
      () =>
        inviteToTeamService({
          teamId: team.id,
          invitedByUserId: other.id,
          email: 'guest@test.local',
        }),
      (err: HttpError) => err.statusCode === 403,
    );
  });
});
