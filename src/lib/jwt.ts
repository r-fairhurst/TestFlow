/** Client-safe helpers for spotting and decoding JWTs inside arbitrary auth values. */

export type DecodedJwt = {
	token: string;
	header: Record<string, unknown>;
	payload: Record<string, unknown>;
	/** Expiry as epoch milliseconds, if the token has a numeric `exp`. */
	expiresAt: number | null;
	issuedAt: number | null;
};

export type AuthFormat = 'jwt' | 'bearer' | 'cookie' | 'header' | 'token';

// header.payload.signature, where header and payload are base64url JSON objects ("eyJ" = '{"').
const JWT_RE = /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g;

function b64urlJson(part: string): Record<string, unknown> | null {
	try {
		const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
		const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
		const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
		const obj = JSON.parse(new TextDecoder().decode(bytes));
		return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
	} catch {
		return null;
	}
}

const seconds = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v * 1000 : null);

export function decodeJwt(token: string): DecodedJwt | null {
	const [h, p] = token.split('.');
	const header = b64urlJson(h ?? '');
	const payload = b64urlJson(p ?? '');
	if (!header || !payload) return null;
	return { token, header, payload, expiresAt: seconds(payload.exp), issuedAt: seconds(payload.iat) };
}

/** Every JWT found anywhere in the value (bare, "Bearer …", cookie strings, headers). */
export function findJwts(value: string): DecodedJwt[] {
	return [...value.matchAll(JWT_RE)]
		.map((m) => decodeJwt(m[0]))
		.filter((j): j is DecodedJwt => j !== null);
}

/** Best guess at what kind of auth value this is, for display only. */
export function authFormat(value: string): AuthFormat {
	const v = value.trim();
	if (/^bearer\s+/i.test(v)) return 'bearer';
	if (/^(set-)?cookie\s*:/i.test(v)) return 'cookie';
	if (/^[\w-]+\s*:\s*\S/.test(v)) return 'header';
	if (/^[^\s=;]+=[^;]*(;\s*[^\s=;]+=?[^;]*)*;?$/.test(v)) return 'cookie';
	if (findJwts(v).some((j) => j.token === v)) return 'jwt';
	return 'token';
}

/** "3h 12m", "45s", "2d 4h" */
export function humanDuration(ms: number): string {
	const s = Math.floor(Math.abs(ms) / 1000);
	const d = Math.floor(s / 86400);
	const h = Math.floor((s % 86400) / 3600);
	const m = Math.floor((s % 3600) / 60);
	if (d) return `${d}d ${h}h`;
	if (h) return `${h}h ${m}m`;
	if (m) return `${m}m ${s % 60}s`;
	return `${s}s`;
}
