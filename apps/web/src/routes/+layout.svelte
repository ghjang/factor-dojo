<script lang="ts">
	import 'katex/dist/katex.min.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<style>
	/* 1단계 임시 스타일. 글꼴(Pretendard)과 테마 3종은 2~3단계에서. */
	:global(:root) {
		--bg: #faf8f3;
		--fg: #222;
		--muted: #6b6b6b;
		--line: #ddd6c8;
		--card: #fffdf8;
		--accent: #2f6f8f;
		--ok: #2e7d32;
		--partial: #a07400;
		--sign: #c25e00;
		--wrong: #b3261e;
		--diff-bg: #ffe2dc;
	}
	:global(body) {
		margin: 0;
		background: var(--bg);
		color: var(--fg);
		font-family:
			system-ui,
			-apple-system,
			'Apple SD Gothic Neo',
			'Malgun Gothic',
			sans-serif;
		line-height: 1.5;
	}
</style>
