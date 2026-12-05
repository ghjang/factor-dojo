// 모든 생성기 공통 속성 테스트. 기준: docs/PLAN.md 6-2, AGENTS.md 테스트 규칙
// 유형이 늘면 SKILLS 에 등록만 해도 여기서 같이 검사된다.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
	parse,
	toPoly,
	polyToText,
	gradeFactorization,
	gradeExpansion,
	factorizationProduct,
	type Ast,
} from '@factor-dojo/engine';
import { SKILLS, DIFFICULTIES, generateProblem, type Problem, type Block } from '../src/index.ts';

function A(src: string): Ast {
	const r = parse(src);
	if (!r.ok) throw new Error(`parse failed: ${src} (${r.error.code} @${r.error.pos})`);
	return r.ast;
}

function grade(p: Problem, answer: string) {
	if (p.grading === 'factor') return gradeFactorization(p.target, p.factorization!, A(answer));
	return gradeExpansion(p.target, A(answer));
}

/** 정답 텍스트에서 홀수 지수 괄호 인수 하나의 부호를 뒤집는다: (x+3) → (-x-3) */
function flipOneFactor(answer: string): string | null {
	const ast = A(answer);
	const factors = ast.kind === 'product' ? ast.factors : [ast];
	for (const f of factors) {
		const exp = f.kind === 'pow' ? f.exp : 1;
		const base = f.kind === 'pow' ? f.base : f;
		if (exp % 2 === 1 && base.kind === 'group') {
			const inner = answer.slice(base.span.start + 1, base.span.end - 1);
			return answer.slice(0, base.span.start) + `(-(${inner}))` + answer.slice(base.span.end);
		}
	}
	return null;
}

const seedArb = fc.integer({ min: 0, max: 0xffffffff });
const levelArb = fc.constantFrom(...DIFFICULTIES);

describe.each(SKILLS.map((s) => [s.id, s] as const))('%s', (_id, skill) => {
	it('같은 시드면 같은 문제', () => {
		fc.assert(
			fc.property(seedArb, levelArb, (seed, d) => {
				const a = generateProblem(skill, seed, d);
				const b = generateProblem(skill, seed, d);
				expect(polyToText(a.target)).toBe(polyToText(b.target));
				expect(a.answerText).toBe(b.answerText);
				expect(a.pattern).toBe(b.pattern);
			}),
			{ numRuns: 200 },
		);
	});

	it('정답 → ✅, 세부 패턴은 목록 안', () => {
		fc.assert(
			fc.property(seedArb, levelArb, (seed, d) => {
				const p = generateProblem(skill, seed, d);
				expect(skill.patterns).toContain(p.pattern);
				expect(toPoly(A(p.answerText)).equals(p.target)).toBe(true);
				if (p.factorization) expect(factorizationProduct(p.factorization).equals(p.target)).toBe(true);
				expect(grade(p, p.answerText).verdict).toBe('correct');
			}),
			{ numRuns: 300 },
		);
	});

	if (skill.grading === 'factor') {
		it('문제식 그대로 → 🟡, 인수 하나 부호 뒤집기 → 🟠', () => {
			fc.assert(
				fc.property(seedArb, levelArb, (seed, d) => {
					const p = generateProblem(skill, seed, d);
					expect(grade(p, polyToText(p.target)).verdict).toBe('partial');
					const flipped = flipOneFactor(p.answerText);
					expect(flipped).not.toBeNull();
					expect(grade(p, flipped!).verdict).toBe('signFlip');
				}),
				{ numRuns: 300 },
			);
		});
	}

	it('힌트 3단계, 풀이가 있고 블록이 비지 않음. 인수분해 유형은 마지막이 "더 쪼개지나?"', () => {
		for (const d of DIFFICULTIES) {
			for (let seed = 0; seed < 50; seed++) {
				const p = generateProblem(skill, seed, d);
				expect(p.hints).toHaveLength(3);
				expect(p.solution.length).toBeGreaterThan(0);
				for (const step of p.solution) expect(step.blocks.length).toBeGreaterThan(0);
				if (p.grading === 'factor') {
					const lastStep = p.solution[p.solution.length - 1]!;
					expect(lastStep.blocks.some((b: Block) => b.kind === 'factorCheck')).toBe(true);
				}
			}
		}
	});

	it('곱 쌍 표에는 합이 맞는 쌍이 꼭 있다', () => {
		for (const d of DIFFICULTIES) {
			for (let seed = 0; seed < 200; seed++) {
				const p = generateProblem(skill, seed, d);
				for (const step of p.solution)
					for (const b of step.blocks)
						if (b.kind === 'pairTable') {
							expect(b.hit).toBeGreaterThanOrEqual(0);
							for (const pr of b.pairs) expect(pr.a * pr.b).toBe(b.product);
						}
			}
		}
	});

	it('세부 패턴이 고르게 나온다', () => {
		const counts = new Map<string, number>();
		for (let seed = 0; seed < 2000; seed++) {
			const p = generateProblem(skill, seed, DIFFICULTIES[seed % 3]!);
			counts.set(p.pattern, (counts.get(p.pattern) ?? 0) + 1);
		}
		const even = 2000 / skill.patterns.length;
		for (const pat of skill.patterns) {
			expect(counts.get(pat) ?? 0).toBeGreaterThan(even * 0.7);
		}
	});
});
