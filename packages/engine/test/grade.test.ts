// 채점 테스트. 기준: docs/PLAN.md 2-2 판정표, 6-2 테스트 원칙, reference/legacy-poly 정오표
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
	parse,
	toPoly,
	astToText,
	polyToText,
	factorizationOf,
	factorizationProduct,
	gradeFactorization,
	gradeExpansion,
	compareExpansion,
	Poly,
	type Ast,
	type FactorGrade,
} from '../src/index.ts';

function A(src: string): Ast {
	const r = parse(src);
	if (!r.ok) throw new Error(`parse failed: ${src} (${r.error.code} @${r.error.pos})`);
	return r.ast;
}

/** 문제식(아무 모양) + 기대 답(완전히 인수분해된 모양) + 사용자 답 → 판정 */
function gradeF(problem: string, expected: string, answer: string): FactorGrade {
	const p = toPoly(A(problem));
	const e = factorizationOf(A(expected));
	// 기대 답이 문제와 같은지부터 확인 (테스트 데이터 자체의 실수 방지)
	expect(factorizationProduct(e).equals(p)).toBe(true);
	return gradeFactorization(p, e, A(answer));
}

/** 판정 + 이슈 종류만 간단히 */
function brief(g: FactorGrade): string {
	const parts = g.issues.map((i) => ('factor' in i ? `${i.kind}:${astToText(i.factor)}` : i.kind));
	return [g.verdict, ...parts].join(' ');
}

describe('인수분해 판정표 (문제: 2x² − 18)', () => {
	const P = '2x^2 - 18';
	const E = '2(x-3)(x+3)';
	it('✅ 정답', () => {
		expect(brief(gradeF(P, E, '2(x-3)(x+3)'))).toBe('correct');
		expect(brief(gradeF(P, E, '-2(3-x)(x+3)'))).toBe('correct');
	});
	it('🟡 덜 묶음: 상수가 덜 묶임', () => {
		expect(brief(gradeF(P, E, '(2x-6)(x+3)'))).toBe('partial constantNotPulled:(2x - 6)');
	});
	it('🟡 덜 묶음: 문제를 그대로 씀 (곱의 꼴이 아님)', () => {
		expect(brief(gradeF(P, E, '2x^2-18'))).toBe('partial notProduct');
	});
	it('🟡 덜 묶음: 인수가 더 쪼개짐', () => {
		expect(brief(gradeF(P, E, '2(x^2-9)'))).toBe('partial reducible:(x^2 - 9)');
	});
	it('🟠 부호 실수', () => {
		expect(brief(gradeF(P, E, '2(3-x)(x+3)'))).toBe('signFlip');
	});
	it('❌ 오답', () => {
		expect(brief(gradeF(P, E, '2(x-9)(x+1)'))).toBe('wrong');
	});
	it('🟠·❌ 에는 검산용 전개식이 들어 있다', () => {
		const g = gradeF(P, E, '2(x-9)(x+1)');
		expect(polyToText(g.expansion)).toBe('2x^2 - 16x - 18');
	});
});

describe('같은 답으로 인정하는 것', () => {
	it('인수 순서', () => {
		expect(brief(gradeF('2x^2-18', '2(x-3)(x+3)', '(x+3)*2*(x-3)'))).toBe('correct');
		expect(brief(gradeF('2x^2-18', '2(x-3)(x+3)', '(x+3)(x-3)*2'))).toBe('correct');
	});
	it('부호 이동', () => {
		expect(brief(gradeF('x^2-9', '(x-3)(x+3)', '-(3-x)(x+3)'))).toBe('correct');
		expect(brief(gradeF('x^2-9', '(x-3)(x+3)', '(3-x)(-x-3)'))).toBe('correct');
		expect(brief(gradeF('1-x^2', '-(x-1)(x+1)', '(1-x)(1+x)'))).toBe('correct');
	});
	it('거듭제곱 표기', () => {
		expect(brief(gradeF('x^2+2x+1', '(x+1)^2', '(x+1)(x+1)'))).toBe('correct');
		expect(brief(gradeF('x^2+2x+1', '(x+1)(x+1)', '(x+1)^2'))).toBe('correct');
		expect(brief(gradeF('x^2-2x+1', '(x-1)^2', '(1-x)^2'))).toBe('correct');
	});
	it('인수 안의 항 순서', () => {
		expect(brief(gradeF('x^2-9', '(x-3)(x+3)', '(-3+x)(3+x)'))).toBe('correct');
	});
	it('괄호 종류', () => {
		expect(brief(gradeF('x^2-9', '(x-3)(x+3)', '[x-3]{x+3}'))).toBe('correct');
	});
	it('문자 인수', () => {
		expect(brief(gradeF('a^2b - ab^2', 'ab(a-b)', 'ab(a-b)'))).toBe('correct');
		expect(brief(gradeF('a^2b - ab^2', 'ab(a-b)', '-ab(b-a)'))).toBe('correct');
		expect(brief(gradeF('a^2b - ab^2', 'ab(a-b)', 'b*a(a-b)'))).toBe('correct');
		expect(brief(gradeF('x^3 + x^2', 'x^2(x+1)', 'x*x(x+1)'))).toBe('correct');
	});
});

describe('덜 묶음 두 종류', () => {
	it('인수가 더 쪼개지는 경우: (x^2-1)(b-1)', () => {
		expect(brief(gradeF('x^2b - x^2 - b + 1', '(x-1)(x+1)(b-1)', '(x^2-1)(b-1)'))).toBe(
			'partial reducible:(x^2 - 1)',
		);
	});
	it('상수가 덜 묶인 경우: (2x+2)^2', () => {
		expect(brief(gradeF('4x^2+8x+4', '4(x+1)^2', '(2x+2)^2'))).toBe('partial constantNotPulled:(2x + 2)');
		expect(brief(gradeF('4x^2+8x+4', '4(x+1)^2', '2(x+1)(2x+2)'))).toBe('partial constantNotPulled:(2x + 2)');
	});
	it('둘 다 있으면 모두 알려준다', () => {
		expect(brief(gradeF('2x^3-2x', '2x(x-1)(x+1)', 'x(2x^2-2)'))).toBe(
			'partial reducible:(2x^2 - 2) constantNotPulled:(2x^2 - 2)',
		);
	});
});

describe('예전 데이터 정오표의 사례', () => {
	it('L348, L356: 적힌 답이 틀림 → ❌', () => {
		expect(brief(gradeF('x^2 - 5xy + 6y^2 - x + y - 2', '(x-3y-2)(x-2y+1)', 'x(x-5y-1)+(2y-1)(3x+2)'))).toBe('wrong');
		expect(brief(gradeF('2x^2 + xy - y^2 + 3y - 2', '(x+y-1)(2x-y+2)', '(2x-y+1)(x+y-2)'))).toBe('wrong');
	});
	it('L43: (a^2-1)(b-1) → 🟡 더 쪼개짐', () => {
		expect(brief(gradeF('a^2(b - 1) + (1 - b)', '(a-1)(a+1)(b-1)', '(a^2 - 1)(b - 1)'))).toBe(
			'partial reducible:(a^2 - 1)',
		);
	});
	it('L352: 순환형, 덜 묶음', () => {
		const P = 'bc(b - c) + ca(c - a) + ab(a - b)';
		expect(brief(gradeF(P, '-(a-b)(b-c)(c-a)', '(a-b)(ab - c(a+b-c))'))).toBe('partial reducible:(ab - c(a + b - c))');
		expect(brief(gradeF(P, '-(a-b)(b-c)(c-a)', '(a-b)(a-c)(b-c)'))).toBe('correct');
	});
	it('L87, L123, L150: 상수 덜 묶음', () => {
		expect(brief(gradeF('81x^2 - 36y^2', '9(3x-2y)(3x+2y)', '(9x - 6y)(9x + 6y)'))).toBe(
			'partial constantNotPulled:(9x - 6y) constantNotPulled:(9x + 6y)',
		);
		expect(brief(gradeF('(5x + 6)^2 - (4x -3)^2', '3(x+9)(3x+1)', '(x+9)(9x+3)'))).toBe(
			'partial constantNotPulled:(9x + 3)',
		);
	});
	it('L345, L349: 곱의 꼴이 아님', () => {
		expect(brief(gradeF('2x^2 - 3xy + y^2 - x - 1', '(x-y-1)(2x-y+1)', '(x-y)(2x-(y+1))-(y+1)'))).toBe(
			'partial notProduct',
		);
		expect(brief(gradeF('x^3 - ax^2 - 2ax + a^2 - 1', '(x-a-1)(x^2+x-a+1)', '-a(x^2 + 2x - a) + x^3 - 1'))).toBe(
			'partial notProduct',
		);
	});
	it('L273, L285: 인수 안이 덜 정리됨 → ✅ + 참고 메모', () => {
		const g1 = gradeF('(x^2 - 3x)(x^2 - 3x + 5) + 6', '(x-1)(x-2)(x^2-3x+3)', '(x-1)(x-2)(x(x-3)+3)');
		expect(g1.verdict).toBe('correct');
		expect(g1.notes.map((n) => `${n.kind}:${astToText(n.factor)}`)).toEqual(['untidyFactor:(x(x - 3) + 3)']);
		const g2 = gradeF('6(a - b)^2 + 7(a - b) - 10', '(a-b+2)(6a-6b-5)', '(a - b + 2)(6(a - b) - 5)');
		expect(g2.verdict).toBe('correct');
		expect(g2.notes).toHaveLength(1);
	});
});

describe('기대 답 자체가 덜 묶인 경우 (놀이터에서 직접 입력할 때)', () => {
	it('사용자 답이 더 잘게 쪼갰다면 unknownFactor 로 알린다', () => {
		const p = toPoly(A('x^2b - x^2 - b + 1'));
		const e = factorizationOf(A('(x^2-1)(b-1)'));
		const g = gradeFactorization(p, e, A('(x-1)(x+1)(b-1)'));
		expect(g.issues.some((i) => i.kind === 'unknownFactor')).toBe(true);
	});
});

// ---------------------------------------------------------------------------
// 속성 기반 테스트: 무작위 정답 인수 목록

interface Lin {
	poly: Poly;
	exp: number;
}

/** ax + by + c 꼴의 원시 일차식 (a > 0) */
const arbLinear = fc
	.record({ a: fc.integer({ min: 1, max: 3 }), b: fc.integer({ min: -3, max: 3 }), c: fc.integer({ min: -5, max: 5 }) })
	.filter(({ a, b, c }) => {
		const g = (m: number, n: number): number => (n === 0 ? Math.abs(m) : g(n, m % n));
		return g(g(a, b), c) === 1;
	})
	.map(({ a, b, c }) =>
		Poly.constant(BigInt(a))
			.mul(Poly.variable('x'))
			.add(Poly.constant(BigInt(b)).mul(Poly.variable('y')))
			.add(Poly.constant(BigInt(c))),
	);

const arbFactorization = fc
	.record({
		constant: fc.constantFrom(1n, 2n, 3n, -1n, -2n, 6n),
		factors: fc.uniqueArray(fc.record({ poly: arbLinear, exp: fc.integer({ min: 1, max: 2 }) }), {
			minLength: 2,
			maxLength: 3,
			selector: (f) => f.poly.key(),
		}),
	});

function factorText(f: Lin): string {
	return f.exp === 1 ? `(${polyToText(f.poly)})` : `(${polyToText(f.poly)})^${f.exp}`;
}

function answerText(constant: bigint, factors: Lin[]): string {
	const body = factors.map(factorText).join('');
	if (constant === 1n) return body;
	if (constant === -1n) return `-${body}`;
	return `${constant}${body}`;
}

function setup(fz: { constant: bigint; factors: Lin[] }) {
	const expectedText = answerText(fz.constant, fz.factors);
	const problem = toPoly(A(expectedText));
	const expected = factorizationOf(A(expectedText));
	return { problem, expected };
}

describe('속성: 무작위 정답 인수 목록', () => {
	it('순서를 섞고, 전체 부호가 그대로이게 인수 부호를 뒤집어도 ✅', () => {
		fc.assert(
			fc.property(
				arbFactorization,
				fc.func(fc.boolean()),
				fc.func(fc.integer()),
				(fz, flip, order) => {
					const { problem, expected } = setup(fz);
					let constant: bigint = fz.constant;
					const factors = fz.factors.map((f, i) => {
						if (!flip(i)) return f;
						if (f.exp % 2 === 1) constant = -constant;
						return { poly: f.poly.neg(), exp: f.exp };
					});
					factors.sort((p, q) => order(polyToText(p.poly)) - order(polyToText(q.poly)));
					const g = gradeFactorization(problem, expected, A(answerText(constant, factors)));
					expect(brief(g)).toBe('correct');
				},
			),
		);
	});

	it('홀수 지수 인수 하나의 부호를 뒤집으면 🟠', () => {
		fc.assert(
			fc.property(arbFactorization, (fz) => {
				const i = fz.factors.findIndex((f) => f.exp % 2 === 1);
				if (i < 0) return;
				const { problem, expected } = setup(fz);
				const factors = fz.factors.map((f, j) => (j === i ? { poly: f.poly.neg(), exp: f.exp } : f));
				const g = gradeFactorization(problem, expected, A(answerText(fz.constant, factors)));
				expect(g.verdict).toBe('signFlip');
			}),
		);
	});

	it('두 인수를 곱해서 하나로 쓰면 🟡 더 쪼개짐', () => {
		fc.assert(
			fc.property(arbFactorization, (fz) => {
				const [f0, f1, ...rest] = fz.factors;
				if (!f0 || !f1 || f0.exp !== 1 || f1.exp !== 1) return;
				const { problem, expected } = setup(fz);
				const merged: Lin = { poly: f0.poly.mul(f1.poly), exp: 1 };
				if (merged.poly.terms().length < 2) return; // xy 처럼 단항식이면 그냥 문자 인수
				const g = gradeFactorization(problem, expected, A(answerText(fz.constant, [merged, ...rest])));
				expect(g.verdict).toBe('partial');
				expect(g.issues.some((x) => x.kind === 'reducible')).toBe(true);
			}),
		);
	});

	it('상수를 인수 안에 남기면 🟡 상수 덜 묶음', () => {
		fc.assert(
			fc.property(arbFactorization, (fz) => {
				const [f0, ...rest] = fz.factors;
				if (!f0 || f0.exp !== 1 || fz.constant % 2n !== 0n || f0.poly.terms().length < 2) return;
				const { problem, expected } = setup(fz);
				const g = gradeFactorization(
					problem,
					expected,
					A(answerText(fz.constant / 2n, [{ poly: f0.poly.scale(2n), exp: 1 }, ...rest])),
				);
				expect(g.verdict).toBe('partial');
				expect(g.issues.map((x) => x.kind)).toEqual(['constantNotPulled']);
			}),
		);
	});

	it('정답을 전개한 식(문제식 그대로) → 🟡 곱의 꼴이 아님', () => {
		fc.assert(
			fc.property(arbFactorization, (fz) => {
				const { problem, expected } = setup(fz);
				if (problem.terms().length < 2) return; // 2xy 처럼 전개해도 단항식
				const g = gradeFactorization(problem, expected, A(polyToText(problem)));
				expect(brief(g)).toBe('partial notProduct');
			}),
		);
	});
});

// ---------------------------------------------------------------------------
// 전개 유형

describe('전개 판정표 (문제: (x+3)(x−8))', () => {
	const P = toPoly(A('(x+3)(x-8)'));
	const g = (s: string) => gradeExpansion(P, A(s));
	it('✅ 정답 (항 순서 무관)', () => {
		expect(g('x^2-5x-24').verdict).toBe('correct');
		expect(g('-24-5x+x^2').verdict).toBe('correct');
	});
	it('🟡 덜 정리됨', () => {
		expect(g('x^2+3x-8x-24').verdict).toBe('partial');
		expect(g('(x+3)(x-8)').verdict).toBe('partial');
		expect(g('x*x-5x-24').verdict).toBe('partial');
	});
	it('❌ 오답: 항별로 알려주되 정답 계수는 드러내지 않는다', () => {
		const r = g('x^2-5x+24');
		expect(r.verdict).toBe('wrong');
		expect(r.terms.map((t) => `${polyToText(Poly.fromTerms([{ coef: 1n, mono: t.mono }]))}:${t.status}`)).toEqual([
			'x^2:match',
			'x:match',
			'1:differ',
		]);
		expect(JSON.stringify(r.terms, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))).not.toContain('-24');
	});
	it('❌ 빠진 항, 없어야 할 항', () => {
		expect(g('x^2-5x').terms.map((t) => t.status)).toEqual(['match', 'match', 'missing']);
		expect(g('x^2-5x-24+y').terms.map((t) => t.status)).toEqual(['match', 'match', 'extra', 'match']);
	});
});

describe('검산 비교 (전개해서 문제와 나란히)', () => {
	it('항마다 문제 계수와 내 답 계수를 맞춰 보여준다', () => {
		const rows = compareExpansion(toPoly(A('2x^2-18')), toPoly(A('2(x-9)(x+1)')));
		expect(rows.map((r) => [r.problemCoef, r.answerCoef, r.same])).toEqual([
			[2n, 2n, true],
			[0n, -16n, false],
			[-18n, -18n, true],
		]);
	});
});
