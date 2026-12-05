<!-- 글 조각(글자 + 줄 안 수식)을 그린다. skills 의 Rich 타입 -->
<script lang="ts">
	import type { Rich } from '@factor-dojo/skills';
	import MathView from './MathView.svelte';

	let { content }: { content: Rich } = $props();
</script>

{#each content as part, i (i)}{#if typeof part === 'string'}{part}{:else}<MathView latex={part.math} />{/if}{/each}
