// ===================== SOLITAIRE (KLONDIKE): RULES AND LOOKING AHEAD (v91) =====================
// Cards are numbered as in cards-app.js. G: T seven columns, D how many of each are face down, S stock, W waste, F height of each suit, n cards drawn at a time, know cards you've seen, idle draws since something moved.
var SO = (function () {
  var CS = typeof module !== 'undefined' ? require('./cardsim.js') : window.CS;
  function rk(c) { return c >> 2 === 12 ? 0 : (c >> 2) + 1; } function su(c) { return c & 3; } function red(c) { return su(c) === 1 || su(c) === 2; } // ace 0, king 12
  function deal(n) { var d = []; for (var i = 0; i < 52; i++) d.push(i); d = CS.shuffle(d); var G = { T: [], D: [], S: [], W: [], F: [0, 0, 0, 0], n: n || 1, know: {}, idle: 0, moves: 0 }; for (i = 0; i < 7; i++) { G.T.push(d.splice(0, i + 1)); G.D.push(i); } G.S = d; return G; }
  function fits(G, c, t) { var k = G.T[t]; if (!k.length) return rk(c) === 12; var b = k[k.length - 1]; return red(b) !== red(c) && rk(b) === rk(c) + 1; }
  function up(G, c) { return G.F[su(c)] === rk(c); }
  // every legal move: { f from column or 'w', i index in the column, t to column or 'F' } or { d: 1 } to draw
  function acts(G) {
    var o = [], c, t, f, i, w = G.W[G.W.length - 1]; if (w !== undefined) { if (up(G, w)) o.push({ f: 'w', t: 'F' }); for (t = 0; t < 7; t++) if (fits(G, w, t)) { o.push({ f: 'w', t: t }); if (!G.T[t].length) break; } }
    for (f = 0; f < 7; f++) { var k = G.T[f]; if (!k.length) continue; if (up(G, k[k.length - 1])) o.push({ f: f, i: k.length - 1, t: 'F' }); for (i = G.D[f]; i < k.length; i++) { var e = false; for (t = 0; t < 7; t++) { if (t === f || !fits(G, k[i], t)) continue; if (!G.T[t].length) { if (i === 0 || e) continue; e = true; } o.push({ f: f, i: i, t: t }); } } }
    if (G.S.length + G.W.length > (G.S.length ? 0 : 1)) o.push({ d: 1 }); return o;
  }
  function key(a) { return a.d ? 'd' : a.f + ',' + (a.i === undefined ? '' : a.i) + ',' + a.t; }
  function apply(G, a) {
    G.moves++; if (a.d) { G.idle++; if (!G.S.length) { G.S = G.W.slice(); G.W = []; } var q = G.S.splice(0, G.n); q.forEach(function (c) { G.W.push(c); G.know[c] = 1; }); return; }
    var cs = a.f === 'w' ? [G.W.pop()] : G.T[a.f].splice(a.i); if (a.t === 'F') G.F[su(cs[0])]++; else cs.forEach(function (c) { G.T[a.t].push(c); }); G.idle = 0;
    if (a.f !== 'w' && G.T[a.f].length && G.D[a.f] >= G.T[a.f].length) { G.D[a.f] = G.T[a.f].length - 1; }
  }
  function home(G) { return G.F[0] + G.F[1] + G.F[2] + G.F[3]; } function won(G) { return home(G) === 52; } function down(G) { return G.D.reduce(function (a, x) { return a + x; }, 0); }
  function safe(G, c) { var r = rk(c); if (r < 2) return true; var o = red(c) ? [0, 3] : [1, 2]; return G.F[o[0]] >= r - 1 && G.F[o[1]] >= r - 1; } // nothing on the table can still need it
  function flips(G, a) { return typeof a.f === 'number' && a.i === G.D[a.f] && a.i > 0; }
  function kingWaits(G) { var w = G.W[G.W.length - 1]; if (w !== undefined && rk(w) === 12) return true; for (var i = 0; i < 7; i++) if (G.D[i] && rk(G.T[i][G.D[i]]) === 12) return true; return false; }
  function value(G, a) { // what looks natural
    if (a.d) return 10; var c = a.f === 'w' ? G.W[G.W.length - 1] : G.T[a.f][a.i]; if (a.t === 'F') return safe(G, c) ? 100 : flips(G, a) ? 70 + G.D[a.f] : 26; if (flips(G, a)) return 60 + G.D[a.f]; if (a.f === 'w') return rk(c) === 12 ? 45 : 32; if (a.i === 0) return kingWaits(G) ? 40 : 2;
    var under = G.T[a.f][a.i - 1]; return up(G, under) ? 28 : 1; // splitting a run only pays when it frees a card to go up
  }
  function natural(G, wild) { var o = acts(G), b = null, bv = 5, i; for (i = 0; i < o.length; i++) { var v = value(G, o[i]) + Math.random() * (wild || 1); if (v > bv) { bv = v; b = o[i]; } } return b; }
  function limit(G) { return Math.ceil((G.S.length + G.W.length) / G.n) + 2; }
  function run(G, wild) { var n = 0, a; while (!won(G) && n++ < 400 && G.idle <= limit(G)) { a = natural(G, wild); if (!a) break; apply(G, a); } return won(G); }
  function copy(G) { return { T: G.T.map(function (x) { return x.slice(); }), D: G.D.slice(), S: G.S.slice(), W: G.W.slice(), F: G.F.slice(), n: G.n, know: Object.assign({}, G.know), idle: 0, moves: 0 }; }
  function hidden(G) { var o = []; G.T.forEach(function (k, i) { for (var j = 0; j < G.D[i]; j++) o.push(k[j]); }); G.S.forEach(function (c) { if (!G.know[c]) o.push(c); }); return o; }
  function hide(G) { var X = copy(G), h = CS.shuffle(hidden(G)), n = 0; X.T.forEach(function (k, i) { for (var j = 0; j < X.D[i]; j++) k[j] = h[n++]; }); X.S = X.S.map(function (c) { return G.know[c] ? c : h[n++]; }); return X; }
  var E = { hide: hide, copy: copy, apply: apply, run: function (G) { run(G, 8); }, util: function (G) { return won(G) ? 1 : home(G) / 52 * .35; } };
  // the coach's choice: what looks natural, unless something else clearly wins more. Every move is played out on the same hidden cards
  function think(G, n, ms) {
    var A = acts(G).filter(function (a) { return a.d || value(G, a) > 1.5; }), me = natural(G, .5) || { d: 1 }, forced = A.filter(function (a) { return a.t === 'F' && value(G, a) === 100; })[0]; if (!A.length) return []; if (forced) me = forced;
    var r = CS.price(E, G, 0, A, n, ms), k = key(me), x = r.filter(function (y) { return key(y.a) === k; })[0]; if (x && x !== r[0] && x.gap < Math.max(.02, 2 * x.se)) { r.splice(r.indexOf(x), 1); r.unshift(x); r.forEach(function (y) { y.gap = Math.max(0, x.m - y.m); }); } return r;
  }
  // a deal that can be won, about as hard as the level asks. how often quick play wins it says how hard it is
  function make(lv) {
    var n = lv > 4 ? 3 : 1, want = [0, .55, .4, .28, .16, .3, .2, .1, .02][lv], best = null, bd = 9, t0 = Date.now(); while (Date.now() - t0 < 500) { var G = deal(n), w = 0; for (var i = 0; i < 40; i++) { if (run(copy(G), 30)) w++; if (i === 12 && !w && lv < 8) break; } if (!w) continue; var d = Math.abs(w / 40 - want); if (d < bd) { bd = d; best = G; } if (d < .06) break; } if (best) return best; do { G = deal(1); } while (!run(copy(G), 30)); return G;
  }
  return { rk: rk, su: su, red: red, deal: deal, fits: fits, up: up, acts: acts, key: key, apply: apply, home: home, won: won, down: down, safe: safe, flips: flips, value: value, natural: natural, run: run, copy: copy, hidden: hidden, hide: hide, make: make, think: think, kingWaits: kingWaits, limit: limit, E: E };
})();
if (typeof module !== 'undefined') module.exports = SO;
