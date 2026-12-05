/* CodeMirror 6 バンドルの入口（tools/build_cm.mjs で js/vendor/cm.js に束ねる）。
   アプリ側は window.createPythonEditor(parent, value, onChange) だけを使う。
   色は DESIGN.md のターミナル・パレット（モック v5 で固定したシンタックス色）。 */
import { EditorView, basicSetup } from "codemirror";
import { EditorState } from "@codemirror/state";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.moduleKeyword], color: "#7FB3E0" },
  { tag: [t.string, t.special(t.string)], color: "#FFD43B" },
  { tag: [t.number, t.bool, t.null], color: "#F0A35E" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#8FD0A8" },
  { tag: [t.className, t.typeName, t.namespace], color: "#8FD0A8" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#63798C", fontStyle: "italic" },
  { tag: [t.operator, t.punctuation, t.separator], color: "#9FB4C4" },
  { tag: t.invalid, color: "#D64545" },
]);

const theme = EditorView.theme({
  "&": {
    backgroundColor: "#0A1826",
    color: "#E8EEF3",
    fontSize: "16px", /* iOSの自動ズーム防止 */
  },
  ".cm-content": {
    fontFamily: '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace',
    lineHeight: "1.6",
    padding: "12px 12px 12px 4px",
    caretColor: "#FFD43B",
    minHeight: "240px",
  },
  ".cm-gutters": {
    backgroundColor: "rgba(255,255,255,.03)",
    color: "#63798C",
    border: "none",
    borderRight: "1px solid #1D3A4F",
    fontFamily: '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace',
    fontSize: "13px",
  },
  ".cm-activeLineGutter": { backgroundColor: "rgba(255,255,255,.05)", color: "#9FB4C4" },
  ".cm-activeLine": { backgroundColor: "rgba(255,255,255,.035)" },
  "&.cm-focused": { outline: "none" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#FFD43B", borderLeftWidth: "2px" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "#2A4A63" },
  ".cm-matchingBracket": { backgroundColor: "rgba(255,212,59,.28)", outline: "none" },
  ".cm-panels": { backgroundColor: "#0C1E2E", color: "#E8EEF3" },
}, { dark: true });

window.createPythonEditor = function (parent, value, onChange) {
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        python(),
        theme,
        syntaxHighlighting(highlight),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && onChange) onChange(u.state.doc.toString());
        }),
      ],
    }),
  });
  return view;
};
window.cmInsertText = function (view, text) {
  const { from, to } = view.state.selection.main;
  view.dispatch({
    changes: { from, to, insert: text },
    selection: { anchor: from + text.length },
  });
  view.focus();
};
window.cmSetValue = function (view, value) {
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
};
window.cmGetValue = function (view) { return view.state.doc.toString(); };
