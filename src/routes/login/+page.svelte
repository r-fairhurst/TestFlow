<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	let { form } = $props();
</script>

<svelte:head><title>login · testflow</title></svelte:head>

<form method="POST" action="?/login" class="panel login">
	<h2>Master password</h2>
	<!-- svelte-ignore a11y_autofocus -->
	<input type="password" name="password" autocomplete="current-password" autofocus required />
	{#if form?.error}<p class="error">{form.error}</p>{/if}
	<Button type="submit" variant="primary">unlock</Button>
</form>

<style>
	.login {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 300px;
		margin: 15vh auto 0;
		padding: 20px;
	}
</style>
