<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>templates · testflow</title></svelte:head>

<h1>Templates</h1>
<p class="muted intro">
	Each category is a JSON file in <code>src/lib/data/templates/</code>. Bump <code>version</code> after
	editing to reload it. Existing tests keep the tasks they were created with.
</p>

<div class="panel">
	<table>
		<thead>
			<tr><th>Category</th><th>Name</th><th>Sections</th><th>Tasks</th><th>Version</th></tr>
		</thead>
		<tbody>
			{#each data.templates as t (t.category)}
				<tr class="row">
					<td><span class="tag">{t.category}</span></td>
					<td><a href="/templates/{t.category}">{t.name}</a></td>
					<td class="muted">{t.sections}</td>
					<td class="muted">{t.tasks}</td>
					<td class="dim">v{t.version}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.intro {
		margin: 8px 0 24px;
	}
	code {
		color: var(--text-color);
	}
</style>
