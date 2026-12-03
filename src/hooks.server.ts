import { redirect, type Handle } from '@sveltejs/kit';
import { refreshSession } from '$lib/server/auth.js';

const PUBLIC = ['/login'];

export const handle: Handle = async ({ event, resolve }) => {
	const authed = refreshSession(event.cookies, event.url.protocol === 'https:');
	const path = event.url.pathname;

	if (!authed && !PUBLIC.includes(path)) {
		// For form posts, return to the page itself rather than the action URL.
		const target = event.request.method === 'GET' ? path + event.url.search : path;
		const next = target === '/' ? '' : `?next=${encodeURIComponent(target)}`;
		redirect(303, `/login${next}`);
	}
	event.locals.authed = authed;
	return resolve(event);
};
