<script lang="ts">
	let { data } = $props();
	const t = $derived(data.template);
</script>

<svelte:head><title>{t.name} · testflow</title></svelte:head>

<div class="crumbs"><a href="/templates">templates</a> /</div>
<div class="head">
	<h1>{t.name}</h1>
	<span class="tag">{t.category}</span>
	<span class="dim">v{t.version}</span>
</div>
{#if t.description}<p class="muted desc">{t.description}</p>{/if}

{#each t.sections as s (s.name)}
	<div class="panel section">
		<h2>{s.name}</h2>
		<ul>
			{#each s.tasks as task, i (i)}
				<li>
					<div>{task.name}</div>
					{#if task.description}<div class="muted small">{task.description}</div>{/if}
				</li>
			{/each}
		</ul>
	</div>
{/each}

<style>
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.desc {
		margin: 6px 0 24px;
	}
	.section {
		margin-bottom: 12px;
	}
	h2 {
		padding: 8px 12px;
		border-bottom: 1px solid var(--border-color);
	}
	li {
		padding: 8px 12px;
		border-bottom: 1px solid var(--border-color);
	}
	li:last-child {
		border-bottom: none;
	}
	.small {
		font-size: 12px;
		white-space: pre-wrap;
	}
</style>
