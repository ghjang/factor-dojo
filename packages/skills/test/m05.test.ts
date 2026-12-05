// M05 x² + bx + c 고유 테스트
import { describe, expect, it } from 'vitest';
import { polyToText } from '@factor-dojo/engine';
import { M05 } from '../src/m05-trinomial.ts';
import { generateProblem, signedPairs, DIFFICULTIES } from '../src/index.ts';

describe('M05 생성기', () => {
	it('세부 패턴 태그가 실제 b, c 부호와 맞는다', () => {
		for (const d of DIFFICULTIES) {
			for (let seed = 0; seed < 500; seed++) {
				const p = generateProblem(M05, seed, d);
				const terms = p.target.terms();
				expect(terms).toHaveLength(3);
				const b = terms[1]!.coef;
				const c = terms[2]!.coef;
				expect(p.pattern).toBe(`b${b > 0n ? '+' : '-'}c${c > 0n ? '+' : '-'}`);
			}
		}
	});

	it('완전제곱식·합차·공통인수 꼴은 안 나온다 (최고차 계수 1, 세 항)', () => {
		for (const d of DIFFICULTIES) {
			for (let seed = 0; seed < 500; seed++) {
				const p = generateProblem(M05, seed, d);
				const f = p.factorization!;
				expect(f.constant).toBe(1n);
				expect(f.factors).toHaveLength(2);
				for (const x of f.factors) expect(x.exp).toBe(1);
				expect(p.target.terms()[0]!.coef).toBe(1n);
			}
		}
	});

	it('난이도 3은 두 문자, 1은 x 하나', () => {
		for (let seed = 0; seed < 100; seed++) {
			expect(generateProblem(M05, seed, 1).target.variables()).toEqual(['x']);
			expect(generateProblem(M05, seed, 3).target.variables()).toHaveLength(2);
		}
	});

	// 다양성 (PLAN.md 3-2): 시드 1000개 → 서로 다른 문제 수. 문자 이름은 지문에서 정규화되므로 계수만 센다.
	it.each([
		[1, 70],
		[2, 200],
		[3, 200],
	] as const)('다양성: 난이도 %i, 시드 1000개 → 서로 다른 문제 %i개 이상', (d, min) => {
		const keys = new Set<string>();
		for (let seed = 0; seed < 1000; seed++) {
			const p = generateProblem(M05, seed, d);
			keys.add(p.target.terms().map((t) => t.coef).join(',') + (p.target.variables().length === 2 ? 'xy' : ''));
		}
		expect(keys.size).toBeGreaterThanOrEqual(min);
	});

	it('예시: 문제·정답·힌트 골격', () => {
		// 시드를 고정해 한 문제를 눈으로 확인할 수 있게
		const p = generateProblem(M05, 81723, 2);
		expect(polyToText(p.target)).toMatch(/^[xat]\^2 [+-] \d+[xat] [+-] \d+$/);
		expect(p.answerText).toMatch(/^\([xat][+-]\d+\)\([xat][+-]\d+\)$/);
	});
});

describe('곱 쌍 표 (signedPairs)', () => {
	it('곱 -24, 합 -5: 부호가 다르고 절댓값 큰 쪽이 음수', () => {
		expect(signedPairs(-24, -5)).toEqual([
			{ a: 1, b: -24 },
			{ a: 2, b: -12 },
			{ a: 3, b: -8 },
			{ a: 4, b: -6 },
		]);
	});
	it('곱 6, 합 5: 둘 다 양수', () => {
		expect(signedPairs(6, 5)).toEqual([
			{ a: 1, b: 6 },
			{ a: 2, b: 3 },
		]);
	});
	it('곱 12, 합 -7: 둘 다 음수', () => {
		expect(signedPairs(12, -7)).toEqual([
			{ a: -1, b: -12 },
			{ a: -2, b: -6 },
			{ a: -3, b: -4 },
		]);
	});
	it('곱 -36, 합 5: 6, -6 쌍은 뺀다 (합 0)', () => {
		expect(signedPairs(-36, 5).map((p) => p.a + p.b)).not.toContain(0);
	});
});
