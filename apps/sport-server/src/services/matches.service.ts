import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';
import type { Match } from '../models/match';

const ALLOWED_NEXT: Record<Match['status'], Match['status'][]> = {
  draft: ['published', 'cancelled'],
  published: ['registration_open', 'cancelled'],
  registration_open: ['full', 'in_progress', 'cancelled'],
  full: ['in_progress', 'cancelled'],
  in_progress: ['finished', 'cancelled'],
  finished: [],
  cancelled: [],
};

export async function createMatchService(payload: {
  title: string;
  description: string;
  sport: string;
  date: string;
  location: string;
  format: Match['format'];
  capacity: number;
  organizerUserId: string;
}) {
  return db.createMatch(payload);
}

export async function listMatchesService() {
  return db.listMatches();
}

export async function getMatchService(id: string) {
  const match = await db.getMatchById(id);
  if (!match) throw new HttpError(404, 'Match not found');
  return match;
}

export async function updateMatchStatusService({
  id,
  nextStatus,
}: {
  id: string;
  nextStatus: Match['status'];
}) {
  const match = await getMatchService(id);
  if (!ALLOWED_NEXT[match.status].includes(nextStatus)) {
    throw new HttpError(400, `Invalid status transition: ${match.status} -> ${nextStatus}`);
  }
  return db.updateMatch(id, { status: nextStatus });
}

export async function recordMatchResultService({
  matchId,
  actorUserId,
  actorRole,
  homeScore,
  awayScore,
}: {
  matchId: string;
  actorUserId: string;
  actorRole: string;
  homeScore: number;
  awayScore: number;
}) {
  const match = await getMatchService(matchId);
  const isAdmin = actorRole === 'admin';
  const isOrganizer = match.organizerUserId === actorUserId;
  if (!isAdmin && !isOrganizer) throw new HttpError(403, 'Only match organizer or admin can record result');
  if (match.status === 'cancelled') throw new HttpError(400, 'Cannot record result for cancelled match');
  const now = new Date().toISOString();
  return db.updateMatch(matchId, {
    homeScore,
    awayScore,
    resultRecordedAt: now,
    status: 'finished',
  });
}

