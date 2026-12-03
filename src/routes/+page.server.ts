import { db } from '$lib/server/db/index.js';
import { clients, tests, tasks, templates } from '$lib/server/db/schema.js';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { textField } from '$lib/forms.js';
import type { Actions, PageServerLoad } from './$types.js';

export const load: PageServerLoad = () => {
	const clientRows = db
		.select({
			id: clients.id,
			name: clients.name,
			created_at: clients.created_at,
			tests: sql<number>`count(${tests.id})`,
			active: sql<number>`coalesce(sum(${tests.status} = 'in_progress'), 0)`
		})
		.from(clients)
		.leftJoin(tests, eq(tests.client_id, clients.id))
		.groupBy(clients.id)
		.orderBy(asc(clients.name))
		.all();

	const active = db
		.select({
			id: tests.id,
			name: tests.name,
			category: tests.category,
			client_id: clients.id,
			client_name: clients.name,
			total: sql<number>`count(${tasks.id})`,
			closed: sql<number>`coalesce(sum(${tasks.status} != 'todo'), 0)`
		})
		.from(tests)
		.innerJoin(clients, eq(clients.id, tests.client_id))
		.leftJoin(tasks, eq(tasks.test_id, tests.id))
		.where(eq(tests.status, 'in_progress'))
		.groupBy(tests.id)
		.orderBy(desc(tests.id))
		.all();

	const templateCount = db.select({ n: sql<number>`count(*)` }).from(templates).get()?.n ?? 0;

	return { clients: clientRows, active, templateCount };
};

export const actions: Actions = {
	create: async ({ request }) => {
		const name = textField(await request.formData(), 'name');
		if (!name) return fail(400, { error: 'Client name is required' });
		const row = db.insert(clients).values({ name }).returning({ id: clients.id }).get();
		redirect(303, `/clients/${row.id}`);
	}
};
