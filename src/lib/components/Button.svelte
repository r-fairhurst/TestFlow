<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = HTMLButtonAttributes & {
		variant?: 'default' | 'primary' | 'danger' | 'ghost';
		children?: Snippet;
	};

	let { variant = 'default', type = 'button', class: cls, children, ...rest }: Props = $props();
</script>

<button {type} class={['btn', variant, cls]} {...rest}>{@render children?.()}</button>

<style>
	.btn {
		border: 1px solid var(--border-strong);
		background: var(--surface);
		color: var(--text-color);
		padding: 6px 12px;
		font: inherit;
		cursor: pointer;
		white-space: nowrap;
	}
	.btn:hover {
		border-color: var(--text-muted);
		color: #fff;
	}
	.btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.primary {
		background: var(--accent-color);
		border-color: var(--accent-color);
		color: #000;
		font-weight: 600;
	}
	.primary:hover {
		filter: brightness(1.1);
		color: #000;
		border-color: var(--accent-color);
	}
	.danger:hover {
		border-color: var(--danger);
		color: var(--danger);
	}
	.ghost {
		border-color: transparent;
		background: transparent;
		color: var(--text-muted);
		padding: 2px 6px;
	}
	.ghost:hover {
		border-color: var(--border-strong);
	}
</style>
