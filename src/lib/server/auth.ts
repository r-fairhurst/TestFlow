import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

/**
 * Single master password for the whole app. Local-only convenience gate, not real security.
 * Override with TESTFLOW_PASSWORD in .env.
 */
const password = () => env.TESTFLOW_PASSWORD || 'testflow';

export const SESSION_COOKIE = 'testflow_session';

/** Hard limit from login, regardless of activity. */
const MAX_SESSION_MS = 9 * 60 * 60 * 1000;
/** Idle limit: each request pushes expiry out by this much (capped by MAX_SESSION_MS). */
const IDLE_MS = 30 * 60 * 1000;

/** Signing key comes from the password, so changing the password logs everyone out. */
const sign = (payload: string) =>
	createHmac('sha256', `testflow-session:${password()}`).update(payload).digest('hex');

const safeEqual = (a: string, b: string) => {
	const x = Buffer.from(a);
	const y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
};

export function checkPassword(input: string): boolean {
	const hash = (s: string) => createHash('sha256').update(s).digest('hex');
	return safeEqual(hash(input), hash(password()));
}

/** Write a session cookie: `issuedAt.lastSeen.signature`. */
function writeSession(cookies: Cookies, secure: boolean, issuedAt: number, now: number) {
	const payload = `${issuedAt}.${now}`;
	const remaining = Math.min(IDLE_MS, issuedAt + MAX_SESSION_MS - now);
	cookies.set(SESSION_COOKIE, `${payload}.${sign(payload)}`, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: Math.max(1, Math.floor(remaining / 1000))
	});
}

export function startSession(cookies: Cookies, secure: boolean) {
	const now = Date.now();
	writeSession(cookies, secure, now, now);
}

/**
 * Validate the session cookie. If it's valid, refresh the idle window and return true.
 * Invalid or expired sessions are cleared.
 */
export function refreshSession(cookies: Cookies, secure: boolean): boolean {
	const raw = cookies.get(SESSION_COOKIE);
	if (!raw) return false;

	const [issued, seen, sig] = raw.split('.');
	const issuedAt = Number(issued);
	const lastSeen = Number(seen);
	const now = Date.now();
	const valid =
		sig !== undefined &&
		safeEqual(sig, sign(`${issued}.${seen}`)) &&
		now - issuedAt < MAX_SESSION_MS &&
		now - lastSeen < IDLE_MS;

	if (!valid) {
		cookies.delete(SESSION_COOKIE, { path: '/' });
		return false;
	}
	writeSession(cookies, secure, issuedAt, now);
	return true;
}

export function endSession(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
