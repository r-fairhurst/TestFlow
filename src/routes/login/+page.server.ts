import { fail, redirect } from '@sveltejs/kit';
import { checkPassword, endSession, startSession } from '$lib/server/auth.js';
import type { Actions, PageServerLoad } from './$types.js';

/** Only allow redirects back into this app. */
const safeNext = (next: string | null) => (next && next.startsWith('/') && !next.startsWith('//') ? next : '/');

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.authed) redirect(303, safeNext(url.searchParams.get('next')));
};

export const actions: Actions = {
	login: async ({ request, cookies, url }) => {
		const data = await request.formData();
		if (!checkPassword(String(data.get('password') ?? ''))) {
			return fail(401, { error: 'Wrong password' });
		}
		startSession(cookies, url.protocol === 'https:');
		redirect(303, safeNext(url.searchParams.get('next')));
	},

	logout: ({ cookies }) => {
		endSession(cookies);
		redirect(303, '/login');
	}
};
