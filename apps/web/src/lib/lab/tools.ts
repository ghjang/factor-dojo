// 실험실(/lab) 도구 목록. 손으로 직접 만져 보며 확인할 거리가 생기면 여기에 도구를 하나씩 추가한다.
// 도구 하나 = src/routes/lab/<이름>/+page.svelte 하나 + 아래 목록 한 줄.
// 한 번 확인하고 끝나는 임시 화면은 만들지 않는다. 확인한 사례는 테스트 코드로 남긴다.

export const LAB_TOOLS = [
	{
		path: '/lab/grading',
		icon: '⚖️',
		name: '채점 놀이터',
		summary: '정답 식과 내 답을 직접 쳐서 판정·메시지·검산 표시를 확인해. 전개 채점도.',
		addedIn: '1단계',
	},
	{
		path: '/lab/generator',
		icon: '🎲',
		name: '생성기 미리보기',
		summary: '유형·난이도·시드를 고르면 문제, 정답, 세부 패턴, 힌트, 단계별 풀이를 바로 보여줘. 새 유형을 만들 때 확인용.',
		addedIn: '2단계',
	},
] as const;

export type LabTool = (typeof LAB_TOOLS)[number];
