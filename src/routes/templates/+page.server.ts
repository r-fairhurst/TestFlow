import { db } from '$lib/server/db/index.js';
import { templates } from '$lib/server/db/schema.js';
import { asc } from 'drizzle-orm';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = () => {
	const rows = db.select().from(templates).orderBy(asc(templates.name)).all();
	return {
		templates: rows.map((t) => ({
			category: t.category,
			name: t.name,
			description: t.description,
			version: t.version,
			sections: t.sections.length,
			tasks: t.sections.reduce((n, s) => n + s.tasks.length, 0)
		}))
	};
};
