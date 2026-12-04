# Pythonコード勉強アプリ

スマホでもPCでも開ける、Python学習用のWebアプリです。コードは自分の端末のブラウザ内（Pyodide）で実行され、サーバには送られません。

- 基礎学習：CS50PとAtCoder教材（APG4bPython）の内容をもとに作ったオリジナル解説＋問題
- 実践：AtCoderのランク帯（入門=灰／基礎=茶〜緑／応用=水〜青）で分けた問題（順次追加）
- 全400問（基礎100＋実践 各100）をバッチ制作で追加中

進捗は端末内（localStorage）に保存され、設定画面からJSONで書き出し／読み込みができます。

## 開発メモ
- 問題データ: `data/problems.json`
- 模範解答の検証: `python3 tools/verify.py`（結果は `tools/VERIFY_RESULTS.md`）
- 残りバッチ計画: `CONTENT_PLAN.md`
