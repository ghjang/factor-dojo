// M05: x² + bx + c (PLAN.md 3-1)
// 인수 (x + p)(x + q) 를 먼저 고르고 전개해서 문제를 만든다 (PLAN.md 3-2).
//
// 난이도
//   1: 문자 x, |p|, |q| ≤ 7
//   2: 문자 x·a·t 중 하나, |p|, |q| ≤ 12
//   3: 두 문자 x² + bxy + cy² (또는 a, b), |p|, |q| ≤ 12
//
// 빼는 것: p = q (완전제곱식, M03), p = −q (합차, M04), 0 (공통인수, M01).
// 세부 패턴: b와 c의 부호 (b+c+, b-c+, b+c-, b-c-). 패턴을 먼저 고르게 골라서 쏠림을 막는다.

import { parse, polyToLatex, astToLatex, factorizationOf, toPoly } from '@factor-dojo/engine';
import { pairTable } from './pairs.ts';
import { m, type Difficulty, type Generated, type Rich, type Skill, type SolutionStep } from './types.ts';
import type { Rng } from './random.ts';

const PATTERNS = ['b+c+', 'b-c+', 'b+c-', 'b-c-'] as const;
type Pattern = (typeof PATTERNS)[number];

const RANGE: Record<Difficulty, number> = { 1: 7, 2: 12, 3: 12 };

function patternOf(p: number, q: number): Pattern {
	const b = p + q;
	const c = p * q;
	return `b${b > 0 ? '+' : '-'}c${c > 0 ? '+' : '-'}` as Pattern;
}

/** 패턴에 맞는 p, q (p > q). 뻔한 ±1 은 확률을 반으로 */
function pickRoots(rng: Rng, pattern: Pattern, range: number): [number, number] {
	for (;;) {
		const p = rng.int(-range, range);
		const q = rng.int(-range, range);
		if (p === 0 || q === 0 || Math.abs(p) === Math.abs(q)) continue;
		if (patternOf(p, q) !== pattern) continue;
		if ((Math.abs(p) === 1 || Math.abs(q) === 1) && rng.chance(0.5)) continue;
		return p > q ? [p, q] : [q, p];
	}
}

/** 부호 붙은 항 하나 (LaTeX). 계수 1 이면 숫자를 생략. first 면 + 를 안 붙인다 */
function termLatex(coef: number, body: string, first = false): string {
	const abs = Math.abs(coef);
	const shown = body === '' ? `${abs}` : abs === 1 ? body : `${abs}${body}`;
	if (first) return coef < 0 ? `-${shown}` : shown;
	return coef < 0 ? ` - ${shown}` : ` + ${shown}`;
}

/** 여러 줄 수식 (왼쪽 맞춤). 폰 화면에서 긴 식이 잘리지 않게 = 마다 줄을 바꾼다 */
function aligned(...lines: string[]): string {
	return `\\begin{aligned}${lines.map((l) => `&${l}`).join(' \\\\ ')}\\end{aligned}`;
}

/** 입력 문법 텍스트: x + 3y → "x+3y", x - 8 → "x-8" */
function linearText(x: string, k: number, y: string): string {
	const abs = Math.abs(k);
	const tail = y === '' ? `${abs}` : abs === 1 ? y : `${abs}${y}`;
	return `${x}${k < 0 ? '-' : '+'}${tail}`;
}

function generate(rng: Rng, difficulty: Difficulty): Generated {
	const pattern = rng.pick(PATTERNS);
	const [p, q] = pickRoots(rng, pattern, RANGE[difficulty]);
	const [x, y] =
		difficulty === 1 ? ['x', ''] : difficulty === 2 ? [rng.pick(['x', 'x', 'a', 't']), ''] : rng.pick([['x', 'y'], ['x', 'y'], ['a', 'b']] as const);
	const b = p + q;
	const c = p * q;

	const answerText = `(${linearText(x, p, y)})(${linearText(x, q, y)})`;
	const parsed = parse(answerText);
	if (!parsed.ok) throw new Error(`M05: bad answer text ${answerText}`);
	const target = toPoly(parsed.ast);
	const promptLatex = polyToLatex(target);
	const answerLatex = astToLatex(parsed.ast);
	const factorLatex = (k: number) => `(${x}${termLatex(k, y)})`;

	// 문자 부분: x², x(y), (y²)
	const sq = `${x}^{2}`;
	const mid = `${x}${y}`;
	const last = y === '' ? '' : `${y}^{2}`;

	const twoVars = y !== '';
	const sameSign = c > 0;
	const sumWord = b > 0 ? '양수' : '음수';

	const signReason: Rich = sameSign
		? ['곱이 양수니까 두 수의 부호가 같아. 합이 ', sumWord, '니까 둘 다 ', sumWord, '야.']
		: ['곱이 음수니까 두 수의 부호가 달라. 합이 ', sumWord, '니까 절댓값이 큰 쪽이 ', sumWord, '야.'];

	const skeleton = `(${x} ${p > 0 ? '+' : '-'} \\square ${y})(${x} ${q > 0 ? '+' : '-'} \\square ${y})`;

	const hints: [Rich, Rich, Rich] = [
		twoVars
			? [m(y), '를 숫자처럼 보고 ', m(x), '에 대한 이차식으로 봐. 곱이 ', m(`${c}`), ', 합이 ', m(`${b}`), '인 두 수를 찾아.']
			: ['곱이 ', m(`${c}`), ', 합이 ', m(`${b}`), '인 두 수를 찾아.'],
		signReason,
		['이런 모양이야: ', m(skeleton)],
	];

	const solution: SolutionStep[] = [
		{
			title: '두 수 찾기',
			blocks: [
				{
					kind: 'text',
					content: twoVars
						? [m(y), '를 숫자처럼 보면 ', m(x), '에 대한 이차식이야. 곱이 ', m(`${c}`), ', 합이 ', m(`${b}`), '인 두 정수를 찾아.']
						: ['곱이 ', m(`${c}`), ', 합이 ', m(`${b}`), '인 두 정수를 찾아.'],
				},
				{ kind: 'text', content: signReason },
				pairTable(c, b),
			],
		},
		{
			title: '인수분해',
			blocks: [
				{ kind: 'text', content: ['두 수가 ', m(`${p}`), ', ', m(`${q}`), '이니까'] },
				{ kind: 'math', latex: aligned(promptLatex, `= ${answerLatex}`) },
			],
		},
		{
			title: '전개해서 확인',
			blocks: [
				{
					kind: 'math',
					latex: aligned(
						answerLatex,
						`= ${sq}${termLatex(q, mid)}${termLatex(p, mid)}${termLatex(c, last)}`,
						`= ${promptLatex}`,
					),
				},
				{ kind: 'text', content: ['문제와 같아.'] },
			],
		},
		{
			title: '더 쪼개지나?',
			blocks: [
				{
					kind: 'factorCheck',
					rows: [p, q].map((k) => ({
						latex: factorLatex(k),
						note: ['일차식이고 안에 공통인 수가 없어. 더 안 쪼개져.'],
					})),
				},
				{ kind: 'text', content: ['그래서 답은 ', m(answerLatex)] },
			],
		},
	];

	return {
		pattern,
		promptLatex,
		target,
		answerText,
		factorization: factorizationOf(parsed.ast),
		hints,
		solution,
	};
}

export const M05: Skill = {
	id: 'M05',
	name: 'x² + bx + c',
	grading: 'factor',
	prerequisites: ['E04'],
	patterns: PATTERNS,
	intro: {
		title: 'x² + bx + c',
		blocks: [
			{
				kind: 'text',
				content: [
					m('x^2'),
					' 앞에 수가 없는 이차식은 곱해서 상수항, 더해서 ',
					m('x'),
					'의 계수가 되는 두 수를 찾으면 바로 인수분해돼.',
				],
			},
			{ kind: 'math', latex: aligned('x^{2} + (p + q)x + pq', '= (x + p)(x + q)') },
			{ kind: 'text', content: ['예: ', m('x^{2} + 5x + 6'), '. 곱이 ', m('6'), ', 합이 ', m('5'), '인 두 수를 찾아.'] },
			pairTable(6, 5),
			{ kind: 'math', latex: 'x^{2} + 5x + 6 = (x + 2)(x + 3)' },
			{
				kind: 'text',
				content: [
					'부호 요령: 곱이 양수면 두 수의 부호가 같고 합의 부호를 따라가. 곱이 음수면 부호가 다르고, 절댓값이 큰 쪽이 합의 부호야.',
				],
			},
			{
				kind: 'text',
				content: ['문자가 둘이어도 똑같아: ', m('x^{2} - xy - 6y^{2} = (x + 2y)(x - 3y)')],
			},
		],
	},
	generate,
};
