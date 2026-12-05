<!-- 겹쳐 보는 창 (소개 카드, "다 쪼갰나?" 카드). 브라우저 기본 <dialog> 를 쓴다 -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { open = $bindable(false), label, children }: { open?: boolean; label: string; children: Snippet } = $props();

	let dialog: HTMLDialogElement | undefined = $state();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	aria-label={label}
	onclose={() => (open = false)}
	onclick={(e) => {
		// 바깥(배경)을 누르면 닫는다
		if (e.target === dialog) open = false;
	}}
>
	<div class="body">
		{@render children()}
		<div class="actions">
			<button type="button" onclick={() => (open = false)}>닫기</button>
		</div>
	</div>
</dialog>

<style>
	dialog {
		border: 1px solid var(--line);
		border-radius: 12px;
		padding: 0;
		background: var(--card);
		color: var(--fg);
		width: min(40rem, calc(100vw - 1.5rem));
		max-height: calc(100dvh - 2rem);
	}
	dialog::backdrop {
		background: rgba(30, 28, 24, 0.35);
	}
	.body {
		padding: 1.1rem 1.2rem 1rem;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		margin-top: 0.8rem;
	}
	.actions button {
		padding: 0.45rem 1.3rem;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: var(--bg);
		cursor: pointer;
	}
</style>
