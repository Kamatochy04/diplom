import { db } from '../models/inMemoryDb';
import type { TournamentMatch } from '../models/tournamentMatch';
import { HttpError } from '../utils/httpError';

async function getTournamentForMatchWrite(tournamentId: string, userId: string) {
  const tournament = await db.getTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, 'Турнир не найден');

  const user = await db.findUserById(userId);
  if (!user) throw new HttpError(401, 'Unauthorized');
  if (user.role !== 'admin' && tournament.organizerUserId !== userId) {
    throw new HttpError(403, 'Управлять матчами может только организатор турнира');
  }

  return tournament;
}

async function approvedTeamIds(tournamentId: string) {
  const registrations = await db.listRegistrationsByTarget({ targetType: 'tournament', targetId: tournamentId });
  return new Set(
    registrations
      .filter((registration) => registration.status === 'approved' && registration.mode === 'team' && registration.teamId)
      .map((registration) => registration.teamId!),
  );
}

async function assertApprovedTeams(tournamentId: string, homeTeamId: string, awayTeamId: string) {
  if (homeTeamId === awayTeamId) throw new HttpError(400, 'Выберите две разные команды');
  const ids = await approvedTeamIds(tournamentId);
  if (!ids.has(homeTeamId) || !ids.has(awayTeamId)) {
    throw new HttpError(400, 'Матч можно создать только между одобренными командами турнира');
  }
}

export function calculateTournamentMatchOutcome({
  homeParticipantId,
  awayParticipantId,
  homeScore,
  awayScore,
}: {
  homeParticipantId: string;
  awayParticipantId: string;
  homeScore: number;
  awayScore: number;
}) {
  if (homeScore === awayScore) {
    return { winnerParticipantId: null, loserParticipantId: null };
  }
  return homeScore > awayScore
    ? { winnerParticipantId: homeParticipantId, loserParticipantId: awayParticipantId }
    : { winnerParticipantId: awayParticipantId, loserParticipantId: homeParticipantId };
}

export async function listTournamentMatchesService(tournamentId: string) {
  const tournament = await db.getTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, 'Турнир не найден');
  return db.listTournamentMatches(tournamentId);
}

export async function createTournamentMatchService({
  tournamentId,
  userId,
  homeTeamId,
  awayTeamId,
  startsAt,
}: {
  tournamentId: string;
  userId: string;
  homeTeamId?: string;
  awayTeamId?: string;
  startsAt: string;
}) {
  await getTournamentForMatchWrite(tournamentId, userId);
  if (!homeTeamId || !awayTeamId) throw new HttpError(400, 'Выберите две команды');
  await assertApprovedTeams(tournamentId, homeTeamId, awayTeamId);
  return db.createTournamentMatch({ tournamentId, homeTeamId, awayTeamId, startsAt });
}

export async function recordTournamentMatchResultService({
  tournamentId,
  matchId,
  userId,
  homeScore,
  awayScore,
}: {
  tournamentId: string;
  matchId: string;
  userId: string;
  homeScore: number;
  awayScore: number;
}) {
  await getTournamentForMatchWrite(tournamentId, userId);
  const match = await db.getTournamentMatchById(matchId);
  if (!match || match.tournamentId !== tournamentId) throw new HttpError(404, 'Матч турнира не найден');
  if (!Number.isInteger(homeScore) || !Number.isInteger(awayScore) || homeScore < 0 || awayScore < 0) {
    throw new HttpError(400, 'Счёт должен быть целым неотрицательным числом');
  }

  const homeParticipantId = match.homeTeamId;
  const awayParticipantId = match.awayTeamId;
  if (!homeParticipantId || !awayParticipantId) throw new HttpError(400, 'У матча не выбраны участники');
  const outcome = calculateTournamentMatchOutcome({ homeParticipantId, awayParticipantId, homeScore, awayScore });

  return db.updateTournamentMatch(matchId, {
    homeScore,
    awayScore,
    status: 'finished',
    winnerTeamId: outcome.winnerParticipantId,
    loserTeamId: outcome.loserParticipantId,
  });
}
