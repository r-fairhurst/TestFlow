<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '$lib/components/Button.svelte';
	import Progress from '$lib/components/Progress.svelte';

	let { data, form } = $props();
</script>

<div class="head">
	<h1>Clients</h1>
	<form method="POST" action="?/create" use:enhance class="new">
		<input name="name" placeholder="new client name" autocomplete="off" required />
		<Button type="submit" variant="primary">add client</Button>
	</form>
</div>
{#if form?.error}<p class="error">{form.error}</p>{/if}

{#if data.active.length}
	<section>
		<h2>In progress</h2>
		<div class="panel">
			<table>
				<tbody>
					{#each data.active as t (t.id)}
						<tr class="row">
							<td><a href="/tests/{t.id}">{t.name}</a></td>
							<td><a href="/clients/{t.client_id}" class="muted">{t.client_name}</a></td>
							<td><span class="tag">{t.category}</span></td>
							<td class="right"><Progress done={t.closed} total={t.total} /></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
{/if}

<section>
	<h2>All clients</h2>
	<div class="panel">
		{#if data.clients.length}
			<table>
				<thead>
					<tr><th>Name</th><th>Tests</th><th>Active</th><th>Added</th></tr>
				</thead>
				<tbody>
					{#each data.clients as c (c.id)}
						<tr class="row">
							<td><a href="/clients/{c.id}">{c.name}</a></td>
							<td class="muted">{c.tests}</td>
							<td class:muted={!c.active}>{c.active}</td>
							<td class="dim">{c.created_at.slice(0, 10)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<p class="empty">No clients yet. Add one above.</p>
		{/if}
	</div>
</section>

{#if !data.templateCount}
	<p class="error">No templates loaded. Check src/lib/data/templates/.</p>
{/if}

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		margin-bottom: 24px;
	}
	.new {
		display: flex;
		gap: 8px;
	}
	.new input {
		width: 240px;
	}
	section {
		margin-bottom: 32px;
	}
	h2 {
		margin-bottom: 8px;
	}
	.right {
		width: 1%;
	}
</style>
