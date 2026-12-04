// 답 입력 문법 파서. 명세: docs/INPUT_SYNTAX.md
//
//   식     := ('-' | '+')? 곱 (('+' | '-') 곱)*
//   곱     := 거듭 ('*'? 거듭)*          ← 기호 없이 이어지는 인수는 숫자로 시작할 수 없다
//   거듭   := 기본 ('^' 자연수 | '²' | '³')?
//   기본   := 자연수 | 문자 | '(' 식 ')' | '[' 식 ']' | '{' 식 '}'
//
// 오류 메시지 문구는 엔진에 두지 않는다 (한국어 문구 금지). 코드와 위치만 돌려주고, 문구는 앱이 정한다.

import type { Ast, Bracket, Span } from './ast.ts';

export type ParseErrorCode =
	| 'empty' // 아무것도 입력하지 않음
	| 'unknownSymbol' // 알 수 없는 기호 (detail: 그 글자)
	| 'fractionNotAllowed' // '/'
	| 'decimalNotAllowed' // '.'
	| 'unclosedBracket' // 여는 괄호가 닫히지 않음 (pos: 여는 괄호)
	| 'mismatchedBracket' // 괄호 종류가 다름 (pos: 닫는 괄호, detail: 여는 괄호 위치)
	| 'unexpectedClose' // 여는 괄호 없이 닫는 괄호
	| 'emptyGroup' // () 처럼 괄호 안이 비어 있음
	| 'numberAfterFactor' // x2, (x+1)2 처럼 기호 없이 숫자가 뒤에 붙음
	| 'missingExponent' // ^ 뒤에 아무것도 없음
	| 'exponentNotNatural' // ^ 뒤가 자연수가 아님 (^0, ^-1, ^(2), ^y)
	| 'missingTerm' // +, -, * 뒤에 항이 없음 (pos: 그 연산자)
	| 'signAfterMultiply' // x*-2 처럼 곱셈 기호 뒤에 부호
	| 'unexpectedToken'; // 그 밖에 이 자리에 올 수 없는 것

export interface ParseError {
	code: ParseErrorCode;
	/** 원래 입력에서 문제가 된 위치 (0부터) */
	pos: number;
	/** 코드별 추가 정보 (예: unknownSymbol 의 글자, mismatchedBracket 의 여는 괄호 위치) */
	detail?: string | number;
}

export type ParseResult = { ok: true; ast: Ast } | { ok: false; error: ParseError };

// ---------------------------------------------------------------------------
// 토큰

type Token =
	| { t: 'num'; value: bigint; span: Span }
	| { t: 'var'; name: string; span: Span }
	| { t: 'op'; op: '+' | '-' | '*' | '^'; span: Span }
	| { t: 'sup'; exp: number; span: Span } // ², ³
	| { t: 'open'; bracket: Bracket; span: Span }
	| { t: 'close'; bracket: Bracket; span: Span }
	| { t: 'end'; span: Span };

class ParseFailure extends Error {
	constructor(readonly error: ParseError) {
		super(error.code);
	}
}

function fail(code: ParseErrorCode, pos: number, detail?: string | number): never {
	throw new ParseFailure(detail === undefined ? { code, pos } : { code, pos, detail });
}

const MINUS_LIKE = new Set(['-', '−', '–', '—', '﹣', '－']);
const TIMES_LIKE = new Set(['*', '×', '·', '∙', '⋅', '＊']);
const SUPERSCRIPT: Record<string, number> = { '²': 2, '³': 3 };
const OPEN: Record<string, Bracket> = { '(': '(', '[': '[', '{': '{' };
const CLOSE: Record<string, Bracket> = { ')': '(', ']': '[', '}': '{' };

/** 전각 ASCII(！~～)를 반각으로. 위치는 그대로 한 글자 = 한 글자. */
function toHalfWidth(ch: string): string {
	const code = ch.charCodeAt(0);
	if (code >= 0xff01 && code <= 0xff5e) return String.fromCharCode(code - 0xfee0);
	if (code === 0x3000) return ' ';
	return ch;
}

function isDigit(ch: string): boolean {
	return ch >= '0' && ch <= '9';
}

function isLetter(ch: string): boolean {
	return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
}

function tokenize(input: string): Token[] {
	const tokens: Token[] = [];
	let i = 0;
	while (i < input.length) {
		const raw = input[i]!;
		const ch = toHalfWidth(raw);
		if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
			i++;
			continue;
		}
		if (isDigit(ch)) {
			const start = i;
			let digits = '';
			while (i < input.length && isDigit(toHalfWidth(input[i]!))) {
				digits += toHalfWidth(input[i]!);
				i++;
			}
			if (i < input.length && toHalfWidth(input[i]!) === '.') fail('decimalNotAllowed', i);
			tokens.push({ t: 'num', value: BigInt(digits), span: { start, end: i } });
			continue;
		}
		if (isLetter(ch)) {
			tokens.push({ t: 'var', name: ch, span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		if (ch === '+') {
			tokens.push({ t: 'op', op: '+', span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		if (MINUS_LIKE.has(ch)) {
			tokens.push({ t: 'op', op: '-', span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		if (ch === '*' && i + 1 < input.length && toHalfWidth(input[i + 1]!) === '*') {
			// 프로그래밍 습관 배려: ** 는 ^
			tokens.push({ t: 'op', op: '^', span: { start: i, end: i + 2 } });
			i += 2;
			continue;
		}
		if (TIMES_LIKE.has(ch)) {
			tokens.push({ t: 'op', op: '*', span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		if (ch === '^') {
			tokens.push({ t: 'op', op: '^', span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		const sup = SUPERSCRIPT[ch];
		if (sup !== undefined) {
			tokens.push({ t: 'sup', exp: sup, span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		const open = OPEN[ch];
		if (open) {
			tokens.push({ t: 'open', bracket: open, span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		const close = CLOSE[ch];
		if (close) {
			tokens.push({ t: 'close', bracket: close, span: { start: i, end: i + 1 } });
			i++;
			continue;
		}
		if (ch === '/' || ch === '÷') fail('fractionNotAllowed', i);
		if (ch === '.') fail('decimalNotAllowed', i);
		fail('unknownSymbol', i, raw);
	}
	tokens.push({ t: 'end', span: { start: input.length, end: input.length } });
	return tokens;
}

// ---------------------------------------------------------------------------
// 파서

class Parser {
	private i = 0;
	constructor(private readonly tokens: Token[]) {}

	private peek(): Token {
		return this.tokens[this.i]!;
	}

	private next(): Token {
		return this.tokens[this.i++]!;
	}

	/** 인수(거듭)를 시작할 수 있는 토큰인가 */
	private startsFactor(tok: Token): boolean {
		return tok.t === 'num' || tok.t === 'var' || tok.t === 'open';
	}

	parseAll(): Ast {
		const tok = this.peek();
		if (tok.t === 'end') fail('empty', 0);
		const ast = this.parseExpr();
		const rest = this.peek();
		if (rest.t === 'end') return ast;
		if (rest.t === 'close') fail('unexpectedClose', rest.span.start);
		fail('unexpectedToken', rest.span.start);
	}

	/** 식 := ('-' | '+')? 곱 (('+' | '-') 곱)* */
	private parseExpr(): Ast {
		const terms: { sign: 1 | -1; node: Ast }[] = [];
		const startTok = this.peek();
		let sign: 1 | -1 = 1;
		let hadSign = false;
		if (startTok.t === 'op' && (startTok.op === '-' || startTok.op === '+')) {
			this.next();
			sign = startTok.op === '-' ? -1 : 1;
			hadSign = startTok.op === '-';
			this.expectTermAfter(startTok);
		}
		terms.push({ sign, node: this.parseProduct() });
		for (;;) {
			const tok = this.peek();
			if (tok.t === 'op' && (tok.op === '+' || tok.op === '-')) {
				this.next();
				this.expectTermAfter(tok);
				terms.push({ sign: tok.op === '-' ? -1 : 1, node: this.parseProduct() });
				continue;
			}
			break;
		}
		if (terms.length === 1 && !hadSign) return terms[0]!.node;
		const last = terms[terms.length - 1]!.node;
		return { kind: 'sum', terms, span: { start: startTok.span.start, end: last.span.end } };
	}

	/** + - 뒤에는 인수가 와야 한다 */
	private expectTermAfter(opTok: Token): void {
		const tok = this.peek();
		if (!this.startsFactor(tok)) fail('missingTerm', opTok.span.start);
	}

	/** 곱 := 거듭 ('*'? 거듭)* */
	private parseProduct(): Ast {
		const factors: Ast[] = [this.parsePower()];
		for (;;) {
			const tok = this.peek();
			if (tok.t === 'op' && tok.op === '*') {
				this.next();
				const after = this.peek();
				if (after.t === 'op' && (after.op === '-' || after.op === '+')) fail('signAfterMultiply', after.span.start);
				if (!this.startsFactor(after)) fail('missingTerm', tok.span.start);
				factors.push(this.parsePower());
				continue;
			}
			if (tok.t === 'num') fail('numberAfterFactor', tok.span.start);
			if (tok.t === 'var' || tok.t === 'open') {
				factors.push(this.parsePower());
				continue;
			}
			break;
		}
		if (factors.length === 1) return factors[0]!;
		return {
			kind: 'product',
			factors,
			span: { start: factors[0]!.span.start, end: factors[factors.length - 1]!.span.end },
		};
	}

	/** 거듭 := 기본 ('^' 자연수 | '²' | '³')? */
	private parsePower(): Ast {
		const base = this.parsePrimary();
		const tok = this.peek();
		if (tok.t === 'sup') {
			this.next();
			return { kind: 'pow', base, exp: tok.exp, span: { start: base.span.start, end: tok.span.end } };
		}
		if (tok.t === 'op' && tok.op === '^') {
			this.next();
			const e = this.peek();
			if (e.t === 'end') fail('missingExponent', tok.span.start);
			if (e.t !== 'num' || e.value < 1n) fail('exponentNotNatural', e.span.start);
			this.next();
			if (e.value > 1000n) fail('exponentNotNatural', e.span.start);
			return { kind: 'pow', base, exp: Number(e.value), span: { start: base.span.start, end: e.span.end } };
		}
		return base;
	}

	/** 기본 := 자연수 | 문자 | 괄호 식 */
	private parsePrimary(): Ast {
		const tok = this.next();
		if (tok.t === 'num') return { kind: 'num', value: tok.value, span: tok.span };
		if (tok.t === 'var') return { kind: 'var', name: tok.name, span: tok.span };
		if (tok.t === 'open') {
			const inside = this.peek();
			if (inside.t === 'close' && inside.bracket === tok.bracket) fail('emptyGroup', tok.span.start);
			if (inside.t === 'end') fail('unclosedBracket', tok.span.start);
			const inner = this.parseExpr();
			const close = this.peek();
			if (close.t === 'close') {
				if (close.bracket !== tok.bracket) fail('mismatchedBracket', close.span.start, tok.span.start);
				this.next();
				return { kind: 'group', bracket: tok.bracket, inner, span: { start: tok.span.start, end: close.span.end } };
			}
			if (close.t === 'end') fail('unclosedBracket', tok.span.start);
			fail('unexpectedToken', close.span.start);
		}
		if (tok.t === 'close') fail('unexpectedClose', tok.span.start);
		if (tok.t === 'end') fail('missingTerm', Math.max(0, tok.span.start - 1));
		fail('unexpectedToken', tok.span.start);
	}
}

/** 입력 문자열을 구문 트리로 바꾼다. 실패하면 오류 코드와 원래 입력 기준 위치를 돌려준다. */
export function parse(input: string): ParseResult {
	try {
		const tokens = tokenize(input);
		const ast = new Parser(tokens).parseAll();
		return { ok: true, ast };
	} catch (e) {
		if (e instanceof ParseFailure) return { ok: false, error: e.error };
		throw e;
	}
}
