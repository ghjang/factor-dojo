// @factor-dojo/engine 공개 API
export type { Ast, Bracket, Span, NumNode, VarNode, GroupNode, PowNode, ProductNode, SumNode, SumTerm } from './ast.ts';
export { parse, type ParseError, type ParseErrorCode, type ParseResult } from './parse.ts';
export { Poly, gcd, compareVars, compareMonomials, type Monomial, type Term } from './poly.ts';
export { toPoly } from './to-poly.ts';
export {
	astToText,
	astToLatex,
	polyToText,
	polyToLatex,
	monomialToText,
	monomialToLatex,
	termParts,
} from './format.ts';
export {
	factorizationOf,
	factorizationProduct,
	gradeFactorization,
	gradeExpansion,
	compareExpansion,
	isTidy,
	type Factor,
	type Factorization,
	type FactorVerdict,
	type FactorIssue,
	type FactorNote,
	type FactorGrade,
	type ExpandVerdict,
	type ExpandGrade,
	type TermCheck,
	type ExpansionRow,
} from './grade.ts';
