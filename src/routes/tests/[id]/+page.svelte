<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Button from '$lib/components/Button.svelte';
	import Progress from '$lib/components/Progress.svelte';
	import InfoPanel from '$lib/components/InfoPanel.svelte';
	import NotesPanel from '$lib/components/NotesPanel.svelte';
	import AuthPanel from '$lib/components/AuthPanel.svelte';
	import { keep, confirmFirst } from '$lib/forms.js';
	import type { Task } from '$lib/server/db/schema.js';

	let { data, form } = $props();

	type Filter = 'all' | 'open' | 'closed';
	let filter = $state<Filter>('all');
	let openNotes = $state<Record<number, boolean>>({});

	const closedCount = $derived(data.tasks.filter((t) => t.status !== 'todo').length);

	const sections = $derived.by(() => {
		const map = new Map<string, Task[]>();
		for (const t of data.tasks) {
			if (!map.has(t.section)) map.set(t.section, []);
			map.get(t.section)!.push(t);
		}
		return [...map].map(([name, list]) => ({
			name,
			tasks: list,
			closed: list.filter((t) => t.status !== 'todo').length,
			shown: list.filter(
				(t) => filter === 'all' || (filter === 'open') === (t.status === 'todo')
			)
		}));
	});

	const complete = $derived(data.test.status === 'complete');

	type View = 'checklist' | 'scope' | 'credential' | 'variable' | 'auth' | 'notes';
	const VIEWS: View[] = ['checklist', 'scope', 'credential', 'variable', 'auth', 'notes'];
	// Kept in the URL (?view=scope) so it survives form posts, reloads and re-login.
	const view = $derived.by<View>(() => {
		const v = page.url.searchParams.get('view') as View;
		return VIEWS.includes(v) ? v : 'checklist';
	});
	const viewHref = (v: View) => (v === 'checklist' ? page.url.pathname : `?view=${v}`);
	const infoOf = (kind: View) => data.info.filter((i) => i.kind === kind);
	const notedCount = $derived(data.tasks.filter((t) => t.notes.trim()).length);
</script>

<svelte:head><title>{data.test.name} · testflow</title></svelte:head>

<div class="crumbs">
	<a href="/">clients</a> / <a href="/clients/{data.client.id}">{data.client.name}</a> /
</div>

<div class="head">
	<div class="title">
		<h1>{data.test.name}</h1>
		<span class="tag">{data.test.category}</span>
		{#if complete}<span class="tag ok">complete</span>{/if}
	</div>
	<div class="actions">
		<form method="POST" action="?/setTestStatus" use:enhance={keep}>
			<Button type="submit" variant="ghost" name="status" value={complete ? 'in_progress' : 'complete'}>
				{complete ? 'reopen' : 'mark complete'}
			</Button>
		</form>
		<form method="POST" action="?/deleteTest" use:enhance={confirmFirst(`Delete test "${data.test.name}"?`)}>
			<Button type="submit" variant="ghost" class="danger">delete</Button>
		</form>
	</div>
</div>

<div class="layout">
<aside>
	<nav class="side">
		<a class="item" class:active={view === 'checklist'} href={viewHref('checklist')} data-sveltekit-noscroll>
			checklist <span class="dim">{closedCount}/{data.tasks.length}</span>
		</a>
		{#if view === 'checklist'}
			<div class="sub">
				{#each sections as s, i (s.name)}
					<a href="#sec-{i}" class:full={s.closed === s.tasks.length}>
						<span class="sub-name">{s.name}</span>
						<span class="dim">{s.closed}/{s.tasks.length}</span>
					</a>
				{/each}
			</div>
		{/if}
		<a class="item" class:active={view === 'scope'} href={viewHref('scope')} data-sveltekit-noscroll>
			scope <span class="dim">{infoOf('scope').length}</span>
		</a>
		<a class="item" class:active={view === 'credential'} href={viewHref('credential')} data-sveltekit-noscroll>
			creds <span class="dim">{infoOf('credential').length}</span>
		</a>
		<a class="item" class:active={view === 'variable'} href={viewHref('variable')} data-sveltekit-noscroll>
			variables <span class="dim">{infoOf('variable').length}</span>
		</a>
		<a class="item" class:active={view === 'auth'} href={viewHref('auth')} data-sveltekit-noscroll>
			auth <span class="dim">{infoOf('auth').length}</span>
		</a>
		<a class="item" class:active={view === 'notes'} href={viewHref('notes')} data-sveltekit-noscroll>
			notes <span class="dim">{notedCount + (data.test.notes.trim() ? 1 : 0)}</span>
		</a>
	</nav>
</aside>

<div class="content">
{#if view === 'notes'}
	<NotesPanel notes={data.test.notes} tasks={data.tasks} />
{:else if view === 'auth'}
	<AuthPanel items={infoOf('auth')} creds={infoOf('credential')} />
	{#if form?.infoError}<p class="error">{form.infoError}</p>{/if}
{:else if view !== 'checklist'}
	<InfoPanel kind={view} items={infoOf(view)} creds={infoOf('credential')} scopes={infoOf('scope')} />
	{#if form?.infoError}<p class="error">{form.infoError}</p>{/if}
{:else}
<div class="bar">
	<Progress done={closedCount} total={data.tasks.length} wide />
	<div class="filters">
		{#each ['all', 'open', 'closed'] as const as f (f)}
			<button class:active={filter === f} onclick={() => (filter = f)}>{f}</button>
		{/each}
	</div>
</div>

{#each sections as s, i (s.name)}
	{#if s.shown.length}
		<details open class="section" id="sec-{i}">
			<summary>
				<span class="name">{s.name}</span>
				<span class="count" class:full={s.closed === s.tasks.length}>{s.closed}/{s.tasks.length}</span>
			</summary>
			<ul>
				{#each s.shown as t (t.id)}
					<li id="task-{t.id}" class:done={t.status === 'done'} class:na={t.status === 'na'}>
						<form method="POST" action="?/setStatus" use:enhance={keep}>
							<input type="hidden" name="id" value={t.id} />
							<button
								class="check"
								name="status"
								value={t.status === 'done' ? 'todo' : 'done'}
								aria-label={t.status === 'done' ? 'Mark as not done' : 'Mark as done'}
							>
								{t.status === 'done' ? '✓' : t.status === 'na' ? '–' : ''}
							</button>
						</form>

						<div class="body">
							<div class="task-title">{t.title}</div>
							{#if t.description}<div class="desc">{t.description}</div>{/if}
							{#if openNotes[t.id]}
								<form method="POST" action="?/saveNotes" use:enhance={keep} class="notes">
									<input type="hidden" name="id" value={t.id} />
									<textarea name="notes" rows="4" placeholder="notes, evidence, affected hosts…">{t.notes}</textarea>
									<div><Button type="submit">save notes</Button></div>
								</form>
							{:else if t.notes}
								<div class="note-preview">{t.notes}</div>
							{/if}
						</div>

						<div class="row-actions">
							<Button variant="ghost" onclick={() => (openNotes[t.id] = !openNotes[t.id])}>
								{openNotes[t.id] ? 'close' : t.notes ? 'notes•' : 'notes'}
							</Button>
							<form method="POST" action="?/setStatus" use:enhance={keep}>
								<input type="hidden" name="id" value={t.id} />
								<Button type="submit" variant="ghost" name="status" value={t.status === 'na' ? 'todo' : 'na'}>
									n/a
								</Button>
							</form>
							{#if t.custom}
								<form method="POST" action="?/deleteTask" use:enhance={confirmFirst(`Delete "${t.title}"?`)}>
									<input type="hidden" name="id" value={t.id} />
									<Button type="submit" variant="ghost" aria-label="Delete task">×</Button>
								</form>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
{/each}

{#if !data.tasks.length}
	<p class="empty panel">This test has no tasks. Add one below.</p>
{/if}

<section class="add">
	<h2>Add task</h2>
	<form method="POST" action="?/addTask" use:enhance class="add-form">
		<input name="section" placeholder="section" list="sections" autocomplete="off" />
		<datalist id="sections">
			{#each sections as s (s.name)}<option value={s.name}></option>{/each}
		</datalist>
		<input name="title" placeholder="task" autocomplete="off" required class="grow" />
		<input name="description" placeholder="description (optional)" autocomplete="off" class="grow" />
		<Button type="submit" variant="primary">add</Button>
	</form>
	{#if form?.taskError}<p class="error">{form.taskError}</p>{/if}
</section>
{/if}
</div>
</div>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		margin-bottom: 16px;
	}
	.title {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.actions {
		display: flex;
		gap: 4px;
	}
	.actions :global(.danger:hover) {
		color: var(--danger);
		border-color: var(--danger);
	}

	.layout {
		display: grid;
		grid-template-columns: 200px minmax(0, 1fr);
		gap: 24px;
		align-items: start;
	}
	aside {
		position: sticky;
		top: 16px;
	}
	.side {
		display: flex;
		flex-direction: column;
		border-left: 1px solid var(--border-color);
	}
	.item {
		display: flex;
		justify-content: space-between;
		padding: 6px 12px;
		margin-left: -1px;
		border-left: 1px solid transparent;
		color: var(--text-muted);
		text-align: left;
		cursor: pointer;
	}
	.item:hover {
		text-decoration: none;
		color: #fff;
		background: var(--surface-hover);
	}
	.item.active {
		color: #fff;
		border-left-color: var(--accent-color);
	}
	.sub {
		display: flex;
		flex-direction: column;
		padding: 2px 0 8px;
	}
	.sub a {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		padding: 3px 12px 3px 24px;
		font-size: 12px;
		color: var(--text-muted);
	}
	.sub a.full .sub-name {
		color: var(--text-dim);
	}
	.sub-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.section,
	li {
		scroll-margin-top: 16px;
	}
	li:target {
		background: var(--surface-hover);
		box-shadow: inset 2px 0 0 var(--accent-color);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 24px;
		margin-bottom: 24px;
	}
	.bar > :global(:first-child) {
		flex: 1;
	}
	.filters {
		display: flex;
		border: 1px solid var(--border-color);
	}
	.filters button {
		padding: 3px 12px;
		color: var(--text-muted);
		cursor: pointer;
	}
	.filters button + button {
		border-left: 1px solid var(--border-color);
	}
	.filters button.active {
		background: var(--surface-hover);
		color: #fff;
	}

	.section {
		border: 1px solid var(--border-color);
		background: var(--surface);
		margin-bottom: 12px;
	}
	summary {
		display: flex;
		justify-content: space-between;
		padding: 8px 12px;
		cursor: pointer;
		list-style: none;
		user-select: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary .name {
		font-size: 11px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-muted);
	}
	summary .name::before {
		content: '▾ ';
		color: var(--text-dim);
	}
	details:not([open]) summary .name::before {
		content: '▸ ';
	}
	.count {
		color: var(--text-dim);
		font-size: 12px;
	}
	.count.full {
		color: var(--accent-color);
	}

	ul {
		border-top: 1px solid var(--border-color);
	}
	li {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		padding: 9px 12px;
		border-bottom: 1px solid var(--border-color);
	}
	li:last-child {
		border-bottom: none;
	}
	li:hover {
		background: var(--surface-hover);
	}

	.check {
		width: 16px;
		height: 16px;
		margin-top: 2px;
		border: 1px solid var(--border-strong);
		display: grid;
		place-items: center;
		font-size: 11px;
		line-height: 1;
		cursor: pointer;
		color: #000;
	}
	.check:hover {
		border-color: var(--accent-color);
	}
	li.done .check {
		background: var(--accent-color);
		border-color: var(--accent-color);
	}
	li.na .check {
		color: var(--text-muted);
	}

	.body {
		flex: 1;
		min-width: 0;
	}
	li.done .task-title {
		color: var(--text-muted);
		text-decoration: line-through;
		text-decoration-color: var(--text-dim);
	}
	li.na .task-title {
		color: var(--text-dim);
	}
	.desc {
		color: var(--text-muted);
		font-size: 12px;
		white-space: pre-wrap;
		margin-top: 2px;
	}
	li.done .desc,
	li.na .desc {
		color: var(--text-dim);
	}
	.notes {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 8px;
	}
	.note-preview {
		margin-top: 6px;
		padding-left: 8px;
		border-left: 2px solid var(--border-strong);
		font-size: 12px;
		color: var(--text-muted);
		white-space: pre-wrap;
	}

	.row-actions {
		display: flex;
		gap: 2px;
		opacity: 0.35;
	}
	li:hover .row-actions {
		opacity: 1;
	}

	.add {
		margin-top: 32px;
	}
	.add h2 {
		margin-bottom: 8px;
	}
	.add-form {
		display: flex;
		gap: 8px;
	}
	.add-form input:first-child {
		width: 160px;
	}
	.grow {
		flex: 1;
	}
</style>
