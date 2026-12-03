import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import Database from 'better-sqlite3';
import * as schema from './schema.js';
import { env } from '$env/dynamic/private';
import { syncTemplates } from '../templates.js';

if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

const client = new Database(env.DATABASE_URL);
client.pragma('journal_mode = WAL');
client.pragma('foreign_keys = ON');

export const db = drizzle(client, { schema });

// Apply any pending migrations from ./drizzle, then load the checklist templates.
migrate(db, { migrationsFolder: 'drizzle' });
syncTemplates(db);
