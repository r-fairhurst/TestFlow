import { db } from '$lib/server/db/index.js';
import {
	clients,
	tests,
	tasks,
	test_info,
	TASK_STATUSES,
	INFO_KINDS,
	type TaskStatus,
	type InfoKind
} from '$lib/server/db/schema.js';
import { nextTaskPosition } from '$lib/server/templates.js';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import { intField, textField } from '$lib/forms.js';
import type { Actions, PageServerLoad } from './$types.js';

function getTest(id: string) {
	const row = db
		.select({ test: tests, client: { id: clients.id, name: clients.name } })
		.from(tests)
		.innerJoin(clients, eq(clients.id, tests.client_id))
		.where(eq(tests.id, Number(id)))
		.get();
	if (!row) error(404, 'Test not found');
	return row;
}

/** Only touch tasks that belong to this test. */
const ownTask = (testId: number, taskId: number) =>
	and(eq(tasks.id, taskId), eq(tasks.test_id, testId));

/** Kinds that can be assigned a user from the credentials list. */
const USER_KINDS: InfoKind[] = ['variable', 'auth'];

/** A linked info id is only accepted if it is of the right kind and belongs to this test. */
function ownInfo(testId: number, infoId: number | null, kind: InfoKind): number | null {
	if (!infoId) return null;
	const row = db
		.select({ id: test_info.id })
		.from(test_info)
		.where(and(eq(test_info.id, infoId), eq(test_info.test_id, testId), eq(test_info.kind, kind)))
		.get();
	return row?.id ?? null;
}
const ownCred = (testId: number, id: number | null) => ownInfo(testId, id, 'credential');
const ownScope = (testId: number, id: number | null) => ownInfo(testId, id, 'scope');

export const load: PageServerLoad = ({ params }) => {
	const { test, client } = getTest(params.id);
	const taskRows = db
		.select()
		.from(tasks)
		.where(eq(tasks.test_id, test.id))
		.orderBy(asc(tasks.position))
		.all();
	const info = db
		.select()
		.from(test_info)
		.where(eq(test_info.test_id, test.id))
		.orderBy(asc(test_info.id))
		.all();
	return { test, client, tasks: taskRows, info };
};

export const actions: Actions = {
	setStatus: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const data = await request.formData();
		const id = intField(data, 'id');
		const status = textField(data, 'status') as TaskStatus;
		if (!id || !TASK_STATUSES.includes(status)) return fail(400);
		db.update(tasks).set({ status }).where(ownTask(test.id, id)).run();
	},

	saveNotes: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const data = await request.formData();
		const id = intField(data, 'id');
		if (!id) return fail(400);
		db.update(tasks)
			.set({ notes: String(data.get('notes') ?? '') })
			.where(ownTask(test.id, id))
			.run();
	},

	addTask: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const data = await request.formData();
		const title = textField(data, 'title');
		const section = textField(data, 'section') || 'Custom';
		if (!title) return fail(400, { taskError: 'Task title is required' });
		db.insert(tasks)
			.values({
				test_id: test.id,
				section,
				title,
				description: textField(data, 'description'),
				position: nextTaskPosition(db, test.id),
				custom: true
			})
			.run();
	},

	deleteTask: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const id = intField(await request.formData(), 'id');
		if (!id) return fail(400);
		db.delete(tasks).where(ownTask(test.id, id)).run();
	},

	saveTestNotes: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const notes = String((await request.formData()).get('notes') ?? '');
		db.update(tests).set({ notes }).where(eq(tests.id, test.id)).run();
	},

	setTestStatus: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const status = textField(await request.formData(), 'status');
		if (status !== 'in_progress' && status !== 'complete') return fail(400);
		db.update(tests).set({ status }).where(eq(tests.id, test.id)).run();
	},

	addInfo: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const data = await request.formData();
		const kind = textField(data, 'kind') as InfoKind;
		if (!INFO_KINDS.includes(kind)) return fail(400);
		const note = textField(data, 'note');
		const secret = kind === 'credential' ? String(data.get('secret') ?? '') : '';
		if (kind === 'variable' && !note) return fail(400, { infoError: 'Variable name is required' });
		const user_id = USER_KINDS.includes(kind) ? ownCred(test.id, intField(data, 'user_id')) : null;
		const scope_id = kind === 'credential' ? ownScope(test.id, intField(data, 'scope_id')) : null;
		// Scope accepts one entry per line; everything else is a single entry.
		const values =
			kind === 'scope'
				? String(data.get('value') ?? '')
						.split(/\r?\n/)
						.map((v) => v.trim())
				: [textField(data, 'value')];
		const rows = values
			.filter(Boolean)
			.map((value) => ({ test_id: test.id, kind, value, secret, note, user_id, scope_id }));
		if (!rows.length) return fail(400, { infoError: 'Nothing to add' });
		db.insert(test_info).values(rows).run();
	},

	setInfoUser: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const data = await request.formData();
		const id = intField(data, 'id');
		if (!id) return fail(400);
		db.update(test_info)
			.set({ user_id: ownCred(test.id, intField(data, 'user_id')) })
			.where(
				and(eq(test_info.id, id), eq(test_info.test_id, test.id), inArray(test_info.kind, USER_KINDS))
			)
			.run();
	},

	setInfoScope: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const data = await request.formData();
		const id = intField(data, 'id');
		if (!id) return fail(400);
		db.update(test_info)
			.set({ scope_id: ownScope(test.id, intField(data, 'scope_id')) })
			.where(and(eq(test_info.id, id), eq(test_info.test_id, test.id), eq(test_info.kind, 'credential')))
			.run();
	},

	/** Replace an auth value (e.g. a refreshed token), keeping its label and user. */
	setInfoValue: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const data = await request.formData();
		const id = intField(data, 'id');
		const value = textField(data, 'value');
		if (!id || !value) return fail(400, { infoError: 'Value is required' });
		db.update(test_info)
			.set({ value })
			.where(and(eq(test_info.id, id), eq(test_info.test_id, test.id), eq(test_info.kind, 'auth')))
			.run();
	},

	deleteInfo: async ({ params, request }) => {
		const { test } = getTest(params.id);
		const id = intField(await request.formData(), 'id');
		if (!id) return fail(400);
		// Unlink anything pointing at the deleted row (the FK isn't guaranteed on older DBs).
		db.update(test_info)
			.set({ user_id: null })
			.where(and(eq(test_info.user_id, id), eq(test_info.test_id, test.id)))
			.run();
		db.update(test_info)
			.set({ scope_id: null })
			.where(and(eq(test_info.scope_id, id), eq(test_info.test_id, test.id)))
			.run();
		db.delete(test_info)
			.where(and(eq(test_info.id, id), eq(test_info.test_id, test.id)))
			.run();
	},

	deleteTest: ({ params }) => {
		const { test, client } = getTest(params.id);
		db.delete(tests).where(eq(tests.id, test.id)).run();
		redirect(303, `/clients/${client.id}`);
	}
};
