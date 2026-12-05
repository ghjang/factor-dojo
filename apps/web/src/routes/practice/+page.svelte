<!--
  수련 화면 (2단계): 문제 → 종이에 풀기 → 입력 → 채점 → 풀이.
  한 화면에 문제 하나, 메뉴·통계 없음 (PLAN.md 5-2).
  이 화면은 특정 유형을 모른다. 유형은 등록부(SKILLS)에서 고른다 (?skill=ID, 없으면 첫 유형).
  기록·세트·패스·포기는 3단계. 지금은 새로고침하면 처음부터.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { parse, gradeFactorization, gradeExpansion, type FactorGrade, type ExpandGrade } from '@factor-dojo/engine';
	import {
		SKILLS,
		SPLIT_CHECKLIST,
		DIFFICULTIES,
		getSkill,
		generateProblem,
		randomSeed,
		type Difficulty,
		type Problem,
	} from '@factor-dojo/skills';
	import AnswerInput from '#lib/ui/AnswerInput.svelte';
	import MathView from '#lib/ui/MathView.svelte';
	import RichText from '#lib/ui/RichText.svelte';
	import CardView from '#lib/ui/CardView.svelte';
	import StepSolution from '#lib/ui/StepSolution.svelte';
	import FactorFeedback from '#lib/ui/FactorFeedback.svelte';
	import ExpandFeedback from '#lib/ui/ExpandFeedback.svelte';
	import Modal from '#lib/ui/Modal.svelte';

	// 주소의 ?skill= 은 브라우저에서만 읽는다 (미리 만들 때는 첫 유형)
	let skillId = $state(SKILLS[0]!.id);
	const skill = $derived(getSkill(skillId) ?? SKILLS[0]!);

	type Phase = 'intro' | 'solve';
	let phase = $state<Phase>('intro');
	let difficulty = $state<Difficulty>(1);
	let problem = $state<Problem | null>(null);

	let answer = $state('');
	let grade = $state<FactorGrade | ExpandGrade | null>(null);
	/** 첫 제출 판정 (성적 기준. 3단계부터 기록) */
	let firstVerdict = $state<string | null>(null);
	let hintsShown = $state(0);
	let solutionOpen = $state(false);

	let introOpen = $state(false);
	let checklistOpen = $state(false);

	const answerAst = $derived.by(() => {
		const r = answer.trim() === '' ? null : parse(answer);
		return r && r.ok ? r.ast : null;
	});
	const solved = $derived(grade?.verdict === 'correct');

	/** 도우미 버튼: 문제에 쓰인 문자 + 거듭제곱·괄호·부호 */
	const keys = $derived(problem ? [...problem.target.variables(), '^2', '^3', '(', ')', '+', '-'] : []);

	function newProblem() {
		problem = generateProblem(skill, randomSeed(), difficulty);
		answer = '';
		grade = null;
		firstVerdict = null;
		hintsShown = 0;
		solutionOpen = false;
	}

	function submit() {
		if (!problem || !answerAst || solved) return;
		grade =
			problem.grading === 'factor'
				? gradeFactorization(problem.target, problem.factorization!, answerAst)
				: gradeExpansion(problem.target, answerAst);
		firstVerdict ??= grade.verdict;
	}

	function start() {
		phase = 'solve';
		if (!problem) newProblem();
	}

	function setDifficulty(d: Difficulty) {
		if (d === difficulty) return;
		difficulty = d;
		newProblem();
	}

	onMount(() => {
		const id = page.url.searchParams.get('skill');
		if (id && getSkill(id)) skillId = id;
	});
</script>

<svelte:head>
	<title>수련 · factor-dojo</title>
</svelte:head>

<div class="practice">
	<header class="bar">
		<a class="home" href={resolve('/')} aria-label="홈으로">←</a>
		<span class="skill"><b>{skill.id}</b> {skill.name}</span>
		{#if phase === 'solve'}
			<span class="levels" role="group" aria-label="난이도">
				{#each DIFFICULTIES as d (d)}
					<button type="button" aria-pressed={difficulty === d} onclick={() => setDifficulty(d)}>{d}</button>
				{/each}
			</span>
			<button type="button" class="icon-btn" onclick={() => (introOpen = true)}>📖 소개</button>
		{/if}
	</header>

	<main>
		{#if phase === 'intro'}
			<section class="paper">
				<p class="eyebrow">새 유형</p>
				<CardView card={skill.intro} />
			</section>
			<section class="paper">
				<CardView card={SPLIT_CHECKLIST} icon="📋" />
			</section>
			<div class="actions">
				<button type="button" class="primary" onclick={start}>시작</button>
			</div>
		{:else if problem}
			<section class="paper problem" aria-label="문제">
				<p class="ask">{problem.grading === 'factor' ? '인수분해해 봐' : '전개해 봐'}</p>
				<div class="expr"><MathView latex={problem.promptLatex} display /></div>
			</section>

			<section class="paper">
				<AnswerInput
					id="answer"
					label="답"
					placeholder={problem.grading === 'factor' ? '예: (x+2)(x-3)' : '예: x^2-5x-24'}
					bind:value={answer}
					onsubmit={submit}
					{keys}
					disabled={solved}
					large
				/>

				<div class="actions">
					{#if !solved}
						<button type="button" class="primary" onclick={submit} disabled={!answerAst}>채점</button>
						<button
							type="button"
							class="secondary"
							onclick={() => hintsShown++}
							disabled={hintsShown >= problem.hints.length}
						>
							💡 힌트 {hintsShown}/{problem.hints.length}
						</button>
					{:else}
						<button type="button" class="primary" onclick={newProblem}>다음 문제 ▶</button>
					{/if}
				</div>

				{#if hintsShown > 0}
					<ol class="hints" aria-label="힌트">
						{#each problem.hints.slice(0, hintsShown) as hint, i (i)}
							<li><span class="hint-no">💡 {i + 1}</span> <RichText content={hint} /></li>
						{/each}
					</ol>
				{/if}

				{#if grade}
					{#if 'issues' in grade}
						<FactorFeedback {grade} problem={problem.target} onchecklist={() => (checklistOpen = true)} />
					{:else}
						<ExpandFeedback {grade} />
					{/if}
					{#if firstVerdict && firstVerdict !== 'correct' && solved}
						<p class="fixed">고쳐서 정답 👍</p>
					{/if}
				{/if}

				{#if grade && !solutionOpen}
					<div class="actions">
						<button type="button" class="secondary" onclick={() => (solutionOpen = true)}>📝 풀이 보기</button>
						{#if !solved}
							<button type="button" class="ghost" onclick={newProblem}>다음 문제 ▶</button>
						{/if}
					</div>
				{/if}
			</section>

			{#if solutionOpen}
				<section class="paper">
					<h2 class="section-title">단계별 풀이</h2>
					{#key problem}
						<StepSolution steps={problem.solution} onchecklist={() => (checklistOpen = true)} />
					{/key}
					{#if !solved}
						<div class="actions">
							<button type="button" class="ghost" onclick={newProblem}>다음 문제 ▶</button>
						</div>
					{/if}
				</section>
			{/if}
		{/if}
	</main>
</div>

<Modal bind:open={introOpen} label="소개 카드">
	<CardView card={skill.intro} />
	<hr />
	<CardView card={SPLIT_CHECKLIST} icon="📋" />
</Modal>

<Modal bind:open={checklistOpen} label="다 쪼갰나? 카드">
	<CardView card={SPLIT_CHECKLIST} icon="📋" />
</Modal>

<style>
	.practice {
		min-height: 100dvh;
		/* 옅은 모눈: 연습장 느낌 */
		background-image:
			linear-gradient(var(--grid) 1px, transparent 1px),
			linear-gradient(90deg, var(--grid) 1px, transparent 1px);
		background-size: 24px 24px;
	}
	.bar {
		max-width: 40rem;
		margin: 0 auto;
		padding: 0.7rem 1rem 0.3rem;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem 0.7rem;
		color: var(--muted);
	}
	.home {
		color: var(--muted);
		text-decoration: none;
		font-size: 1.3rem;
		padding: 0 0.3rem;
	}
	.skill {
		color: var(--fg);
	}
	.levels {
		margin-left: auto;
		display: inline-flex;
		gap: 0.25rem;
		align-items: center;
	}
	.levels::before {
		content: '난이도';
		font-size: 0.85rem;
		margin-right: 0.2rem;
	}
	.levels button {
		width: 2rem;
		height: 2rem;
		border: 1px solid var(--line);
		border-radius: 50%;
		background: var(--card);
		color: var(--fg);
		cursor: pointer;
	}
	.levels button[aria-pressed='true'] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-fg);
	}
	.icon-btn {
		border: none;
		background: none;
		color: var(--accent);
		cursor: pointer;
		padding: 0.2rem;
	}
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 0.5rem 1rem 4rem;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.paper {
		background: var(--card);
		border: 1px solid var(--line);
		border-radius: 12px;
		padding: 1rem 1.1rem;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.eyebrow {
		margin: 0;
		font-size: 0.85rem;
		color: var(--accent);
		font-weight: 600;
	}
	.problem {
		align-items: center;
		padding: 1.2rem 1rem 1.4rem;
	}
	.ask {
		margin: 0;
		color: var(--muted);
		font-size: 0.95rem;
	}
	.expr {
		font-size: var(--math-problem);
		max-width: 100%;
		overflow-x: auto;
	}
	.expr :global(.katex-display) {
		margin: 0.2rem 0;
	}
	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	.primary,
	.secondary,
	.ghost {
		padding: 0.55rem 1.4rem;
		border-radius: 8px;
		cursor: pointer;
		touch-action: manipulation;
	}
	.primary {
		border: none;
		background: var(--accent);
		color: var(--accent-fg);
		font-weight: 600;
	}
	.primary:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.secondary {
		border: 1px solid var(--line);
		background: var(--card);
		color: var(--fg);
	}
	.secondary:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.ghost {
		border: none;
		background: none;
		color: var(--muted);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.hints {
		list-style: none;
		margin: 0;
		padding: 0.6rem 0.8rem;
		background: var(--bg);
		border-radius: 8px;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	.hint-no {
		font-size: 0.85rem;
		color: var(--muted);
		white-space: nowrap;
	}
	.fixed {
		margin: 0;
		color: var(--ok);
	}
	.section-title {
		margin: 0;
		font-size: 1.05rem;
	}
	hr {
		border: none;
		border-top: 1px solid var(--line);
		margin: 1rem 0;
	}
</style>
