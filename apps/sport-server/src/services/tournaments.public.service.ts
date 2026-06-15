import { db } from '../models/inMemoryDb';
import type { User } from '../models/user';
import { toPublicUserSnippet } from './users.service';
import { getTournamentService } from './tournaments.service';

export async function listTournamentApprovedRegistrationsPublicService(tournamentId: string) {
  await getTournamentService(tournamentId);
  const all = await db.listRegistrationsByTarget({ targetType: 'tournament', targetId: tournamentId });
  const approved = all.filter((r) => r.status === 'approved');

  const userIds = new Set<string>();
  const teamIds = new Set<string>();
  for (const r of approved) {
    userIds.add(r.userId);
    if (r.teamId) teamIds.add(r.teamId);
  }

  const users = await db.findUsersByIds([...userIds]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const teamList = await Promise.all([...teamIds].map((tid) => db.getTeamById(tid)));
  const teamMap = new Map(teamList.filter(Boolean).map((t) => [t!.id, t!]));

  const solo: { registrationId: string; user: ReturnType<typeof toPublicUserSnippet> }[] = [];
  const team: {
    registrationId: string;
    team: { id: string; name: string };
    captain: ReturnType<typeof toPublicUserSnippet>;
    members: ReturnType<typeof toPublicUserSnippet>[];
  }[] = [];

  for (const r of approved) {
    if (r.mode === 'solo') {
      const u = userMap.get(r.userId);
      if (u) solo.push({ registrationId: r.id, user: toPublicUserSnippet(u, true) });
    } else if (r.mode === 'team' && r.teamId) {
      const tm = teamMap.get(r.teamId);
      if (!tm) continue;
      const memberIds = [...new Set([tm.captainUserId, ...tm.memberUserIds])];
      const memberUsers = await db.findUsersByIds(memberIds);
      const mMap = new Map(memberUsers.map((u: User) => [u.id, u]));
      const captain = mMap.get(tm.captainUserId);
      if (!captain) continue;
      const members = memberIds.map((id) => mMap.get(id)).filter(Boolean) as User[];
      team.push({
        registrationId: r.id,
        team: { id: tm.id, name: tm.name },
        captain: toPublicUserSnippet(captain, true),
        members: members.map((m) => toPublicUserSnippet(m, true)),
      });
    }
  }

  return { solo, team };
}
