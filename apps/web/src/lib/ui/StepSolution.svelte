<!-- 단계별 풀이: "다음 단계"로 한 단계씩 펼친다 (PLAN.md 3-3) -->
<script lang="ts">
	import type { SolutionStep } from '@factor-dojo/skills';
	import BlockView from './BlockView.svelte';

	let {
		steps,
		onchecklist,
		all = false,
	}: {
		steps: readonly SolutionStep[];
		onchecklist?: () => void;
		/** 처음부터 다 펼친다 (실험실용) */
		all?: boolean;
	} = $props();

	// 처음 값만 쓴다. 문제가 바뀌면 부모가 {#key} 로 새로 만든다
	// svelte-ignore state_referenced_locally
	let shown = $state(all ? steps.length : 1);
</script>

<section class="solution" aria-label="단계별 풀이">
	<ol>
		{#each steps.slice(0, shown) as step, i (i)}
			<li>
				<h3><span class="num">{i + 1}</span> {step.title}</h3>
				{#each step.blocks as block, j (j)}
					<BlockView {block} {onchecklist} />
				{/each}
			</li>
		{/each}
	</ol>
	{#if shown < steps.length}
		<div class="more">
			<button type="button" class="step" onclick={() => shown++}>다음 단계 ({shown}/{steps.length})</button>
			<button type="button" class="all" onclick={() => (shown = steps.length)}>다 보기</button>
		</div>
	{/if}
</section>

<style>
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	li {
		border-left: 3px solid var(--accent-soft);
		padding-left: 0.8rem;
	}
	h3 {
		margin: 0 0 0.2rem;
		font-size: 1rem;
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}
	.num {
		display: inline-grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-fg);
		font-size: 0.85rem;
	}
	.more {
		display: flex;
		gap: 0.6rem;
		margin-top: 0.8rem;
	}
	.step {
		padding: 0.45rem 1.1rem;
		border: 1px solid var(--accent);
		border-radius: 8px;
		background: var(--card);
		color: var(--accent);
		cursor: pointer;
	}
	.all {
		background: none;
		border: none;
		color: var(--muted);
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
