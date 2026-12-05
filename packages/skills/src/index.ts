// @factor-dojo/skills 공개 API + 유형 등록부.
// 새 유형 추가 = 이 폴더에 파일 하나 + 아래 SKILLS 에 한 줄 (AGENTS.md 설계 규칙).

import { createRng } from './random.ts';
import type { Difficulty, Problem, Skill } from './types.ts';
import { M05 } from './m05-trinomial.ts';

export const SKILLS: readonly Skill[] = [M05];

export function getSkill(id: string): Skill | undefined {
	return SKILLS.find((s) => s.id === id);
}

/** 유형·시드·난이도 → 문제. 같은 입력이면 같은 문제 */
export function generateProblem(skill: Skill, seed: number, difficulty: Difficulty): Problem {
	const g = skill.generate(createRng(seed), difficulty);
	return { ...g, skillId: skill.id, seed: seed >>> 0, difficulty, grading: skill.grading };
}

export { createRng, randomSeed, type Rng } from './random.ts';
export { SPLIT_CHECKLIST } from './checklist.ts';
export { signedPairs } from './pairs.ts';
export {
	m,
	DIFFICULTIES,
	type Inline,
	type Rich,
	type Block,
	type SolutionStep,
	type Card,
	type Difficulty,
	type GradingMode,
	type Generated,
	type Problem,
	type Skill,
} from './types.ts';
