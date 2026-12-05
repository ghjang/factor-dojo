<!--
  1단계: 채점 놀이터.
  정답 식을 직접 치면 그걸 전개한 문제가 만들어지고, 내 답을 쳐서 판정·검산을 확인한다.
  기록은 남기지 않는다 (기록은 3단계부터).
-->
<script lang="ts">
	import {
		parse,
		toPoly,
		astToLatex,
		polyToLatex,
		factorizationOf,
		gradeFactorization,
		gradeExpansion,
		type Ast,
		type Poly,
		type FactorGrade,
		type ExpandGrade,
	} from '@factor-dojo/engine';
	import AnswerInput from '#lib/ui/AnswerInput.svelte';
	import MathView from '#lib/ui/MathView.svelte';
	import FactorFeedback from '#lib/ui/FactorFeedback.svelte';
	import ExpandFeedback from '#lib/ui/ExpandFeedback.svelte';

	type Mode = 'factor' | 'expand';
	let mode = $state<Mode>('factor');

	// --- 인수분해 ---
	let expectedSrc = $state('2(x-3)(x+3)');
	let answerSrc = $state('');
	let factorResult = $state<FactorGrade | null>(null);

	// --- 전개 ---
	let expandProblemSrc = $state('(x+3)(x-8)');
	let expandAnswerSrc = $state('');
	let expandResult = $state<ExpandGrade | null>(null);

	function astOf(src: string): Ast | null {
		const r = parse(src);
		return r.ok ? r.ast : null;
	}

	const expectedAst = $derived(astOf(expectedSrc));
	const factorProblem: Poly | null = $derived(expectedAst ? toPoly(expectedAst) : null);
	/** 정답 칸이 곱의 꼴이 아니면 경고 */
	const expectedNotProduct = $derived(
		expectedAst !== null && expectedAst.kind === 'sum' && expectedAst.terms.length >= 2,
	);
	const answerAst = $derived(astOf(answerSrc));

	const expandProblemAst = $derived(astOf(expandProblemSrc));
	const expandAnswerAst = $derived(astOf(expandAnswerSrc));

	function submitFactor() {
		if (!expectedAst || !answerAst || !factorProblem) return;
		factorResult = gradeFactorization(factorProblem, factorizationOf(expectedAst), answerAst);
	}

	function submitExpand() {
		if (!expandProblemAst || !expandAnswerAst) return;
		expandResult = gradeExpansion(toPoly(expandProblemAst), expandAnswerAst);
	}

	// --- 미리 넣어 보는 예시 (PLAN.md 2-2 판정표 + 예전 데이터 정오표) ---
	const factorPresets: { expected: string; answer: string; note: string }[] = [
		{ expected: '2(x-3)(x+3)', answer: '2(x-3)(x+3)', note: '정답' },
		{ expected: '2(x-3)(x+3)', answer: '-2(3-x)(x+3)', note: '부호 이동도 정답' },
		{ expected: '2(x-3)(x+3)', answer: '(2x-6)(x+3)', note: '상수 덜 묶음' },
		{ expected: '2(x-3)(x+3)', answer: '2(x^2-9)', note: '더 쪼개짐' },
		{ expected: '2(x-3)(x+3)', answer: '2x^2-18', note: '문제 그대로' },
		{ expected: '2(x-3)(x+3)', answer: '2(3-x)(x+3)', note: '부호 실수' },
		{ expected: '2(x-3)(x+3)', answer: '2(x-9)(x+1)', note: '오답' },
		{ expected: '4(x+1)^2', answer: '(2x+2)^2', note: '상수 덜 묶음 (거듭제곱)' },
		{ expected: '(x-1)(x+1)(b-1)', answer: '(x^2-1)(b-1)', note: '더 쪼개짐' },
		{ expected: '(x-1)(x-2)(x^2-3x+3)', answer: '(x-1)(x-2)(x(x-3)+3)', note: '정답 + 정리 메모' },
		{ expected: '(a-b)(a-c)(b-c)', answer: '(a-b)(ab-c(a+b-c))', note: '순환형, 덜 묶음' },
		{ expected: '(x-3y-2)(x-2y+1)', answer: 'x(x-5y-1)+(2y-1)(3x+2)', note: '예전 데이터의 틀린 답' },
	];

	const expandPresets: { problem: string; answer: string; note: string }[] = [
		{ problem: '(x+3)(x-8)', answer: 'x^2-5x-24', note: '정답' },
		{ problem: '(x+3)(x-8)', answer: '-24-5x+x^2', note: '항 순서 무관' },
		{ problem: '(x+3)(x-8)', answer: 'x^2+3x-8x-24', note: '덜 정리됨' },
		{ problem: '(x+3)(x-8)', answer: 'x^2-5x+24', note: '오답 (상수항)' },
		{ problem: '(a-b)^3', answer: 'a^3-3a^2b+3ab^2-b^3', note: '정답' },
		{ problem: '(2x+5y)(2x-5y)', answer: '4x^2-25y', note: '오답' },
	];

	function applyFactorPreset(p: (typeof factorPresets)[number]) {
		expectedSrc = p.expected;
		answerSrc = p.answer;
		submitFactor();
	}

	function applyExpandPreset(p: (typeof expandPresets)[number]) {
		expandProblemSrc = p.problem;
		expandAnswerSrc = p.answer;
		submitExpand();
	}

</script>

<svelte:head>
	<title>채점 놀이터 · 실험실 · factor-dojo</title>
</svelte:head>

<div class="tool">
	<div class="modes" role="tablist" aria-label="채점 방식">
		<button role="tab" aria-selected={mode === 'factor'} onclick={() => (mode = 'factor')}>인수분해</button>
		<button role="tab" aria-selected={mode === 'expand'} onclick={() => (mode = 'expand')}>전개</button>
	</div>

	{#if mode === 'factor'}
		<section class="card">
			<AnswerInput
				id="expected"
				label="정답 (완전히 인수분해한 식) — 이걸 전개해서 문제를 만들어"
				bind:value={expectedSrc}
				oninput={() => (factorResult = null)}
			/>
			{#if expectedNotProduct}
				<p class="warn">⚠️ 정답 칸엔 곱의 꼴로 써 줘.</p>
			{/if}
			{#if factorProblem}
				<div class="problem">
					<span class="tag">문제</span>
					<MathView latex={polyToLatex(factorProblem)} />
					<span class="muted">인수분해해 봐</span>
				</div>
			{/if}
		</section>

		<section class="card">
			<AnswerInput
				id="answer"
				label="내 답"
				placeholder="예: 2(x-3)(x+3)"
				bind:value={answerSrc}
				onsubmit={submitFactor}
				oninput={() => (factorResult = null)}
			/>
			<div class="actions">
				<button class="primary" onclick={submitFactor} disabled={!answerAst || !factorProblem}>채점</button>
				<span class="muted">Enter 로도 채점돼</span>
			</div>

			{#if factorResult && factorProblem}
				<FactorFeedback grade={factorResult} problem={factorProblem} />
			{/if}
		</section>

		<section class="presets">
			<h2>예시 넣어 보기</h2>
			<ul>
				{#each factorPresets as p (p.expected + p.answer)}
					<li>
						<button onclick={() => applyFactorPreset(p)}>
							<code>{p.answer}</code> <span class="muted">— {p.note}</span>
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{:else}
		<section class="card">
			<AnswerInput
				id="expand-problem"
				label="문제 (전개할 식)"
				bind:value={expandProblemSrc}
				oninput={() => (expandResult = null)}
			/>
			{#if expandProblemAst}
				<div class="problem">
					<span class="tag">문제</span>
					<MathView latex={astToLatex(expandProblemAst)} />
					<span class="muted">전개해 봐</span>
				</div>
			{/if}
		</section>

		<section class="card">
			<AnswerInput
				id="expand-answer"
				label="내 답"
				placeholder="예: x^2-5x-24"
				bind:value={expandAnswerSrc}
				onsubmit={submitExpand}
				oninput={() => (expandResult = null)}
			/>
			<div class="actions">
				<button class="primary" onclick={submitExpand} disabled={!expandAnswerAst || !expandProblemAst}
					>채점</button
				>
				<span class="muted">Enter 로도 채점돼</span>
			</div>

			{#if expandResult}
				<ExpandFeedback grade={expandResult} />
			{/if}
		</section>

		<section class="presets">
			<h2>예시 넣어 보기</h2>
			<ul>
				{#each expandPresets as p (p.problem + p.answer)}
					<li>
						<button onclick={() => applyExpandPreset(p)}>
							<code>{p.problem}</code> → <code>{p.answer}</code> <span class="muted">— {p.note}</span>
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<details class="syntax">
		<summary>입력 문법 요약</summary>
		<ul>
			<li>곱셈 기호는 생략: <code>2(x-3)(x+3)</code>, <code>ab(a-b)</code> (<code>*</code> 를 써도 돼)</li>
			<li>거듭제곱: <code>x^2</code>, <code>(x+1)^3</code>, 또는 <code>²</code> <code>³</code> 직접 입력</li>
			<li>괄호는 겹쳐도 되고 <code>[ ]</code> <code>{'{ }'}</code> 도 괄호로 써</li>
			<li>숫자는 문자 앞에: <code>2x</code> (<code>x2</code> 는 안 돼)</li>
			<li>부호는 식 맨 앞이나 여는 괄호 바로 뒤에만: <code>-(x-3)</code>, <code>(-x+1)</code></li>
		</ul>
	</details>
</div>

<style>
	.tool {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	h2 {
		font-size: 1rem;
		margin: 0 0 0.5rem;
	}
	.modes {
		display: flex;
		gap: 0.4rem;
	}
	.modes button {
		font: inherit;
		padding: 0.4rem 1rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--card);
		cursor: pointer;
	}
	.modes button[aria-selected='true'] {
		background: var(--accent);
		border-color: var(--accent);
		color: white;
	}
	.card {
		background: var(--card);
		border: 1px solid var(--line);
		border-radius: 10px;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.problem {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.tag {
		font-size: 0.8rem;
		padding: 0.1rem 0.5rem;
		border-radius: 4px;
		background: var(--line);
		color: var(--fg);
		white-space: nowrap;
	}
	.muted {
		color: var(--muted);
		font-size: 0.9rem;
	}
	.warn {
		color: var(--sign);
		margin: 0;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}
	button.primary {
		font: inherit;
		padding: 0.45rem 1.4rem;
		border: none;
		border-radius: 6px;
		background: var(--accent);
		color: white;
		cursor: pointer;
	}
	button.primary:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.presets ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.presets button {
		font: inherit;
		text-align: left;
		width: 100%;
		padding: 0.35rem 0.6rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--card);
		cursor: pointer;
	}
	.presets button:hover {
		border-color: var(--accent);
	}
	.syntax {
		color: var(--muted);
		font-size: 0.95rem;
	}
	code {
		font-family: var(--font-mono);
	}
</style>
