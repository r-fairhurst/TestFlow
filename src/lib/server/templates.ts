import { eq, max } from 'drizzle-orm';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { templates, tests, tasks, type TemplateFile } from './db/schema.js';
import type * as schema from './db/schema.js';

type DB = BetterSQLite3Database<typeof schema>;

const files = import.meta.glob<TemplateFile>('/src/lib/data/templates/*.json', {
	eager: true,
	import: 'default'
});

/** Insert new templates, and update existing ones whose file version is higher. */
export function syncTemplates(db: DB) {
	for (const [path, file] of Object.entries(files)) {
		if (!file?.category || !Array.isArray(file.sections)) {
			console.warn(`[templates] skipping ${path}: missing category or sections`);
			continue;
		}
		const values = {
			category: file.category,
			name: file.name,
			description: file.description ?? null,
			version: file.version ?? 1,
			sections: file.sections
		};
		const existing = db.select().from(templates).where(eq(templates.category, file.category)).get();
		if (!existing) {
			db.insert(templates).values(values).run();
		} else if (values.version > existing.version) {
			db.update(templates)
				.set({ ...values, updated_at: new Date().toISOString() })
				.where(eq(templates.id, existing.id))
				.run();
		}
	}
}

/** Create a test for a client and copy the category's checklist into it. Returns the new test id. */
export function createTest(db: DB, clientId: number, name: string, category: string): number | null {
	const template = db.select().from(templates).where(eq(templates.category, category)).get();
	if (!template) return null;

	return db.transaction((tx) => {
		const test = tx
			.insert(tests)
			.values({ client_id: clientId, name, category, template_version: template.version })
			.returning({ id: tests.id })
			.get();

		let position = 0;
		const rows = template.sections.flatMap((section) =>
			section.tasks.map((task) => ({
				test_id: test.id,
				section: section.name,
				title: task.name,
				description: task.description ?? '',
				position: position++
			}))
		);
		if (rows.length) tx.insert(tasks).values(rows).run();
		return test.id;
	});
}

export function nextTaskPosition(db: DB, testId: number): number {
	const row = db
		.select({ max: max(tasks.position) })
		.from(tasks)
		.where(eq(tasks.test_id, testId))
		.get();
	return (row?.max ?? -1) + 1;
}
