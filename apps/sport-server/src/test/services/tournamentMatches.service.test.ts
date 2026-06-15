import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';
import { calculateTournamentMatchOutcome } from '../../services/tournamentMatches.service';

describe('calculateTournamentMatchOutcome', () => {
  test('returns home team as winner when home score is higher', () => {
    assert.deepEqual(
      calculateTournamentMatchOutcome({
        homeParticipantId: 'team-home',
        awayParticipantId: 'team-away',
        homeScore: 3,
        awayScore: 1,
      }),
      { winnerParticipantId: 'team-home', loserParticipantId: 'team-away' },
    );
  });

  test('returns away team as winner when away score is higher', () => {
    assert.deepEqual(
      calculateTournamentMatchOutcome({
        homeParticipantId: 'team-home',
        awayParticipantId: 'team-away',
        homeScore: 0,
        awayScore: 2,
      }),
      { winnerParticipantId: 'team-away', loserParticipantId: 'team-home' },
    );
  });

  test('leaves winner and loser empty for a draw', () => {
    assert.deepEqual(
      calculateTournamentMatchOutcome({
        homeParticipantId: 'team-home',
        awayParticipantId: 'team-away',
        homeScore: 2,
        awayScore: 2,
      }),
      { winnerParticipantId: null, loserParticipantId: null },
    );
  });
});

describe('tournamentMatches.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('createTournamentMatchService requires approved teams', async () => {
    const organizer = seedOrganizer(store);
    const captain = seedParticipant(store);
    const tournament = store.seedTournament({ title: 'Match Cup', organizerUserId: organizer.id });
    const teamA = store.seedTeam({ name: 'A', captainUserId: captain.id });
    const teamB = store.seedTeam({ name: 'B', captainUserId: captain.id });
    const { createTournamentMatchService } = await import('../../services/tournamentMatches.service');
    await assert.rejects(
      () =>
        createTournamentMatchService({
          tournamentId: tournament.id,
          userId: organizer.id,
          homeTeamId: teamA.id,
          awayTeamId: teamB.id,
          startsAt: new Date().toISOString(),
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('createTournamentMatchService creates match between approved teams', async () => {
    const organizer = seedOrganizer(store);
    const capA = seedParticipant(store, { email: 'a@test.local' });
    const capB = seedParticipant(store, { email: 'b@test.local' });
    const tournament = store.seedTournament({ title: 'Approved Cup', organizerUserId: organizer.id });
    const teamA = store.seedTeam({ name: 'A', captainUserId: capA.id });
    const teamB = store.seedTeam({ name: 'B', captainUserId: capB.id });
    for (const [cap, team] of [
      [capA, teamA],
      [capB, teamB],
    ] as const) {
      const reg = await store.db.createRegistration({
        targetType: 'tournament',
        targetId: tournament.id,
        userId: cap.id,
        teamId: team.id,
        mode: 'team',
      });
      await store.db.updateRegistration(reg.id, { status: 'approved' });
    }
    const { createTournamentMatchService } = await import('../../services/tournamentMatches.service');
    const match = await createTournamentMatchService({
      tournamentId: tournament.id,
      userId: organizer.id,
      homeTeamId: teamA.id,
      awayTeamId: teamB.id,
      startsAt: new Date().toISOString(),
    });
    assert.equal(match.homeTeamId, teamA.id);
    assert.equal(match.awayTeamId, teamB.id);
  });

  test('recordTournamentMatchResultService records draw', async () => {
    const organizer = seedOrganizer(store);
    const capA = seedParticipant(store, { email: 'ra@test.local' });
    const capB = seedParticipant(store, { email: 'rb@test.local' });
    const tournament = store.seedTournament({ title: 'Draw Cup', organizerUserId: organizer.id });
    const teamA = store.seedTeam({ name: 'RA', captainUserId: capA.id });
    const teamB = store.seedTeam({ name: 'RB', captainUserId: capB.id });
    for (const [cap, team] of [
      [capA, teamA],
      [capB, teamB],
    ] as const) {
      const reg = await store.db.createRegistration({
        targetType: 'tournament',
        targetId: tournament.id,
        userId: cap.id,
        teamId: team.id,
        mode: 'team',
      });
      await store.db.updateRegistration(reg.id, { status: 'approved' });
    }
    const tm = await store.db.createTournamentMatch({
      tournamentId: tournament.id,
      homeTeamId: teamA.id,
      awayTeamId: teamB.id,
      startsAt: new Date().toISOString(),
    });
    const { recordTournamentMatchResultService } = await import('../../services/tournamentMatches.service');
    const result = await recordTournamentMatchResultService({
      tournamentId: tournament.id,
      matchId: tm.id,
      userId: organizer.id,
      homeScore: 1,
      awayScore: 1,
    });
    assert.equal(result.status, 'finished');
    assert.equal(result.winnerTeamId, null);
    assert.equal(result.loserTeamId, null);
  });

  test('recordTournamentMatchResultService rejects non-organizer', async () => {
    const organizer = seedOrganizer(store);
    const participant = seedParticipant(store);
    const capA = seedParticipant(store, { email: 'na@test.local' });
    const capB = seedParticipant(store, { email: 'nb@test.local' });
    const tournament = store.seedTournament({ title: 'ACL Cup', organizerUserId: organizer.id });
    const teamA = store.seedTeam({ name: 'NA', captainUserId: capA.id });
    const teamB = store.seedTeam({ name: 'NB', captainUserId: capB.id });
    const tm = await store.db.createTournamentMatch({
      tournamentId: tournament.id,
      homeTeamId: teamA.id,
      awayTeamId: teamB.id,
      startsAt: new Date().toISOString(),
    });
    const { recordTournamentMatchResultService } = await import('../../services/tournamentMatches.service');
    await assert.rejects(
      () =>
        recordTournamentMatchResultService({
          tournamentId: tournament.id,
          matchId: tm.id,
          userId: participant.id,
          homeScore: 1,
          awayScore: 0,
        }),
      (err: HttpError) => err.statusCode === 403,
    );
  });

  test('listTournamentMatchesService returns tournament matches', async () => {
    const organizer = seedOrganizer(store);
    const tournament = store.seedTournament({ title: 'List TM', organizerUserId: organizer.id });
    await store.db.createTournamentMatch({
      tournamentId: tournament.id,
      homeTeamId: 't1',
      awayTeamId: 't2',
      startsAt: new Date().toISOString(),
    });
    const { listTournamentMatchesService } = await import('../../services/tournamentMatches.service');
    const list = await listTournamentMatchesService(tournament.id);
    assert.equal(list.length, 1);
  });
});

