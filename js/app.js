"use strict";
/* Pythonコード勉強アプリ
   - 進捗は localStorage（キー: pcs-progress-v1）
   - コード実行は Pyodide Worker（js/worker.js）、タイムアウトで terminate
   - 復習は間隔反復 1/3/7/21 日（報告書§A） */

const LS_KEY = "pcs-progress-v1";
const INTERVALS = [1, 3, 7, 21];
const RUN_TIMEOUT_MS = 5000;

let DATA = null;
let progress = loadProgress();
let currentUnitId = null;

/* ---------- 進捗 ---------- */
function loadProgress() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { solved: p.solved || {}, reviews: p.reviews || {}, session: p.session || null };
    }
  } catch (e) { /* 壊れていたら初期化 */ }
  return { solved: {}, reviews: {}, session: null };
}
function saveProgress() {
  localStorage.setItem(LS_KEY, JSON.stringify(progress));
}
function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
function dueReviews() {
  const t = todayStr();
  return Object.keys(progress.reviews).filter(pid => progress.reviews[pid].due <= t);
}
function recordResult(pid, passed) {
  if (passed) {
    progress.solved[pid] = todayStr();
    const r = progress.reviews[pid];
    if (r) {
      r.stage += 1;
      if (r.stage >= INTERVALS.length) delete progress.reviews[pid];
      else r.due = todayStr(INTERVALS[r.stage]);
    }
  } else {
    progress.reviews[pid] = { stage: 0, due: todayStr(INTERVALS[0]) };
  }
  saveProgress();
}

/* ---------- データ参照 ---------- */
function allProblems() {
  const out = [];
  for (const u of DATA.units) for (const p of u.problems) out.push({ unit: u, problem: p });
  return out;
}
function findProblem(pid) {
  for (const u of DATA.units) {
    const p = u.problems.find(x => x.id === pid);
    if (p) return { unit: u, problem: p };
  }
  return null;
}
function getUnit(uid) { return DATA.units.find(u => u.id === uid); }

/* ---------- 小物 ---------- */
const root = document.getElementById("view-root");
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
/* 簡易整形: ```コード``` / `コード` / 改行 を HTML にする */
function fmt(text) {
  if (!text) return "";
  const parts = String(text).split(/```/);
  let html = "";
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      html += `<pre class="code">${esc(part.replace(/^\n|\n$/g, ""))}</pre>`;
    } else {
      const inline = esc(part).replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      html += inline.split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
    }
  });
  return html;
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 2600);
}
function useTemplate(id) {
  const tpl = document.getElementById(id);
  root.innerHTML = "";
  root.appendChild(tpl.content.cloneNode(true));
  window.scrollTo(0, 0);
  // 画面遷移は画面全体で1回だけ（MOTION_DESIGN.md 判断1）
  root.classList.remove("view-enter");
  void root.offsetWidth;
  root.classList.add("view-enter");
}

/* ---------- モーション補助（表示専用。進捗データには触らない） ---------- */
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function countUp(el, to, dur = 550) {
  if (!el) return;
  if (reducedMotion() || to <= 0) { el.textContent = String(to); return; }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = String(Math.round(to * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function setBar(fillEl, ratio) {
  if (!fillEl) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    fillEl.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
  }));
}
let celebrateCallback = null;
function celebrateThen(title, detail, onClose) {
  const overlay = document.getElementById("celebrate");
  if (!overlay) { onClose(); return; }
  if (reducedMotion()) { toast(`${title}：${detail}`); onClose(); return; }
  const total = allProblems().length;
  const solved = Object.keys(progress.solved).filter(pid => findProblem(pid)).length;
  document.getElementById("celebrate-title").textContent = title;
  document.getElementById("celebrate-detail").textContent = detail;
  document.getElementById("celebrate-count").textContent = `解いた問題: ${solved} / ${total} 問`;
  const fill = document.getElementById("celebrate-bar-fill");
  fill.style.transform = "scaleX(0)";
  overlay.classList.remove("hidden");
  setBar(fill, total ? solved / total : 0);
  celebrateCallback = onClose;
}
document.getElementById("btn-celebrate-close").onclick = () => {
  document.getElementById("celebrate").classList.add("hidden");
  const cb = celebrateCallback;
  celebrateCallback = null;
  if (cb) cb();
};
const STAGE_LABEL = { 1: "ステップ1：ほぼ完成", 2: "ステップ2：骨組みあり", 3: "ステップ3：ゼロから" };

/* ---------- Pyodide Runner ---------- */
let worker = null, runSeq = 0;
const pending = new Map();
function getWorker() {
  if (!worker) {
    worker = new Worker("js/worker.js");
    worker.onmessage = (e) => {
      const { id } = e.data;
      const p = pending.get(id);
      if (p) { pending.delete(id); clearTimeout(p.timer); p.resolve(e.data); }
    };
    worker.onerror = () => {
      for (const [, p] of pending) { clearTimeout(p.timer); p.resolve({ ok: false, stdout: "", error: "Worker error" }); }
      pending.clear();
      worker = null;
    };
  }
  return worker;
}
function runPython(code, input, timeoutMs = RUN_TIMEOUT_MS) {
  return new Promise((resolve) => {
    const w = getWorker();
    const id = ++runSeq;
    const timer = setTimeout(() => {
      pending.delete(id);
      try { w.terminate(); } catch (e) {}
      if (worker === w) worker = null;
      resolve({ ok: false, stdout: "", error: "__TIMEOUT__" });
    }, timeoutMs);
    pending.set(id, { resolve, timer });
    w.postMessage({ id, code, input });
  });
}
function normalizeOut(s) {
  return String(s ?? "").replace(/\r\n/g, "\n").split("\n").map(l => l.replace(/[ \t]+$/g, "")).join("\n").replace(/\n+$/g, "");
}
function translateError(errStr) {
  if (errStr === "__TIMEOUT__") return { label: "タイムアウト", detail: "5秒以内に終わりませんでした。無限ループになっていないか確認してください。" };
  // Pyodideのエラー文字列は "PythonError: Traceback..." で始まるため、
  // 既知の例外名のうち「最後に現れたもの」を採用する
  const known = /(SyntaxError|IndentationError|NameError|TypeError|ValueError|IndexError|KeyError|EOFError|ZeroDivisionError|ModuleNotFoundError|RuntimeError|RecursionError)\s*:\s*(.*)/g;
  const matches = [...String(errStr).matchAll(known)];
  const m = matches.length ? { 1: matches[matches.length - 1][1], 2: matches[matches.length - 1][2] } : null;
  const labels = {
    SyntaxError: "文法エラー（書き方の間違い）",
    IndentationError: "インデントエラー（字下げの間違い）",
    NameError: "名前エラー（まだ作っていない変数を使っている等）",
    TypeError: "型エラー（文字列と数値の混同など）",
    ValueError: "値エラー（int() に変換できない文字列など）",
    IndexError: "範囲外エラー（リストの範囲を超えた等）",
    KeyError: "キーエラー（辞書に無いキー）",
    EOFError: "入力不足エラー（input() の回数に対して入力が足りない）",
    ZeroDivisionError: "ゼロ除算エラー（0で割っている）",
  };
  if (m) return { label: labels[m[1]] || m[1], detail: m[2] || "" };
  return { label: "エラー", detail: String(errStr).split("\n").slice(-2).join("\n") };
}

/* ---------- 画面: ホーム ---------- */
function showHome() {
  useTemplate("tpl-home");
  // 続きから
  const s = progress.session;
  const resumeCard = document.getElementById("resume-card");
  if (s && s.index < s.queue.length) {
    resumeCard.classList.remove("hidden");
    const label = s.type === "review" ? "復習" : (getUnit(s.unitId)?.title || "");
    document.getElementById("resume-text").textContent =
      `${label} の途中です（${s.index + 1}問目 / 全${s.queue.length}問）`;
    document.getElementById("btn-resume").onclick = () => resumeSession();
    document.getElementById("btn-discard-session").onclick = () => {
      progress.session = null; saveProgress(); showHome();
    };
  }
  // 復習
  const due = dueReviews().filter(pid => findProblem(pid));
  const reviewCard = document.getElementById("review-card");
  if (due.length > 0) {
    reviewCard.classList.remove("hidden");
    document.getElementById("review-text").textContent =
      `間違えた問題の復習が ${due.length} 問たまっています（単元を混ぜて出します）。`;
    document.getElementById("btn-review").onclick = () => startReviewSession();
  }
  // 進捗（大数字は等幅の計器表示。数字はカウントアップする）
  const total = allProblems().length;
  const solvedCount = Object.keys(progress.solved).filter(pid => findProblem(pid)).length;
  const summary = document.getElementById("progress-summary");
  summary.innerHTML =
    `<span class="progress-label">解いた問題</span>` +
    `<span class="progress-num" id="progress-num">0</span>` +
    `<span class="progress-total">/ ${total} 問</span>`;
  countUp(document.getElementById("progress-num"), solvedCount);
  setBar(document.getElementById("progress-bar"), total ? solvedCount / total : 0);
  const note = document.getElementById("progress-note");
  if (solvedCount === 0) {
    note.textContent = "まずは下の「基礎学習」の単元1から。解いた問題はここに記録されます。";
    note.classList.remove("hidden");
  }
  // カテゴリ
  const list = document.getElementById("category-list");
  for (const cat of DATA.categories) {
    const units = DATA.units.filter(u => u.category === cat.id);
    const catProblems = units.flatMap(u => u.problems);
    const catSolved = catProblems.filter(p => progress.solved[p.id]).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "category-card" + (cat.available && units.length ? "" : " soon");
    btn.innerHTML = `<span><span class="cat-name">${esc(cat.name)}</span><br><span class="cat-sub">${esc(cat.desc)}</span></span>` +
      `<span class="count">${cat.available && units.length ? `${catSolved}/${catProblems.length}問` : "準備中"}</span>`;
    if (cat.available && units.length) btn.onclick = () => showCategory(cat.id);
    list.appendChild(btn);
  }
}

/* ---------- 画面: カテゴリ（単元一覧） ---------- */
function showCategory(catId) {
  const cat = DATA.categories.find(c => c.id === catId);
  useTemplate("tpl-category");
  document.getElementById("cat-title").textContent = cat.name;
  document.getElementById("cat-desc").textContent = cat.desc;
  document.querySelector("[data-nav='home']").onclick = showHome;
  const list = document.getElementById("unit-list");
  for (const u of DATA.units.filter(u => u.category === catId)) {
    const solved = u.problems.filter(p => progress.solved[p.id]).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "unit-row";
    btn.innerHTML = `<span><strong>${esc(u.title)}</strong><br><span class="unit-sub">${esc(u.subtitle)}</span></span>` +
      `<span class="count">${solved}/${u.problems.length}問</span>`;
    btn.onclick = () => showUnit(u.id);
    list.appendChild(btn);
  }
}

/* ---------- 画面: 単元（解説＋問題） ---------- */
function showUnit(unitId) {
  const u = getUnit(unitId);
  currentUnitId = unitId;
  useTemplate("tpl-unit");
  document.getElementById("btn-back-cat").onclick = () => showCategory(u.category);
  document.getElementById("unit-title").textContent = u.title;
  document.getElementById("unit-subtitle").textContent = u.subtitle;
  const body = document.getElementById("lesson-body");
  let html = fmt(u.lesson.intro);
  for (const sec of u.lesson.sections) {
    html += `<h4>${esc(sec.h)}</h4>` + fmt(sec.body);
    if (sec.code) html += `<pre class="code">${esc(sec.code)}</pre>`;
    if (sec.fail) html += `<div class="fail-box"><strong>⚠ よくある失敗</strong><br>${fmt(sec.fail)}</div>`;
    if (sec.ok) html += `<div class="ok-box">${fmt(sec.ok)}</div>`;
  }
  if (u.lesson.worked) {
    html += `<h4>🎯 完成例（worked example）：${esc(u.lesson.worked.title)}</h4>`;
    html += `<pre class="code">${esc(u.lesson.worked.code)}</pre>`;
    html += fmt(u.lesson.worked.explain);
  }
  body.innerHTML = html;

  document.querySelectorAll(".count-btn").forEach(btn => {
    btn.onclick = () => startUnitSession(unitId, parseInt(btn.dataset.count, 10));
  });

  const list = document.getElementById("problem-list");
  for (const p of u.problems) {
    const done = !!progress.solved[p.id];
    const inReview = !!progress.reviews[p.id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "problem-row";
    btn.innerHTML = `<span>${done ? "✅ " : ""}${esc(p.title)}<br><span class="unit-sub">${STAGE_LABEL[p.stage]}${inReview ? " ・復習待ち" : ""}</span></span>` +
      `<span class="count">${done ? "済" : ""}</span>`;
    btn.onclick = () => startSession({ type: "single", unitId, queue: [p.id], index: 0, codes: {} });
    list.appendChild(btn);
  }
}

/* ---------- セッション ---------- */
function startSession(session) {
  progress.session = session;
  saveProgress();
  showProblem();
}
function startUnitSession(unitId, count) {
  const u = getUnit(unitId);
  const ids = u.problems.map(p => p.id).slice(0, count);
  if (!ids.length) return;
  startSession({ type: "unit", unitId, queue: ids, index: 0, codes: {} });
}
function startReviewSession() {
  const due = dueReviews().filter(pid => findProblem(pid));
  if (!due.length) return;
  // interleaving: 単元を混ぜるためシャッフル
  for (let i = due.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [due[i], due[j]] = [due[j], due[i]];
  }
  startSession({ type: "review", unitId: null, queue: due, index: 0, codes: {} });
}
function resumeSession() { showProblem(); }

/* ---------- 画面: 問題 ---------- */
function showProblem() {
  const s = progress.session;
  if (!s || s.index >= s.queue.length) { progress.session = null; saveProgress(); showHome(); return; }
  const pid = s.queue[s.index];
  const { unit, problem } = findProblem(pid);
  useTemplate("tpl-problem");

  document.getElementById("btn-quit").onclick = () => {
    saveCurrentCode();
    if (s.type === "unit" || s.type === "single") showUnit(unit.id); else showHome();
  };
  document.getElementById("problem-progress").textContent = `${s.index + 1} / ${s.queue.length} 問目`;
  document.getElementById("problem-title").textContent = problem.title;
  document.getElementById("problem-stage").textContent = STAGE_LABEL[problem.stage];
  document.getElementById("problem-unit").textContent = unit.title;
  document.getElementById("problem-prompt").innerHTML = fmt(problem.prompt);

  // 入出力例（公開ケースのみ）
  const pub = problem.tests.filter(t => t.public);
  if (pub.length) {
    let html = `<table class="io-table"><tr><th>入力例</th><th>出力例</th></tr>`;
    for (const t of pub) html += `<tr><td><pre>${esc(t.input === "" ? "（入力なし）" : t.input)}</pre></td><td><pre>${esc(t.output)}</pre></td></tr>`;
    html += `</table>`;
    document.getElementById("problem-io").innerHTML = html;
  }

  const editor = document.getElementById("editor");
  editor.value = (s.codes && s.codes[pid] != null) ? s.codes[pid] : problem.starter;
  setupEditor(editor);

  const firstPub = pub[0];
  document.getElementById("run-input").value = firstPub ? firstPub.input : "";

  let hintLevel = 0;
  document.getElementById("btn-hint").onclick = () => {
    const box = document.getElementById("hint-box");
    if (!problem.hints || !problem.hints.length) { toast("この問題にヒントはありません"); return; }
    hintLevel = Math.min(hintLevel + 1, problem.hints.length);
    box.classList.remove("hidden");
    box.innerHTML = problem.hints.slice(0, hintLevel).map((h, i) => `<p>💡 ヒント${i + 1}：${esc(h)}</p>`).join("") +
      (hintLevel < problem.hints.length ? `<p class="muted">もう一度押すと次のヒントが出ます。</p>` : "");
  };
  document.getElementById("btn-solution").onclick = () => {
    const box = document.getElementById("hint-box");
    box.classList.remove("hidden");
    box.innerHTML = `<p><strong>模範解答</strong>（まず自分で試してから見てください）</p><pre class="code">${esc(problem.solution)}</pre>`;
  };
  document.getElementById("btn-reset-code").onclick = () => { editor.value = problem.starter; };

  document.getElementById("btn-run").onclick = async () => {
    saveCurrentCode();
    const status = document.getElementById("run-status");
    const out = document.getElementById("run-output");
    status.textContent = "実行中…（初回はPythonの読み込みで少し時間がかかります）";
    status.classList.add("loading");
    out.classList.add("hidden");
    const res = await runPython(editor.value, document.getElementById("run-input").value);
    status.classList.remove("loading");
    if (res.ok) {
      status.textContent = "実行できました：";
      out.textContent = res.stdout === "" ? "（出力なし）" : res.stdout;
    } else {
      const t = translateError(res.error);
      status.textContent = "";
      out.textContent = (res.stdout || "") + `\n❌ ${t.label}${t.detail ? "：" + t.detail : ""}`;
    }
    out.classList.remove("hidden");
  };

  document.getElementById("btn-judge").onclick = async () => {
    saveCurrentCode();
    const btn = document.getElementById("btn-judge");
    const status = document.getElementById("run-status");
    btn.disabled = true;
    btn.textContent = "判定中…";
    status.textContent = "判定中…";
    status.classList.add("loading");
    const result = await judge(editor.value, problem);
    btn.disabled = false;
    btn.textContent = "✅ 判定する";
    status.textContent = "";
    status.classList.remove("loading");
    renderJudge(result, problem);
  };

  document.getElementById("btn-next").onclick = () => {
    s.index += 1;
    saveProgress();
    if (s.index >= s.queue.length) {
      const wasReview = s.type === "review";
      const unitId = s.unitId;
      progress.session = null; saveProgress();
      const goNext = () => { if (!wasReview && unitId) showUnit(unitId); else showHome(); };
      if (unitCompletePending) {
        const u = getUnit(unitCompletePending);
        unitCompletePending = null;
        celebrateThen("単元コンプリート", `${u.title} の全${u.problems.length}問を解きました。`, goNext);
      } else {
        celebrateThen(
          wasReview ? "復習コンプリート" : "セットコンプリート",
          wasReview ? "今日の復習をすべて終えました。" : "このセットの問題をすべて終えました。",
          goNext
        );
      }
    } else if (unitCompletePending) {
      const u = getUnit(unitCompletePending);
      unitCompletePending = null;
      celebrateThen("単元コンプリート", `${u.title} の全${u.problems.length}問を解きました。`, () => showProblem());
    } else {
      showProblem();
    }
  };
}
function saveCurrentCode() {
  const s = progress.session;
  const ed = document.getElementById("editor");
  if (s && ed) {
    s.codes = s.codes || {};
    s.codes[s.queue[s.index]] = ed.value;
    saveProgress();
  }
}
async function judge(code, problem) {
  const cases = [];
  let allPass = true;
  for (let i = 0; i < problem.tests.length; i++) {
    const t = problem.tests[i];
    const res = await runPython(code, t.input);
    const actual = res.ok ? normalizeOut(res.stdout) : null;
    const pass = res.ok && actual === normalizeOut(t.output);
    cases.push({ idx: i, test: t, pass, actual, error: res.ok ? null : res.error });
    if (!pass) { allPass = false; break; } // 初学者向け：最初の失敗で止めて見せる
  }
  recordResult(problem.id, allPass);
  return { cases, allPass, total: problem.tests.length };
}
let unitCompletePending = null;
function renderJudge(result, problem) {
  const box = document.getElementById("judge-result");
  let html = `<p class="judge-summary">${result.allPass ? '<span class="judge-mark">🎉</span> 全ケース合格！' : "❌ まだ通りません"}</p>`;
  result.cases.forEach((c) => {
    const label = c.test.public ? `ケース${c.idx + 1}` : `ケース${c.idx + 1}（非公開）`;
    if (c.pass) {
      html += `<div class="case-row pass" style="--i:${c.idx}">✅ ${label}：合格</div>`;
    } else if (c.error) {
      const t = translateError(c.error);
      html += `<div class="case-row fail" style="--i:${c.idx}">❌ ${label}：${esc(t.label)}<pre>${esc(t.detail || "")}</pre>` +
        (c.actual ? `<div>ここまでの出力：<pre>${esc(c.actual)}</pre></div>` : "") + `</div>`;
    } else {
      html += `<div class="case-row fail" style="--i:${c.idx}">❌ ${label}：出力が違います` +
        `<div>期待する出力：<pre>${esc(c.test.output)}</pre></div>` +
        `<div>あなたの出力：<pre>${esc(c.actual ?? "")}</pre></div></div>`;
    }
  });
  if (!result.allPass && result.cases.length < result.total) {
    html += `<p class="muted">残り ${result.total - result.cases.length} ケースは、ここが直ってから判定します。</p>`;
  }
  box.innerHTML = html;
  if (result.allPass) {
    // 単元の全問が済んだら、次の画面遷移時にセレブレーションを出す
    const found = findProblem(problem.id);
    if (found && found.unit.problems.every(p => progress.solved[p.id])) {
      unitCompletePending = found.unit.id;
    }
    const card = document.getElementById("explain-card");
    card.classList.remove("hidden");
    document.getElementById("explain-body").innerHTML = fmt(problem.explanation) +
      `<p><strong>模範解答</strong></p><pre class="code">${esc(problem.solution)}</pre>`;
    card.scrollIntoView({ behavior: "smooth" });
  }
}

/* ---------- エディタ（スマホ対応） ---------- */
function setupEditor(editor) {
  // Tabキー / Enter の自動インデント
  editor.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      insertAtCursor(editor, "    ");
    } else if (e.key === "Enter") {
      e.preventDefault();
      const { selectionStart: pos, value } = editor;
      const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
      const line = value.slice(lineStart, pos);
      const indent = (line.match(/^[ ]*/) || [""])[0];
      const extra = /:\s*$/.test(line) ? "    " : "";
      insertAtCursor(editor, "\n" + indent + extra);
    }
  });
  editor.addEventListener("input", saveCurrentCode);

  const symbols = [
    ["Tab", "    "], ["(", "("], [")", ")"], ["[", "["], ["]", "]"],
    ['"', '"'], ["'", "'"], [":", ":"], ["=", "="], ["+", "+"],
    ["-", "-"], ["*", "*"], ["/", "/"], ["%", "%"], ["_", "_"],
    [".", "."], [",", ","], ["<", "<"], [">", ">"], ["#", "#"],
    ["改行", "\n"],
  ];
  const bar = document.getElementById("symbol-bar");
  for (const [label, text] of symbols) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = () => { insertAtCursor(editor, text); editor.focus(); };
    bar.appendChild(b);
  }
}
function insertAtCursor(editor, text) {
  const start = editor.selectionStart, end = editor.selectionEnd;
  editor.value = editor.value.slice(0, start) + text + editor.value.slice(end);
  editor.selectionStart = editor.selectionEnd = start + text.length;
  saveCurrentCode();
}

/* ---------- 画面: 設定 ---------- */
function showSettings() {
  useTemplate("tpl-settings");
  document.querySelector("[data-nav='home']").onclick = showHome;
  document.getElementById("btn-export").onclick = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `python-code-study-progress-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("進捗を書き出しました");
  };
  document.getElementById("import-file").addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const p = JSON.parse(reader.result);
        if (typeof p !== "object" || p === null) throw new Error("bad");
        progress = { solved: p.solved || {}, reviews: p.reviews || {}, session: p.session || null };
        saveProgress();
        toast("進捗を読み込みました");
        showHome();
      } catch (err) { toast("読み込みに失敗しました（JSON形式を確認してください）"); }
    };
    reader.readAsText(f);
  });
  document.getElementById("btn-reset-all").onclick = () => {
    if (confirm("進捗を全部消します。よろしいですか？")) {
      progress = { solved: {}, reviews: {}, session: null };
      saveProgress();
      toast("リセットしました");
      showHome();
    }
  };
}

/* ---------- 起動 ---------- */
document.getElementById("btn-home").onclick = () => { saveCurrentCode(); showHome(); };
document.getElementById("btn-settings").onclick = () => { saveCurrentCode(); showSettings(); };

fetch("data/problems.json")
  .then(r => { if (!r.ok) throw new Error("load failed"); return r.json(); })
  .then(data => { DATA = data; showHome(); })
  .catch(() => {
    root.innerHTML = `<section class="card"><h2>読み込みエラー</h2><p>問題データの読み込みに失敗しました。通信環境を確認して、もう一度開いてください。</p></section>`;
  });
