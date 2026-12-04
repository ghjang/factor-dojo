// 구문 트리 → 전개·정리된 다항식
import type { Ast } from './ast.ts';
import { Poly } from './poly.ts';

export function toPoly(ast: Ast): Poly {
	switch (ast.kind) {
		case 'num':
			return Poly.constant(ast.value);
		case 'var':
			return Poly.variable(ast.name);
		case 'group':
			return toPoly(ast.inner);
		case 'pow':
			return toPoly(ast.base).pow(ast.exp);
		case 'product':
			return ast.factors.reduce((acc, f) => acc.mul(toPoly(f)), Poly.one());
		case 'sum':
			return ast.terms.reduce((acc, t) => {
				const p = toPoly(t.node);
				return t.sign === 1 ? acc.add(p) : acc.sub(p);
			}, Poly.zero());
	}
}
