<!-- 전개 채점 결과: ✅ / 🟡 덜 정리됨 / ❌ 항별로만 (정답 계수는 숨김). 수련 화면과 채점 놀이터가 같이 쓴다. -->
<script lang="ts">
	import { monomialToLatex, type ExpandGrade } from '@factor-dojo/engine';
	import MathView from './MathView.svelte';
	import { VERDICT_LABEL, TERM_STATUS_TEXT } from '#lib/messages.ts';

	let { grade }: { grade: ExpandGrade } = $props();

	const label = $derived(VERDICT_LABEL[grade.verdict === 'partial' ? 'notSimplified' : grade.verdict]);
</script>

<div class="result {grade.verdict}" role="status">
	<p class="verdict"><span aria-hidden="true">{label.icon}</span> {label.text}</p>
	{#if grade.verdict === 'correct'}
		<p>정답!</p>
	{:else if grade.verdict === 'partial'}
		<p>같긴 한데 동류항을 더 정리할 수 있어.</p>
	{:else}
		<p>항별로 보면 (정답 계수는 아직 비밀):</p>
		<ul class="terms">
			{#each grade.terms as t, i (i)}
				<li class={t.status}>
					{#if t.mono.length === 0}
						상수항
					{:else}
						<MathView latex={monomialToLatex(t.mono)} /> 항
					{/if}
					: {t.status === 'match' ? '✔' : '✘'}
					{TERM_STATUS_TEXT[t.status]}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.result {
		border-left: 4px solid var(--line);
		padding: 0.3rem 0 0.3rem 0.9rem;
	}
	.result p {
		margin: 0.3rem 0;
	}
	.result.correct {
		border-color: var(--ok);
	}
	.result.partial {
		border-color: var(--partial);
	}
	.result.wrong {
		border-color: var(--wrong);
	}
	.verdict {
		font-weight: 700;
		font-size: 1.1rem;
	}
	.terms {
		margin: 0.2rem 0;
		padding-left: 1.2rem;
	}
	.terms li.match {
		color: var(--ok);
	}
	.terms li:not(.match) {
		color: var(--wrong);
	}
</style>
