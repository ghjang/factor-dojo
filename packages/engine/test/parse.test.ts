// 입력 파서 테스트. docs/INPUT_SYNTAX.md 의 표와 규칙을 그대로 옮긴 것이다.
import { describe, expect, it } from 'vitest';
import { parse, astToText, type ParseErrorCode } from '../src/index.ts';

/** 파싱에 성공해야 하는 입력 → 정규화된 텍스트 출력 */
function ok(input: string): string {
	const r = parse(input);
	if (!r.ok) throw new Error(`parse failed for ${JSON.stringify(input)}: ${r.error.code} @${r.error.pos}`);
	return astToText(r.ast);
}

/** 파싱에 실패해야 하는 입력 → 오류 코드와 위치 */
function err(input: string): { code: ParseErrorCode; pos: number } {
	const r = parse(input);
	if (r.ok) throw new Error(`expected parse error for ${JSON.stringify(input)}, got ${astToText(r.ast)}`);
	return { code: r.error.code, pos: r.error.pos };
}

describe('한눈에 보기 표', () => {
	it('곱셈: 기호 생략과 * 모두 허용', () => {
		expect(ok('2(x-3)(x+3)')).toBe('2(x - 3)(x + 3)');
		expect(ok('2*(x-3)*(x+3)')).toBe('2(x - 3)(x + 3)');
	});
	it('거듭제곱: ^ 와 유니코드 ², ³', () => {
		expect(ok('(x+1)^2')).toBe('(x + 1)^2');
		expect(ok('x^3')).toBe('x^3');
		expect(ok('(x+1)²')).toBe('(x + 1)^2');
		expect(ok('x³')).toBe('x^3');
	});
	it('여러 문자의 곱', () => {
		expect(ok('ab(a-b)')).toBe('ab(a - b)');
		expect(ok('3xy^2')).toBe('3xy^2');
	});
	it('음수와 부호', () => {
		expect(ok('-2x(x-4)')).toBe('-2x(x - 4)');
		expect(ok('-(x-3)(x+1)')).toBe('-(x - 3)(x + 1)');
	});
	it('괄호 안의 괄호', () => {
		expect(ok('(3a-2(3b+1))(a-1)')).toBe('(3a - 2(3b + 1))(a - 1)');
	});
	it('다른 괄호 [ ], { } 는 모양을 유지한다', () => {
		expect(ok('[x+1][x-1]')).toBe('[x + 1][x - 1]');
		expect(ok('{x+1}^2')).toBe('{x + 1}^2');
	});
	it('공백은 자유', () => {
		expect(ok('2 (x - 3) (x + 3)')).toBe('2(x - 3)(x + 3)');
		expect(ok('  x  ')).toBe('x');
	});
});

describe('규칙', () => {
	it('1. 문자는 영문 한 글자, 대소문자 구분', () => {
		expect(ok('ab')).toBe('ab');
		expect(ok('Aa')).toBe('Aa');
	});
	it('2. 숫자는 0 이상의 정수', () => {
		expect(ok('0')).toBe('0');
		expect(ok('120x')).toBe('120x');
	});
	it('4. ^ 는 바로 앞 덩어리에만 걸린다', () => {
		expect(ok('2x^2')).toBe('2x^2');
		expect(ok('(2x)^2')).toBe('(2x)^2');
	});
	it('6. 부호는 식 맨 앞과 여는 괄호 바로 뒤에서만', () => {
		expect(ok('(-x+1)(x+1)')).toBe('(-x + 1)(x + 1)');
		expect(ok('+x')).toBe('x');
		expect(err('x*-2').code).toBe('signAfterMultiply');
		expect(err('x+-1').code).toBe('missingTerm');
	});
	it('7. 자동 정리: 유니코드 마이너스, 곱셈 기호, 전각 문자, **', () => {
		expect(ok('x−1')).toBe('x - 1'); // U+2212
		expect(ok('x–1')).toBe('x - 1'); // en dash
		expect(ok('x—1')).toBe('x - 1'); // em dash
		expect(ok('2×x')).toBe('2x');
		expect(ok('2·x')).toBe('2x');
		expect(ok('2∙x')).toBe('2x');
		expect(ok('（ｘ＋１）')).toBe('(x + 1)');
		expect(ok('x**2')).toBe('x^2');
	});
});

describe('우선순위', () => {
	it('-x^2 는 -(x²)', () => {
		const r = parse('-x^2');
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.ast.kind).toBe('sum');
		if (r.ast.kind !== 'sum') return;
		expect(r.ast.terms[0]?.sign).toBe(-1);
		expect(r.ast.terms[0]?.node.kind).toBe('pow');
	});
});

describe('오류 메시지 표', () => {
	it('괄호가 닫히지 않음: 닫히지 않은 여는 괄호의 위치를 알려준다', () => {
		// 2(x-3(x+3) : 안쪽 ( 는 마지막 ) 로 닫히고, 바깥쪽 ( (0부터 세어 1번) 이 안 닫혔다
		expect(err('2(x-3(x+3)')).toEqual({ code: 'unclosedBracket', pos: 1 });
	});
	it('괄호 짝이 다름', () => {
		expect(err('(x+1]')).toEqual({ code: 'mismatchedBracket', pos: 4 });
	});
	it('닫는 괄호가 먼저 나옴', () => {
		expect(err('x+1)')).toEqual({ code: 'unexpectedClose', pos: 3 });
	});
	it('x2: 숫자가 문자 뒤에 붙음', () => {
		expect(err('x2')).toEqual({ code: 'numberAfterFactor', pos: 1 });
		expect(err('(x+1)2').code).toBe('numberAfterFactor');
		expect(err('2 3').code).toBe('numberAfterFactor');
	});
	it('곱셈 기호를 쓰면 숫자가 뒤에 와도 된다', () => {
		expect(ok('x*2')).toBe('x*2');
		expect(ok('(x+1)*2')).toBe('(x + 1)*2');
	});
	it('^ 뒤에 지수가 없음', () => {
		expect(err('x^')).toEqual({ code: 'missingExponent', pos: 1 });
	});
	it('지수는 자연수만', () => {
		expect(err('x^-1').code).toBe('exponentNotNatural');
		expect(err('x^0').code).toBe('exponentNotNatural');
		expect(err('x^(2)').code).toBe('exponentNotNatural');
		expect(err('x^y').code).toBe('exponentNotNatural');
	});
	it('분수와 소수는 쓸 수 없음', () => {
		expect(err('x/2')).toEqual({ code: 'fractionNotAllowed', pos: 1 });
		expect(err('0.5x')).toEqual({ code: 'decimalNotAllowed', pos: 1 });
		expect(err('x^1.5').code).toBe('decimalNotAllowed');
	});
	it('연산자 뒤에 항이 없음', () => {
		expect(err('x + + 1')).toEqual({ code: 'missingTerm', pos: 2 });
		expect(err('x +')).toEqual({ code: 'missingTerm', pos: 2 });
		expect(err('2*').code).toBe('missingTerm');
	});
	it('알 수 없는 기호', () => {
		// "x ⊕ 1" 에서 ⊕ 는 0부터 세어 2번 (사람 기준 3번째 글자)
		expect(err('x ⊕ 1')).toEqual({ code: 'unknownSymbol', pos: 2 });
	});
	it('빈 입력과 빈 괄호', () => {
		expect(err('').code).toBe('empty');
		expect(err('   ').code).toBe('empty');
		expect(err('()').code).toBe('emptyGroup');
	});
	it('지수가 겹침', () => {
		expect(err('x^2^3').code).toBe('unexpectedToken');
	});
});

describe('오류 위치는 원래 입력 기준', () => {
	it('² 나 ** 처럼 바뀌는 문자가 있어도 위치는 원래 글자 기준', () => {
		// x²+ : + 는 2번, 그 뒤에 항이 없다
		expect(err('x²+')).toEqual({ code: 'missingTerm', pos: 2 });
		// x**2+ : + 는 4번
		expect(err('x**2+')).toEqual({ code: 'missingTerm', pos: 4 });
	});
});
