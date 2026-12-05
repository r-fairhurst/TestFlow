<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from './Button.svelte';
	import CopyButton from './CopyButton.svelte';
	import { confirmFirst, keep } from '$lib/forms.js';
	import type { InfoKind, TestInfo } from '$lib/server/db/schema.js';

	let {
		kind,
		items,
		creds = [],
		scopes = []
	}: { kind: InfoKind; items: TestInfo[]; creds?: TestInfo[]; scopes?: TestInfo[] } = $props();

	let revealed = $state<Record<number, boolean>>({});
	let revealAll = $state(false);

	const isCred = $derived(kind === 'credential');
	const isVar = $derived(kind === 'variable');
	const credLabel = (c: TestInfo) => (c.note ? `${c.value} (${c.note})` : c.value);
	const isUrl = (v: string) => /^https?:\/\//i.test(v);

	const copyAll = $derived(
		isCred
			? items.map((i) => `${i.value}:${i.secret}`).join('\n')
			: isVar
				? items.map((i) => `${i.note}=${i.value}`).join('\n')
				: items.map((i) => i.value).join('\n')
	);

	const placeholders: Record<InfoKind, string> = {
		scope: 'one per line: https://app.example.com, example.com, 10.0.0.0/24',
		credential: '',
		variable: '',
		auth: ''
	};
</script>

<div class="panel">
	<div class="toolbar">
		<span class="muted">{items.length} {items.length === 1 ? 'entry' : 'entries'}</span>
		<div class="tools">
			{#if isCred && items.length}
				<button type="button" class="link" onclick={() => (revealAll = !revealAll)}>
					{revealAll ? 'hide passwords' : 'show passwords'}
				</button>
			{/if}
			{#if items.length}
				<CopyButton
					text={copyAll}
					label={isCred ? 'copy all user:pass' : isVar ? 'copy all name=value' : 'copy all'}
				/>
			{/if}
		</div>
	</div>

	{#if items.length}
		<table>
			<thead>
				<tr>
					{#if isCred}
						<th>Role / label</th><th>Username</th><th>Password</th><th>Scope</th>
					{:else if isVar}
						<th>Name</th><th>Value</th><th>User</th>
					{:else}
						<th>Target</th><th>Note</th>
					{/if}
					<th></th>
				</tr>
			</thead>
			<tbody>
				{#each items as i (i.id)}
					<tr class="row">
						{#if isCred}
							<td class="muted">{i.note}</td>
							<td>
								<div class="cell"><span class="val">{i.value}</span><CopyButton text={i.value} /></div>
							</td>
							<td>
								<div class="cell">
									<button
										type="button"
										class="val secret"
										title="Click to show/hide"
										onclick={() => (revealed[i.id] = !revealed[i.id])}
									>
										{revealAll || revealed[i.id] ? i.secret : '•'.repeat(Math.min(i.secret.length, 12))}
									</button>
									<CopyButton text={i.secret} />
								</div>
							</td>
							<td class="user">
								<form method="POST" action="?/setInfoScope&view={kind}" use:enhance={keep}>
									<input type="hidden" name="id" value={i.id} />
									<select
										name="scope_id"
										value={i.scope_id ?? ''}
										onchange={(e) => e.currentTarget.form?.requestSubmit()}
										aria-label="Scope"
									>
										<option value="">—</option>
										{#each scopes as sc (sc.id)}
											<option value={sc.id}>{sc.value}</option>
										{/each}
									</select>
								</form>
							</td>
						{:else if isVar}
							<td>
								<div class="cell"><span class="val name">{i.note}</span><CopyButton text={i.note} /></div>
							</td>
							<td>
								<div class="cell"><span class="val">{i.value}</span><CopyButton text={i.value} /></div>
							</td>
							<td class="user">
								<form method="POST" action="?/setInfoUser&view={kind}" use:enhance={keep}>
									<input type="hidden" name="id" value={i.id} />
									<select
										name="user_id"
										value={i.user_id ?? ''}
										onchange={(e) => e.currentTarget.form?.requestSubmit()}
									>
										<option value="">—</option>
										{#each creds as c (c.id)}
											<option value={c.id}>{credLabel(c)}</option>
										{/each}
									</select>
								</form>
							</td>
						{:else}
							<td>
								<div class="cell">
									{#if isUrl(i.value)}
										<a class="val" href={i.value} target="_blank" rel="noreferrer">{i.value}</a>
									{:else}
										<span class="val">{i.value}</span>
									{/if}
									<CopyButton text={i.value} />
								</div>
							</td>
							<td class="muted">{i.note}</td>
						{/if}
						<td class="del">
							<form
								method="POST"
								action="?/deleteInfo&view={kind}"
								use:enhance={confirmFirst(`Remove ${isVar ? i.note : i.value}?`)}
							>
								<input type="hidden" name="id" value={i.id} />
								<Button type="submit" variant="ghost" aria-label="Remove">×</Button>
							</form>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{:else}
		<p class="empty">Nothing here yet.</p>
	{/if}

	<form method="POST" action="?/addInfo&view={kind}" use:enhance class="add">
		<input type="hidden" name="kind" value={kind} />
		{#if isCred}
			<input name="note" placeholder="role / label" autocomplete="off" />
			<input name="value" placeholder="username" autocomplete="off" required />
			<input name="secret" placeholder="password" autocomplete="off" />
			<select name="scope_id" aria-label="Scope">
				<option value="">no scope</option>
				{#each scopes as sc (sc.id)}
					<option value={sc.id}>{sc.value}</option>
				{/each}
			</select>
		{:else if isVar}
			<input name="note" placeholder="name" autocomplete="off" required />
			<input name="value" placeholder="value" autocomplete="off" required />
			<select name="user_id">
				<option value="">no user</option>
				{#each creds as c (c.id)}
					<option value={c.id}>{credLabel(c)}</option>
				{/each}
			</select>
		{:else}
			<textarea name="value" rows="2" placeholder={placeholders[kind]} required></textarea>
			<input name="note" placeholder="note (optional, applies to all)" autocomplete="off" />
		{/if}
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
	.tools {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.link {
		color: var(--text-muted);
		font-size: 12px;
		cursor: pointer;
	}
	.link:hover {
		color: #fff;
		text-decoration: underline;
	}
	.cell {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.val {
		word-break: break-all;
		text-align: left;
	}
	.secret {
		cursor: pointer;
		font: inherit;
		color: var(--text-color);
	}
	.cell :global(.copy) {
		opacity: 0;
	}
	tr:hover .cell :global(.copy),
	.cell :global(.copy.copied) {
		opacity: 1;
	}
	.del {
		width: 1%;
	}
	.name {
		font-weight: 600;
	}
	.user select {
		width: 100%;
		max-width: 260px;
		text-overflow: ellipsis;
	}
	.add {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		padding: 12px;
		border-top: 1px solid var(--border-color);
	}
	.add input,
	.add textarea {
		flex: 1;
	}
</style>
