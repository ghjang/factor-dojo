// 출력: 구문 트리(쓴 모양 그대로) 또는 정리된 다항식 → 텍스트 / LaTeX
//
// 텍스트 출력은 입력 문법으로 다시 파싱할 수 있는 모양이다.
// LaTeX 출력은 KaTeX 로 렌더링한다.

import type { Ast, Bracket } from './ast.ts';
import type { Monomial, Poly } from './poly.ts';

/** 이 인수가 숫자로 시작하는가 (곱에서 앞 인수와 붙여 쓰면 안 되는 경우) */
function startsWithNumber(ast: Ast): boolean {
	if (ast.kind === 'num') return true;
	if (ast.kind === 'pow') return startsWithNumber(ast.base);
	if (ast.kind === 'product') return startsWithNumber(ast.factors[0]!);
	return false;
}

const CLOSE_OF: Record<Bracket, string> = { '(': ')', '[': ']', '{': '}' };

// ---------------------------------------------------------------------------
// AST → 텍스트

export function astToText(ast: Ast): string {
	switch (ast.kind) {
		case 'num':
			return ast.value.toString();
		case 'var':
			return ast.name;
		case 'group':
			return `${ast.bracket}${astToText(ast.inner)}${CLOSE_OF[ast.bracket]}`;
		case 'pow':
			return `${astToText(ast.base)}^${ast.exp}`;
		case 'product':
			return ast.factors.map((f, i) => (i > 0 && startsWithNumber(f) ? '*' : '') + astToText(f)).join('');
		case 'sum':
			return ast.terms
				.map((t, i) => {
					const body = astToText(t.node);
					if (i === 0) return t.sign === -1 ? `-${body}` : body;
					return t.sign === -1 ? ` - ${body}` : ` + ${body}`;
				})
				.join('');
	}
}

// ---------------------------------------------------------------------------
// AST → LaTeX

const LATEX_OPEN: Record<Bracket, string> = { '(': '\\left(', '[': '\\left[', '{': '\\left\\{' };
const LATEX_CLOSE: Record<Bracket, string> = { '(': '\\right)', '[': '\\right]', '{': '\\right\\}' };

export function astToLatex(ast: Ast): string {
	switch (ast.kind) {
		case 'num':
			return ast.value.toString();
		case 'var':
			return ast.name;
		case 'group':
			return `${LATEX_OPEN[ast.bracket]}${astToLatex(ast.inner)}${LATEX_CLOSE[ast.bracket]}`;
		case 'pow':
			return `${astToLatex(ast.base)}^{${ast.exp}}`;
		case 'product':
			return ast.factors.map((f, i) => (i > 0 && startsWithNumber(f) ? ' \\cdot ' : '') + astToLatex(f)).join('');
		case 'sum':
			return ast.terms
				.map((t, i) => {
					const body = astToLatex(t.node);
					if (i === 0) return t.sign === -1 ? `-${body}` : body;
					return t.sign === -1 ? ` - ${body}` : ` + ${body}`;
				})
				.join('');
	}
}

// ---------------------------------------------------------------------------
// 다항식 → 텍스트 / LaTeX (정리된 모양)

function monoText(m: Monomial, latex: boolean): string {
	return m.map(([v, e]) => (e === 1 ? v : latex ? `${v}^{${e}}` : `${v}^${e}`)).join('');
}

/** 문자 부분만 (상수항이면 빈 문자열) */
export function monomialToText(m: Monomial): string {
	return monoText(m, false);
}

export function monomialToLatex(m: Monomial): string {
	return monoText(m, true);
}

/** 항 하나를 부호와 본체로. 예) -5x → { negative: true, body: '5x' }, -x → body 'x', -7 → body '7' */
export function termParts(coef: bigint, mono: Monomial, latex: boolean): { negative: boolean; body: string } {
	const negative = coef < 0n;
	const a = negative ? -coef : coef;
	const vars = monoText(mono, latex);
	const body = vars === '' ? a.toString() : a === 1n ? vars : `${a}${vars}`;
	return { negative, body };
}

function polyFormat(p: Poly, latex: boolean): string {
	const terms = p.terms();
	if (terms.length === 0) return '0';
	return terms
		.map((t, i) => {
			const { negative, body } = termParts(t.coef, t.mono, latex);
			if (i === 0) return negative ? `-${body}` : body;
			return negative ? ` - ${body}` : ` + ${body}`;
		})
		.join('');
}

export function polyToText(p: Poly): string {
	return polyFormat(p, false);
}

export function polyToLatex(p: Poly): string {
	return polyFormat(p, true);
}
