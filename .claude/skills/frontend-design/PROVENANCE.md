# 出典・設置メモ（このプロジェクト側で追加したファイル。スキル本体ではない）

- このフォルダの `SKILL.md` と `LICENSE.txt` は、Anthropic 公式リポジトリ **anthropics/skills** の `skills/frontend-design/` の公式配布物のコピーである（改変なし）。
  - SKILL.md: https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md
  - リポジトリ: https://github.com/anthropics/skills
  - ライセンス: Apache License 2.0（フォルダ内の LICENSE.txt）
- 取得日: 2026-12-04
- 設置場所の理由: Claude Code のプロジェクトスキル置き場（`.claude/skills/<name>/SKILL.md`）に置くと、このリポジトリでのセッションで自動的に読み込まれる（公式ドキュメント: https://code.claude.com/docs/en/skills）。
- 公式プラグイン経由の導入方法もある: Claude Code で `/plugin marketplace add anthropics/skills` の後、対象プラグインをインストールする（スキル単体の配布は上記リポジトリ経由）。
- 第三者（非公式）ソースからは取得していない。
