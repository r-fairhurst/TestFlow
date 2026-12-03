<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	const { children } = $props();

	const onTemplates = $derived(page.url.pathname.startsWith('/templates'));
	const onLogin = $derived(page.url.pathname === '/login');
</script>

<svelte:head>
	<title>testflow</title>
</svelte:head>

<header>
	<a href="/" class="brand">testflow<span>_</span></a>
	{#if !onLogin}
		<nav>
			<a href="/" class:active={!onTemplates}>clients</a>
			<a href="/templates" class:active={onTemplates}>templates</a>
		</nav>
		<form method="POST" action="/login?/logout" class="logout">
			<button type="submit">lock</button>
		</form>
	{/if}
</header>

<main>
	{@render children()}
</main>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 32px;
		height: 44px;
		padding: 0 24px;
		border-bottom: 1px solid var(--border-color);
	}
	.brand {
		text-decoration: none !important;
		font-weight: 700;
		color: #fff;
		letter-spacing: 0.02em;
	}
	.brand span {
		color: var(--accent-color);
	}
	nav {
		display: flex;
		gap: 20px;
		height: 100%;
	}
	nav a {
		display: flex;
		align-items: center;
		color: var(--text-muted);
		border-bottom: 1px solid transparent;
		margin-bottom: -1px;
	}
	nav a.active {
		color: #fff;
		border-bottom-color: var(--accent-color);
	}
	.logout {
		margin-left: auto;
	}
	.logout button {
		color: var(--text-muted);
		cursor: pointer;
	}
	.logout button:hover {
		color: #fff;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	main {
		max-width: 1080px;
		margin: 0 auto;
		padding: 28px 24px 80px;
	}
</style>
