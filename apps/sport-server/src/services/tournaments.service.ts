import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';
import type { Tournament } from '../models/tournament';
import { getSportTypeBySlugService } from './strapiSports.service';

const ALLOWED_NEXT: Record<Tournament['status'], Tournament['status'][]> = {
  draft: ['published', 'cancelled'],
  published: ['registration_open', 'cancelled'],
  registration_open: ['seeded', 'cancelled'],
  seeded: ['running', 'cancelled'],
  running: ['finished', 'cancelled'],
  finished: [],
  cancelled: [],
};

export async function createTournamentService(
  payload: Omit<Tournament, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'sport' | 'isTeamSport'>,
) {
  const sport = await getSportTypeBySlugService(payload.sportSlug);
  if (!sport) throw new HttpError(400, 'Выбранный вид спорта не найден в Strapi');
  if (!sport.isTeamSport) {
    throw new HttpError(400, 'Турниры доступны только для командных видов спорта');
  }
  if (!Number.isInteger(payload.maxTeams) || payload.maxTeams < 2) {
    throw new HttpError(400, 'Количество команд должно быть не меньше 2');
  }
  return db.createTournament({
    ...payload,
    sport: sport.name,
    isTeamSport: true,
  });
}

export async function listTournamentsService() {
  return db.listTournaments();
}

export async function getTournamentService(id: string) {
  const t = await db.getTournamentById(id);
  if (!t) throw new HttpError(404, 'Tournament not found');
  return t;
}

export async function transitionTournamentStatusService({
  id,
  nextStatus,
  organizerUserId,
}: {
  id: string;
  nextStatus: Tournament['status'];
  organizerUserId?: string;
}) {
  const t = await getTournamentService(id);
  if (organizerUserId && t.organizerUserId !== organizerUserId) {
    throw new HttpError(403, 'Недостаточно прав');
  }
  if (!ALLOWED_NEXT[t.status].includes(nextStatus)) {
    throw new HttpError(400, `Invalid status transition: ${t.status} -> ${nextStatus}`);
  }
  return db.updateTournament(id, { status: nextStatus });
}

export async function openTournamentRegistrationService(id: string, organizerUserId: string) {
  const t = await getTournamentService(id);
  if (t.organizerUserId !== organizerUserId) throw new HttpError(403, 'Недостаточно прав');
  if (t.status === 'registration_open') return t;
  if (t.status === 'published') {
    return transitionTournamentStatusService({ id, nextStatus: 'registration_open', organizerUserId });
  }
  if (t.status === 'draft') {
    await transitionTournamentStatusService({ id, nextStatus: 'published', organizerUserId });
    return transitionTournamentStatusService({ id, nextStatus: 'registration_open', organizerUserId });
  }
  throw new HttpError(400, 'Регистрацию можно открыть только для нового или опубликованного турнира');
}

export async function deleteTournamentService(id: string, organizerUserId: string) {
  const t = await getTournamentService(id);
  if (t.organizerUserId !== organizerUserId) throw new HttpError(403, 'Недостаточно прав');
  if (t.status === 'running' || t.status === 'finished') {
    throw new HttpError(400, 'Нельзя удалить турнир, который уже начался или завершён');
  }
  await db.deleteTournament(id);
}

