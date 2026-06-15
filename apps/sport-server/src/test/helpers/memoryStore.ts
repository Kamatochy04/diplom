import { randomUUID } from 'crypto';

import type { Match } from '../../models/match';
import type { Notification } from '../../models/notification';
import type { OrganizerVerification } from '../../models/organizerVerification';
import type { Registration } from '../../models/registration';
import type { Team, TeamInvite, TeamJoinRequest } from '../../models/team';
import type { Tournament } from '../../models/tournament';
import type { TournamentMatch } from '../../models/tournamentMatch';
import type { User } from '../../models/user';

function nowIso() {
  return new Date().toISOString();
}

export class MemoryStore {
  users = new Map<string, User>();
  usersByEmail = new Map<string, string>();
  accessTokens = new Map<string, string>();
  refreshTokens = new Map<string, string>();
  teams = new Map<string, Team>();
  teamInvites = new Map<string, TeamInvite>();
  teamJoinRequests = new Map<string, TeamJoinRequest>();
  matches = new Map<string, Match>();
  tournaments = new Map<string, Tournament>();
  tournamentMatches = new Map<string, TournamentMatch>();
  registrations = new Map<string, Registration>();
  notifications = new Map<string, Notification>();
  organizerVerifications = new Map<string, OrganizerVerification>();

  reset() {
    this.users.clear();
    this.usersByEmail.clear();
    this.accessTokens.clear();
    this.refreshTokens.clear();
    this.teams.clear();
    this.teamInvites.clear();
    this.teamJoinRequests.clear();
    this.matches.clear();
    this.tournaments.clear();
    this.tournamentMatches.clear();
    this.registrations.clear();
    this.notifications.clear();
    this.organizerVerifications.clear();
  }

  seedUser(overrides: Partial<User> & Pick<User, 'name' | 'email' | 'passwordHash'>): User {
    const id = overrides.id ?? randomUUID();
    const user: User = {
      id,
      name: overrides.name,
      email: overrides.email,
      passwordHash: overrides.passwordHash,
      role: overrides.role ?? 'participant',
      organizerVerified: overrides.organizerVerified ?? false,
      createdAt: overrides.createdAt ?? nowIso(),
      firstName: overrides.firstName ?? null,
      lastName: overrides.lastName ?? null,
      avatarUrl: overrides.avatarUrl ?? null,
      phone: overrides.phone ?? null,
      telegram: overrides.telegram ?? null,
      showContactsPublic: overrides.showContactsPublic ?? false,
    };
    this.users.set(id, user);
    this.usersByEmail.set(user.email.toLowerCase(), id);
    return user;
  }

  seedTournament(overrides: Partial<Tournament> & Pick<Tournament, 'title' | 'organizerUserId'>): Tournament {
    const now = nowIso();
    const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const t: Tournament = {
      id: overrides.id ?? randomUUID(),
      title: overrides.title,
      description: overrides.description ?? 'Test tournament',
      sport: overrides.sport ?? 'Футбол',
      sportSlug: overrides.sportSlug ?? 'football',
      isTeamSport: overrides.isTeamSport ?? true,
      maxTeams: overrides.maxTeams ?? 8,
      posterUrl: overrides.posterUrl ?? null,
      format: overrides.format ?? 'round_robin',
      level: overrides.level ?? 'amateur',
      location: overrides.location ?? 'Grodno',
      registrationDeadline: overrides.registrationDeadline ?? future,
      startsAt: overrides.startsAt ?? future,
      organizerUserId: overrides.organizerUserId,
      status: overrides.status ?? 'registration_open',
      createdAt: overrides.createdAt ?? now,
      updatedAt: overrides.updatedAt ?? now,
    };
    this.tournaments.set(t.id, t);
    return t;
  }

  seedTeam(overrides: Partial<Team> & Pick<Team, 'name' | 'captainUserId'>): Team {
    const team: Team = {
      id: overrides.id ?? randomUUID(),
      name: overrides.name,
      description: overrides.description ?? null,
      imageUrl: overrides.imageUrl ?? null,
      captainUserId: overrides.captainUserId,
      memberUserIds: overrides.memberUserIds ?? [overrides.captainUserId],
      createdAt: overrides.createdAt ?? nowIso(),
    };
    this.teams.set(team.id, team);
    return team;
  }

  seedMatch(overrides: Partial<Match> & Pick<Match, 'title' | 'organizerUserId'>): Match {
    const now = nowIso();
    const m: Match = {
      id: overrides.id ?? randomUUID(),
      title: overrides.title,
      description: overrides.description ?? 'Test match',
      sport: overrides.sport ?? 'Футбол',
      date: overrides.date ?? new Date(Date.now() + 3 * 86_400_000).toISOString(),
      location: overrides.location ?? 'Grodno',
      format: overrides.format ?? 'solo',
      capacity: overrides.capacity ?? 10,
      organizerUserId: overrides.organizerUserId,
      participantUserIds: overrides.participantUserIds ?? [],
      teamIds: overrides.teamIds ?? [],
      status: overrides.status ?? 'registration_open',
      createdAt: overrides.createdAt ?? now,
      updatedAt: overrides.updatedAt ?? now,
      homeScore: overrides.homeScore ?? null,
      awayScore: overrides.awayScore ?? null,
      resultRecordedAt: overrides.resultRecordedAt ?? null,
    };
    this.matches.set(m.id, m);
    return m;
  }

  async createTokenForUser(userId: string) {
    const accessToken = randomUUID();
    const refreshToken = randomUUID();
    this.accessTokens.set(accessToken, userId);
    this.refreshTokens.set(refreshToken, userId);
    return { accessToken, refreshToken };
  }

  readonly db = {
    seedAdmin: async () => {},

    createUser: async ({
      name,
      email,
      passwordHash,
      role = 'participant' as User['role'],
    }: {
      name: string;
      email: string;
      passwordHash: string;
      role?: User['role'];
    }): Promise<User> => {
      if (this.usersByEmail.has(email.toLowerCase())) {
        const err = new Error("Duplicate entry 'users.email'");
        Object.assign(err, { code: 'ER_DUP_ENTRY', errno: 1062, sqlMessage: "Duplicate entry for key 'users.email'" });
        throw err;
      }
      return this.seedUser({
        name,
        email,
        passwordHash,
        role,
        organizerVerified: role === 'admin' || role === 'organizer',
      });
    },

    updateUser: async (id: string, patch: Partial<User>): Promise<User> => {
      const current = this.users.get(id);
      if (!current) throw new Error('User not found');
      const next = { ...current, ...patch };
      this.users.set(id, next);
      return next;
    },

    findUserByEmail: async (email: string): Promise<User | null> => {
      const id = this.usersByEmail.get(email.toLowerCase());
      return id ? (this.users.get(id) ?? null) : null;
    },

    findUserById: async (id: string): Promise<User | null> => this.users.get(id) ?? null,

    findUsersByIds: async (ids: string[]): Promise<User[]> => {
      const uniq = [...new Set(ids)].filter(Boolean);
      return uniq.map((id) => this.users.get(id)).filter((u): u is User => Boolean(u));
    },

    createTokenForUser: (userId: string) => this.createTokenForUser(userId),

    getUserIdByToken: async (token: string): Promise<string | null> => this.accessTokens.get(token) ?? null,

    getUserIdByRefreshToken: async (token: string): Promise<string | null> => this.refreshTokens.get(token) ?? null,

    revokeRefreshToken: async (token: string) => {
      this.refreshTokens.delete(token);
    },

    listUserParticipationHistory: async (userId: string, limit: number, offset: number) => {
      const items: Array<{
        kind: 'tournament' | 'match';
        entity_id: string;
        title: string;
        reg_mode: string | null;
        sort_date: string;
        location: string | null;
      }> = [];
      for (const r of this.registrations.values()) {
        if (r.userId !== userId || r.status !== 'approved') continue;
        if (r.targetType === 'tournament') {
          const t = this.tournaments.get(r.targetId);
          if (t) {
            items.push({
              kind: 'tournament',
              entity_id: t.id,
              title: t.title,
              reg_mode: r.mode,
              sort_date: t.startsAt,
              location: t.location,
            });
          }
        } else {
          const m = this.matches.get(r.targetId);
          if (m) {
            items.push({
              kind: 'match',
              entity_id: m.id,
              title: m.title,
              reg_mode: r.mode,
              sort_date: m.date,
              location: m.location,
            });
          }
        }
      }
      items.sort((a, b) => Date.parse(b.sort_date) - Date.parse(a.sort_date));
      return items.slice(offset, offset + limit);
    },

    countUserParticipationHistory: async (userId: string) => {
      const rows = await this.db.listUserParticipationHistory(userId, Number.MAX_SAFE_INTEGER, 0);
      return rows.length;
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
      const now = nowIso();
      const verification: OrganizerVerification = {
        id: randomUUID(),
        userId,
        organizationName,
        note,
        status: 'submitted',
        createdAt: now,
        updatedAt: now,
      };
      this.organizerVerifications.set(verification.id, verification);
      return verification;
    },

    listOrganizerVerifications: async () => [...this.organizerVerifications.values()],

    getOrganizerVerificationByUserId: async (userId: string) => {
      const list = [...this.organizerVerifications.values()]
        .filter((v) => v.userId === userId)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      return list[0] ?? null;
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
      const current = this.organizerVerifications.get(verificationId);
      if (!current) throw new Error('Verification not found');
      const next = { ...current, status, rejectionReason, updatedAt: nowIso() };
      this.organizerVerifications.set(verificationId, next);
      return next;
    },

    deleteOrganizerVerificationById: async (verificationId: string) => {
      this.organizerVerifications.delete(verificationId);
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
    }): Promise<Team> => this.seedTeam({ name, captainUserId, description, imageUrl }),

    getTeamById: async (teamId: string) => this.teams.get(teamId) ?? null,

    listTeams: async () => [...this.teams.values()],

    listTeamsByUserId: async (userId: string) =>
      [...this.teams.values()].filter((t) => t.memberUserIds.includes(userId)),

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
      this.teamInvites.set(invite.id, invite);
      return invite;
    },

    listTeamInvitesByEmail: async (email: string) =>
      [...this.teamInvites.values()].filter((i) => i.email === email),

    respondTeamInvite: async ({
      inviteId,
      status,
      userId,
    }: {
      inviteId: string;
      status: 'accepted' | 'declined';
      userId: string;
    }) => {
      const invite = this.teamInvites.get(inviteId);
      if (!invite) throw new Error('Invite not found');
      const next = { ...invite, status };
      this.teamInvites.set(inviteId, next);
      if (status === 'accepted') {
        const team = this.teams.get(invite.teamId);
        if (!team) throw new Error('Team not found');
        if (!team.memberUserIds.includes(userId)) {
          team.memberUserIds.push(userId);
          this.teams.set(team.id, team);
        }
      }
      return next;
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
      const dup = [...this.teamJoinRequests.values()].find(
        (r) => r.teamId === teamId && r.userId === userId && r.tournamentId === tournamentId && r.status === 'pending',
      );
      if (dup) throw new Error('Team join request already exists');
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
      this.teamJoinRequests.set(request.id, request);
      return request;
    },

    listTeamJoinRequestsForCaptain: async (captainUserId: string) =>
      [...this.teamJoinRequests.values()].filter((r) => {
        const team = this.teams.get(r.teamId);
        return team?.captainUserId === captainUserId;
      }),

    listTeamJoinRequestsByUser: async (userId: string) =>
      [...this.teamJoinRequests.values()].filter((r) => r.userId === userId),

    getTeamJoinRequestById: async (id: string) => this.teamJoinRequests.get(id) ?? null,

    updateTeamJoinRequest: async (id: string, patch: Partial<Pick<TeamJoinRequest, 'status'>>) => {
      const current = this.teamJoinRequests.get(id);
      if (!current) throw new Error('Team join request not found');
      const next = { ...current, ...patch, updatedAt: nowIso() };
      this.teamJoinRequests.set(id, next);
      return next;
    },

    addTeamMember: async (teamId: string, userId: string): Promise<Team> => {
      const team = this.teams.get(teamId);
      if (!team) throw new Error('Team not found');
      if (!team.memberUserIds.includes(userId)) {
        team.memberUserIds.push(userId);
        this.teams.set(teamId, team);
      }
      return team;
    },

    createMatch: async (payload: {
      title: string;
      description: string;
      sport: string;
      date: string;
      location: string;
      format: Match['format'];
      capacity: number;
      organizerUserId: string;
    }): Promise<Match> => this.seedMatch({ ...payload, status: 'draft' }),

    listMatches: async () => [...this.matches.values()],

    getMatchById: async (id: string) => this.matches.get(id) ?? null,

    updateMatch: async (id: string, patch: Partial<Match>) => {
      const current = this.matches.get(id);
      if (!current) throw new Error('Match not found');
      const next = { ...current, ...patch, updatedAt: nowIso() };
      this.matches.set(id, next);
      return next;
    },

    createTournament: async (
      payload: Omit<Tournament, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
    ): Promise<Tournament> =>
      this.seedTournament({
        ...payload,
        status: 'registration_open',
      }),

    listTournaments: async () => [...this.tournaments.values()],

    getTournamentById: async (id: string) => this.tournaments.get(id) ?? null,

    updateTournament: async (id: string, patch: Partial<Tournament>) => {
      const current = this.tournaments.get(id);
      if (!current) throw new Error('Tournament not found');
      const next = { ...current, ...patch, updatedAt: nowIso() };
      this.tournaments.set(id, next);
      return next;
    },

    deleteTournament: async (id: string) => {
      for (const [rid, r] of this.registrations) {
        if (r.targetType === 'tournament' && r.targetId === id) this.registrations.delete(rid);
      }
      for (const [mid, m] of this.tournamentMatches) {
        if (m.tournamentId === id) this.tournamentMatches.delete(mid);
      }
      for (const [jid, j] of this.teamJoinRequests) {
        if (j.tournamentId === id) this.teamJoinRequests.delete(jid);
      }
      this.tournaments.delete(id);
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
        homeTeamId,
        awayTeamId,
        startsAt,
        status: 'scheduled',
        homeScore: null,
        awayScore: null,
        winnerTeamId: null,
        loserTeamId: null,
        createdAt: now,
        updatedAt: now,
      };
      this.tournamentMatches.set(match.id, match);
      return match;
    },

    listTournamentMatches: async (tournamentId: string) =>
      [...this.tournamentMatches.values()].filter((m) => m.tournamentId === tournamentId),

    getTournamentMatchById: async (id: string) => this.tournamentMatches.get(id) ?? null,

    updateTournamentMatch: async (id: string, patch: Partial<TournamentMatch>) => {
      const current = this.tournamentMatches.get(id);
      if (!current) throw new Error('Tournament match not found');
      const next = { ...current, ...patch, updatedAt: nowIso() };
      this.tournamentMatches.set(id, next);
      return next;
    },

    createRegistration: async (
      payload: Omit<Registration, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
    ): Promise<Registration> => {
      const dup = [...this.registrations.values()].find(
        (r) =>
          r.targetType === payload.targetType &&
          r.targetId === payload.targetId &&
          r.userId === payload.userId &&
          ['pending', 'approved'].includes(r.status),
      );
      if (dup) throw new Error('Registration already exists');
      const now = nowIso();
      const r: Registration = {
        id: randomUUID(),
        ...payload,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      this.registrations.set(r.id, r);
      return r;
    },

    listRegistrations: async () => [...this.registrations.values()],

    listRegistrationsByTarget: async ({
      targetType,
      targetId,
    }: {
      targetType: Registration['targetType'];
      targetId: string;
    }) => [...this.registrations.values()].filter((r) => r.targetType === targetType && r.targetId === targetId),

    listRegistrationsByUserId: async (userId: string) =>
      [...this.registrations.values()].filter((r) => r.userId === userId),

    getRegistrationById: async (id: string) => this.registrations.get(id) ?? null,

    updateRegistration: async (id: string, patch: Partial<Registration>) => {
      const current = this.registrations.get(id);
      if (!current) throw new Error('Registration not found');
      const next = { ...current, ...patch, updatedAt: nowIso() };
      this.registrations.set(id, next);
      return next;
    },

    createNotification: async ({ userId, title, message }: { userId: string; title: string; message: string }) => {
      const n: Notification = { id: randomUUID(), userId, title, message, read: false, createdAt: nowIso() };
      this.notifications.set(n.id, n);
      return n;
    },

    listNotificationsByUser: async (userId: string) =>
      [...this.notifications.values()].filter((n) => n.userId === userId),

    markNotificationRead: async (id: string) => {
      const n = this.notifications.get(id);
      if (!n) throw new Error('Notification not found');
      const next = { ...n, read: true };
      this.notifications.set(id, next);
      return next;
    },
  };
}

export function createMemoryStore() {
  return new MemoryStore();
}
