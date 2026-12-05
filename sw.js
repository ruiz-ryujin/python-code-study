/* Service Worker（第1段階で追加）
   - アプリ本体（HTML/CSS/JS/index.json/アイコン）は初回にキャッシュし、オフラインでも開ける
   - 単元データ（data/units/*.json）と CodeMirror バンドルは実行時キャッシュ（読んだものだけ貯める）
   - フォントは stale-while-revalidate。Pyodide（cdn.jsdelivr.net の pyodide 配下）は
     ブラウザのHTTPキャッシュに任せて素通しする
   バージョンを上げる時は CACHE の名前を変えること。 */
const CACHE = "pcs-v2-stage2";
const RUNTIME = "pcs-runtime-v1";
const CORE = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "js/icons.js",
  "js/mascot.js",
  "js/worker.js",
  "data/index.json",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    // フォント: キャッシュ優先＋裏で更新
    e.respondWith(
      caches.open(RUNTIME).then(async (c) => {
        const hit = await c.match(e.request);
        const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }
  if (url.origin !== self.location.origin) return; // Pyodide 等は素通し
  // 同一オリジン: キャッシュ優先、無ければ取得して実行時キャッシュへ
  e.respondWith(
    caches.match(e.request).then(async (hit) => {
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) {
        const c = await caches.open(RUNTIME);
        c.put(e.request, r.clone());
      }
      return r;
    })
  );
});
