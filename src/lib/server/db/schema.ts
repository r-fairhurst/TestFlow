import { sql } from 'drizzle-orm';
import { integer, sqliteTable, text, index, type AnySQLiteColumn } from 'drizzle-orm/sqlite-core';

// ---- Template file format (src/lib/data/templates/*.json) ----

export type TemplateTask = {
	name: string;
	description?: string;
};

export type TemplateSection = {
	name: string;
	tasks: TemplateTask[];
};

export type TemplateFile = {
	/** Unique key, e.g. "web". This is the test category. */
	category: string;
	/** Display name, e.g. "Web Application". */
	name: string;
	/** Bump to push template changes into the DB. Existing tests are not affected. */
	version: number;
	description?: string;
	sections: TemplateSection[];
};

// ---- Tables ----

export const TASK_STATUSES = ['todo', 'done', 'na'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TEST_STATUSES = ['in_progress', 'complete'] as const;
export type TestStatus = (typeof TEST_STATUSES)[number];

/** One checklist per category, synced from the JSON files on startup. */
export const templates = sqliteTable('templates', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	category: text('category').notNull().unique(),
	name: text('name').notNull(),
	description: text('description'),
	version: integer('version').notNull().default(1),
	sections: text('sections', { mode: 'json' }).$type<TemplateSection[]>().notNull(),
	updated_at: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

export const clients = sqliteTable('clients', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull(),
	notes: text('notes').notNull().default(''),
	created_at: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

export const tests = sqliteTable(
	'tests',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		client_id: integer('client_id')
			.notNull()
			.references(() => clients.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		category: text('category').notNull(),
		template_version: integer('template_version'),
		status: text('status', { enum: TEST_STATUSES }).notNull().default('in_progress'),
		/** General notes for the test, not tied to a task. */
		notes: text('notes').notNull().default(''),
		created_at: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
	},
	(t) => [index('tests_client_idx').on(t.client_id)]
);

/** Tasks are copied from the template when a test is created, so each test owns its list. */
export const tasks = sqliteTable(
	'tasks',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		test_id: integer('test_id')
			.notNull()
			.references(() => tests.id, { onDelete: 'cascade' }),
		section: text('section').notNull(),
		title: text('title').notNull(),
		description: text('description').notNull().default(''),
		status: text('status', { enum: TASK_STATUSES }).notNull().default('todo'),
		notes: text('notes').notNull().default(''),
		position: integer('position').notNull(),
		custom: integer('custom', { mode: 'boolean' }).notNull().default(false)
	},
	(t) => [index('tasks_test_idx').on(t.test_id)]
);

export type Client = typeof clients.$inferSelect;
export type Test = typeof tests.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Template = typeof templates.$inferSelect;

/** Per-test reference info: scope entries, credentials, variables and auth tokens/cookies. */
export const INFO_KINDS = ['scope', 'credential', 'variable', 'auth'] as const;
export type InfoKind = (typeof INFO_KINDS)[number];

export const test_info = sqliteTable(
	'test_info',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		test_id: integer('test_id')
			.notNull()
			.references(() => tests.id, { onDelete: 'cascade' }),
		kind: text('kind', { enum: INFO_KINDS }).notNull(),
		/** scope: url/domain/ip · credential: username · variable: value · auth: token/cookie/header */
		value: text('value').notNull(),
		/** credential password (empty for other kinds) */
		secret: text('secret').notNull().default(''),
		/** free text: role, environment, description · variable: name · auth: label */
		note: text('note').notNull().default(''),
		/** variable/auth: the credential (test_info row) it belongs to, if any */
		user_id: integer('user_id').references((): AnySQLiteColumn => test_info.id, {
			onDelete: 'set null'
		}),
		/** credential: the scope entry (test_info row) it is for, if any */
		scope_id: integer('scope_id').references((): AnySQLiteColumn => test_info.id, {
			onDelete: 'set null'
		}),
		created_at: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
	},
	(t) => [index('test_info_test_idx').on(t.test_id)]
);

export type TestInfo = typeof test_info.$inferSelect;
