<!--
  풀이·카드 블록 하나를 그린다. 웹앱은 블록 타입만 안다 (특정 유형은 모른다).
  새 블록 타입이 생기면 여기에 그리는 법을 추가한다.
-->
<script lang="ts">
	import type { Block } from '@factor-dojo/skills';
	import MathView from './MathView.svelte';
	import RichText from './RichText.svelte';

	let { block, onchecklist }: { block: Block; onchecklist?: () => void } = $props();
</script>

{#if block.kind === 'text'}
	<p class="text"><RichText content={block.content} /></p>
{:else if block.kind === 'math'}
	<div class="math-line"><MathView latex={block.latex} display /></div>
{:else if block.kind === 'list'}
	<svelte:element this={block.ordered ? 'ol' : 'ul'} class="list">
		{#each block.items as item, i (i)}
			<li><RichText content={item} /></li>
		{/each}
	</svelte:element>
{:else if block.kind === 'pairTable'}
	<table class="pairs">
		<caption>
			곱이 <MathView latex={String(block.product)} />인 두 수 → 합이 <MathView latex={String(block.sum)} />?
		</caption>
		<thead>
			<tr><th scope="col">두 수</th><th scope="col">합</th><th scope="col"><span class="sr">맞나</span></th></tr>
		</thead>
		<tbody>
			{#each block.pairs as p, i (i)}
				<tr class:hit={i === block.hit}>
					<td><MathView latex={`${p.a},\\ ${p.b}`} /></td>
					<td><MathView latex={`${p.a + p.b}`} /></td>
					<td class="mark">{i === block.hit ? '✔ 이거야' : ''}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{:else if block.kind === 'factorCheck'}
	<ul class="check">
		{#each block.rows as row, i (i)}
			<li><MathView latex={row.latex} /> <span class="note"><RichText content={row.note} /></span></li>
		{/each}
	</ul>
	{#if onchecklist}
		<button class="link" type="button" onclick={onchecklist}>📋 다 쪼갰나? 카드</button>
	{/if}
{/if}

<style>
	.text {
		margin: 0.4rem 0;
	}
	.math-line {
		overflow-x: auto;
		padding: 0.3rem 0;
	}
	.list {
		margin: 0.4rem 0;
		padding-left: 1.4rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	.pairs {
		border-collapse: collapse;
		margin: 0.5rem 0;
		min-width: 14rem;
	}
	.pairs caption {
		text-align: left;
		padding-bottom: 0.3rem;
		color: var(--muted);
		font-size: 0.95rem;
	}
	.pairs th,
	.pairs td {
		padding: 0.25rem 0.8rem;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.pairs th {
		font-weight: 600;
		font-size: 0.9rem;
		color: var(--muted);
	}
	.pairs tr.hit td {
		background: var(--hit-bg);
		font-weight: 600;
	}
	.mark {
		color: var(--ok);
		white-space: nowrap;
		font-size: 0.9rem;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	.check {
		list-style: none;
		margin: 0.4rem 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.check li::before {
		content: '✔ ';
		color: var(--ok);
	}
	.note {
		color: var(--muted);
	}
	.link {
		background: none;
		border: none;
		padding: 0.2rem 0;
		color: var(--accent);
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
