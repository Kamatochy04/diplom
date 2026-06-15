import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';
import type { Registration } from '../models/registration';

function assertTournamentRegistrationOpen(tournament: { status: string; registrationDeadline: string }) {
  if (tournament.status === 'cancelled' || tournament.status === 'finished') {
    throw new HttpError(400, 'Регистрация на этот турнир закрыта');
  }
  if (tournament.status !== 'registration_open') {
    throw new HttpError(400, 'Регистрация на этот турнир ещё не открыта');
  }
  if (new Date(tournament.registrationDeadline).getTime() < Date.now()) {
    throw new HttpError(400, 'Регистрация на этот турнир закрыта');
  }
}

export async function createRegistrationService(payload: {
  targetType: Registration['targetType'];
  targetId: string;
  userId: string;
  teamId?: string;
  mode: Registration['mode'];
}) {
  if (payload.targetType === 'match') {
    const match = await db.getMatchById(payload.targetId);
    if (!match) throw new HttpError(404, 'Матч не найден');
    if (match.status !== 'registration_open' && match.status !== 'published') {
      throw new HttpError(400, 'Регистрация на этот матч закрыта');
    }
  } else if (payload.targetType === 'tournament') {
    const tournament = await db.getTournamentById(payload.targetId);
    if (!tournament) throw new HttpError(404, 'Турнир не найден');
    assertTournamentRegistrationOpen(tournament);
    if (tournament.isTeamSport && payload.mode !== 'team') {
      throw new HttpError(400, 'В командный турнир можно подать заявку только от команды');
    }
    if (!tournament.isTeamSport && payload.mode !== 'solo') {
      throw new HttpError(400, 'В индивидуальный турнир можно подать только соло-заявку');
    }
    if (payload.mode === 'team') {
      if (!payload.teamId) throw new HttpError(400, 'Выберите команду');
      const team = await db.getTeamById(payload.teamId);
      if (!team) throw new HttpError(404, 'Команда не найдена');
      if (team.captainUserId !== payload.userId) {
        throw new HttpError(403, 'Только капитан может подать команду на турнир');
      }
    }
  }
  try {
    const registration = await db.createRegistration(payload);
    const { title, organizerUserId } = await registrationTargetLabel(registration);
    if (organizerUserId && organizerUserId === payload.userId) {
      return reviewRegistrationService({
        registrationId: registration.id,
        approve: true,
        reviewerUserId: organizerUserId,
      });
    }
    if (organizerUserId && organizerUserId !== payload.userId) {
      const user = await db.findUserById(payload.userId);
      await db.createNotification({
        userId: organizerUserId,
        title: payload.mode === 'team' ? 'Новая команда' : 'Новая заявка',
        message:
          payload.mode === 'team'
            ? `${user?.name ?? 'Капитан'} отправил командную заявку на «${title}».`
            : `${user?.name ?? 'Участник'} отправил заявку на «${title}».`,
      });
    }
    return registration;
  } catch (err) {
    if (err instanceof Error && err.message === 'Registration already exists') {
      throw new HttpError(
        409,
        'У вас уже есть активная или одобренная заявка на этот матч или турнир.',
      );
    }
    throw err;
  }
}

export async function listRegistrationsService() {
  return db.listRegistrations();
}

export async function listMyRegistrationsService(userId: string) {
  const regs = await db.listRegistrationsByUserId(userId);
  return Promise.all(
    regs.map(async (reg) => {
      const target = await registrationTargetLabel(reg);
      const team = reg.teamId ? await db.getTeamById(reg.teamId) : null;
      return {
        ...reg,
        target: { id: reg.targetId, title: target.title },
        team: team ? { id: team.id, name: team.name, imageUrl: team.imageUrl ?? null } : null,
        tournamentId: reg.targetType === 'tournament' ? reg.targetId : undefined,
      };
    }),
  );
}

export async function listPendingRegistrationsForOrganizerService(organizerUserId: string) {
  const all = await db.listRegistrations();
  const pending = all.filter((reg) => reg.status === 'pending');
  const result = [];
  for (const reg of pending) {
    const target = await registrationTargetLabel(reg);
    if (target.organizerUserId !== organizerUserId) continue;
    const [user, team] = await Promise.all([
      db.findUserById(reg.userId),
      reg.teamId ? db.getTeamById(reg.teamId) : Promise.resolve(null),
    ]);
    result.push({
      ...reg,
      target: { title: target.title },
      user: user ? { id: user.id, name: user.name, email: user.email } : null,
      team: team ? { id: team.id, name: team.name, imageUrl: team.imageUrl ?? null } : null,
      teamDescription: team?.description ?? null,
      teamImageUrl: team?.imageUrl ?? null,
    });
  }
  return result;
}

export async function listPendingRegistrationsForTargetService({
  targetType,
  targetId,
  reviewerUserId,
}: {
  targetType: Registration['targetType'];
  targetId: string;
  reviewerUserId: string;
}) {
  const { organizerUserId } = await registrationTargetLabel({
    id: '',
    targetType,
    targetId,
    userId: '',
    mode: 'solo',
    status: 'pending',
    createdAt: '',
    updatedAt: '',
  });
  if (organizerUserId !== reviewerUserId) throw new HttpError(403, 'Недостаточно прав');
  const all = await db.listRegistrationsByTarget({ targetType, targetId });
  return all.filter((r) => r.status === 'pending');
}

async function registrationTargetLabel(reg: Registration): Promise<{ title: string; organizerUserId: string | null }> {
  if (reg.targetType === 'match') {
    const match = await db.getMatchById(reg.targetId);
    return { title: match?.title ?? reg.targetId, organizerUserId: match?.organizerUserId ?? null };
  }
  const tournament = await db.getTournamentById(reg.targetId);
  return { title: tournament?.title ?? reg.targetId, organizerUserId: tournament?.organizerUserId ?? null };
}

export async function cancelMyRegistrationService({ registrationId, userId }: { registrationId: string; userId: string }) {
  const reg = await db.getRegistrationById(registrationId);
  if (!reg) throw new HttpError(404, 'Заявка не найдена');
  if (reg.userId !== userId) throw new HttpError(403, 'Недостаточно прав');
  const { title, organizerUserId } = await registrationTargetLabel(reg);
  const updated = await db.updateRegistration(registrationId, { status: 'cancelled' });
  if (organizerUserId && organizerUserId !== userId) {
    const user = await db.findUserById(userId);
    const who = user?.name ?? 'Участник';
    await db.createNotification({
      userId: organizerUserId,
      title: 'Заявка отменена',
      message: `${who} отменил заявку на «${title}».`,
    });
  }
  return updated;
}

export async function reviewRegistrationService({
  registrationId,
  approve,
  rejectionReason,
  reviewerUserId,
}: {
  registrationId: string;
  approve: boolean;
  rejectionReason?: string;
  reviewerUserId: string;
}) {
  const reg = await db.getRegistrationById(registrationId);
  if (!reg) throw new HttpError(404, 'Заявка не найдена');
  const { title, organizerUserId } = await registrationTargetLabel(reg);
  if (organizerUserId !== reviewerUserId) throw new HttpError(403, 'Недостаточно прав');

  if (approve && reg.targetType === 'tournament' && reg.mode === 'team') {
    const tournament = await db.getTournamentById(reg.targetId);
    if (!tournament) throw new HttpError(404, 'Турнир не найден');
    const allRegs = await db.listRegistrationsByTarget({ targetType: 'tournament', targetId: reg.targetId });
    const approvedTeamCount = allRegs.filter((r) => r.mode === 'team' && r.status === 'approved').length;
    if (approvedTeamCount >= tournament.maxTeams) {
      throw new HttpError(400, 'Достигнут лимит команд');
    }
  }

  const next = await db.updateRegistration(registrationId, {
    status: approve ? 'approved' : 'rejected',
    rejectionReason,
  });

  if (approve && reg.targetType === 'match') {
    const match = await db.getMatchById(reg.targetId);
    if (!match) throw new HttpError(404, 'Матч не найден');
    const nextParticipantUserIds = reg.mode === 'solo' ? Array.from(new Set([...match.participantUserIds, reg.userId])) : match.participantUserIds;
    const nextTeamIds =
      reg.mode === 'team' && reg.teamId
        ? Array.from(new Set([...match.teamIds, reg.teamId]))
        : match.teamIds;
    const occupied = nextParticipantUserIds.length + nextTeamIds.length;
    const nextStatus = occupied >= match.capacity ? 'full' : match.status;
    await db.updateMatch(match.id, {
      participantUserIds: nextParticipantUserIds,
      teamIds: nextTeamIds,
      status: nextStatus,
    });
  }

  if (approve) {
    await db.createNotification({
      userId: reg.userId,
      title: 'Заявка одобрена',
      message: `Ваша заявка на участие в «${title}» одобрена.`,
    });
  } else {
    await db.createNotification({
      userId: reg.userId,
      title: 'Заявка отклонена',
      message: `Ваша заявка на «${title}» отклонена.${rejectionReason ? ` Причина: ${rejectionReason}` : ''}`,
    });
  }

  return next;
}

