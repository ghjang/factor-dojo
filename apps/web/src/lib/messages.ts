// 엔진이 돌려주는 코드 → 한국어 문구. 엔진에는 한국어 문구를 두지 않는다 (AGENTS.md).
// 기준: docs/INPUT_SYNTAX.md "오류 메시지 예", docs/PLAN.md 2-2

import type { ParseError } from '@factor-dojo/engine';

/** 사람 기준 위치: 0부터 센 pos → "n번째 글자" */
function nth(pos: number): string {
	return `${pos + 1}번째 글자`;
}

export function parseErrorMessage(err: ParseError, input: string): string {
	const ch = input[err.pos] ?? '';
	switch (err.code) {
		case 'empty':
			return '답을 입력해 주세요';
		case 'unknownSymbol':
			return `알 수 없는 기호 '${err.detail ?? ch}' (${nth(err.pos)})`;
		case 'fractionNotAllowed':
		case 'decimalNotAllowed':
			return '분수와 소수는 쓸 수 없어요';
		case 'unclosedBracket':
			return `괄호가 닫히지 않았어요 (${nth(err.pos)}에서 연 괄호)`;
		case 'mismatchedBracket': {
			const open = typeof err.detail === 'number' ? (input[err.detail] ?? '') : '';
			return `괄호 짝이 달라요: '${open}'로 열고 '${ch}'로 닫았어요`;
		}
		case 'unexpectedClose':
			return `여는 괄호 없이 닫는 괄호가 나왔어요 (${nth(err.pos)})`;
		case 'emptyGroup':
			return '괄호 안이 비어 있어요';
		case 'numberAfterFactor': {
			// 바로 앞 글자가 문자면 "x2 는 x^2?" 로 물어본다
			const before = input.slice(0, err.pos).trimEnd();
			const prev = before[before.length - 1] ?? '';
			const digits = /^\d+/.exec(input.slice(err.pos))?.[0] ?? '';
			if (/[a-zA-Z]/.test(prev)) {
				return `'${prev}${digits}'는 '${prev}^${digits}'를 말한 건가요? 숫자는 문자 앞에 써 주세요 (예: ${digits}${prev})`;
			}
			return `숫자는 문자나 괄호 앞에 써 주세요. 뒤에 쓰려면 곱셈 기호를 넣어요 (예: (x+1)*2)`;
		}
		case 'missingExponent':
			return "'^' 뒤에 지수가 없어요";
		case 'exponentNotNatural':
			return '지수는 자연수만 쓸 수 있어요 (예: x^2)';
		case 'missingTerm':
			return `'${ch}' 뒤에 항이 없어요`;
		case 'signAfterMultiply':
			return '곱셈 기호 바로 뒤에는 부호를 쓸 수 없어요. 괄호로 묶어 주세요 (예: x*(-2))';
		case 'unexpectedToken':
			return `${nth(err.pos)}를 이해하지 못했어요`;
	}
}

// ---------------------------------------------------------------------------
// 판정 표시: 색만 쓰지 않고 아이콘 + 글자 (AGENTS.md 화면 규칙)

export const VERDICT_LABEL = {
	correct: { icon: '✅', text: '정답' },
	partial: { icon: '🟡', text: '덜 묶음' },
	notSimplified: { icon: '🟡', text: '덜 정리됨' },
	signFlip: { icon: '🟠', text: '부호 실수' },
	wrong: { icon: '❌', text: '오답' },
} as const;

export const TERM_STATUS_TEXT = {
	match: '맞음',
	differ: '계수가 달라요',
	missing: '빠졌어요',
	extra: '없어야 할 항이에요',
} as const;
