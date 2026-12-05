<!--
  인수분해 채점 결과: 판정(아이콘+글자) · 메시지 · 🟠❌ 일 때 전개 검산.
  수련 화면과 실험실 채점 놀이터가 같이 쓴다.
-->
<script lang="ts">
	import { astToLatex, compareExpansion, type FactorGrade, type Poly } from '@factor-dojo/engine';
	import MathView from './MathView.svelte';
	import { VERDICT_LABEL } from '#lib/messages.ts';
	import { rowsLatex } from '#lib/expansion.ts';

	let {
		grade,
		problem,
		onchecklist,
	}: {
		grade: FactorGrade;
		problem: Poly;
		/** 있으면 🟡 덜 묶음일 때 "다 쪼갰나?" 카드 버튼을 보여준다 */
		onchecklist?: () => void;
	} = $props();

	const label = $derived(VERDICT_LABEL[grade.verdict]);
	const rows = $derived(
		grade.verdict === 'signFlip' || grade.verdict === 'wrong' ? compareExpansion(problem, grade.expansion) : [],
	);
</script>

<div class="result {grade.verdict}" role="status">
	<p class="verdict"><span aria-hidden="true">{label.icon}</span> {label.text}</p>

	{#if grade.verdict === 'correct'}
		<p>정답!</p>
		{#each grade.notes as note, i (i)}
			<p class="note">참고: <MathView latex={astToLatex(note.factor)} /> 안을 정리하면 더 깔끔해.</p>
		{/each}
	{:else if grade.verdict === 'partial'}
		{#each grade.issues as issue, i (i)}
			{#if issue.kind === 'notProduct'}
				<p>값은 같은데 아직 곱의 꼴이 아니야. 더 인수분해해 봐.</p>
			{:else if issue.kind === 'reducible'}
				<p>맞긴 한데 더 쪼갤 수 있어: <MathView latex={astToLatex(issue.factor)} /></p>
			{:else if issue.kind === 'constantNotPulled'}
				<p>맞긴 한데 공통인 수를 앞으로 더 묶을 수 있어: <MathView latex={astToLatex(issue.factor)} /></p>
			{:else if issue.kind === 'unknownFactor'}
				<p class="warn">
					⚠️ 정답 칸에 없는 인수야: <MathView latex={astToLatex(issue.factor)} /> — 정답 칸의 식이 덜 묶였을 수도 있어.
				</p>
			{/if}
		{/each}
		{#if onchecklist}
			<button class="link" type="button" onclick={onchecklist}>📋 다 쪼갰나? 카드</button>
		{/if}
	{:else}
		<p>{grade.verdict === 'signFlip' ? '전개하면 부호가 반대야.' : '전개하면 문제와 달라.'}</p>
	{/if}

	{#if rows.length > 0}
		<div class="check">
			<p class="check-title">전개해서 확인 (다른 항은 표시됨)</p>
			<div class="check-row">
				<span class="tag">문제</span>
				<MathView latex={rowsLatex(rows, 'problem')} />
			</div>
			<div class="check-row">
				<span class="tag">내 답 전개</span>
				<MathView latex={rowsLatex(rows, 'answer')} />
			</div>
		</div>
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
	.result.signFlip {
		border-color: var(--sign);
	}
	.result.wrong {
		border-color: var(--wrong);
	}
	.verdict {
		font-weight: 700;
		font-size: 1.1rem;
	}
	.note {
		color: var(--muted);
	}
	.warn {
		color: var(--sign);
	}
	.check {
		margin-top: 0.6rem;
		padding: 0.6rem 0.8rem;
		background: var(--bg);
		border-radius: 6px;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		overflow-x: auto;
	}
	.check-title {
		font-size: 0.85rem;
		color: var(--muted);
	}
	.check-row {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}
	.tag {
		font-size: 0.8rem;
		padding: 0.1rem 0.5rem;
		border-radius: 4px;
		background: var(--line);
		white-space: nowrap;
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
