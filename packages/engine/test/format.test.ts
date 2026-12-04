// 포맷 테스트: 입력 모양 그대로(AST) / 정리된 다항식 → 텍스트, LaTeX
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { parse, astToText, astToLatex, polyToLatex, toPoly, type Ast } from '../src/index.ts';

function A(src: string): Ast {
	const r = parse(src);
	if (!r.ok) throw new Error(`parse failed: ${src}`);
	return r.ast;
}

describe('AST → LaTeX (쓴 모양 그대로)', () => {
	it('곱, 거듭제곱, 괄호', () => {
		expect(astToLatex(A('2(x-3)(x+3)'))).toBe('2\\left(x - 3\\right)\\left(x + 3\\right)');
		expect(astToLatex(A('(x+1)^2'))).toBe('\\left(x + 1\\right)^{2}');
		expect(astToLatex(A('x^12'))).toBe('x^{12}');
		expect(astToLatex(A('[a+b]{c}'))).toBe('\\left[a + b\\right]\\left\\{c\\right\\}');
	});
	it('숫자가 뒤에 오는 곱은 · 로', () => {
		expect(astToLatex(A('x*2'))).toBe('x \\cdot 2');
	});
	it('부호', () => {
		expect(astToLatex(A('-(x-3)(x+1)'))).toBe('-\\left(x - 3\\right)\\left(x + 1\\right)');
	});
});

describe('다항식 → LaTeX (정리된 모양)', () => {
	it('계수 1 생략, 지수 1 생략, 상수항', () => {
		expect(polyToLatex(toPoly(A('(x+3)(x-8)')))).toBe('x^{2} - 5x - 24');
		expect(polyToLatex(toPoly(A('-x^2y + 1')))).toBe('-x^{2}y + 1');
		expect(polyToLatex(toPoly(A('x - x')))).toBe('0');
	});
});

describe('속성: 텍스트로 출력해서 다시 파싱하면 같은 모양', () => {
	const leaf = fc.oneof(
		fc.integer({ min: 0, max: 30 }).map(String),
		fc.constantFrom('x', 'y', 'a', 'b'),
	);
	const expr: fc.Arbitrary<string> = fc.letrec<{ e: string; f: string }>((tie) => ({
		f: fc.oneof(
			{ depthSize: 'small' },
			leaf,
			tie('e').map((e) => `(${e})`),
			fc.tuple(fc.constantFrom('x', 'y'), fc.integer({ min: 2, max: 4 })).map(([v, n]) => `${v}^${n}`),
		),
		e: fc.oneof(
			{ depthSize: 'small' },
			tie('f'),
			fc.tuple(tie('f'), tie('f')).map(([a, b]) => `${a}*${b}`),
			fc.tuple(tie('f'), fc.constantFrom('+', '-'), tie('f')).map(([a, op, b]) => `${a}${op}${b}`),
			tie('f').map((f) => `-${f}`),
		),
	})).e;

	it('parse → astToText → parse 가 같은 텍스트를 만든다', () => {
		fc.assert(
			fc.property(expr, (src) => {
				const r1 = parse(src);
				if (!r1.ok) return; // 무작위 조합이 문법 밖일 수 있다 (예: 첫 인수 뒤 숫자 등은 * 로 이어 만들었으므로 드묾)
				const t1 = astToText(r1.ast);
				const r2 = parse(t1);
				expect(r2.ok).toBe(true);
				if (!r2.ok) return;
				expect(astToText(r2.ast)).toBe(t1);
				expect(toPoly(r2.ast).equals(toPoly(r1.ast))).toBe(true);
			}),
		);
	});
});
