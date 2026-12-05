// 유형·생성 결과·풀이 블록 타입.
// 웹앱은 블록 타입만 알고 렌더링한다. 특정 유형은 모른다 (AGENTS.md 설계 규칙).

import type { Factorization, Poly } from '@factor-dojo/engine';
import type { Rng } from './random.ts';

// ---------------------------------------------------------------------------
// 글과 수식

/** 글 조각: 일반 글자, 또는 { math: LaTeX } (줄 안 수식) */
export type Inline = string | { math: string };
export type Rich = readonly Inline[];

/** 줄 안 수식 조각 */
export function m(latex: string): Inline {
	return { math: latex };
}

// ---------------------------------------------------------------------------
// 블록: 풀이·소개 카드·"다 쪼갰나?" 카드를 이루는 단위

export type Block =
	/** 글 한 단락 */
	| { kind: 'text'; content: Rich }
	/** 크게 보이는 수식 한 줄 */
	| { kind: 'math'; latex: string }
	/** 목록 */
	| { kind: 'list'; ordered: boolean; items: readonly Rich[] }
	/**
	 * 곱 쌍 표: 곱이 product 인 두 정수 쌍과 그 합. 합이 sum 인 쌍(hit)을 강조한다.
	 * x² + bx + c, ax² + bx + c(곱이 ac) 에 쓴다.
	 */
	| {
			kind: 'pairTable';
			product: number;
			sum: number;
			pairs: readonly { a: number; b: number }[];
			/** 합이 sum 인 쌍의 위치. 없으면 -1 */
			hit: number;
	  }
	/** "더 쪼개지나?" 확인: 남은 인수 하나하나에 대한 판단 */
	| { kind: 'factorCheck'; rows: readonly { latex: string; note: Rich }[] };

export interface SolutionStep {
	title: string;
	blocks: readonly Block[];
}

/** 소개 카드, "다 쪼갰나?" 카드 */
export interface Card {
	title: string;
	blocks: readonly Block[];
}

// ---------------------------------------------------------------------------
// 유형

export type Difficulty = 1 | 2 | 3;
export const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3];

/** factor: 인수분해해서 답한다 / expand: 전개해서 답한다 */
export type GradingMode = 'factor' | 'expand';

/** 생성기가 만든 문제 하나에 필요한 모든 것 */
export interface Generated {
	/** 세부 패턴 태그 (Skill.patterns 중 하나) */
	pattern: string;
	/** 화면에 보일 문제 식 (LaTeX) */
	promptLatex: string;
	/** 답을 전개하면 이것과 같아야 한다 */
	target: Poly;
	/** 정답을 입력 문법으로 쓴 것 (예: "(x+3)(x-8)") */
	answerText: string;
	/** 정답 인수 목록. factor 모드에서 채점 기준 */
	factorization?: Factorization;
	/** 힌트 3단계 */
	hints: readonly [Rich, Rich, Rich];
	/** 단계별 풀이. 마지막은 "더 쪼개지나?" 단계 (factor 모드) */
	solution: readonly SolutionStep[];
}

export interface Problem extends Generated {
	skillId: string;
	seed: number;
	difficulty: Difficulty;
	grading: GradingMode;
}

export interface Skill {
	/** 예: M05 */
	id: string;
	/** 예: x² + bx + c */
	name: string;
	grading: GradingMode;
	/** 선수 유형 ID (PLAN.md 3-1) */
	prerequisites: readonly string[];
	/** 세부 패턴 태그 목록 */
	patterns: readonly string[];
	/** 소개 카드 (PLAN.md 3-3) */
	intro: Card;
	/** 문제 하나를 만든다. 같은 난수 상태면 같은 문제 */
	generate(rng: Rng, difficulty: Difficulty): Generated;
}
