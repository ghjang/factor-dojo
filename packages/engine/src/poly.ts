// 정수 계수 다변수 다항식. 계수는 bigint 라 크기 제한 없이 정확하다.
//
// 항 정렬 순서 (graded lex):
//   1. 전체 차수가 높은 항부터
//   2. 차수가 같으면 문자 순서(a..z, 그다음 A..Z)대로 지수를 비교해 큰 쪽부터
//   예) x^2 - 12xy + y^2,  a^3 - 3a^2b + 3ab^2 - b^3

/** 단항식의 문자 부분. [문자, 지수] 를 문자 순서로 정렬한 것. 지수는 1 이상. */
export type Monomial = readonly (readonly [string, number])[];

export interface Term {
	coef: bigint;
	mono: Monomial;
}

/** 문자 순서: 소문자 a..z 다음 대문자 A..Z */
function varRank(v: string): number {
	const c = v.charCodeAt(0);
	if (c >= 97 && c <= 122) return c - 97;
	if (c >= 65 && c <= 90) return 26 + (c - 65);
	return 52 + c;
}

export function compareVars(a: string, b: string): number {
	return varRank(a) - varRank(b);
}

function monoKey(m: Monomial): string {
	return m.map(([v, e]) => `${v}${e}`).join('');
}

function monoDegree(m: Monomial): number {
	let d = 0;
	for (const [, e] of m) d += e;
	return d;
}

function monoMul(a: Monomial, b: Monomial): Monomial {
	const out: [string, number][] = [];
	let i = 0;
	let j = 0;
	while (i < a.length || j < b.length) {
		const x = a[i];
		const y = b[j];
		if (x && (!y || compareVars(x[0], y[0]) < 0)) {
			out.push([x[0], x[1]]);
			i++;
		} else if (y && (!x || compareVars(y[0], x[0]) < 0)) {
			out.push([y[0], y[1]]);
			j++;
		} else {
			out.push([x![0], x![1] + y![1]]);
			i++;
			j++;
		}
	}
	return out;
}

/** a / b (단항식). 나누어떨어지지 않으면 null */
function monoDiv(a: Monomial, b: Monomial): Monomial | null {
	const exps = new Map(a.map(([v, e]) => [v, e]));
	for (const [v, e] of b) {
		const have = exps.get(v) ?? 0;
		if (have < e) return null;
		exps.set(v, have - e);
	}
	return [...exps.entries()].filter(([, e]) => e > 0).sort((p, q) => compareVars(p[0], q[0]));
}

/** 정렬 비교: 음수면 a 가 앞 */
export function compareMonomials(a: Monomial, b: Monomial): number {
	const d = monoDegree(b) - monoDegree(a);
	if (d !== 0) return d;
	// 문자 순서대로 지수 비교. 두 단항식에 나오는 문자를 합쳐서 순서대로 본다.
	const ea = new Map(a);
	const eb = new Map(b);
	const vars = [...new Set([...ea.keys(), ...eb.keys()])].sort(compareVars);
	for (const v of vars) {
		const diff = (eb.get(v) ?? 0) - (ea.get(v) ?? 0);
		if (diff !== 0) return diff;
	}
	return 0;
}

function abs(n: bigint): bigint {
	return n < 0n ? -n : n;
}

export function gcd(a: bigint, b: bigint): bigint {
	a = abs(a);
	b = abs(b);
	while (b !== 0n) [a, b] = [b, a % b];
	return a;
}

export class Poly {
	/** 정렬된 항 목록 (계수 0 인 항 없음) */
	private readonly _terms: readonly Term[];

	private constructor(terms: Term[]) {
		this._terms = terms;
	}

	/** 항 목록에서 동류항을 모으고 정렬해서 만든다 */
	static fromTerms(terms: Iterable<Term>): Poly {
		const map = new Map<string, Term>();
		for (const t of terms) {
			if (t.coef === 0n) continue;
			const k = monoKey(t.mono);
			const prev = map.get(k);
			if (prev) map.set(k, { coef: prev.coef + t.coef, mono: prev.mono });
			else map.set(k, { coef: t.coef, mono: t.mono });
		}
		const list = [...map.values()].filter((t) => t.coef !== 0n);
		list.sort((a, b) => compareMonomials(a.mono, b.mono));
		return new Poly(list);
	}

	static zero(): Poly {
		return new Poly([]);
	}

	static one(): Poly {
		return Poly.constant(1n);
	}

	static constant(c: bigint): Poly {
		return c === 0n ? Poly.zero() : new Poly([{ coef: c, mono: [] }]);
	}

	static variable(name: string): Poly {
		return new Poly([{ coef: 1n, mono: [[name, 1]] }]);
	}

	/** 정렬된 항들 (차수 높은 순) */
	terms(): readonly Term[] {
		return this._terms;
	}

	isZero(): boolean {
		return this._terms.length === 0;
	}

	isConstant(): boolean {
		return this._terms.length === 0 || (this._terms.length === 1 && this._terms[0]!.mono.length === 0);
	}

	/** 전체 차수. 0 다항식은 -1 */
	degree(): number {
		return this._terms.length === 0 ? -1 : monoDegree(this._terms[0]!.mono);
	}

	/** 쓰인 문자들 (문자 순서대로) */
	variables(): string[] {
		const s = new Set<string>();
		for (const t of this._terms) for (const [v] of t.mono) s.add(v);
		return [...s].sort(compareVars);
	}

	/** 맨 앞(정렬 기준 가장 큰) 항 */
	leadingTerm(): Term | undefined {
		return this._terms[0];
	}

	/** 주어진 문자 부분의 계수. 예) coefficientOf({ x: 2 }) 는 x^2 항의 계수 */
	coefficientOf(exps: Record<string, number>): bigint {
		const mono: Monomial = Object.entries(exps)
			.filter(([, e]) => e > 0)
			.sort((a, b) => compareVars(a[0], b[0]));
		const k = monoKey(mono);
		for (const t of this._terms) if (monoKey(t.mono) === k) return t.coef;
		return 0n;
	}

	add(o: Poly): Poly {
		return Poly.fromTerms([...this._terms, ...o._terms]);
	}

	neg(): Poly {
		return new Poly(this._terms.map((t) => ({ coef: -t.coef, mono: t.mono })));
	}

	sub(o: Poly): Poly {
		return this.add(o.neg());
	}

	scale(c: bigint): Poly {
		if (c === 0n) return Poly.zero();
		return new Poly(this._terms.map((t) => ({ coef: t.coef * c, mono: t.mono })));
	}

	mul(o: Poly): Poly {
		const out: Term[] = [];
		for (const a of this._terms) for (const b of o._terms) out.push({ coef: a.coef * b.coef, mono: monoMul(a.mono, b.mono) });
		return Poly.fromTerms(out);
	}

	pow(n: number): Poly {
		if (!Number.isInteger(n) || n < 0) throw new RangeError('exponent must be a non-negative integer');
		let result = Poly.one();
		let base: Poly = this;
		let k = n;
		while (k > 0) {
			if (k & 1) result = result.mul(base);
			k >>= 1;
			if (k > 0) base = base.mul(base);
		}
		return result;
	}

	equals(o: Poly): boolean {
		if (this._terms.length !== o._terms.length) return false;
		for (let i = 0; i < this._terms.length; i++) {
			const a = this._terms[i]!;
			const b = o._terms[i]!;
			if (a.coef !== b.coef || monoKey(a.mono) !== monoKey(b.mono)) return false;
		}
		return true;
	}

	/** 계수들의 최대공약수 (양수). 0 다항식은 0 */
	content(): bigint {
		let g = 0n;
		for (const t of this._terms) g = gcd(g, t.coef);
		return g;
	}

	/** content 로 나눈 다항식 (부호는 그대로) */
	primitive(): Poly {
		const c = this.content();
		if (c <= 1n) return this;
		return new Poly(this._terms.map((t) => ({ coef: t.coef / c, mono: t.mono })));
	}

	/** 맨 앞 항 계수가 양수가 되도록 부호를 정리한다. this = sign × poly */
	normalizeSign(): { sign: 1n | -1n; poly: Poly } {
		const lead = this._terms[0];
		if (lead && lead.coef < 0n) return { sign: -1n, poly: this.neg() };
		return { sign: 1n, poly: this };
	}

	/**
	 * 나누어떨어지는 나눗셈. this ÷ d 가 정수 계수 다항식으로 나누어떨어지면 몫, 아니면 null.
	 * (정렬 순서가 단항식 순서이므로 맨 앞 항끼리 나누는 방식으로 충분하다)
	 */
	divExact(d: Poly): Poly | null {
		const dl = d._terms[0];
		if (!dl) throw new RangeError('division by zero polynomial');
		const q: Term[] = [];
		let r: Poly = this;
		let guard = 0;
		while (!r.isZero()) {
			if (++guard > 100000) return null;
			const rl = r._terms[0]!;
			if (rl.coef % dl.coef !== 0n) return null;
			const m = monoDiv(rl.mono, dl.mono);
			if (!m) return null;
			const t: Term = { coef: rl.coef / dl.coef, mono: m };
			q.push(t);
			r = r.sub(d.mul(new Poly([t])));
		}
		return Poly.fromTerms(q);
	}

	/** 같은 다항식이면 같은 문자열. 지문·비교용 */
	key(): string {
		if (this._terms.length === 0) return '0';
		return this._terms.map((t) => `${t.coef}:${monoKey(t.mono)}`).join('|');
	}
}
