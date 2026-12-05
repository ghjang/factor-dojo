// 곱 쌍 표 만들기: 곱이 product, 합이 sum 인 두 정수 찾기 (x² + bx + c, ax² + bx + c 공용)

import type { Block } from './types.ts';

/**
 * 곱이 product 인 정수 쌍 중 부호 규칙에 맞는 것만 (교과서식 풀이 순서):
 * - 곱이 양수: 두 수의 부호가 같고, 합의 부호를 따른다
 * - 곱이 음수: 부호가 다르고, 절댓값이 큰 쪽이 합의 부호를 따른다
 * 첫 수의 절댓값이 작은 쌍부터. product 는 0 이 아니어야 한다.
 */
export function signedPairs(product: number, sum: number): { a: number; b: number }[] {
	if (product === 0) throw new RangeError('product must be nonzero');
	const n = Math.abs(product);
	const sign = sum < 0 ? -1 : 1;
	const out: { a: number; b: number }[] = [];
	for (let d = 1; d * d <= n; d++) {
		if (n % d !== 0) continue;
		const e = n / d;
		if (product > 0) out.push({ a: sign * d, b: sign * e });
		else if (d !== e) out.push({ a: -sign * d, b: sign * e });
	}
	return out;
}

export function pairTable(product: number, sum: number): Block {
	const pairs = signedPairs(product, sum);
	return { kind: 'pairTable', product, sum, pairs, hit: pairs.findIndex((p) => p.a + p.b === sum) };
}
