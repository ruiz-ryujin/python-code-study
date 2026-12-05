"use strict";
/* プロン（マスコット）とスポットイラスト、カテゴリ色の定義（第2段階・v6）
   - プロンの顔は REPL の >>>_ そのもの：両目＝黄のシェブロン、口＝青カーソルの点滅
   - 状態は5種：normal / happy / think / celebrate / encourage
   - スポットイラストはカテゴリ単位の5点（線画＋限定色の自作SVG）
   - 判断記録は research/design/mock-v6/README.md と DESIGN.md */
window.CAT_COLORS = {
  "basic":          { main: "#306998", pale: "#EAF1F7", deep: "#26537A", tileBg: "#EAF1F7", tileFg: "#306998", badgeBg: "#306998", badgeFg: "#fff" },
  "practice-intro": { main: "#3E7C4F", pale: "#EAF4ED", deep: "#2F6240", tileBg: "#EAF4ED", tileFg: "#3E7C4F", badgeBg: "#3E7C4F", badgeFg: "#fff" },
  "practice-basic": { main: "#B07D10", pale: "#F8F1DC", deep: "#7A5A08", tileBg: "#F8F1DC", tileFg: "#B07D10", badgeBg: "#B07D10", badgeFg: "#fff" },
  "practice-adv":   { main: "#5B4B9E", pale: "#EFEBF9", deep: "#463A7D", tileBg: "#EFEBF9", tileFg: "#5B4B9E", badgeBg: "#5B4B9E", badgeFg: "#fff" },
  "bonus":          { main: "#0C1E2E", pale: "#E6EDF3", deep: "#0C1E2E", tileBg: "#0C1E2E", tileFg: "#FFD43B", badgeBg: "#0C1E2E", badgeFg: "#FFD43B" },
};

function _sparkle(cx, cy, r, fill) {
  const q = Math.round(r * 0.25 * 10) / 10;
  return `<path class="spark" d="M${cx} ${cy - r} L${cx + q} ${cy - q} L${cx + r} ${cy} L${cx + q} ${cy + q} L${cx} ${cy + r} L${cx - q} ${cy + q} L${cx - r} ${cy} L${cx - q} ${cy - q} Z" fill="${fill}"/>`;
}
const _EYE_CHEVRON_L = `<path d="M38 52 L48 62 L38 72" fill="none" stroke="#FFD43B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const _EYE_CHEVRON_R = `<path d="M72 52 L82 62 L72 72" fill="none" stroke="#FFD43B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const _EYE_HAPPY_L = `<path d="M37 66 Q45 54 53 66" fill="none" stroke="#FFD43B" stroke-width="7" stroke-linecap="round"/>`;
const _EYE_HAPPY_R = `<path d="M67 66 Q75 54 83 66" fill="none" stroke="#FFD43B" stroke-width="7" stroke-linecap="round"/>`;
const _FEET = `<rect x="40" y="103" width="13" height="7" rx="3.5" fill="#306998"/><rect x="67" y="103" width="13" height="7" rx="3.5" fill="#306998"/>`;
const _BODY = `<rect x="16" y="14" width="88" height="90" rx="22" fill="#0C1E2E" stroke="#2A4E6E" stroke-width="3"/>`;
const _DOTS = `<circle cx="33" cy="29" r="3.2" fill="#4B8BBE"/><circle cx="46" cy="29" r="3.2" fill="#FFD43B"/><circle cx="59" cy="29" r="3.2" fill="#2E9E5B"/>`;
const _ARM_DOWN_L = `<path d="M17 74 Q8 82 10 92" fill="none" stroke="#0C1E2E" stroke-width="8" stroke-linecap="round"/>`;
const _ARM_DOWN_R = `<path d="M103 74 Q112 82 110 92" fill="none" stroke="#0C1E2E" stroke-width="8" stroke-linecap="round"/>`;

window.mascotSvg = function (state, size) {
  const s = size || 64;
  let arms = "", eyes = "", mouth = "", extra = "";
  if (state === "happy") {
    arms = `<path d="M17 76 Q6 74 4 64" fill="none" stroke="#0C1E2E" stroke-width="8" stroke-linecap="round"/><path d="M103 76 Q114 74 116 64" fill="none" stroke="#0C1E2E" stroke-width="8" stroke-linecap="round"/>`;
    eyes = _EYE_HAPPY_L + _EYE_HAPPY_R;
    mouth = `<path d="M49 78 Q60 94 71 78 Z" fill="#FFD43B"/>`;
  } else if (state === "think") {
    arms = _ARM_DOWN_L + `<path d="M103 62 Q113 54 111 40" fill="none" stroke="#0C1E2E" stroke-width="8" stroke-linecap="round"/>`;
    eyes = _EYE_CHEVRON_L + `<path d="M70 62 L84 62" stroke="#FFD43B" stroke-width="7" stroke-linecap="round"/>`;
    mouth = `<path d="M53 85 L67 81" stroke="#9FB4C4" stroke-width="5" stroke-linecap="round"/>`;
    extra = `<circle cx="99" cy="21" r="13" fill="#FFD43B" stroke="#0C1E2E" stroke-width="3"/><text x="99" y="28" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="17" font-weight="700" fill="#22303C">?</text>`;
  } else if (state === "celebrate") {
    arms = `<path d="M18 46 Q6 36 2 16" fill="none" stroke="#2A4E6E" stroke-width="8" stroke-linecap="round"/><path d="M102 46 Q114 36 118 16" fill="none" stroke="#2A4E6E" stroke-width="8" stroke-linecap="round"/>`;
    eyes = _EYE_HAPPY_L + _EYE_HAPPY_R;
    mouth = `<path d="M47 77 Q60 97 73 77 Z" fill="#FFD43B"/>`;
    extra = _sparkle(11, 14, 9, "#FFD43B") + _sparkle(109, 14, 9, "#4B8BBE") + _sparkle(109, 58, 6, "#2E9E5B");
  } else if (state === "encourage") {
    arms = _ARM_DOWN_L + `<path d="M103 70 Q114 64 112 50" fill="none" stroke="#0C1E2E" stroke-width="8" stroke-linecap="round"/>`;
    eyes = `<path d="M37 58 Q45 68 53 58" fill="none" stroke="#FFD43B" stroke-width="7" stroke-linecap="round"/><path d="M67 58 Q75 68 83 58" fill="none" stroke="#FFD43B" stroke-width="7" stroke-linecap="round"/>`;
    mouth = `<path d="M52 81 Q60 88 68 81" fill="none" stroke="#4B8BBE" stroke-width="5" stroke-linecap="round"/>`;
  } else { // normal
    arms = _ARM_DOWN_L + _ARM_DOWN_R;
    eyes = _EYE_CHEVRON_L + _EYE_CHEVRON_R;
    mouth = `<rect class="mascot-cursor" x="53" y="82" width="14" height="7" rx="2" fill="#4B8BBE"/>`;
  }
  return `<svg class="mascot mascot-${state}" width="${s}" height="${s}" viewBox="0 0 120 120" aria-hidden="true">${extra}${_FEET}${arms}${_BODY}${_DOTS}${eyes}${mouth}</svg>`;
};

/* ---------- スポットイラスト（カテゴリ単位・線画＋限定色） ---------- */
window.spotSvg = function (catId) {
  const cc = window.CAT_COLORS[catId] || window.CAT_COLORS.basic;
  const m = cc.main, p = cc.pale, d = cc.deep;
  const open = `<svg viewBox="0 0 220 140" aria-hidden="true">`;
  if (catId === "practice-intro") {
    return open +
      `<circle cx="40" cy="28" r="11" fill="none" stroke="#F0C52E" stroke-width="5"/>` +
      `<path d="M22 120 H72 V96 H122 V72 H172" fill="none" stroke="${m}" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="M148 72 C148 60 141 55 142 45" fill="none" stroke="${m}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M142 52 C131 54 124 47 123 38 C133 37 140 42 142 52 Z" fill="${m}"/>` +
      `<path d="M142 47 C151 40 160 42 165 33 C155 32 147 37 142 47 Z" fill="${m}"/>` +
      `<path d="M186 72 V28" stroke="${d}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M186 28 L208 36 L186 44 Z" fill="#FFD43B"/>` +
      `<path d="M14 120 H206" stroke="${d}" stroke-width="4" stroke-linecap="round" opacity=".45"/>` +
      `</svg>`;
  }
  if (catId === "practice-basic") {
    let teeth = "";
    const pts = [[100,70,110,70],[91,91,98,98],[70,100,70,110],[49,91,42,98],[40,70,30,70],[49,49,42,42],[70,40,70,30],[91,49,98,42]];
    for (const [x1,y1,x2,y2] of pts) teeth += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${m}" stroke-width="7" stroke-linecap="round"/>`;
    return open + teeth +
      `<circle cx="70" cy="70" r="29" fill="${p}" stroke="${m}" stroke-width="6"/>` +
      `<circle cx="70" cy="70" r="9" fill="${m}"/>` +
      `<path d="M118 110 C148 110 148 62 182 54" fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>` +
      `<circle cx="118" cy="110" r="6" fill="${m}"/>` +
      `<circle cx="185" cy="52" r="8" fill="#FFD43B" stroke="${d}" stroke-width="4"/>` +
      `</svg>`;
  }
  if (catId === "practice-adv") {
    return open +
      `<path d="M16 120 C66 120 88 86 126 64" fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>` +
      `<g transform="translate(158 50) rotate(38)">` +
      `<path d="M0 -36 C15 -17 17 9 11 28 L-11 28 C-17 9 -15 -17 0 -36 Z" fill="${p}" stroke="${m}" stroke-width="5" stroke-linejoin="round"/>` +
      `<circle cx="0" cy="-7" r="8" fill="#FFD43B" stroke="${m}" stroke-width="4"/>` +
      `<path d="M-11 15 C-21 23 -23 33 -21 38 L-10 31 Z" fill="${m}"/>` +
      `<path d="M11 15 C21 23 23 33 21 38 L10 31 Z" fill="${m}"/>` +
      `<path d="M-6 29 Q0 48 6 29 Z" fill="#F0A35E"/>` +
      `</g>` +
      _sparkle(36, 34, 8, m) + _sparkle(196, 108, 7, "#F0C52E") +
      `</svg>`;
  }
  if (catId === "bonus") {
    return open +
      `<path d="M96 40 V24" stroke="#2A4E6E" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="96" cy="18" r="6" fill="#FFD43B"/>` +
      `<rect x="50" y="60" width="8" height="18" rx="3" fill="#2A4E6E"/><rect x="134" y="60" width="8" height="18" rx="3" fill="#2A4E6E"/>` +
      `<rect x="58" y="40" width="76" height="62" rx="14" fill="#0C1E2E" stroke="#2A4E6E" stroke-width="4"/>` +
      `<path d="M76 62 L84 70 L76 78" fill="none" stroke="#FFD43B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M108 62 L116 70 L108 78" fill="none" stroke="#FFD43B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<rect class="mascot-cursor" x="88" y="86" width="16" height="7" rx="2" fill="#4B8BBE"/>` +
      `<rect x="152" y="90" width="44" height="30" rx="4" fill="none" stroke="#F0C52E" stroke-width="5"/>` +
      `<rect x="146" y="78" width="56" height="12" rx="4" fill="none" stroke="#F0C52E" stroke-width="5"/>` +
      `<path d="M174 78 V120" stroke="#F0C52E" stroke-width="5"/>` +
      `<path d="M174 76 C164 62 148 66 152 76 C155 83 167 81 174 76 C181 81 193 83 196 76 C200 66 184 62 174 76 Z" fill="#FFD43B"/>` +
      `</svg>`;
  }
  // basic：変数は箱
  return open +
    `<path d="M55 62 L110 44 L165 62 L165 116 L55 116 Z" fill="${p}" stroke="${m}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M55 62 L110 84 L165 62" fill="none" stroke="${m}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M110 84 L110 116" stroke="${m}" stroke-width="5"/>` +
    `<rect x="84" y="16" width="52" height="27" rx="6" fill="#FFD43B"/>` +
    `<text x="110" y="36" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="16" font-weight="700" fill="#22303C">x = 5</text>` +
    _sparkle(30, 34, 8, "#2E9E5B") + _sparkle(190, 92, 6, m) +
    `</svg>`;
};

/* ---------- プロンのセリフ ---------- */
window.PURON_PASS = ["やったね、その調子！", "きれいに通った！", "その書き方、いいね。", "ばっちり！次もいけるよ。"];
window.PURON_FAIL = ["惜しい！あと少しだよ。", "エラーは直す場所を教えてくれてるんだ。", "一息ついて、もう一回見てみよう。", "大丈夫、ここが山場だよ。"];
window.puronLine = function (arr, seed) {
  let h = 0;
  const str = String(seed || "");
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return arr[h % arr.length];
};
