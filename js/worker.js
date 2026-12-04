/* Pyodide 実行用 Web Worker
   - メインスレッドをブロックしない
   - 無限ループ時はメイン側がこの Worker を terminate して作り直す
   - input() は setStdin で「テスト入力を行単位で返す」方式にする（報告書§D） */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");

let pyodideReady = null;
async function init() {
  const pyodide = await loadPyodide();
  return pyodide;
}
pyodideReady = init();

self.onmessage = async (e) => {
  const { id, code, input } = e.data;
  let pyodide;
  try {
    pyodide = await pyodideReady;
  } catch (err) {
    self.postMessage({ id, ok: false, stdout: "", error: "Pyodideの読み込みに失敗しました: " + err });
    return;
  }

  // 入力を行単位で供給する。尽きたら EOF（本物の input() と同じ挙動で EOFError になる）
  const lines = (input || "").split("\n");
  let pos = 0;
  let byteQueue = [];
  pyodide.setStdin({
    stdin: () => {
      if (byteQueue.length === 0) {
        if (pos >= lines.length) return null; // EOF
        const line = lines[pos++] + "\n";
        byteQueue = Array.from(new TextEncoder().encode(line));
      }
      return byteQueue.shift();
    },
  });

  let stdout = "";
  pyodide.setStdout({ batched: (s) => { stdout += s + "\n"; } });
  pyodide.setStderr({ batched: (s) => { stdout += s + "\n"; } });

  try {
    await pyodide.runPythonAsync(code);
    self.postMessage({ id, ok: true, stdout, error: null });
  } catch (err) {
    // Python例外はメッセージ末尾に "Type: message" 形式で入る
    self.postMessage({ id, ok: false, stdout, error: String(err) });
  }
};
