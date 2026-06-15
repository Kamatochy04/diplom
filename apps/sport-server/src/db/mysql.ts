import mysql from 'mysql2/promise';

import { env } from '../config/env';
import { runSqlMigrations } from './runSqlMigrations';

let pool: mysql.Pool | null = null;

function getPool() {
  if (pool) return pool;
  pool = env.databaseUrl
    ? mysql.createPool({ uri: env.databaseUrl, connectionLimit: 10 })
    : mysql.createPool({
        host: env.dbHost,
        port: env.dbPort,
        user: env.dbUser,
        password: env.dbPassword,
        database: env.dbName,
        connectionLimit: 10,
      });
  return pool;
}

export async function query<T = any>(sql: string, params: any[] = []) {
  const p = getPool();
  const [rows] = await p.query(sql, params);
  return rows as T;
}

export async function execute(sql: string, params: any[] = []) {
  const p = getPool();
  const [res] = await p.execute(sql, params);
  return res as mysql.ResultSetHeader;
}

export async function initMySql() {
  const p = getPool();
  await waitForMysql(p);
  await p.query(`CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL,
    organizer_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS access_tokens (
    token VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    created_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS refresh_tokens (
    token VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    created_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS organizer_verifications (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    organization_name VARCHAR(255) NOT NULL,
    note TEXT NOT NULL,
    status VARCHAR(32) NOT NULL,
    rejection_reason TEXT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS teams (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    image_url TEXT NULL,
    captain_user_id VARCHAR(64) NOT NULL,
    member_user_ids_json JSON NOT NULL,
    created_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS team_invites (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL,
    email VARCHAR(255) NOT NULL,
    invited_by_user_id VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS team_join_requests (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    tournament_id VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS matches (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    sport VARCHAR(64) NOT NULL,
    date DATETIME NOT NULL,
    location VARCHAR(255) NOT NULL,
    format VARCHAR(32) NOT NULL,
    capacity INT NOT NULL,
    organizer_user_id VARCHAR(64) NOT NULL,
    participant_user_ids_json JSON NOT NULL,
    team_ids_json JSON NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS tournaments (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    sport VARCHAR(64) NOT NULL,
    sport_slug VARCHAR(128) NOT NULL DEFAULT '',
    is_team_sport BOOLEAN NOT NULL DEFAULT TRUE,
    max_teams INT NOT NULL DEFAULT 0,
    poster_url TEXT NULL,
    format VARCHAR(64) NOT NULL,
    level VARCHAR(32) NOT NULL,
    location VARCHAR(255) NOT NULL,
    registration_deadline DATETIME NOT NULL,
    starts_at DATETIME NOT NULL,
    organizer_user_id VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS registrations (
    id VARCHAR(64) PRIMARY KEY,
    target_type VARCHAR(32) NOT NULL,
    target_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    team_id VARCHAR(64) NULL,
    mode VARCHAR(16) NOT NULL,
    status VARCHAR(32) NOT NULL,
    rejection_reason TEXT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS tournament_matches (
    id VARCHAR(64) PRIMARY KEY,
    tournament_id VARCHAR(64) NOT NULL,
    home_team_id VARCHAR(64) NULL,
    away_team_id VARCHAR(64) NULL,
    home_user_id VARCHAR(64) NULL,
    away_user_id VARCHAR(64) NULL,
    starts_at DATETIME NOT NULL,
    status VARCHAR(32) NOT NULL,
    home_score INT NULL,
    away_score INT NULL,
    winner_team_id VARCHAR(64) NULL,
    loser_team_id VARCHAR(64) NULL,
    winner_user_id VARCHAR(64) NULL,
    loser_user_id VARCHAR(64) NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
  )`);

  await p.query(`CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL
  )`);

  await runMysqlMigrations();
  await runSqlMigrations();
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForMysql(p: mysql.Pool) {
  let lastError: unknown;
  const attempts = Math.max(1, env.dbConnectRetries);

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await p.query('SELECT 1');
      return;
    } catch (err) {
      lastError = err;
      if (attempt < attempts) {
        await sleep(2000);
      }
    }
  }

  throw lastError;
}

export async function pingMysql(): Promise<boolean> {
  try {
    await query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

async function columnExists(table: string, column: string): Promise<boolean> {
  const rows = await query<{ cnt: number }[]>(
    `SELECT COUNT(*) as cnt FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column],
  );
  return Number((rows as { cnt: number }[])[0]?.cnt ?? 0) > 0;
}

async function addColumnUnlessExists(table: string, column: string, ddl: string) {
  if (!(await columnExists(table, column))) {
    await execute(ddl);
  }
}

export async function runMysqlMigrations() {
  await addColumnUnlessExists('users', 'first_name', `ALTER TABLE users ADD COLUMN first_name VARCHAR(255) NULL`);
  await addColumnUnlessExists('users', 'last_name', `ALTER TABLE users ADD COLUMN last_name VARCHAR(255) NULL`);
  await addColumnUnlessExists('users', 'avatar_url', `ALTER TABLE users ADD COLUMN avatar_url VARCHAR(512) NULL`);
  await addColumnUnlessExists('users', 'phone', `ALTER TABLE users ADD COLUMN phone VARCHAR(64) NULL`);
  await addColumnUnlessExists('users', 'telegram', `ALTER TABLE users ADD COLUMN telegram VARCHAR(255) NULL`);
  await addColumnUnlessExists(
    'users',
    'show_contacts_public',
    `ALTER TABLE users ADD COLUMN show_contacts_public BOOLEAN NOT NULL DEFAULT FALSE`,
  );

  await addColumnUnlessExists('matches', 'home_score', `ALTER TABLE matches ADD COLUMN home_score INT NULL`);
  await addColumnUnlessExists('matches', 'away_score', `ALTER TABLE matches ADD COLUMN away_score INT NULL`);
  await addColumnUnlessExists(
    'matches',
    'result_recorded_at',
    `ALTER TABLE matches ADD COLUMN result_recorded_at DATETIME NULL`,
  );

  await addColumnUnlessExists('tournaments', 'sport_slug', `ALTER TABLE tournaments ADD COLUMN sport_slug VARCHAR(128) NOT NULL DEFAULT ''`);
  await addColumnUnlessExists(
    'tournaments',
    'is_team_sport',
    `ALTER TABLE tournaments ADD COLUMN is_team_sport BOOLEAN NOT NULL DEFAULT TRUE`,
  );
  await addColumnUnlessExists('tournaments', 'max_teams', `ALTER TABLE tournaments ADD COLUMN max_teams INT NOT NULL DEFAULT 0`);
  await addColumnUnlessExists('tournaments', 'poster_url', `ALTER TABLE tournaments ADD COLUMN poster_url TEXT NULL`);
  await addColumnUnlessExists('teams', 'description', `ALTER TABLE teams ADD COLUMN description TEXT NULL`);
  await addColumnUnlessExists('teams', 'image_url', `ALTER TABLE teams ADD COLUMN image_url TEXT NULL`);
  await addColumnUnlessExists('tournament_matches', 'home_user_id', `ALTER TABLE tournament_matches ADD COLUMN home_user_id VARCHAR(64) NULL`);
  await addColumnUnlessExists('tournament_matches', 'away_user_id', `ALTER TABLE tournament_matches ADD COLUMN away_user_id VARCHAR(64) NULL`);
  await addColumnUnlessExists('tournament_matches', 'winner_user_id', `ALTER TABLE tournament_matches ADD COLUMN winner_user_id VARCHAR(64) NULL`);
  await addColumnUnlessExists('tournament_matches', 'loser_user_id', `ALTER TABLE tournament_matches ADD COLUMN loser_user_id VARCHAR(64) NULL`);
  await execute(`ALTER TABLE tournament_matches MODIFY home_team_id VARCHAR(64) NULL`).catch(() => {});
  await execute(`ALTER TABLE tournament_matches MODIFY away_team_id VARCHAR(64) NULL`).catch(() => {});
}

