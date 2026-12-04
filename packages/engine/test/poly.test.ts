// 다항식 테스트: 예시 테스트 + 속성 기반 테스트(fast-check)
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { Poly, parse, toPoly, polyToText } from '../src/index.ts';

/** 테스트용: 입력 문법 문자열 → 다항식 */
function P(src: string): Poly {
	const r = parse(src);
	if (!r.ok) throw new Error(`parse failed: ${src} (${r.error.code})`);
	return toPoly(r.ast);
}

describe('전개와 정리', () => {
	it('곱셈 공식', () => {
		expect(polyToText(P('(x+3)(x-8)'))).toBe('x^2 - 5x - 24');
		expect(polyToText(P('(a+b)^2'))).toBe('a^2 + 2ab + b^2');
		expect(polyToText(P('(a-b)^3'))).toBe('a^3 - 3a^2b + 3ab^2 - b^3');
		expect(polyToText(P('(2x+5y)(2x-5y)'))).toBe('4x^2 - 25y^2');
		expect(polyToText(P('2(x-3)(x+3)'))).toBe('2x^2 - 18');
	});
	it('동류항 정리와 0', () => {
		expect(polyToText(P('x^2+3x-8x-24'))).toBe('x^2 - 5x - 24');
		expect(polyToText(P('x-x'))).toBe('0');
		expect(P('x-x').isZero()).toBe(true);
	});
	it('정렬: 차수 높은 항부터, 같은 차수면 알파벳 순', () => {
		expect(polyToText(P('y^2 + x^2 - 12xy'))).toBe('x^2 - 12xy + y^2');
		expect(polyToText(P('m(x-y)+n(y-x)'))).toBe('mx - my - nx + ny');
		expect(polyToText(P('4a - 4ax + ax^2'))).toBe('ax^2 - 4ax + 4a');
	});
	it('대소문자는 다른 문자', () => {
		expect(P('a').equals(P('A'))).toBe(false);
	});
	it('큰 계수도 정확하게 (bigint)', () => {
		expect(P('(x+99999)^5').coefficientOf({})).toBe(99999n ** 5n);
		const big = P('(10x+1)^20');
		expect(big.coefficientOf({ x: 20 })).toBe(10n ** 20n);
	});
});

describe('내용(content), 원시 다항식, 부호 정규화', () => {
	it('계수의 최대공약수를 뽑는다', () => {
		expect(P('2x+6').content()).toBe(2n);
		expect(P('9x - 6y').content()).toBe(3n);
		expect(P('x+1').content()).toBe(1n);
	});
	it('부호 정규화: 맨 앞 항의 계수가 양수가 되게', () => {
		const { sign, poly } = P('3 - x').normalizeSign();
		expect(sign).toBe(-1n);
		expect(polyToText(poly)).toBe('x - 3');
	});
	it('정규 키는 같은 다항식이면 같다', () => {
		expect(P('(x+1)^2').key()).toBe(P('x^2+2x+1').key());
		expect(P('x+1').key()).not.toBe(P('x-1').key());
	});
});

// ---------------------------------------------------------------------------
// 속성 기반 테스트

const VARS = ['x', 'y', 'a'];

/** 작은 무작위 다항식 */
const arbPoly: fc.Arbitrary<Poly> = fc
	.array(
		fc.record({
			coef: fc.integer({ min: -9, max: 9 }),
			exps: fc.tuple(fc.integer({ min: 0, max: 3 }), fc.integer({ min: 0, max: 2 }), fc.integer({ min: 0, max: 2 })),
		}),
		{ maxLength: 4 },
	)
	.map((terms) =>
		terms.reduce((acc, t) => {
			let m = Poly.constant(BigInt(t.coef));
			t.exps.forEach((e, i) => {
				m = m.mul(Poly.variable(VARS[i]!).pow(e));
			});
			return acc.add(m);
		}, Poly.zero()),
	);

describe('다항식 대수 법칙', () => {
	it('덧셈과 곱셈의 교환법칙', () => {
		fc.assert(
			fc.property(arbPoly, arbPoly, (a, b) => {
				expect(a.add(b).equals(b.add(a))).toBe(true);
				expect(a.mul(b).equals(b.mul(a))).toBe(true);
			}),
		);
	});
	it('분배법칙', () => {
		fc.assert(
			fc.property(arbPoly, arbPoly, arbPoly, (a, b, c) => {
				expect(a.mul(b.add(c)).equals(a.mul(b).add(a.mul(c)))).toBe(true);
			}),
		);
	});
	it('A - A = 0, A * 1 = A, A * 0 = 0', () => {
		fc.assert(
			fc.property(arbPoly, (a) => {
				expect(a.sub(a).isZero()).toBe(true);
				expect(a.mul(Poly.one()).equals(a)).toBe(true);
				expect(a.mul(Poly.zero()).isZero()).toBe(true);
			}),
		);
	});
	it('거듭제곱은 반복 곱셈과 같다', () => {
		fc.assert(
			fc.property(arbPoly, fc.integer({ min: 0, max: 4 }), (a, n) => {
				let m = Poly.one();
				for (let i = 0; i < n; i++) m = m.mul(a);
				expect(a.pow(n).equals(m)).toBe(true);
			}),
		);
	});
	it('출력한 텍스트를 다시 파싱하면 같은 다항식', () => {
		fc.assert(
			fc.property(arbPoly, (a) => {
				expect(P(polyToText(a)).equals(a)).toBe(true);
			}),
		);
	});
	it('content × 원시 다항식 = 원래 다항식, 원시 다항식의 content는 1', () => {
		fc.assert(
			fc.property(arbPoly, (a) => {
				if (a.isZero()) return;
				const c = a.content();
				expect(a.primitive().scale(c).equals(a)).toBe(true);
				expect(a.primitive().content()).toBe(1n);
			}),
		);
	});
	it('나눗셈: (A × B) ÷ B = A (B ≠ 0)', () => {
		fc.assert(
			fc.property(arbPoly, arbPoly, (a, b) => {
				if (b.isZero()) return;
				const q = a.mul(b).divExact(b);
				expect(q).not.toBeNull();
				expect(q!.equals(a)).toBe(true);
			}),
		);
	});
});
