import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';
import type { User } from '../models/user';
import { toPublicUserSnippet } from './users.service';

export async function getTeamPublicService(teamId: string) {
  const team = await db.getTeamById(teamId);
  if (!team) throw new HttpError(404, 'Команда не найдена');
  const memberIds = [...new Set([team.captainUserId, ...team.memberUserIds])];
  const users = await db.findUsersByIds(memberIds);
  const map = new Map(users.map((u: User) => [u.id, u]));
  const captain = map.get(team.captainUserId);
  if (!captain) throw new HttpError(500, 'Captain not found');
  const members = memberIds.map((id) => map.get(id)).filter(Boolean) as User[];
  return {
    id: team.id,
    name: team.name,
    description: team.description ?? null,
    imageUrl: team.imageUrl ?? null,
    createdAt: team.createdAt,
    captain: toPublicUserSnippet(captain, true),
    members: members.map((m) => toPublicUserSnippet(m, true)),
  };
}
