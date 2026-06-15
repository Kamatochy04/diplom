import fs from 'fs';
import path from 'path';

import dotenv from 'dotenv';

import { initMySql } from '../src/db/mysql';
import { execute, query } from '../src/db/mysql';
import { hashPassword } from '../src/utils/password';

dotenv.config();

type DemoUser = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'organizer' | 'participant';
  firstName?: string;
  lastName?: string;
  phone?: string;
  telegram?: string;
};

type DemoTeam = {
  id: string;
  name: string;
  captainUserId: string;
  memberUserIds: string[];
  description?: string;
};

type DemoTournament = {
  id: string;
  title: string;
  description: string;
  sport: string;
  sportSlug: string;
  isTeamSport: boolean;
  maxTeams: number;
  format: string;
  level: string;
  location: string;
  status: string;
  organizerUserId: string;
  daysUntilStart: number;
  daysUntilDeadline: number;
};

type DemoRegistration = {
  targetId: string;
  teamId: string;
  userId: string;
  mode: string;
  status: string;
};

type DemoTournamentMatch = {
  tournamentId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  status: string;
  daysOffset: number;
};

type DemoMatch = {
  title: string;
  description: string;
  sport: string;
  location: string;
  format: string;
  capacity: number;
  status: string;
  organizerUserId: string;
  daysOffset: number;
};

type DemoNotification = {
  userId: string;
  title: string;
  message: string;
};

type DemoPayload = {
  password: string;
  adminPassword: string;
  users: DemoUser[];
  teams: DemoTeam[];
  tournaments: DemoTournament[];
  registrations: DemoRegistration[];
  tournamentMatches: DemoTournamentMatch[];
  matches: DemoMatch[];
  notifications: DemoNotification[];
};

function demoDataPath() {
  const candidates = [
    path.resolve(process.cwd(), '../demo-data/mysql-demo.json'),
    path.resolve(process.cwd(), '../../demo-data/mysql-demo.json'),
    path.resolve(__dirname, '../../demo-data/mysql-demo.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('mysql-demo.json not found in apps/demo-data');
}

function toSqlDate(iso: string) {
  return iso.slice(0, 19).replace('T', ' ');
}

function addDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

async function userExists(email: string) {
  const rows = (await query<{ cnt: number }[]>(`SELECT COUNT(*) as cnt FROM users WHERE email = ?`, [email])) ?? [];
  return Number(rows[0]?.cnt ?? 0) > 0;
}

async function seedUser(user: DemoUser, passwordHash: string) {
  if (await userExists(user.email)) return;
  const createdAt = new Date().toISOString();
  const organizerVerified = user.role === 'admin' || user.role === 'organizer';
  await execute(
    `INSERT INTO users (id, name, email, password_hash, role, organizer_verified, created_at, first_name, last_name, avatar_url, phone, telegram, show_contacts_public)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, FALSE)`,
    [
      user.id,
      user.name,
      user.email,
      passwordHash,
      user.role,
      organizerVerified,
      toSqlDate(createdAt),
      user.firstName ?? null,
      user.lastName ?? null,
      user.phone ?? null,
      user.telegram ?? null,
    ],
  );
}

async function teamExists(id: string) {
  const rows = (await query<{ cnt: number }[]>(`SELECT COUNT(*) as cnt FROM teams WHERE id = ?`, [id])) ?? [];
  return Number(rows[0]?.cnt ?? 0) > 0;
}

async function seedTeam(team: DemoTeam) {
  if (await teamExists(team.id)) return;
  const createdAt = new Date().toISOString();
  await execute(
    `INSERT INTO teams (id, name, description, image_url, captain_user_id, member_user_ids_json, created_at)
     VALUES (?, ?, ?, NULL, ?, ?, ?)`,
    [team.id, team.name, team.description ?? null, team.captainUserId, JSON.stringify(team.memberUserIds), toSqlDate(createdAt)],
  );
}

async function tournamentExists(id: string) {
  const rows = (await query<{ cnt: number }[]>(`SELECT COUNT(*) as cnt FROM tournaments WHERE id = ?`, [id])) ?? [];
  return Number(rows[0]?.cnt ?? 0) > 0;
}

async function seedTournament(tournament: DemoTournament) {
  if (await tournamentExists(tournament.id)) return;
  const now = new Date().toISOString();
  const startsAt = addDays(tournament.daysUntilStart);
  const registrationDeadline = addDays(tournament.daysUntilDeadline);
  await execute(
    `INSERT INTO tournaments (id, title, description, sport, sport_slug, is_team_sport, max_teams, poster_url, format, level, location, registration_deadline, starts_at, organizer_user_id, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tournament.id,
      tournament.title,
      tournament.description,
      tournament.sport,
      tournament.sportSlug,
      tournament.isTeamSport,
      tournament.maxTeams,
      tournament.format,
      tournament.level,
      tournament.location,
      toSqlDate(registrationDeadline),
      toSqlDate(startsAt),
      tournament.organizerUserId,
      tournament.status,
      toSqlDate(now),
      toSqlDate(now),
    ],
  );
}

async function registrationExists(targetId: string, teamId: string, userId: string) {
  const rows =
    (await query<{ cnt: number }[]>(
      `SELECT COUNT(*) as cnt FROM registrations WHERE target_type = 'tournament' AND target_id = ? AND team_id = ? AND user_id = ?`,
      [targetId, teamId, userId],
    )) ?? [];
  return Number(rows[0]?.cnt ?? 0) > 0;
}

async function seedRegistration(reg: DemoRegistration) {
  if (await registrationExists(reg.targetId, reg.teamId, reg.userId)) return;
  const now = new Date().toISOString();
  const id = `demo-reg-${reg.targetId}-${reg.teamId}`.slice(0, 64);
  await execute(
    `INSERT INTO registrations (id, target_type, target_id, user_id, team_id, mode, status, rejection_reason, created_at, updated_at)
     VALUES (?, 'tournament', ?, ?, ?, ?, ?, NULL, ?, ?)`,
    [id, reg.targetId, reg.userId, reg.teamId, reg.mode, reg.status, toSqlDate(now), toSqlDate(now)],
  );
}

async function seedTournamentMatch(match: DemoTournamentMatch) {
  const rows =
    (await query<{ cnt: number }[]>(
      `SELECT COUNT(*) as cnt FROM tournament_matches WHERE tournament_id = ? AND home_team_id = ? AND away_team_id = ? AND starts_at = ?`,
      [match.tournamentId, match.homeTeamId, match.awayTeamId, toSqlDate(addDays(match.daysOffset))],
    )) ?? [];
  if (Number(rows[0]?.cnt ?? 0) > 0) return;

  const now = new Date().toISOString();
  const startsAt = addDays(match.daysOffset);
  const id = `demo-tm-${match.tournamentId}-${match.daysOffset}-${match.homeTeamId}`.slice(0, 64);
  const winnerTeamId = match.homeScore > match.awayScore ? match.homeTeamId : match.awayScore > match.homeScore ? match.awayTeamId : null;
  const loserTeamId =
    winnerTeamId === match.homeTeamId ? match.awayTeamId : winnerTeamId === match.awayTeamId ? match.homeTeamId : null;

  await execute(
    `INSERT INTO tournament_matches (id, tournament_id, home_team_id, away_team_id, home_user_id, away_user_id, starts_at, status, home_score, away_score, winner_team_id, loser_team_id, winner_user_id, loser_user_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
    [
      id,
      match.tournamentId,
      match.homeTeamId,
      match.awayTeamId,
      toSqlDate(startsAt),
      match.status,
      match.homeScore,
      match.awayScore,
      winnerTeamId,
      loserTeamId,
      toSqlDate(now),
      toSqlDate(now),
    ],
  );
}

async function matchExists(title: string) {
  const rows = (await query<{ cnt: number }[]>(`SELECT COUNT(*) as cnt FROM matches WHERE title = ?`, [title])) ?? [];
  return Number(rows[0]?.cnt ?? 0) > 0;
}

async function seedMatch(match: DemoMatch) {
  if (await matchExists(match.title)) return;
  const now = new Date().toISOString();
  const date = addDays(match.daysOffset);
  const id = `demo-match-${match.title.slice(0, 24).replace(/\s+/g, '-').toLowerCase()}`;
  await execute(
    `INSERT INTO matches (id, title, description, sport, date, location, format, capacity, organizer_user_id, participant_user_ids_json, team_ids_json, status, created_at, updated_at, home_score, away_score, result_recorded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?, ?, NULL, NULL, NULL)`,
    [
      id,
      match.title,
      match.description,
      match.sport,
      toSqlDate(date),
      match.location,
      match.format,
      match.capacity,
      match.organizerUserId,
      match.status,
      toSqlDate(now),
      toSqlDate(now),
    ],
  );
}

async function notificationExists(userId: string, title: string) {
  const rows =
    (await query<{ cnt: number }[]>(`SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND title = ?`, [userId, title])) ?? [];
  return Number(rows[0]?.cnt ?? 0) > 0;
}

async function seedNotification(note: DemoNotification) {
  if (await notificationExists(note.userId, note.title)) return;
  const id = `demo-note-${note.userId}-${note.title.slice(0, 20)}`.replace(/\s+/g, '-');
  const createdAt = new Date().toISOString();
  await execute(
    `INSERT INTO notifications (id, user_id, title, message, is_read, created_at) VALUES (?, ?, ?, ?, FALSE, ?)`,
    [id.slice(0, 64), note.userId, note.title, note.message, toSqlDate(createdAt)],
  );
}

async function main() {
  const payload = JSON.parse(fs.readFileSync(demoDataPath(), 'utf8')) as DemoPayload;
  await initMySql();

  const demoHash = hashPassword(payload.password);
  const adminHash = hashPassword(payload.adminPassword);

  for (const user of payload.users) {
    const passwordHash = user.email === 'admin@sport.local' ? adminHash : demoHash;
    await seedUser(user, passwordHash);
  }

  for (const team of payload.teams) await seedTeam(team);
  for (const tournament of payload.tournaments) await seedTournament(tournament);
  for (const registration of payload.registrations) await seedRegistration(registration);
  for (const match of payload.tournamentMatches) await seedTournamentMatch(match);
  for (const match of payload.matches) await seedMatch(match);
  for (const note of payload.notifications) await seedNotification(note);

  console.log('Demo data seed complete.');
  console.log('Logins: admin@sport.local / admin123, organizer1@sport.local / demo123, player1@sport.local / demo123');
}

main().catch((err) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
