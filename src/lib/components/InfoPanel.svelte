<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from './Button.svelte';
	import CopyButton from './CopyButton.svelte';
	import { confirmFirst } from '$lib/forms.js';
	import type { InfoKind, TestInfo } from '$lib/server/db/schema.js';

	let { kind, items }: { kind: InfoKind; items: TestInfo[] } = $props();

	let revealed = $state<Record<number, boolean>>({});
	let revealAll = $state(false);

	const isCred = $derived(kind === 'credential');
	const isUrl = (v: string) => /^https?:\/\//i.test(v);

	const copyAll = $derived(
		isCred
			? items.map((i) => `${i.value}:${i.secret}`).join('\n')
			: items.map((i) => i.value).join('\n')
	);

	const placeholders: Record<InfoKind, string> = {
		scope: 'one per line: https://app.example.com, example.com, 10.0.0.0/24',
		credential: ''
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
				<CopyButton text={copyAll} label={isCred ? 'copy all user:pass' : 'copy all'} />
			{/if}
		</div>
	</div>

	{#if items.length}
		<table>
			<thead>
				<tr>
					{#if isCred}
						<th>Role / label</th><th>Username</th><th>Password</th>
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
							<form method="POST" action="?/deleteInfo&view={kind}" use:enhance={confirmFirst(`Remove ${i.value}?`)}>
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
