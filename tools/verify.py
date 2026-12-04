#!/usr/bin/env python3
"""data/problems.json の全問題について、模範解答を全テストケースで実行し、
期待出力と一致するか検証する。結果を tools/VERIFY_RESULTS.md に記録する。"""
import json
import subprocess
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "problems.json"
OUT = ROOT / "tools" / "VERIFY_RESULTS.md"


def normalize(s: str) -> str:
    lines = [ln.rstrip() for ln in s.replace("\r\n", "\n").split("\n")]
    return "\n".join(lines).rstrip("\n")


def main() -> int:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    rows = []
    total_cases = 0
    failed = 0
    for unit in data["units"]:
        for p in unit["problems"]:
            case_results = []
            for i, t in enumerate(p["tests"], 1):
                total_cases += 1
                try:
                    r = subprocess.run(
                        [sys.executable, "-c", p["solution"]],
                        input=t["input"], capture_output=True, text=True, timeout=10,
                    )
                    ok = r.returncode == 0 and normalize(r.stdout) == normalize(t["output"])
                    detail = "" if ok else f"rc={r.returncode} out={r.stdout!r} err={r.stderr.strip()[-200:]!r}"
                except subprocess.TimeoutExpired:
                    ok, detail = False, "timeout"
                case_results.append((i, ok, detail))
                if not ok:
                    failed += 1
            rows.append((unit["id"], p, case_results))

    jst = timezone(timedelta(hours=9))
    lines = [
        "# 模範解答の検証結果",
        "",
        f"実行日時: {datetime.now(jst).strftime('%Y-%m-%d %H:%M JST')} / 検証方法: `python3 tools/verify.py`（模範解答を各テストケースの入力で実行し、末尾空白を正規化して完全一致を判定）",
        "",
        f"**合計: {sum(len(p['tests']) for _, p, _ in rows)} ケース中 {total_cases - failed} ケース合格 / {failed} ケース失敗**",
        "",
        "| 単元 | 問題 | ケース | 結果 |",
        "|---|---|---|---|",
    ]
    for uid, p, case_results in rows:
        for i, ok, detail in case_results:
            lines.append(f"| {uid} | {p['id']} {p['title']} | {i} | {'✅ pass' if ok else '❌ FAIL ' + detail} |")
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"problems={len(rows)} cases={total_cases} failed={failed}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
