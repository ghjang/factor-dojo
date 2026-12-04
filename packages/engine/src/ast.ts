// 입력한 모양 그대로를 보존하는 구문 트리.
// 채점에서 "어떤 인수들의 곱으로 썼는지"를 봐야 하므로, 계산 결과가 아니라 쓴 모양을 담는다.

/** 원래 입력 문자열에서의 위치. [start, end) 이며 0부터 센다. */
export interface Span {
	start: number;
	end: number;
}

export type Bracket = '(' | '[' | '{';

export interface NumNode {
	kind: 'num';
	value: bigint;
	span: Span;
}

export interface VarNode {
	kind: 'var';
	name: string;
	span: Span;
}

export interface GroupNode {
	kind: 'group';
	bracket: Bracket;
	inner: Ast;
	span: Span;
}

export interface PowNode {
	kind: 'pow';
	base: Ast;
	/** 자연수 지수 (1 이상) */
	exp: number;
	span: Span;
}

/** 두 개 이상 인수의 곱. explicit[i] 는 factors[i] 앞에 '*' 를 직접 썼는지 (i >= 1) */
export interface ProductNode {
	kind: 'product';
	factors: Ast[];
	span: Span;
}

export interface SumTerm {
	sign: 1 | -1;
	node: Ast;
}

/** 덧셈/뺄셈으로 이어진 식. 맨 앞에 '-' 가 붙은 단항식도 항이 하나인 sum 으로 나타낸다. */
export interface SumNode {
	kind: 'sum';
	terms: SumTerm[];
	span: Span;
}

export type Ast = NumNode | VarNode | GroupNode | PowNode | ProductNode | SumNode;
