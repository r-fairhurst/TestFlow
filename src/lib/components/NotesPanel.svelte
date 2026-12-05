<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from './Button.svelte';
	import CopyButton from './CopyButton.svelte';
	import { keep } from '$lib/forms.js';
	import type { Task } from '$lib/server/db/schema.js';

	let { notes, tasks }: { notes: string; tasks: Task[] } = $props();

	let draft = $state('');
	let saved = $state('');
	$effect.pre(() => {
		// Resync when the server value changes (after a save or navigation).
		draft = notes;
		saved = notes;
	});
	const dirty = $derived(draft !== saved);

	const sections = $derived.by(() => {
		const map = new Map<string, Task[]>();
		for (const t of tasks) {
			if (!t.notes.trim()) continue;
			if (!map.has(t.section)) map.set(t.section, []);
			map.get(t.section)!.push(t);
		}
		return [...map].map(([name, list]) => ({ name, tasks: list }));
	});
	const taskNoteCount = $derived(sections.reduce((n, s) => n + s.tasks.length, 0));

	const statusLabel = { todo: 'open', done: 'done', na: 'n/a' } as const;

	const copyAll = $derived(
		[
			notes.trim() && `# General\n\n${notes.trim()}`,
			...sections.map(
				(s) =>
					`# ${s.name}\n\n` +
					s.tasks.map((t) => `## ${t.title}\n\n${t.notes.trim()}`).join('\n\n')
			)
		]
			.filter(Boolean)
			.join('\n\n')
	);

	function saveShortcut(e: KeyboardEvent) {
		if ((e.ctrlKey || e.metaKey) && e.key === 's') {
			e.preventDefault();
			(e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		}
	}
</script>

<div class="panel">
	<div class="toolbar">
		<span class="label">General notes</span>
		<div class="tools">
			{#if dirty}<span class="muted">unsaved</span>{/if}
			{#if copyAll}<CopyButton text={copyAll} label="copy all as markdown" />{/if}
		</div>
	</div>
	<form method="POST" action="?/saveTestNotes&view=notes" use:enhance={keep} class="general">
		<textarea
			name="notes"
			rows="10"
			placeholder="anything that isn't tied to a single task: observations, todo, leads…"
			bind:value={draft}
			onkeydown={saveShortcut}
		></textarea>
		<div class="save">
			<span class="dim">ctrl+s to save</span>
			<Button type="submit" variant={dirty ? 'primary' : 'default'}>save</Button>
		</div>
	</form>
</div>

<div class="panel task-notes">
	<div class="toolbar">
		<span class="label">Checklist notes</span>
		<span class="muted">{taskNoteCount} {taskNoteCount === 1 ? 'task' : 'tasks'}</span>
	</div>
	{#if sections.length}
		{#each sections as s (s.name)}
			<div class="section-name">{s.name}</div>
			{#each s.tasks as t (t.id)}
				<div class="entry">
					<div class="entry-head">
						<a href="?view=checklist#task-{t.id}" class="task-title">{t.title}</a>
						<span class="tag" class:ok={t.status === 'done'}>{statusLabel[t.status]}</span>
						<span class="spacer"></span>
						<CopyButton text={t.notes} />
					</div>
					<div class="note">{t.notes}</div>
				</div>
			{/each}
		{/each}
	{:else}
		<p class="empty">No checklist notes yet. Notes added to tasks will show up here.</p>
	{/if}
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
	.label {
		font-size: 11px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-muted);
	}
	.general {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px;
	}
	.general textarea {
		width: 100%;
		resize: vertical;
	}
	.save {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 12px;
		font-size: 12px;
	}
	.task-notes {
		margin-top: 16px;
	}
	.section-name {
		padding: 10px 12px 4px;
		font-size: 11px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-dim);
	}
	.entry {
		padding: 8px 12px;
		border-bottom: 1px solid var(--border-color);
	}
	.entry:last-child {
		border-bottom: none;
	}
	.entry:hover {
		background: var(--surface-hover);
	}
	.entry-head {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.spacer {
		flex: 1;
	}
	.task-title {
		color: var(--text-color);
	}
	.entry-head :global(.copy) {
		opacity: 0;
	}
	.entry:hover .entry-head :global(.copy),
	.entry-head :global(.copy.copied) {
		opacity: 1;
	}
	.note {
		margin-top: 6px;
		padding-left: 8px;
		border-left: 2px solid var(--border-strong);
		font-size: 12px;
		color: var(--text-muted);
		white-space: pre-wrap;
		word-break: break-word;
	}
</style>
