"""예전 문제 데이터(mid-school-refactoring.txt)를 sympy로 검사한다.

실행 (레포 루트에서):
    uv run --with sympy python reference/legacy-poly/check_legacy.py reference/legacy-poly/mid-school-refactoring.txt

판정:
    WRONG     답을 전개해도 문제와 같지 않음
    PARTIAL   같긴 하지만 더 인수분해할 수 있음 (다항식 인수가 덜 쪼개짐)
    CONSTANT  같긴 하지만 어떤 인수 안에 상수 공통인수가 남아 있음 (예: (2x+2)^2)
    NOTPROD   답이 곱의 꼴이 아님 (합이나 차로 끝남)
    MESSY     곱의 꼴이긴 한데 인수 안이 정리되지 않음 (예: (6(a-b)-5))
    DUP       앞에 나온 문제와 글자까지 같은 식
    SAMEPOLY  앞에 나온 문제와 모양은 다르지만 전개하면 같은 식 (치환 문제 등. 문제 자체는 유효)
"""
import re
import sys

from sympy import Add, Mul, Pow, Poly, expand, factor, factor_list, parse_expr


def pre(e: str) -> str:
    e = e.replace("^", "**")
    e = re.sub(r"(\d)([a-zA-Z(])", r"\1*\2", e)
    e = re.sub(r"([a-zA-Z)])(?=[a-zA-Z(])", r"\1*", e)
    e = re.sub(r"(\))\s*(\d)", r"\1*\2", e)
    return e


def parse(e: str):
    return parse_expr(pre(e), evaluate=False)


def answer_factors(x):
    """답을 쓴 모양 그대로 (인수, 지수) 목록으로 펼친다. 곱이 아니면 None."""
    if isinstance(x, Mul):
        out = []
        for a in x.args:
            sub = answer_factors(a)
            if sub is None:
                return None
            out += sub
        return out
    if isinstance(x, Pow) and x.exp.is_Integer and x.exp > 0:
        sub = answer_factors(x.base)
        return None if sub is None else [(f, m * int(x.exp)) for f, m in sub]
    if x.is_Number:
        return []
    return [(x, 1)]


def has_nested_product(x) -> bool:
    return isinstance(x, Add) and any(
        isinstance(a, Mul) and any(isinstance(b, Add) for b in a.args) for a in x.args
    )


def irreducible_count(x) -> int:
    _, fl = factor_list(expand(x))
    return sum(m for _, m in fl)


def main(path: str) -> None:
    seen: dict[str, int] = {}
    seen_text: dict[str, int] = {}
    issues = 0
    for n, line in enumerate(open(path, encoding="utf-8"), 1):
        if "#" not in line:
            continue
        left, right = (s.strip() for s in line.split("#", 1))
        if not left:
            continue
        L, R = parse(left), parse(right)
        tags = []
        if expand(L - R) != 0:
            tags.append(f"WRONG -> {factor(L)}")
        else:
            facs = None if isinstance(R, Add) else answer_factors(R)
            if facs is None:
                tags.append(f"NOTPROD -> {factor(L)}")
            else:
                if any(has_nested_product(f) for f, _ in facs):
                    tags.append(f"MESSY -> {factor(L)}")
                if sum(m for _, m in facs) < irreducible_count(L):
                    tags.append(f"PARTIAL -> {factor(L)}")
                for f, _ in facs:
                    p = Poly(expand(f), *sorted(expand(f).free_symbols, key=str))
                    if p.total_degree() > 0 and abs(p.content()) > 1:
                        tags.append(f"CONSTANT ({f} 안에 {abs(p.content())}) -> {factor(L)}")
                        break
        text = pre(left).replace(" ", "")
        key = str(expand(L))
        if text in seen_text:
            tags.append(f"DUP of L{seen_text[text]}")
        elif key in seen:
            tags.append(f"SAMEPOLY as L{seen[key]}")
        seen_text.setdefault(text, n)
        seen.setdefault(key, n)
        if tags:
            issues += 1
            print(f"L{n}: {left}  #  {right}")
            for t in tags:
                print(f"    {t}")
    print(f"\n문제 있는 줄: {issues}")


if __name__ == "__main__":
    main(sys.argv[1])
