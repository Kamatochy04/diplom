import fs from 'fs/promises';
import path from 'path';

import { execute, query } from './mysql';

async function ensureMigrationsTable() {
  await execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(255) NOT NULL PRIMARY KEY,
      applied_at DATETIME NOT NULL
    )
  `);
}

async function listApplied(): Promise<Set<string>> {
  const rows = (await query<{ name: string }[]>(`SELECT name FROM schema_migrations`)) ?? [];
  return new Set(rows.map((r) => r.name));
}

function isAlreadyAppliedSqlError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  return code === 'ER_DUP_KEYNAME';
}

async function markApplied(file: string): Promise<void> {
  await execute(`INSERT IGNORE INTO schema_migrations (name, applied_at) VALUES (?, UTC_TIMESTAMP())`, [file]);
}

export async function runSqlMigrations(): Promise<void> {
  const dir = path.join(process.cwd(), 'migrations');
  let files: string[];
  try {
    files = (await fs.readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  } catch {
    return;
  }
  if (files.length === 0) return;

  await ensureMigrationsTable();
  const applied = await listApplied();

  for (const file of files) {
    if (applied.has(file)) continue;
    const full = path.join(dir, file);
    const sql = (await fs.readFile(full, 'utf8')).trim();
    if (!sql) {
      await markApplied(file);
      continue;
    }
    try {
      await execute(sql);
    } catch (err) {
      if (!isAlreadyAppliedSqlError(err)) throw err;
    }
    await markApplied(file);
  }
}
