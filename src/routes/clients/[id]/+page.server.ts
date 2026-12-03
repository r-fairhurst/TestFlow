import { db } from '$lib/server/db/index.js';
import { clients, tests, tasks, templates } from '$lib/server/db/schema.js';
import { createTest } from '$lib/server/templates.js';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import { textField } from '$lib/forms.js';
import type { Actions, PageServerLoad } from './$types.js';

function getClient(id: string) {
	const client = db.select().from(clients).where(eq(clients.id, Number(id))).get();
	if (!client) error(404, 'Client not found');
	return client;
}

export const load: PageServerLoad = ({ params }) => {
	const client = getClient(params.id);

	const testRows = db
		.select({
			id: tests.id,
			name: tests.name,
			category: tests.category,
			status: tests.status,
			created_at: tests.created_at,
			total: sql<number>`count(${tasks.id})`,
			closed: sql<number>`coalesce(sum(${tasks.status} != 'todo'), 0)`
		})
		.from(tests)
		.leftJoin(tasks, eq(tasks.test_id, tests.id))
		.where(eq(tests.client_id, client.id))
		.groupBy(tests.id)
		.orderBy(desc(tests.id))
		.all();

	const categories = db
		.select({ category: templates.category, name: templates.name })
		.from(templates)
		.orderBy(asc(templates.name))
		.all();

	return { client, tests: testRows, categories };
};

export const actions: Actions = {
	update: async ({ params, request }) => {
		const client = getClient(params.id);
		const data = await request.formData();
		const name = textField(data, 'name');
		if (!name) return fail(400, { error: 'Client name is required' });
		db.update(clients)
			.set({ name, notes: String(data.get('notes') ?? '') })
			.where(eq(clients.id, client.id))
			.run();
		return { saved: true };
	},

	delete: ({ params }) => {
		const client = getClient(params.id);
		db.delete(clients).where(eq(clients.id, client.id)).run();
		redirect(303, '/');
	},

	createTest: async ({ params, request }) => {
		const client = getClient(params.id);
		const data = await request.formData();
		const name = textField(data, 'name');
		const category = textField(data, 'category');
		if (!name) return fail(400, { testError: 'Test name is required' });
		const id = createTest(db, client.id, name, category);
		if (id === null) return fail(400, { testError: `Unknown category: ${category}` });
		redirect(303, `/tests/${id}`);
	}
};
