<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '$lib/components/Button.svelte';
	import Progress from '$lib/components/Progress.svelte';
	import { confirmFirst } from '$lib/forms.js';

	let { data, form } = $props();
	let editing = $state(false);
</script>

<svelte:head><title>{data.client.name} · testflow</title></svelte:head>

<div class="crumbs"><a href="/">clients</a> /</div>
<div class="head">
	<h1>{data.client.name}</h1>
	<div class="actions">
		<Button variant="ghost" onclick={() => (editing = !editing)}>{editing ? 'close' : 'edit'}</Button>
		<form
			method="POST"
			action="?/delete"
			use:enhance={confirmFirst(`Delete ${data.client.name} and all of its tests?`)}
		>
			<Button type="submit" variant="ghost" class="danger">delete</Button>
		</form>
	</div>
</div>

{#if editing}
	<form
		method="POST"
		action="?/update"
		class="panel edit"
		use:enhance={() =>
			async ({ result, update }) => {
				await update({ reset: false });
				if (result.type === 'success') editing = false;
			}}
	>
		<label>name <input name="name" value={data.client.name} required /></label>
		<label>notes <textarea name="notes" rows="5">{data.client.notes}</textarea></label>
		{#if form?.error}<p class="error">{form.error}</p>{/if}
		<div><Button type="submit" variant="primary">save</Button></div>
	</form>
{:else if data.client.notes}
	<p class="notes">{data.client.notes}</p>
{/if}

<section>
	<h2>New test</h2>
	<form method="POST" action="?/createTest" use:enhance class="new">
		<input name="name" placeholder="test name, e.g. Q1 portal" autocomplete="off" required />
		<select name="category" required>
			{#each data.categories as c (c.category)}
				<option value={c.category}>{c.name}</option>
			{/each}
		</select>
		<Button type="submit" variant="primary" disabled={!data.categories.length}>create</Button>
	</form>
	{#if form?.testError}<p class="error">{form.testError}</p>{/if}
</section>

<section>
	<h2>Tests</h2>
	<div class="panel">
		{#if data.tests.length}
			<table>
				<thead>
					<tr><th>Name</th><th>Category</th><th>Status</th><th>Progress</th><th>Created</th></tr>
				</thead>
				<tbody>
					{#each data.tests as t (t.id)}
						<tr class="row">
							<td><a href="/tests/{t.id}">{t.name}</a></td>
							<td><span class="tag">{t.category}</span></td>
							<td>
								<span class="tag" class:ok={t.status === 'complete'}>
									{t.status === 'complete' ? 'complete' : 'active'}
								</span>
							</td>
							<td><Progress done={t.closed} total={t.total} /></td>
							<td class="dim">{t.created_at.slice(0, 10)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<p class="empty">No tests for this client yet.</p>
		{/if}
	</div>
</section>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16px;
	}
	.actions {
		display: flex;
		gap: 4px;
	}
	.actions :global(.danger:hover) {
		color: var(--danger);
		border-color: var(--danger);
	}
	.edit {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
		margin-bottom: 24px;
	}
	.edit label {
		display: flex;
		flex-direction: column;
		gap: 4px;
		color: var(--text-muted);
	}
	.notes {
		white-space: pre-wrap;
		color: var(--text-muted);
		border-left: 2px solid var(--border-strong);
		padding-left: 12px;
		margin-bottom: 24px;
	}
	section {
		margin-bottom: 32px;
	}
	h2 {
		margin-bottom: 8px;
	}
	.new {
		display: flex;
		gap: 8px;
	}
	.new input {
		flex: 1;
		max-width: 360px;
	}
</style>
