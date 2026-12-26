// Edge Lab offline cache. The app opens from the copy saved on this phone, so it starts at once with or without a signal.
// An update downloads in the background; the page reloads itself if it just opened, or shows it at the next open (see the end of index.html).
var V = 94, CACHE = 'edgelab-' + V;
var ASSETS = ["./", "index.html", "future.css", "fonts/jost-latin-400-normal.woff2", "fonts/jost-latin-500-normal.woff2", "fonts/jost-latin-600-normal.woff2", "fonts/jost-latin-700-normal.woff2", "manifest.json", "icon-180.png", "icon-512.png", "worker.js", "chess.js", "core.js", "respell.js", "glossmore.js", "glossary.js", "content.js", "distract.js", "engine.js", "puzzles.js", "chessrep.js", "chess-app.js", "xq-engine.js", "xqbook.js", "xqmore.js", "xq.js", "poker.js", "mktdata.js", "tapedata.js", "momentum.js", "sages.js", "wisdom.js", "think.js", "math.js", "streetdata.js", "street.js", "edge.js", "macro.js", "tape.js", "tonebot.js", "mktideas.js", "mktlearn.js", "mktcards.js", "markets.js", "roadmap.js", "pace.js", "popmix.js", "house.js", "gamelearn.js", "blackjack.js", "catan.js", "catan-app.js", "cardsim.js", "tricks.js", "daihin.js", "tienlen.js", "cards-app.js", "gametable.js", "guide.js", "liar.js", "liar-app.js", "go.js", "go-app.js", "gin.js", "gin-app.js", "bridge.js", "bridge-app.js", "bgammon.js", "bgnet.js", "bgammon-app.js", "sudoku.js", "sudokubank.js", "sudoku-app.js", "solit.js", "solit-app.js", "spelling.js", "learn.js", "chesspos.js", "learn-chess.js", "learn-xq.js", "learn-poker.js", "learn-more.js"];
// the weekly market data changes without a new app version: use the saved copy now, fetch the newer one for the next open
var DATA = /\/(mktdata|tapedata)[.]js$/;
self.addEventListener('install', function (e) {
  // files already saved by an interrupted try are kept, so closing the app early doesn't start the download over
  // all or nothing: if one file fails, the old version stays in place. ?v= and 'reload' skip every short-term cache, so an update never mixes in old files
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(ASSETS.map(function (u) { return c.match(u).then(function (have) { return have || fetch(new Request(u + '?v=' + V, { cache: 'reload' })).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return c.put(u, r); }); }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) { e.respondWith(fetch(e.request).catch(function () { return new Response('', { status: 204 }); })); return; }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit && DATA.test(u.pathname)) e.waitUntil(fetch(new Request(u.pathname, { cache: 'no-store' })).then(function (r) { if (r.ok) return c.put(u.pathname, r); }).catch(function () {}));
      return hit || fetch(e.request);
    });
  }));
});
