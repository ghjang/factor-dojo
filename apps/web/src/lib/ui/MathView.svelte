<!-- LaTeX 한 줄을 KaTeX 로 그린다. 서버 렌더링(미리 만들기)에서도 동작한다. -->
<script lang="ts">
	import katex from 'katex';

	let { latex, display = false }: { latex: string; display?: boolean } = $props();

	const html = $derived(
		katex.renderToString(latex, {
			displayMode: display,
			throwOnError: false,
			// 검산 표시에서 다른 항을 강조할 때 \htmlClass 만 허용한다
			trust: (ctx) => ctx.command === '\\htmlClass',
			strict: 'ignore',
		}),
	);
</script>

<span class="math">{@html html}</span>

<style>
	.math :global(.katex) {
		font-size: 1.25em;
	}
	.math :global(.diff) {
		background: var(--diff-bg);
		border-radius: 3px;
		padding: 0 2px;
	}
</style>
