import type { SubmitFunction } from '@sveltejs/kit';

/** Enhance without resetting the form, so text fields keep what was saved. */
export const keep: SubmitFunction = () => async ({ update }) => update({ reset: false });

/** Ask before submitting a destructive form. */
export const confirmFirst =
	(message: string): SubmitFunction =>
	({ cancel }) => {
		if (!confirm(message)) cancel();
	};

/** Read a positive integer field from form data, or null. */
export function intField(data: FormData, key: string): number | null {
	const n = Number(data.get(key));
	return Number.isInteger(n) && n > 0 ? n : null;
}

export function textField(data: FormData, key: string): string {
	return String(data.get(key) ?? '').trim();
}
