"""Compare the selected files in a build with the latest local, version-specific judgments."""
import argparse
import csv
import hashlib
import json
import subprocess
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEDGER = ROOT / "docs/home-photos"


def ratings():
    for filename in ("review-100.csv", "other-versions.csv"):
        with (LEDGER / filename).open(encoding="utf-8-sig", newline="") as fp:
            yield from csv.DictReader(fp)


def classify(row, mobile, votes):
    src = row["src"]
    if not src:
        return "사진 없음", "미검수"
    if src.startswith("https://"):
        source = "외부"
        # A URL can change its bytes. Never grant a PASS from a URL alone.
        matching = [v for v in votes if v["원본 경로"] == src and v["사용자 판정"] == "FAIL"]
    else:
        file = (mobile / src).resolve()
        if mobile not in file.parents or not file.is_file():
            return "파일 누락", "미검수"
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        matching = [v for v in votes if digest in (v["원본 SHA-256"], v.get("적용본 SHA-256"))]
        if src.startswith(("assets/home/", "assets/beef-pot-rice.webp")):
            source = "메인 전용"
        elif src.startswith("assets/tableware/"):
            source = "목록용"
        else:
            source = "기타"
    # A rejected file must not slip through under another ID. A PASS cannot move to a different recipe.
    if any(v["사용자 판정"] == "FAIL" for v in matching):
        return source, "사용자 FAIL"
    own = [v for v in matching if v["레시피 ID"] == row["id"]]
    if any(v.get("AI 판정") in ("FAIL", "보류") for v in own):
        return source, "AI 재검토"
    if any(v["사용자 판정"] == "PASS" for v in own):
        return source, "사용자 PASS"
    if any(v.get("AI 판정") == "PASS" for v in own):
        return source, "AI PASS"
    return source, "미검수"


def audit(folder):
    rows = json.loads(subprocess.check_output(
        ["node", str(ROOT / "scripts/home-photo-sources.cjs")], cwd=folder))
    if not rows or len({r["id"] for r in rows}) != len(rows):
        raise ValueError("추천 후보가 비었거나 레시피 ID가 중복됩니다.")
    votes = list(ratings())
    for row in rows:
        row["source"], row["verdict"] = classify(row, (folder / "mobile").resolve(), votes)
    return rows


def needs_review(row):
    return row["source"] != "메인 전용" or row["verdict"] not in ("사용자 PASS", "AI PASS")


def report(rows):
    def totals(key):
        counts = Counter(r[key] for r in rows)
        return " · ".join(f"{label} {n}" for label, n in counts.items())
    print(f"오늘 한끼 기본 레시피 {len(rows)}개 · {totals('source')}")
    print(totals("verdict"))
    failed = [r for r in rows if r["verdict"] == "사용자 FAIL"]
    if failed:
        print("사용자 FAIL 사진을 선택하는 레시피", ", ".join(r["id"] for r in failed))
    pending = [r for r in rows if needs_review(r)]
    if pending:
        print(f"메인 사진 품질 확인 미완료 · {len(pending)}개 경로 재검토 필요")
    print("사진 출처 대조 결과입니다. 추천 네 장의 실제 화면을 별도로 확인하세요.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--json", action="store_true", help="레시피별 파일과 판정 출력")
    parser.add_argument("--strict", action="store_true", help="재검토가 남으면 종료 코드 1")
    args = parser.parse_args()
    records = audit(ROOT)
    if args.json:
        print(json.dumps(records, ensure_ascii=False, indent=2))
    else:
        report(records)
    if args.strict and any(needs_review(r) for r in records):
        raise SystemExit(1)
