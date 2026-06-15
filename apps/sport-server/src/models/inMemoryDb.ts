import { randomUUID } from 'crypto';

import type { User } from './user';
import type { OrganizerVerification } from './organizerVerification';
import type { Team, TeamInvite, TeamJoinRequest } from './team';
import type { Match } from './match';
import type { Tournament } from './tournament';
import type { TournamentMatch } from './tournamentMatch';
import type { Registration } from './registration';
import type { Notification } from './notification';
import { execute, query } from '../db/mysql';
import { hashPassword } from '../utils/password';

const nowIso = () => new Date().toISOString();
const toSqlDate = (iso: string) => iso.slice(0, 19).replace('T', ' ');

function parseJson<T>(value: any, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === 'string') return JSON.parse(value) as T;
  return value as T;
}

function rowToUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    organizerVerified: Boolean(row.organizer_verified),
    createdAt: new Date(row.created_at).toISOString(),
    firstName: row.first_name ?? null,
    lastName: row.last_name ?? null,
    avatarUrl: row.avatar_url ?? null,
    phone: row.phone ?? null,
    telegram: row.telegram ?? null,
    showContactsPublic: Boolean(row.show_contacts_public),
  };
}

function rowToVerification(row: any): OrganizerVerification {
  return {
    id: row.id,
    userId: row.user_id,
    organizationName: row.organization_name,
    note: row.note,
    status: row.status,
    rejectionReason: row.rejection_reason ?? undefined,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function rowToTeam(row: any): Team {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    imageUrl: row.image_url ?? null,
    captainUserId: row.captain_user_id,
    memberUserIds: parseJson<string[]>(row.member_user_ids_json, []),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function rowToInvite(row: any): TeamInvite {
  return {
    id: row.id,
    teamId: row.team_id,
    email: row.email,
    invitedByUserId: row.invited_by_user_id,
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function rowToTeamJoinRequest(row: any): TeamJoinRequest {
  return {
    id: row.id,
    teamId: row.team_id,
    userId: row.user_id,
    tournamentId: row.tournament_id,
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function rowToMatch(row: any): Match {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sport: row.sport,
    date: new Date(row.date).toISOString(),
    location: row.location,
    format: row.format,
    capacity: Number(row.capacity),
    organizerUserId: row.organizer_user_id,
    participantUserIds: parseJson<string[]>(row.participant_user_ids_json, []),
    teamIds: parseJson<string[]>(row.team_ids_json, []),
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    homeScore: row.home_score != null ? Number(row.home_score) : null,
    awayScore: row.away_score != null ? Number(row.away_score) : null,
    resultRecordedAt: row.result_recorded_at ? new Date(row.result_recorded_at).toISOString() : null,
  };
}

function rowToTournament(row: any): Tournament {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sport: row.sport,
    sportSlug: row.sport_slug || row.sport,
    isTeamSport: row.is_team_sport == null ? true : Boolean(row.is_team_sport),
    maxTeams: Number(row.max_teams ?? 0),
    posterUrl: row.poster_url ?? null,
    format: row.format,
    level: row.level,
    location: row.location,
    registrationDeadline: new Date(row.registration_deadline).toISOString(),
    startsAt: new Date(row.starts_at).toISOString(),
    organizerUserId: row.organizer_user_id,
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function rowToTournamentMatch(row: any): TournamentMatch {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    homeTeamId: row.home_team_id ?? null,
    awayTeamId: row.away_team_id ?? null,
    startsAt: new Date(row.starts_at).toISOString(),
    status: row.status,
    homeScore: row.home_score != null ? Number(row.home_score) : null,
    awayScore: row.away_score != null ? Number(row.away_score) : null,
    winnerTeamId: row.winner_team_id ?? null,
    loserTeamId: row.loser_team_id ?? null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function rowToRegistration(row: any): Registration {
  return {
    id: row.id,
    targetType: row.target_type,
    targetId: row.target_id,
    userId: row.user_id,
    teamId: row.team_id ?? undefined,
    mode: row.mode,
    status: row.status,
    rejectionReason: row.rejection_reason ?? undefined,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function rowToNotification(row: any): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    message: row.message,
    read: Boolean(row.is_read),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export const db = {
  seedAdmin: async () => {
    const existing = await db.findUserByEmail('admin@sport.local');
    if (existing) return;
    try {
      await db.createUser({
        name: 'Admin',
        email: 'admin@sport.local',
        passwordHash: hashPassword('admin123'),
        role: 'admin',
      });
    } catch (err) {
      if ((err as { code?: unknown })?.code !== 'ER_DUP_ENTRY') throw err;
    }
  },

  createUser: async ({
    name,
    email,
    role = 'participant',
    passwordHash,
  }: {
    name: string;
    email: string;
    role?: User['role'];
    passwordHash: string;
  }): Promise<User> => {
    const id = randomUUID();
    const createdAt = nowIso();
    await execute(
      `INSERT INTO users (id, name, email, password_hash, role, organizer_verified, created_at, first_name, last_name, avatar_url, phone, telegram, show_contacts_public)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, FALSE)`,
      [id, name, email, passwordHash, role, role === 'admin' || role === 'organizer', toSqlDate(createdAt)],
    );
    const created = await db.findUserById(id);
    if (!created) throw new Error('User create failed');
    return created;
  },

  updateUser: async (id: string, patch: Partial<User>): Promise<User> => {
    const current = await db.findUserById(id);
    if (!current) throw new Error('User not found');
    const next = { ...current, ...patch };
    await execute(
      `UPDATE users SET name = ?, email = ?, password_hash = ?, role = ?, organizer_verified = ?,
       first_name = ?, last_name = ?, avatar_url = ?, phone = ?, telegram = ?, show_contacts_public = ?
       WHERE id = ?`,
      [
        next.name,
        next.email,
        next.passwordHash,
        next.role,
        next.organizerVerified,
        next.firstName ?? null,
        next.lastName ?? null,
        next.avatarUrl ?? null,
        next.phone ?? null,
        next.telegram ?? null,
        next.showContactsPublic ?? false,
        id,
      ],
    );
    return next;
  },

  findUserByEmail: async (email: string): Promise<User | null> => {
    const rows = (await query<any[]>(`SELECT * FROM users WHERE email = ? LIMIT 1`, [email])) ?? [];
    return rows[0] ? rowToUser(rows[0]) : null;
  },

  findUserById: async (id: string): Promise<User | null> => {
    const rows = (await query<any[]>(`SELECT * FROM users WHERE id = ? LIMIT 1`, [id])) ?? [];
    return rows[0] ? rowToUser(rows[0]) : null;
  },

  findUsersByIds: async (ids: string[]): Promise<User[]> => {
    const uniq = [...new Set(ids)].filter(Boolean);
    if (uniq.length === 0) return [];
    const placeholders = uniq.map(() => '?').join(',');
    const rows = (await query<any[]>(`SELECT * FROM users WHERE id IN (${placeholders})`, uniq)) ?? [];
    return rows.map(rowToUser);
  },

  createTokenForUser: async (userId: string) => {
    const accessToken = randomUUID();
    const refreshToken = randomUUID();
    const createdAt = toSqlDate(nowIso());
    await execute(`INSERT INTO access_tokens (token, user_id, created_at) VALUES (?, ?, ?)`, [accessToken, userId, createdAt]);
    await execute(`INSERT INTO refresh_tokens (token, user_id, created_at) VALUES (?, ?, ?)`, [refreshToken, userId, createdAt]);
    return { accessToken, refreshToken };
  },

  getUserIdByToken: async (token: string): Promise<string | null> => {
    const rows = (await query<any[]>(`SELECT user_id FROM access_tokens WHERE token = ? LIMIT 1`, [token])) ?? [];
    return rows[0]?.user_id ?? null;
  },

  getUserIdByRefreshToken: async (token: string): Promise<string | null> => {
    const rows = (await query<any[]>(`SELECT user_id FROM refresh_tokens WHERE token = ? LIMIT 1`, [token])) ?? [];
    return rows[0]?.user_id ?? null;
  },

  revokeRefreshToken: async (token: string) => {
    await execute(`DELETE FROM refresh_tokens WHERE token = ?`, [token]);
  },

  listUserParticipationHistory: async (
    userId: string,
    limit: number,
    offset: number,
  ): Promise<
    Array<{
      kind: 'tournament' | 'match';
      entity_id: string;
      title: string;
      reg_mode: string | null;
      sort_date: string;
      location: string | null;
    }>
  > => {
    const sql = `
      SELECT kind, entity_id, title, reg_mode, sort_date, location FROM (
        SELECT 'tournament' AS kind, t.id AS entity_id, t.title AS title, r.mode AS reg_mode,
               t.starts_at AS sort_date, t.location AS location
        FROM registrations r
        INNER JOIN tournaments t ON r.target_id = t.id AND r.target_type = 'tournament'
        WHERE r.user_id = ? AND r.status = 'approved'
        UNION ALL
        SELECT 'match' AS kind, m.id AS entity_id, m.title AS title, r.mode AS reg_mode,
               m.date AS sort_date, m.location AS location
        FROM registrations r
        INNER JOIN matches m ON r.target_id = m.id AND r.target_type = 'match'
        WHERE r.user_id = ? AND r.status = 'approved'
      ) AS participation
      ORDER BY sort_date DESC
      LIMIT ? OFFSET ?
    `;
    const rows = (await query<any[]>(sql, [userId, userId, limit, offset])) ?? [];
    return rows.map((row) => ({
      kind: row.kind,
      entity_id: row.entity_id,
      title: row.title,
      reg_mode: row.reg_mode ?? null,
      sort_date:
        row.sort_date instanceof Date ? row.sort_date.toISOString() : new Date(row.sort_date).toISOString(),
      location: row.location ?? null,
    }));
  },

  countUserParticipationHistory: async (userId: string): Promise<number> => {
    const sql = `
      SELECT COUNT(*) AS cnt FROM (
        SELECT 1 AS x
        FROM registrations r
        INNER JOIN tournaments t ON r.target_id = t.id AND r.target_type = 'tournament'
        WHERE r.user_id = ? AND r.status = 'approved'
        UNION ALL
        SELECT 1
        FROM registrations r
        INNER JOIN matches m ON r.target_id = m.id AND r.target_type = 'match'
        WHERE r.user_id = ? AND r.status = 'approved'
      ) AS c
    `;
    const rows = (await query<{ cnt: number }[]>(sql, [userId, userId])) ?? [];
    return Number(rows[0]?.cnt ?? 0);
  },

  createOrganizerVerification: async ({
    userId,
    organizationName,
    note,
  }: {
    userId: string;
    organizationName: string;
    note: string;
  }): Promise<OrganizerVerification> => {
    const createdAt = nowIso();
    const updatedAt = createdAt;
    const verification: OrganizerVerification = {
      id: randomUUID(),
      userId,
      organizationName,
      note,
      status: 'submitted',
      createdAt,
      updatedAt,
    };
    await execute(
      `INSERT INTO organizer_verifications (id, user_id, organization_name, note, status, rejection_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        verification.id,
        verification.userId,
        verification.organizationName,
        verification.note,
        verification.status,
        null,
        toSqlDate(verification.createdAt),
        toSqlDate(verification.updatedAt),
      ],
    );
    return verification;
  },

  listOrganizerVerifications: async () => {
    const rows = (await query<any[]>(`SELECT * FROM organizer_verifications`)) ?? [];
    return rows.map(rowToVerification);
  },

  getOrganizerVerificationByUserId: async (userId: string) => {
    const rows =
      (await query<any[]>(
        `SELECT * FROM organizer_verifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
        [userId],
      )) ?? [];
    return rows[0] ? rowToVerification(rows[0]) : null;
  },

  updateOrganizerVerificationStatus: async ({
    verificationId,
    status,
    rejectionReason,
  }: {
    verificationId: string;
    status: OrganizerVerification['status'];
    rejectionReason?: string;
  }) => {
    const rows = (await query<any[]>(`SELECT * FROM organizer_verifications WHERE id = ? LIMIT 1`, [verificationId])) ?? [];
    const current = rows[0] ? rowToVerification(rows[0]) : null;
    if (!current) throw new Error('Verification not found');
    const next: OrganizerVerification = { ...current, status, rejectionReason, updatedAt: nowIso() };
    await execute(
      `UPDATE organizer_verifications SET status = ?, rejection_reason = ?, updated_at = ? WHERE id = ?`,
      [next.status, next.rejectionReason ?? null, toSqlDate(next.updatedAt), verificationId],
    );
    return next;
  },

  deleteOrganizerVerificationById: async (verificationId: string): Promise<void> => {
    await execute(`DELETE FROM organizer_verifications WHERE id = ?`, [verificationId]);
  },

  createTeam: async ({
    name,
    captainUserId,
    description,
    imageUrl,
  }: {
    name: string;
    captainUserId: string;
    description?: string | null;
    imageUrl?: string | null;
  }): Promise<Team> => {
    const team: Team = {
      id: randomUUID(),
      name,
      description: description ?? null,
      imageUrl: imageUrl ?? null,
      captainUserId,
      memberUserIds: [captainUserId],
      createdAt: nowIso(),
    };
    await execute(
      `INSERT INTO teams (id, name, description, image_url, captain_user_id, member_user_ids_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        team.id,
        team.name,
        team.description ?? null,
        team.imageUrl ?? null,
        team.captainUserId,
        JSON.stringify(team.memberUserIds),
        toSqlDate(team.createdAt),
      ],
    );
    return team;
  },

  getTeamById: async (teamId: string) => {
    const rows = (await query<any[]>(`SELECT * FROM teams WHERE id = ? LIMIT 1`, [teamId])) ?? [];
    return rows[0] ? rowToTeam(rows[0]) : null;
  },

  listTeams: async () => {
    const rows = (await query<any[]>(`SELECT * FROM teams`)) ?? [];
    return rows.map(rowToTeam);
  },

  listTeamsByUserId: async (userId: string) => {
    const teams = await db.listTeams();
    return teams.filter((t) => t.memberUserIds.includes(userId));
  },

  createTeamInvite: async ({
    teamId,
    email,
    invitedByUserId,
  }: {
    teamId: string;
    email: string;
    invitedByUserId: string;
  }): Promise<TeamInvite> => {
    const invite: TeamInvite = {
      id: randomUUID(),
      teamId,
      email,
      invitedByUserId,
      status: 'pending',
      createdAt: nowIso(),
    };
    await execute(
      `INSERT INTO team_invites (id, team_id, email, invited_by_user_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [invite.id, invite.teamId, invite.email, invite.invitedByUserId, invite.status, toSqlDate(invite.createdAt)],
    );
    return invite;
  },

  listTeamInvitesByEmail: async (email: string) => {
    const rows = (await query<any[]>(`SELECT * FROM team_invites WHERE email = ?`, [email])) ?? [];
    return rows.map(rowToInvite);
  },

  respondTeamInvite: async ({
    inviteId,
    status,
    userId,
  }: {
    inviteId: string;
    status: 'accepted' | 'declined';
    userId: string;
  }) => {
    const rows = (await query<any[]>(`SELECT * FROM team_invites WHERE id = ? LIMIT 1`, [inviteId])) ?? [];
    const invite = rows[0] ? rowToInvite(rows[0]) : null;
    if (!invite) throw new Error('Invite not found');
    await execute(`UPDATE team_invites SET status = ? WHERE id = ?`, [status, inviteId]);
    if (status === 'accepted') {
      const team = await db.getTeamById(invite.teamId);
      if (!team) throw new Error('Team not found');
      if (!team.memberUserIds.includes(userId)) {
        team.memberUserIds.push(userId);
        await execute(`UPDATE teams SET member_user_ids_json = ? WHERE id = ?`, [
          JSON.stringify(team.memberUserIds),
          team.id,
        ]);
      }
    }
    return { ...invite, status };
  },

  createTeamJoinRequest: async ({
    teamId,
    userId,
    tournamentId,
  }: {
    teamId: string;
    userId: string;
    tournamentId: string;
  }): Promise<TeamJoinRequest> => {
    const existing =
      (await query<any[]>(
        `SELECT * FROM team_join_requests WHERE team_id = ? AND user_id = ? AND tournament_id = ? AND status = 'pending' LIMIT 1`,
        [teamId, userId, tournamentId],
      )) ?? [];
    if (existing[0]) throw new Error('Team join request already exists');

    const now = nowIso();
    const request: TeamJoinRequest = {
      id: randomUUID(),
      teamId,
      userId,
      tournamentId,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await execute(
      `INSERT INTO team_join_requests (id, team_id, user_id, tournament_id, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        request.id,
        request.teamId,
        request.userId,
        request.tournamentId,
        request.status,
        toSqlDate(request.createdAt),
        toSqlDate(request.updatedAt),
      ],
    );
    return request;
  },

  listTeamJoinRequestsForCaptain: async (captainUserId: string): Promise<TeamJoinRequest[]> => {
    const rows =
      (await query<any[]>(
        `SELECT r.* FROM team_join_requests r
         INNER JOIN teams t ON t.id = r.team_id
         WHERE t.captain_user_id = ?
         ORDER BY r.created_at DESC`,
        [captainUserId],
      )) ?? [];
    return rows.map(rowToTeamJoinRequest);
  },

  listTeamJoinRequestsByUser: async (userId: string): Promise<TeamJoinRequest[]> => {
    const rows =
      (await query<any[]>(
        `SELECT * FROM team_join_requests
         WHERE user_id = ?
         ORDER BY created_at DESC`,
        [userId],
      )) ?? [];
    return rows.map(rowToTeamJoinRequest);
  },

  getTeamJoinRequestById: async (id: string): Promise<TeamJoinRequest | null> => {
    const rows = (await query<any[]>(`SELECT * FROM team_join_requests WHERE id = ? LIMIT 1`, [id])) ?? [];
    return rows[0] ? rowToTeamJoinRequest(rows[0]) : null;
  },

  updateTeamJoinRequest: async (
    id: string,
    patch: Partial<Pick<TeamJoinRequest, 'status'>>,
  ): Promise<TeamJoinRequest> => {
    const current = await db.getTeamJoinRequestById(id);
    if (!current) throw new Error('Team join request not found');
    const next: TeamJoinRequest = { ...current, ...patch, updatedAt: nowIso() };
    await execute(`UPDATE team_join_requests SET status = ?, updated_at = ? WHERE id = ?`, [
      next.status,
      toSqlDate(next.updatedAt),
      id,
    ]);
    return next;
  },

  addTeamMember: async (teamId: string, userId: string): Promise<Team> => {
    const team = await db.getTeamById(teamId);
    if (!team) throw new Error('Team not found');
    if (!team.memberUserIds.includes(userId)) {
      team.memberUserIds.push(userId);
      await execute(`UPDATE teams SET member_user_ids_json = ? WHERE id = ?`, [
        JSON.stringify(team.memberUserIds),
        team.id,
      ]);
    }
    return team;
  },

  createMatch: async ({
    title,
    description,
    sport,
    date,
    location,
    format,
    capacity,
    organizerUserId,
  }: {
    title: string;
    description: string;
    sport: string;
    date: string;
    location: string;
    format: Match['format'];
    capacity: number;
    organizerUserId: string;
  }): Promise<Match> => {
    const now = nowIso();
    const match: Match = {
      id: randomUUID(),
      title,
      description,
      sport,
      date,
      location,
      format,
      capacity,
      organizerUserId,
      participantUserIds: [],
      teamIds: [],
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    await execute(
      `INSERT INTO matches (id, title, description, sport, date, location, format, capacity, organizer_user_id, participant_user_ids_json, team_ids_json, status, created_at, updated_at, home_score, away_score, result_recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL)`,
      [
        match.id,
        match.title,
        match.description,
        match.sport,
        toSqlDate(match.date),
        match.location,
        match.format,
        match.capacity,
        match.organizerUserId,
        JSON.stringify(match.participantUserIds),
        JSON.stringify(match.teamIds),
        match.status,
        toSqlDate(match.createdAt),
        toSqlDate(match.updatedAt),
      ],
    );
    return match;
  },

  listMatches: async () => {
    const rows = (await query<any[]>(`SELECT * FROM matches`)) ?? [];
    return rows.map(rowToMatch);
  },

  getMatchById: async (id: string) => {
    const rows = (await query<any[]>(`SELECT * FROM matches WHERE id = ? LIMIT 1`, [id])) ?? [];
    return rows[0] ? rowToMatch(rows[0]) : null;
  },

  updateMatch: async (id: string, patch: Partial<Match>) => {
    const current = await db.getMatchById(id);
    if (!current) throw new Error('Match not found');
    const next = { ...current, ...patch, updatedAt: nowIso() };
    await execute(
      `UPDATE matches
       SET title=?, description=?, sport=?, date=?, location=?, format=?, capacity=?, organizer_user_id=?, participant_user_ids_json=?, team_ids_json=?, status=?, updated_at=?,
           home_score=?, away_score=?, result_recorded_at=?
       WHERE id=?`,
      [
        next.title,
        next.description,
        next.sport,
        toSqlDate(next.date),
        next.location,
        next.format,
        next.capacity,
        next.organizerUserId,
        JSON.stringify(next.participantUserIds),
        JSON.stringify(next.teamIds),
        next.status,
        toSqlDate(next.updatedAt),
        next.homeScore ?? null,
        next.awayScore ?? null,
        next.resultRecordedAt ? toSqlDate(next.resultRecordedAt) : null,
        id,
      ],
    );
    return next;
  },

  createTournament: async ({
    title,
    description,
    sport,
    sportSlug,
    isTeamSport,
    maxTeams,
    posterUrl,
    format,
    level,
    location,
    registrationDeadline,
    startsAt,
    organizerUserId,
  }: Omit<Tournament, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<Tournament> => {
    const now = nowIso();
    const t: Tournament = {
      id: randomUUID(),
      title,
      description,
      sport,
      sportSlug,
      isTeamSport,
      maxTeams,
      posterUrl: posterUrl ?? null,
      format,
      level,
      location,
      registrationDeadline,
      startsAt,
      organizerUserId,
      status: 'registration_open',
      createdAt: now,
      updatedAt: now,
    };
    await execute(
      `INSERT INTO tournaments (id, title, description, sport, sport_slug, is_team_sport, max_teams, poster_url, format, level, location, registration_deadline, starts_at, organizer_user_id, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        t.id,
        t.title,
        t.description,
        t.sport,
        t.sportSlug,
        t.isTeamSport,
        t.maxTeams,
        t.posterUrl ?? null,
        t.format,
        t.level,
        t.location,
        toSqlDate(t.registrationDeadline),
        toSqlDate(t.startsAt),
        t.organizerUserId,
        t.status,
        toSqlDate(t.createdAt),
        toSqlDate(t.updatedAt),
      ],
    );
    return t;
  },

  listTournaments: async () => {
    const rows = (await query<any[]>(`SELECT * FROM tournaments`)) ?? [];
    return rows.map(rowToTournament);
  },

  getTournamentById: async (id: string) => {
    const rows = (await query<any[]>(`SELECT * FROM tournaments WHERE id = ? LIMIT 1`, [id])) ?? [];
    return rows[0] ? rowToTournament(rows[0]) : null;
  },

  updateTournament: async (id: string, patch: Partial<Tournament>) => {
    const current = await db.getTournamentById(id);
    if (!current) throw new Error('Tournament not found');
    const next = { ...current, ...patch, updatedAt: nowIso() };
    await execute(
      `UPDATE tournaments
       SET title=?, description=?, sport=?, sport_slug=?, is_team_sport=?, max_teams=?, poster_url=?, format=?, level=?, location=?, registration_deadline=?, starts_at=?, organizer_user_id=?, status=?, updated_at=?
       WHERE id=?`,
      [
        next.title,
        next.description,
        next.sport,
        next.sportSlug,
        next.isTeamSport,
        next.maxTeams,
        next.posterUrl ?? null,
        next.format,
        next.level,
        next.location,
        toSqlDate(next.registrationDeadline),
        toSqlDate(next.startsAt),
        next.organizerUserId,
        next.status,
        toSqlDate(next.updatedAt),
        id,
      ],
    );
    return next;
  },

  deleteTournament: async (id: string) => {
    await execute(`DELETE FROM team_join_requests WHERE tournament_id = ?`, [id]);
    await execute(`DELETE FROM tournament_matches WHERE tournament_id = ?`, [id]);
    await execute(`DELETE FROM registrations WHERE target_type = 'tournament' AND target_id = ?`, [id]);
    await execute(`DELETE FROM tournaments WHERE id = ?`, [id]);
  },

  createTournamentMatch: async ({
    tournamentId,
    homeTeamId,
    awayTeamId,
    startsAt,
  }: {
    tournamentId: string;
    homeTeamId: string;
    awayTeamId: string;
    startsAt: string;
  }): Promise<TournamentMatch> => {
    const now = nowIso();
    const match: TournamentMatch = {
      id: randomUUID(),
      tournamentId,
      homeTeamId: homeTeamId ?? null,
      awayTeamId: awayTeamId ?? null,
      startsAt,
      status: 'scheduled',
      homeScore: null,
      awayScore: null,
      winnerTeamId: null,
      loserTeamId: null,
      createdAt: now,
      updatedAt: now,
    };
    await execute(
      `INSERT INTO tournament_matches (id, tournament_id, home_team_id, away_team_id, home_user_id, away_user_id, starts_at, status, home_score, away_score, winner_team_id, loser_team_id, winner_user_id, loser_user_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, NULL, ?, ?)`,
      [
        match.id,
        match.tournamentId,
        match.homeTeamId,
        match.awayTeamId,
        null,
        null,
        toSqlDate(match.startsAt),
        match.status,
        toSqlDate(match.createdAt),
        toSqlDate(match.updatedAt),
      ],
    );
    return match;
  },

  listTournamentMatches: async (tournamentId: string): Promise<TournamentMatch[]> => {
    const rows = (await query<any[]>(
      `SELECT * FROM tournament_matches WHERE tournament_id = ? ORDER BY starts_at ASC, created_at ASC`,
      [tournamentId],
    )) ?? [];
    return rows.map(rowToTournamentMatch);
  },

  getTournamentMatchById: async (id: string): Promise<TournamentMatch | null> => {
    const rows = (await query<any[]>(`SELECT * FROM tournament_matches WHERE id = ? LIMIT 1`, [id])) ?? [];
    return rows[0] ? rowToTournamentMatch(rows[0]) : null;
  },

  updateTournamentMatch: async (id: string, patch: Partial<TournamentMatch>): Promise<TournamentMatch> => {
    const current = await db.getTournamentMatchById(id);
    if (!current) throw new Error('Tournament match not found');
    const next = { ...current, ...patch, updatedAt: nowIso() };
    await execute(
      `UPDATE tournament_matches
       SET tournament_id=?, home_team_id=?, away_team_id=?, home_user_id=?, away_user_id=?, starts_at=?, status=?, home_score=?, away_score=?, winner_team_id=?, loser_team_id=?, winner_user_id=?, loser_user_id=?, updated_at=?
       WHERE id=?`,
      [
        next.tournamentId,
        next.homeTeamId,
        next.awayTeamId,
        null,
        null,
        toSqlDate(next.startsAt),
        next.status,
        next.homeScore,
        next.awayScore,
        next.winnerTeamId,
        next.loserTeamId,
        null,
        null,
        toSqlDate(next.updatedAt),
        id,
      ],
    );
    return next;
  },

  createRegistration: async ({
    targetType,
    targetId,
    userId,
    teamId,
    mode,
  }: Omit<Registration, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<Registration> => {
    const dupRows =
      (await query<any[]>(
        `SELECT * FROM registrations WHERE target_type = ? AND target_id = ? AND user_id = ? AND status IN ('pending', 'approved') LIMIT 1`,
        [targetType, targetId, userId],
      )) ?? [];
    if (dupRows[0]) throw new Error('Registration already exists');
    const r: Registration = {
      id: randomUUID(),
      targetType,
      targetId,
      userId,
      teamId,
      mode,
      status: 'pending',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await execute(
      `INSERT INTO registrations (id, target_type, target_id, user_id, team_id, mode, status, rejection_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r.id,
        r.targetType,
        r.targetId,
        r.userId,
        r.teamId ?? null,
        r.mode,
        r.status,
        null,
        toSqlDate(r.createdAt),
        toSqlDate(r.updatedAt),
      ],
    );
    return r;
  },

  listRegistrations: async () => {
    const rows = (await query<any[]>(`SELECT * FROM registrations`)) ?? [];
    return rows.map(rowToRegistration);
  },

  listRegistrationsByTarget: async ({
    targetType,
    targetId,
  }: {
    targetType: Registration['targetType'];
    targetId: string;
  }) => {
    const rows =
      (await query<any[]>(`SELECT * FROM registrations WHERE target_type = ? AND target_id = ?`, [targetType, targetId])) ?? [];
    return rows.map(rowToRegistration);
  },

  listRegistrationsByUserId: async (userId: string) => {
    const rows = (await query<any[]>(`SELECT * FROM registrations WHERE user_id = ?`, [userId])) ?? [];
    return rows.map(rowToRegistration);
  },

  getRegistrationById: async (id: string) => {
    const rows = (await query<any[]>(`SELECT * FROM registrations WHERE id = ? LIMIT 1`, [id])) ?? [];
    return rows[0] ? rowToRegistration(rows[0]) : null;
  },

  updateRegistration: async (id: string, patch: Partial<Registration>) => {
    const current = await db.getRegistrationById(id);
    if (!current) throw new Error('Registration not found');
    const next = { ...current, ...patch, updatedAt: nowIso() };
    await execute(
      `UPDATE registrations
       SET target_type=?, target_id=?, user_id=?, team_id=?, mode=?, status=?, rejection_reason=?, updated_at=?
       WHERE id=?`,
      [
        next.targetType,
        next.targetId,
        next.userId,
        next.teamId ?? null,
        next.mode,
        next.status,
        next.rejectionReason ?? null,
        toSqlDate(next.updatedAt),
        id,
      ],
    );
    return next;
  },

  createNotification: async ({ userId, title, message }: { userId: string; title: string; message: string }) => {
    const n: Notification = { id: randomUUID(), userId, title, message, read: false, createdAt: nowIso() };
    await execute(
      `INSERT INTO notifications (id, user_id, title, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [n.id, n.userId, n.title, n.message, n.read, toSqlDate(n.createdAt)],
    );
    return n;
  },

  listNotificationsByUser: async (userId: string) => {
    const rows = (await query<any[]>(`SELECT * FROM notifications WHERE user_id = ?`, [userId])) ?? [];
    return rows.map(rowToNotification);
  },

  markNotificationRead: async (id: string) => {
    await execute(`UPDATE notifications SET is_read = TRUE WHERE id = ?`, [id]);
    const rows = (await query<any[]>(`SELECT * FROM notifications WHERE id = ? LIMIT 1`, [id])) ?? [];
    if (!rows[0]) throw new Error('Notification not found');
    return rowToNotification(rows[0]);
  },
};

