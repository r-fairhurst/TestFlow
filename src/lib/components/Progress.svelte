<script lang="ts">
	let { done, total, wide = false }: { done: number; total: number; wide?: boolean } = $props();
	const pct = $derived(total ? Math.round((done / total) * 100) : 0);
</script>

<div class="progress" class:wide>
	<div class="bar"><div class="fill" class:full={pct === 100} style:width="{pct}%"></div></div>
	<span class="label">{done}/{total}</span>
</div>

<style>
	.progress {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.bar {
		width: 120px;
		height: 4px;
		background: var(--border-color);
	}
	.wide .bar {
		flex: 1;
		width: auto;
	}
	.fill {
		height: 100%;
		background: var(--text-muted);
	}
	.fill.full {
		background: var(--accent-color);
	}
	.label {
		color: var(--text-muted);
		font-size: 12px;
		min-width: 48px;
	}
</style>
