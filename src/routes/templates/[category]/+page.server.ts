import { db } from '$lib/server/db/index.js';
import { templates } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = ({ params }) => {
	const template = db.select().from(templates).where(eq(templates.category, params.category)).get();
	if (!template) error(404, 'Template not found');
	return { template };
};
