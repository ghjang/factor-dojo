<!--
  2단계: 생성기 미리보기 (PLAN.md 5-4).
  유형·난이도·시드 → 문제·정답·세부 패턴·힌트·단계별 풀이·소개 카드를 한눈에.
  등록부(SKILLS)를 그대로 읽으므로 유형이 늘면 자동으로 나온다. 기록은 남기지 않는다.
-->
<script lang="ts">
	import { astToLatex, parse } from '@factor-dojo/engine';
	import {
		SKILLS,
		SPLIT_CHECKLIST,
		DIFFICULTIES,
		getSkill,
		generateProblem,
		randomSeed,
		type Difficulty,
	} from '@factor-dojo/skills';
	import MathView from '#lib/ui/MathView.svelte';
	import RichText from '#lib/ui/RichText.svelte';
	import CardView from '#lib/ui/CardView.svelte';
	import StepSolution from '#lib/ui/StepSolution.svelte';

	let skillId = $state(SKILLS[0]!.id);
	let difficulty = $state<Difficulty>(1);
	let seed = $state(81723);

	const skill = $derived(getSkill(skillId) ?? SKILLS[0]!);
	const seedOk = $derived(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
	const result = $derived.by(() => {
		if (!seedOk) return null;
		try {
			return { ok: true as const, problem: generateProblem(skill, seed, difficulty) };
		} catch (e) {
			return { ok: false as const, error: String(e) };
		}
	});
	const answerLatex = $derived.by(() => {
		if (!result?.ok) return '';
		const r = parse(result.problem.answerText);
		return r.ok ? astToLatex(r.ast) : '';
	});
</script>

<svelte:head>
	<title>생성기 미리보기 · 실험실 · factor-dojo</title>
</svelte:head>

<div class="tool">
	<section class="controls">
		<label>
			유형
			<select bind:value={skillId}>
				{#each SKILLS as s (s.id)}
					<option value={s.id}>{s.id} {s.name}</option>
				{/each}
			</select>
		</label>
		<span class="group" role="group" aria-label="난이도">
			난이도
			{#each DIFFICULTIES as d (d)}
				<button type="button" aria-pressed={difficulty === d} onclick={() => (difficulty = d)}>{d}</button>
			{/each}
		</span>
		<label>
			시드
			<input type="number" min="0" max="4294967295" bind:value={seed} />
		</label>
		<span class="group">
			<button type="button" onclick={() => (seed = Math.max(0, seed - 1))} aria-label="이전 시드">◀</button>
			<button type="button" onclick={() => (seed = Math.min(0xffffffff, seed + 1))} aria-label="다음 시드">▶</button>
			<button type="button" onclick={() => (seed = randomSeed())}>🎲 무작위</button>
		</span>
	</section>

	{#if !seedOk}
		<p class="warn">⚠️ 시드는 0 ~ 4294967295 정수야.</p>
	{:else if result && !result.ok}
		<p class="warn">⚠️ 생성기 오류: {result.error}</p>
	{:else if result}
		{@const p = result.problem}
		<section class="card">
			<dl>
				<dt>문제</dt>
				<dd class="big"><MathView latex={p.promptLatex} /></dd>
				<dt>정답</dt>
				<dd><MathView latex={answerLatex} /> <code>{p.answerText}</code></dd>
				<dt>세부 패턴</dt>
				<dd><code>{p.pattern}</code> <span class="muted">(전체: {skill.patterns.join(' · ')})</span></dd>
				<dt>채점 방식</dt>
				<dd>{p.grading === 'factor' ? '인수분해' : '전개'} · 선수 유형 {skill.prerequisites.join(', ') || '없음'}</dd>
			</dl>
		</section>

		<section class="card">
			<h2>힌트</h2>
			<ol class="hints">
				{#each p.hints as hint, i (i)}
					<li><RichText content={hint} /></li>
				{/each}
			</ol>
		</section>

		<section class="card">
			<h2>단계별 풀이</h2>
			{#key p}
				<StepSolution steps={p.solution} all />
			{/key}
		</section>
	{/if}

	<details class="card">
		<summary>소개 카드</summary>
		<CardView card={skill.intro} />
	</details>
	<details class="card">
		<summary>다 쪼갰나? 카드 (공용)</summary>
		<CardView card={SPLIT_CHECKLIST} icon="📋" />
	</details>
</div>

<style>
	.tool {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
	}
	label,
	.group {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.95rem;
	}
	select,
	input,
	.controls button {
		padding: 0.3rem 0.55rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--card);
		color: var(--fg);
	}
	input {
		width: 8.5rem;
		font-family: var(--font-mono);
	}
	.controls button {
		cursor: pointer;
	}
	.controls button[aria-pressed='true'] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-fg);
	}
	.card {
		background: var(--card);
		border: 1px solid var(--line);
		border-radius: 10px;
		padding: 0.9rem 1rem;
	}
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1rem;
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.45rem 1rem;
		align-items: center;
	}
	dt {
		color: var(--muted);
		font-size: 0.9rem;
	}
	dd {
		margin: 0;
	}
	.big {
		font-size: 1.3rem;
	}
	.hints {
		margin: 0;
		padding-left: 1.3rem;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	summary {
		cursor: pointer;
		font-weight: 600;
	}
	details[open] summary {
		margin-bottom: 0.6rem;
	}
	.muted {
		color: var(--muted);
		font-size: 0.9rem;
	}
	.warn {
		color: var(--sign);
	}
	code {
		font-family: var(--font-mono);
	}
</style>
