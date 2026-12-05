// 시드 가능한 난수. 같은 시드면 같은 수열 → 같은 문제 (PLAN.md 3-2).
// mulberry32: 32비트 상태 하나로 충분히 고른 분포를 낸다. 암호용이 아니다.

export interface Rng {
	/** [0, 1) */
	next(): number;
	/** [min, max] 정수 */
	int(min: number, max: number): number;
	pick<T>(items: readonly T[]): T;
	/** 확률 p 로 true */
	chance(p: number): boolean;
}

export function createRng(seed: number): Rng {
	let s = seed >>> 0;
	const next = () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	return {
		next,
		int: (min, max) => min + Math.floor(next() * (max - min + 1)),
		pick: (items) => {
			if (items.length === 0) throw new RangeError('pick from empty list');
			return items[Math.floor(next() * items.length)]!;
		},
		chance: (p) => next() < p,
	};
}

/** 새 시드 하나 (32비트 부호 없는 정수) */
export function randomSeed(): number {
	return Math.floor(Math.random() * 4294967296);
}
