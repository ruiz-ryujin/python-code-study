#!/usr/bin/env python3
"""data/problems.json（正本）から、アプリの遅延ロード用ファイルを生成する。

生成物（手編集禁止。再生成はこのスクリプトを再実行するだけ）:
  - data/index.json        : categories と単元メタ（id/category/title/subtitle/問題ID一覧）
  - data/units/<unitId>.json : 単元まるごと（lesson + problems）

アプリは index.json だけを先に読み、単元画面・問題画面で必要な単元ファイルだけを
追加で読み込む（従来は problems.json 1.7MB を一括ロードしていた）。
verify.py は従来通り problems.json を正本として検証する。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "problems.json"
OUT_DIR = ROOT / "data" / "units"
INDEX = ROOT / "data" / "index.json"


def main() -> int:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    units_meta = []
    total = 0
    for u in data["units"]:
        payload = json.dumps(u, ensure_ascii=False, separators=(",", ":"))
        (OUT_DIR / f"{u['id']}.json").write_text(payload, encoding="utf-8")
        units_meta.append({
            "id": u["id"],
            "category": u["category"],
            "title": u["title"],
            "subtitle": u["subtitle"],
            "problemIds": [p["id"] for p in u["problems"]],
        })
        total += len(u["problems"])
    index = {"version": data.get("version"), "categories": data["categories"], "units": units_meta}
    INDEX.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"units={len(units_meta)} problems={total} index_bytes={INDEX.stat().st_size}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
