// 검산 표시: 문제와 내 답 전개를 항별로 나란히 쓰고, 다른 항은 강조한다 (PLAN.md 2-2)
import { termParts, type ExpansionRow } from '@factor-dojo/engine';

export function rowsLatex(rows: ExpansionRow[], side: 'problem' | 'answer'): string {
	const parts: string[] = [];
	for (const r of rows) {
		const coef = side === 'problem' ? r.problemCoef : r.answerCoef;
		if (coef === 0n) continue;
		const { negative, body } = termParts(coef, r.mono, true);
		const shown = r.same ? body : `\\htmlClass{diff}{${body}}`;
		if (parts.length === 0) parts.push(negative ? `-${shown}` : shown);
		else parts.push(negative ? ` - ${shown}` : ` + ${shown}`);
	}
	return parts.length === 0 ? '0' : parts.join('');
}
