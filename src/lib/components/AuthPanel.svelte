<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from './Button.svelte';
	import CopyButton from './CopyButton.svelte';
	import { confirmFirst, keep } from '$lib/forms.js';
	import { authFormat, findJwts, humanDuration, type DecodedJwt } from '$lib/jwt.js';
	import type { TestInfo } from '$lib/server/db/schema.js';

	let { items, creds = [] }: { items: TestInfo[]; creds?: TestInfo[] } = $props();

	/** Warn this long before expiry. */
	const SOON_MS = 5 * 60 * 1000;

	// Ticks so expiry status updates live without a reload.
	let now = $state(Date.now());
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(t);
	});

	let expanded = $state<Record<number, boolean>>({});
	let showClaims = $state<Record<number, boolean>>({});
	let replacing = $state<Record<number, boolean>>({});

	const credLabel = (c: TestInfo) => (c.note ? `${c.value} (${c.note})` : c.value);

	type Parsed = { item: TestInfo; format: string; jwts: DecodedJwt[]; expiresAt: number | null };
	const parsed = $derived<Parsed[]>(
		items.map((item) => {
			const jwts = findJwts(item.value);
			const exps = jwts.map((j) => j.expiresAt).filter((e): e is number => e !== null);
			const fmt = authFormat(item.value);
			return {
				item,
				jwts,
				// With several JWTs (e.g. a cookie header), the first to expire decides.
				expiresAt: exps.length ? Math.min(...exps) : null,
				format: jwts.length && fmt !== 'jwt' ? `${fmt} · jwt` : fmt
			};
		})
	);

	type Status = { cls: 'ok' | 'warn' | 'bad' | 'none'; text: string };
	function status(p: Parsed): Status {
		if (!p.jwts.length) return { cls: 'none', text: 'no expiry info' };
		if (p.expiresAt === null) return { cls: 'none', text: 'jwt · no exp claim' };
		const left = p.expiresAt - now;
		if (left <= 0) return { cls: 'bad', text: `expired ${humanDuration(left)} ago` };
		return { cls: left < SOON_MS ? 'warn' : 'ok', text: `expires in ${humanDuration(left)}` };
	}

	const expiredCount = $derived(parsed.filter((p) => p.expiresAt !== null && p.expiresAt <= now).length);

	const fmtTime = (ms: number | null) => (ms === null ? '—' : new Date(ms).toLocaleString());
	const json = (o: unknown) => JSON.stringify(o, null, 2);
</script>

<div class="panel">
	<div class="toolbar">
		<span class="muted">
			{items.length} {items.length === 1 ? 'entry' : 'entries'}
			{#if expiredCount}<span class="bad-text"> · {expiredCount} expired</span>{/if}
		</span>
	</div>

	{#if parsed.length}
		{#each parsed as p (p.item.id)}
			{@const i = p.item}
			{@const st = status(p)}
			<div class="entry" class:expired={st.cls === 'bad'}>
				<div class="entry-head">
					<span class="label">{i.note || 'untitled'}</span>
					<span class="tag">{p.format}</span>
					<span class="tag status {st.cls}" title={p.expiresAt ? fmtTime(p.expiresAt) : ''}>{st.text}</span>
					<span class="spacer"></span>
					<form method="POST" action="?/setInfoUser&view=auth" use:enhance={keep}>
						<input type="hidden" name="id" value={i.id} />
						<select
							name="user_id"
							value={i.user_id ?? ''}
							onchange={(e) => e.currentTarget.form?.requestSubmit()}
							aria-label="User"
						>
							<option value="">no user</option>
							{#each creds as c (c.id)}
								<option value={c.id}>{credLabel(c)}</option>
							{/each}
						</select>
					</form>
					<div class="row-actions">
						{#if p.jwts.length}
							<Button variant="ghost" onclick={() => (showClaims[i.id] = !showClaims[i.id])}>
								{showClaims[i.id] ? 'hide claims' : 'claims'}
							</Button>
						{/if}
						<Button variant="ghost" onclick={() => (replacing[i.id] = !replacing[i.id])}>
							{replacing[i.id] ? 'cancel' : 'replace'}
						</Button>
						<form
							method="POST"
							action="?/deleteInfo&view=auth"
							use:enhance={confirmFirst(`Remove ${i.note || 'this auth entry'}?`)}
						>
							<input type="hidden" name="id" value={i.id} />
							<Button type="submit" variant="ghost" aria-label="Remove">×</Button>
						</form>
					</div>
				</div>

				<div class="value-row">
					<button
						type="button"
						class="value"
						class:open={expanded[i.id]}
						title="Click to expand"
						onclick={() => (expanded[i.id] = !expanded[i.id])}>{i.value}</button
					>
					<CopyButton text={i.value} />
				</div>

				{#if replacing[i.id]}
					<form
						method="POST"
						action="?/setInfoValue&view=auth"
						use:enhance={() =>
							async ({ update, result }) => {
								await update({ reset: false });
								if (result.type === 'success') replacing[i.id] = false;
							}}
						class="replace"
					>
						<input type="hidden" name="id" value={i.id} />
						<textarea name="value" rows="2" placeholder="new token / cookie" required></textarea>
						<Button type="submit" variant="primary">save</Button>
					</form>
				{/if}

				{#if showClaims[i.id]}
					{#each p.jwts as j, n (n)}
						<div class="claims">
							<div class="claims-meta muted">
								{#if p.jwts.length > 1}<span>jwt {n + 1}</span>{/if}
								<span>alg {String(j.header.alg ?? '?')}</span>
								<span>issued {fmtTime(j.issuedAt)}</span>
								<span>expires {fmtTime(j.expiresAt)}</span>
								{#if j.payload.sub !== undefined}<span>sub {String(j.payload.sub)}</span>{/if}
							</div>
							<pre>{json(j.payload)}</pre>
						</div>
					{/each}
				{/if}
			</div>
		{/each}
	{:else}
		<p class="empty">Nothing here yet.</p>
	{/if}

	<form method="POST" action="?/addInfo&view=auth" use:enhance class="add">
		<input type="hidden" name="kind" value="auth" />
		<input name="note" placeholder="label (e.g. admin session)" autocomplete="off" class="label-input" />
		<textarea
			name="value"
			rows="2"
			placeholder="JWT, Bearer …, Cookie: session=…, or any header / token"
			required
		></textarea>
		<select name="user_id" aria-label="User">
			<option value="">no user</option>
			{#each creds as c (c.id)}
				<option value={c.id}>{credLabel(c)}</option>
			{/each}
		</select>
		<Button type="submit" variant="primary">add</Button>
	</form>
</div>

<style>
	.toolbar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 6px 12px;
		border-bottom: 1px solid var(--border-color);
	}
	.entry {
		padding: 10px 12px;
		border-bottom: 1px solid var(--border-color);
		box-shadow: inset 2px 0 0 transparent;
	}
	.entry:hover {
		background: var(--surface-hover);
	}
	.entry.expired {
		box-shadow: inset 2px 0 0 var(--danger);
	}
	.entry-head {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}
	.label {
		font-weight: 600;
	}
	.spacer {
		flex: 1;
	}
	.status.ok {
		border-color: var(--accent-color);
		color: var(--accent-color);
	}
	.status.warn {
		border-color: #d29922;
		color: #d29922;
	}
	.status.bad {
		border-color: var(--danger);
		color: var(--danger);
	}
	.status.none {
		color: var(--text-dim);
	}
	.bad-text {
		color: var(--danger);
	}
	.row-actions {
		display: flex;
		gap: 2px;
	}
	.value-row {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin-top: 6px;
	}
	.value {
		flex: 1;
		min-width: 0;
		text-align: left;
		font: inherit;
		font-size: 12px;
		color: var(--text-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		cursor: pointer;
	}
	.value.open {
		white-space: pre-wrap;
		word-break: break-all;
	}
	.value-row :global(.copy) {
		opacity: 0;
	}
	.entry:hover .value-row :global(.copy),
	.value-row :global(.copy.copied) {
		opacity: 1;
	}
	.replace {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		margin-top: 8px;
	}
	.replace textarea {
		flex: 1;
	}
	.claims {
		margin-top: 8px;
		padding-left: 8px;
		border-left: 2px solid var(--border-strong);
	}
	.claims-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		font-size: 12px;
	}
	pre {
		margin-top: 4px;
		font-size: 12px;
		color: var(--text-color);
		white-space: pre-wrap;
		word-break: break-all;
	}
	.add {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		padding: 12px;
		border-top: 1px solid var(--border-color);
	}
	.add textarea {
		flex: 2;
	}
	.label-input {
		flex: 1;
	}
</style>
