<!-- 카드 하나 (소개 카드, "다 쪼갰나?" 카드) -->
<script lang="ts">
	import type { Card } from '@factor-dojo/skills';
	import BlockView from './BlockView.svelte';

	let { card, icon = '' }: { card: Card; icon?: string } = $props();
</script>

<article class="card-view">
	<h2>{#if icon}<span aria-hidden="true">{icon}</span> {/if}{card.title}</h2>
	{#each card.blocks as block, i (i)}
		<BlockView {block} />
	{/each}
</article>

<style>
	h2 {
		margin: 0 0 0.4rem;
		font-size: 1.2rem;
	}
</style>
