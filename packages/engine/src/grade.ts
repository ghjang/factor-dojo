// 채점. 기준: docs/PLAN.md 2-2
//
// 인수분해 유형:
//   1. 내 답을 전개 → 문제와 같은가?   다르면 → 문제의 부호만 반대면 🟠 signFlip, 아니면 ❌ wrong
//   2. 같다면, 쓴 모양(AST)에서 인수들을 꺼내 정답 인수 목록과 대조한다.
//      - 맨 바깥이 덧셈이면                     🟡 notProduct  (곱의 꼴이 아님)
//      - 인수 안에 공통 상수가 남아 있으면        🟡 constantNotPulled
//      - 정답 인수 여러 개의 곱인 인수가 있으면   🟡 reducible  (더 쪼개짐)
//      - 문제 없으면 ✅. 인수 안이 덜 정리된 경우(x(x-3)+3 등)는 ✅ + 참고 메모
//
// 전개 유형:
//   ✅ 정리된 다항식 / 🟡 같지만 덜 정리됨 / ❌ 다름 (항별 비교, 정답 계수는 숨김)
//
// 문구(한국어)는 엔진에 두지 않는다. 판정 종류와 해당 위치(AST 노드)만 돌려준다.

import type { Ast } from './ast.ts';
import { Poly, compareMonomials, type Monomial } from './poly.ts';
import { toPoly } from './to-poly.ts';

// ---------------------------------------------------------------------------
// 인수분해 결과 (정답 쪽)

export interface Factor {
	/** 원시(계수 최대공약수 1) + 부호 정규화(맨 앞 계수 양수)된 상수 아닌 다항식 */
	poly: Poly;
	exp: number;
}

/** 상수 × 인수들의 곱. 인수는 서로 다르다. */
export interface Factorization {
	constant: bigint;
	factors: Factor[];
}

/** 쓴 모양에서 꺼낸 인수 하나 (사용자 답 쪽) */
interface WrittenFactor {
	poly: Poly;
	exp: number;
	/** 이 인수를 쓴 자리 (괄호 묶음 등). 화면에서 강조하고 메시지에 보여줄 때 쓴다. */
	node: Ast;
}

/** 곱의 꼴로 쓴 식을 상수와 인수들로 쪼갠다. 맨 바깥이 덧셈이면 null. */
function splitProduct(ast: Ast): { constant: bigint; factors: WrittenFactor[] } | null {
	let constant = 1n;
	const factors: WrittenFactor[] = [];

	function walk(node: Ast, mult: number): boolean {
		switch (node.kind) {
			case 'num':
				constant *= node.value ** BigInt(mult);
				return true;
			case 'var':
				factors.push({ poly: Poly.variable(node.name), exp: mult, node });
				return true;
			case 'pow':
				return walk(node.base, mult * node.exp);
			case 'product':
				return node.factors.every((f) => walk(f, mult));
			case 'group':
				if (node.inner.kind === 'sum' && node.inner.terms.length >= 2) {
					factors.push({ poly: toPoly(node.inner), exp: mult, node });
					return true;
				}
				return walk(node.inner, mult);
			case 'sum': {
				// 괄호 밖(맨 바깥)이나 괄호 안에서 '-' 하나만 붙은 경우: -1 × 그 항
				if (node.terms.length === 1) {
					const t = node.terms[0]!;
					if (t.sign === -1 && mult % 2 === 1) constant = -constant;
					return walk(t.node, mult);
				}
				return false; // 맨 바깥이 덧셈 (괄호 안의 덧셈은 group 에서 처리됨)
			}
		}
	}

	return walk(ast, 1) ? { constant, factors } : null;
}

/** 인수 다항식 하나를 상수(content·부호)와 정규화된 다항식으로 나눈다. 단항식이면 문자별로 쪼갠다. */
function normalizeFactor(p: Poly): { unit: bigint; content: bigint; parts: Poly[] } {
	if (p.isConstant()) {
		const c = p.terms()[0]?.coef ?? 0n;
		return { unit: c, content: 1n, parts: [] };
	}
	const content = p.content();
	const { sign, poly } = p.primitive().normalizeSign();
	const lead = poly.terms();
	if (lead.length === 1) {
		// 단항식: x^2y → x, x, y
		const parts: Poly[] = [];
		for (const [v, e] of lead[0]!.mono) for (let i = 0; i < e; i++) parts.push(Poly.variable(v));
		return { unit: sign * content, content: 1n, parts };
	}
	return { unit: sign * content, content, parts: [poly] };
}

/**
 * 곱의 꼴로 쓴 식을 정답 인수분해로 읽는다 (놀이터·생성기용).
 * 식이 완전히 인수분해되어 있다고 믿는다. 기약성은 검사하지 않는다.
 */
export function factorizationOf(ast: Ast): Factorization {
	const split = splitProduct(ast);
	if (!split) {
		// 곱의 꼴이 아니면 식 전체를 인수 하나로 본다
		const n = normalizeFactor(toPoly(ast));
		return { constant: n.unit, factors: n.parts.map((poly) => ({ poly, exp: 1 })) };
	}
	let constant = split.constant;
	const map = new Map<string, Factor>();
	for (const f of split.factors) {
		const n = normalizeFactor(f.poly);
		constant *= n.unit ** BigInt(f.exp);
		for (const part of n.parts) {
			const k = part.key();
			const prev = map.get(k);
			if (prev) prev.exp += f.exp;
			else map.set(k, { poly: part, exp: f.exp });
		}
	}
	return { constant, factors: [...map.values()] };
}

export function factorizationProduct(f: Factorization): Poly {
	return f.factors.reduce((acc, x) => acc.mul(x.poly.pow(x.exp)), Poly.constant(f.constant));
}

// ---------------------------------------------------------------------------
// 인수분해 채점

export type FactorVerdict = 'correct' | 'partial' | 'signFlip' | 'wrong';

export type FactorIssue =
	| { kind: 'notProduct' }
	/** 이 인수가 더 쪼개진다 */
	| { kind: 'reducible'; factor: Ast }
	/** 이 인수 안에 공통 상수가 남아 있다 */
	| { kind: 'constantNotPulled'; factor: Ast }
	/** 정답 인수들로 설명되지 않는 인수. 정답(기대 답)이 덜 묶였을 때 생긴다 */
	| { kind: 'unknownFactor'; factor: Ast };

/** ✅ 이어도 알려줄 만한 것 */
export type FactorNote = { kind: 'untidyFactor'; factor: Ast };

export interface FactorGrade {
	verdict: FactorVerdict;
	issues: FactorIssue[];
	notes: FactorNote[];
	/** 내 답을 전개한 다항식 (검산 표시용) */
	expansion: Poly;
}

export function gradeFactorization(problem: Poly, expected: Factorization, answer: Ast): FactorGrade {
	const expansion = toPoly(answer);
	const base = { issues: [] as FactorIssue[], notes: [] as FactorNote[], expansion };
	if (!expansion.equals(problem)) {
		return { ...base, verdict: expansion.equals(problem.neg()) ? 'signFlip' : 'wrong' };
	}

	const split = splitProduct(answer);
	if (!split) return { ...base, verdict: 'partial', issues: [{ kind: 'notProduct' }] };

	// 남은 정답 인수 (key → 남은 개수)
	const remaining = new Map<string, { poly: Poly; count: number }>();
	for (const f of expected.factors) remaining.set(f.poly.key(), { poly: f.poly, count: f.exp });

	/** 정답 인수를 count 개 소비. 모자라면 false */
	const take = (p: Poly, count: number): boolean => {
		const r = remaining.get(p.key());
		if (!r || r.count < count) return false;
		r.count -= count;
		return true;
	};

	const issues: FactorIssue[] = [];
	const notes: FactorNote[] = [];

	for (const f of split.factors) {
		const n = normalizeFactor(f.poly);
		if (n.parts.length === 0) continue; // 괄호 안이 상수
		if (n.parts.length > 1 || f.node.kind !== 'group') {
			// 문자 인수 (x, y^2, 또는 (x+x) 처럼 단항식이 된 괄호)
			for (const part of n.parts) take(part, f.exp);
			if (f.node.kind === 'group') notes.push({ kind: 'untidyFactor', factor: f.node });
			continue;
		}
		const part = n.parts[0]!;
		const before = issues.length;
		if (!take(part, f.exp)) {
			// 정답 인수 몇 개의 곱인가? (나눌 수 있는 만큼 나눠 본다)
			let rest: Poly = part;
			const used: { poly: Poly; count: number }[] = [];
			for (const r of remaining.values()) {
				let c = 0;
				while (c < r.count && !rest.isConstant()) {
					const q = rest.divExact(r.poly);
					if (!q) break;
					rest = q;
					c++;
				}
				if (c > 0) used.push({ poly: r.poly, count: c });
			}
			const ok = rest.isConstant() && used.every((u) => take(u.poly, u.count * f.exp));
			issues.push({ kind: ok ? 'reducible' : 'unknownFactor', factor: f.node });
		}
		if (n.content > 1n) issues.push({ kind: 'constantNotPulled', factor: f.node });
		if (issues.length === before && !isTidy(f.node.inner)) {
			notes.push({ kind: 'untidyFactor', factor: f.node });
		}
	}

	return { verdict: issues.length === 0 ? 'correct' : 'partial', issues, notes, expansion };
}

// ---------------------------------------------------------------------------
// 정리된 모양인가

/** 단항식 꼴인가: 숫자는 맨 앞에 하나까지, 문자는 겹치지 않게. 예) 3x^2y, x, 5 */
function monomialOf(ast: Ast): Monomial | null {
	const factors = ast.kind === 'product' ? ast.factors : [ast];
	const seen = new Set<string>();
	const mono: [string, number][] = [];
	for (let i = 0; i < factors.length; i++) {
		const f = factors[i]!;
		if (f.kind === 'num') {
			if (i !== 0 || f.value === 0n) return null;
			continue;
		}
		let v: string;
		let e = 1;
		if (f.kind === 'var') v = f.name;
		else if (f.kind === 'pow' && f.base.kind === 'var') {
			v = f.base.name;
			e = f.exp;
		} else return null;
		if (seen.has(v)) return null;
		seen.add(v);
		mono.push([v, e]);
	}
	return mono;
}

/** 동류항이 없고 괄호도 없는 덧셈(또는 항 하나)인가 */
export function isTidy(ast: Ast): boolean {
	const terms = ast.kind === 'sum' ? ast.terms.map((t) => t.node) : [ast];
	const keys = new Set<string>();
	for (const t of terms) {
		const m = monomialOf(t);
		if (!m) return false;
		const k = [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([v, e]) => `${v}${e}`).join('');
		if (keys.has(k)) return false;
		keys.add(k);
	}
	// 단독 숫자 0 은 항 하나일 때만 허용 (x + 0 은 덜 정리)
	if (terms.length > 1 && terms.some((t) => t.kind === 'num' && t.value === 0n)) return false;
	return true;
}

// ---------------------------------------------------------------------------
// 전개 채점

export type ExpandVerdict = 'correct' | 'partial' | 'wrong';

export interface TermCheck {
	/** 어느 항인가 (문자 부분. 상수항은 빈 배열) */
	mono: Monomial;
	/** match: 계수 맞음, differ: 계수 다름, missing: 있어야 할 항이 없음, extra: 없어야 할 항이 있음 */
	status: 'match' | 'differ' | 'missing' | 'extra';
}

export interface ExpandGrade {
	verdict: ExpandVerdict;
	/** ❌ 일 때만 채운다. 정답 계수는 담지 않는다. */
	terms: TermCheck[];
	expansion: Poly;
}

export function gradeExpansion(problem: Poly, answer: Ast): ExpandGrade {
	const expansion = toPoly(answer);
	if (expansion.equals(problem)) {
		return { verdict: isTidy(answer) ? 'correct' : 'partial', terms: [], expansion };
	}
	const terms: TermCheck[] = compareExpansion(problem, expansion).map((r) => ({
		mono: r.mono,
		status: r.same ? 'match' : r.problemCoef === 0n ? 'extra' : r.answerCoef === 0n ? 'missing' : 'differ',
	}));
	return { verdict: 'wrong', terms, expansion };
}

// ---------------------------------------------------------------------------
// 검산 비교

export interface ExpansionRow {
	mono: Monomial;
	problemCoef: bigint;
	answerCoef: bigint;
	same: boolean;
}

/** 두 다항식을 항별로 나란히 놓는다 (정렬 순서대로). 어느 한쪽에만 있는 항은 다른 쪽 계수 0. */
export function compareExpansion(problem: Poly, answer: Poly): ExpansionRow[] {
	const rows = new Map<string, ExpansionRow>();
	const key = (m: Monomial) => m.map(([v, e]) => `${v}${e}`).join('');
	for (const t of problem.terms()) rows.set(key(t.mono), { mono: t.mono, problemCoef: t.coef, answerCoef: 0n, same: false });
	for (const t of answer.terms()) {
		const k = key(t.mono);
		const r = rows.get(k);
		if (r) r.answerCoef = t.coef;
		else rows.set(k, { mono: t.mono, problemCoef: 0n, answerCoef: t.coef, same: false });
	}
	const list = [...rows.values()];
	for (const r of list) r.same = r.problemCoef === r.answerCoef;
	list.sort((a, b) => compareMonomials(a.mono, b.mono));
	return list;
}
