import { HttpError } from '../utils/httpError';
import { db } from '../models/inMemoryDb';
import { toPublicUserSnippet } from './users.service';
import { createRegistrationService } from './registrations.service';

export async function createTeamService({
  name,
  captainUserId,
  description,
  imageUrl,
}: {
  name: string;
  captainUserId: string;
  description?: string | null;
  imageUrl?: string | null;
}) {
  return db.createTeam({ name, captainUserId, description, imageUrl });
}

export async function createTournamentTeamApplicationService({
  name,
  description,
  imageUrl,
  captainUserId,
  tournamentId,
}: {
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  captainUserId: string;
  tournamentId: string;
}) {
  const tournament = await db.getTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, 'Турнир не найден');
  if (!tournament.isTeamSport) throw new HttpError(400, 'В этом турнире участвуют без команд');
  await assertUserHasNoTournamentTeam({ tournamentId, userId: captainUserId });

  const team = await db.createTeam({ name, captainUserId, description, imageUrl });
  const registration = await createRegistrationService({
    targetType: 'tournament',
    targetId: tournamentId,
    userId: captainUserId,
    teamId: team.id,
    mode: 'team',
  });
  return { team, registration };
}

export async function listMyTeamsService(userId: string) {
  return db.listTeamsByUserId(userId);
}

export async function inviteToTeamService({
  teamId,
  invitedByUserId,
  email,
}: {
  teamId: string;
  invitedByUserId: string;
  email: string;
}) {
  const team = await db.getTeamById(teamId);
  if (!team) throw new HttpError(404, 'Team not found');
  if (team.captainUserId !== invitedByUserId) throw new HttpError(403, 'Only captain can invite');
  return db.createTeamInvite({ teamId, email, invitedByUserId });
}

export async function listMyInvitesService(email: string) {
  return db.listTeamInvitesByEmail(email);
}

export async function respondInviteService({
  inviteId,
  status,
  userId,
}: {
  inviteId: string;
  status: 'accepted' | 'declined';
  userId: string;
}) {
  return db.respondTeamInvite({ inviteId, status, userId });
}

export async function createTeamJoinRequestService({
  teamId,
  userId,
  tournamentId,
}: {
  teamId: string;
  userId: string;
  tournamentId: string;
}) {
  const team = await db.getTeamById(teamId);
  if (!team) throw new HttpError(404, 'Команда не найдена');
  if (team.memberUserIds.includes(userId)) throw new HttpError(409, 'Вы уже состоите в этой команде');

  const tournament = await db.getTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, 'Турнир не найден');
  if (!tournament.isTeamSport) throw new HttpError(400, 'В этом турнире участвуют без команд');
  if (tournament.status !== 'registration_open') {
    throw new HttpError(400, 'Регистрация на этот турнир ещё не открыта');
  }
  await assertUserHasNoTournamentTeam({ tournamentId, userId });

  const regs = await db.listRegistrationsByTarget({ targetType: 'tournament', targetId: tournamentId });
  const hasApprovedTeam = regs.some((reg) => reg.teamId === teamId && reg.mode === 'team' && reg.status === 'approved');
  if (!hasApprovedTeam) throw new HttpError(400, 'Команда ещё не одобрена организатором турнира');

  try {
    const request = await db.createTeamJoinRequest({ teamId, userId, tournamentId });
    const user = await db.findUserById(userId);
    await db.createNotification({
      userId: team.captainUserId,
      title: 'Новая заявка в команду',
      message: `${user?.name ?? 'Участник'} хочет присоединиться к команде «${team.name}» для турнира «${tournament.title}».`,
    });
    return request;
  } catch (err) {
    if (err instanceof Error && err.message === 'Team join request already exists') {
      throw new HttpError(409, 'Заявка в эту команду уже отправлена');
    }
    throw err;
  }
}

async function assertUserHasNoTournamentTeam({ tournamentId, userId }: { tournamentId: string; userId: string }) {
  const [registrations, joinRequests] = await Promise.all([
    db.listRegistrationsByTarget({ targetType: 'tournament', targetId: tournamentId }),
    db.listTeamJoinRequestsByUser(userId),
  ]);

  const activeTeamIds = new Set(
    registrations
      .filter((registration) => registration.mode === 'team' && registration.teamId && !['rejected', 'cancelled'].includes(registration.status))
      .map((registration) => registration.teamId!),
  );

  if (activeTeamIds.size > 0) {
    const teams = await Promise.all(Array.from(activeTeamIds).map((teamId) => db.getTeamById(teamId)));
    const isAlreadyInTournamentTeam = teams.some(
      (team) => team && (team.captainUserId === userId || team.memberUserIds.includes(userId)),
    );
    if (isAlreadyInTournamentTeam) {
      throw new HttpError(409, 'Вы уже состоите в команде этого турнира');
    }
  }

  const hasPendingJoinRequest = joinRequests.some(
    (request) => request.tournamentId === tournamentId && request.status === 'pending',
  );
  if (hasPendingJoinRequest) {
    throw new HttpError(409, 'У вас уже есть заявка в команду этого турнира');
  }
}

export async function listOutgoingTeamJoinRequestsService(userId: string) {
  const requests = await db.listTeamJoinRequestsByUser(userId);
  return Promise.all(
    requests.map(async (request) => {
      const [team, tournament] = await Promise.all([
        db.getTeamById(request.teamId),
        db.getTournamentById(request.tournamentId),
      ]);
      return {
        ...request,
        team: team ? { id: team.id, name: team.name } : null,
        tournament: tournament ? { id: tournament.id, title: tournament.title } : null,
      };
    }),
  );
}

export async function listMyTeamJoinRequestsService(captainUserId: string) {
  const requests = await db.listTeamJoinRequestsForCaptain(captainUserId);
  return Promise.all(
    requests.map(async (request) => {
      const [team, user, tournament] = await Promise.all([
        db.getTeamById(request.teamId),
        db.findUserById(request.userId),
        db.getTournamentById(request.tournamentId),
      ]);
      return {
        ...request,
        team: team ? { id: team.id, name: team.name } : null,
        user: user ? toPublicUserSnippet(user, true) : null,
        tournament: tournament ? { id: tournament.id, title: tournament.title } : null,
      };
    }),
  );
}

export async function respondTeamJoinRequestService({
  requestId,
  status,
  captainUserId,
}: {
  requestId: string;
  status: 'accepted' | 'declined';
  captainUserId: string;
}) {
  const request = await db.getTeamJoinRequestById(requestId);
  if (!request) throw new HttpError(404, 'Заявка не найдена');
  if (request.status !== 'pending') throw new HttpError(400, 'Заявка уже рассмотрена');

  const team = await db.getTeamById(request.teamId);
  if (!team) throw new HttpError(404, 'Команда не найдена');
  if (team.captainUserId !== captainUserId) throw new HttpError(403, 'Только капитан может рассмотреть заявку');

  const next = await db.updateTeamJoinRequest(requestId, { status });
  if (status === 'accepted') {
    await db.addTeamMember(request.teamId, request.userId);
  }

  const tournament = await db.getTournamentById(request.tournamentId);
  await db.createNotification({
    userId: request.userId,
    title: status === 'accepted' ? 'Заявка в команду одобрена' : 'Заявка в команду отклонена',
    message:
      status === 'accepted'
        ? `Капитан принял вас в команду «${team.name}»${tournament ? ` для турнира «${tournament.title}»` : ''}.`
        : `Капитан отклонил вашу заявку в команду «${team.name}».`,
  });

  return next;
}

