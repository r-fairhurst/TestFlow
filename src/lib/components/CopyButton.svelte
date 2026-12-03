<script lang="ts">
	let { text, label = 'copy' }: { text: string; label?: string } = $props();
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout>;

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// navigator.clipboard needs a secure context (localhost is fine, a LAN IP is not).
			const el = document.createElement('textarea');
			el.value = text;
			el.style.position = 'fixed';
			el.style.opacity = '0';
			document.body.appendChild(el);
			el.select();
			document.execCommand('copy');
			el.remove();
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 1200);
	}
</script>

<button type="button" class="copy" class:copied onclick={copy} title="Copy to clipboard">
	{copied ? 'copied' : label}
</button>

<style>
	.copy {
		border: 1px solid transparent;
		padding: 0 6px;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 12px;
		white-space: nowrap;
		min-width: 52px;
	}
	.copy:hover {
		border-color: var(--border-strong);
		color: #fff;
	}
	.copied,
	.copied:hover {
		color: var(--accent-color);
		border-color: var(--accent-color);
	}
</style>
