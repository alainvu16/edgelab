// ===================== GO ON 9 BY 9: RULES AND BOT (v93) =====================
// Area scoring, 7.5 points for white, no board position may come back, no suicide. Points are 0 to 80, left to right, top to bottom.
// G: b the board as 81 digits (0 empty, 1 black, 2 white), cur, me (which colour you are), hist (a number for every earlier position), cap [by black, by white], n moves, last, pass (in a row), ph 'play' or 'done', lv, end.
// The bot plays thousands of quick random games from here and keeps to the moves that win most (Monte Carlo tree search).
var GO = (function () {
  var KOMI = 7.5, D = [-11, -1, 1, 11], X = [-12, -10, 10, 12], IN = new Int16Array(81), OUT = new Int16Array(121), i; for (i = 0; i < 81; i++) { IN[i] = (Math.floor(i / 9) + 1) * 11 + i % 9 + 1; OUT[IN[i]] = i; }
  var Z = []; (function () { var s = 12345; function r() { s = (s * 1103515245 + 12345) % 2147483648; return s; } for (var k = 0; k < 243; k++) Z.push(Math.floor(r() / 8) ^ (r() << 3 >>> 1)); })();
  function hash(b) { var h = 0; for (var k = 0; k < 81; k++) if (b[k] !== '0') h ^= Z[k * 3 + +b[k]]; return h >>> 0; }

  // ---------- a fast board: chains with pseudo-liberties, so "one liberty left" is a sum and not a search ----------
  function Bd() { this.c = new Uint8Array(121); this.h = new Uint8Array(121); this.nx = new Uint8Array(121); this.lb = new Int32Array(121); this.ls = new Int32Array(121); this.lq = new Int32Array(121); this.sz = new Uint8Array(121); this.em = new Uint8Array(81); this.at = new Uint8Array(121); this.ne = 0; this.ko = 0; this.cap = [0, 0, 0]; this.last = 0; }
  Bd.prototype.copy = function (o) { this.c.set(o.c); this.h.set(o.h); this.nx.set(o.nx); this.lb.set(o.lb); this.ls.set(o.ls); this.lq.set(o.lq); this.sz.set(o.sz); this.em.set(o.em); this.at.set(o.at); this.ne = o.ne; this.ko = o.ko; this.cap[1] = o.cap[1]; this.cap[2] = o.cap[2]; this.last = o.last; return this; };
  Bd.prototype.clear = function () { this.c.fill(3); this.ne = 0; for (var k = 0; k < 81; k++) { var p = IN[k]; this.c[p] = 0; this.at[p] = this.ne; this.em[this.ne++] = p; } this.ko = 0; this.cap = [0, 0, 0]; this.last = 0; return this; };
  Bd.prototype.atari = function (h) { return this.lb[h] * this.lq[h] === this.ls[h] * this.ls[h]; }; // every pseudo-liberty is the same point
  Bd.prototype.lib = function (h) { return this.ls[h] / this.lb[h]; };
  Bd.prototype.ok = function (p, col) { // empty, not the ko point, not suicide
    if (this.c[p] || p === this.ko) return false; for (var k = 0; k < 4; k++) { var q = p + D[k], x = this.c[q]; if (!x) return true; if (x === 3) continue; if ((x === col) !== this.atari(this.h[q])) return true; } return false;
  };
  Bd.prototype.eye = function (p, col) { for (var k = 0, bad = 0, edge = 0; k < 4; k++) { var x = this.c[p + D[k]]; if (x !== col && x !== 3) return false; } for (k = 0; k < 4; k++) { x = this.c[p + X[k]]; if (x === 3) edge = 1; else if (x && x !== col) bad++; } return bad + edge < 2; };
  Bd.prototype.play = function (p, col) {
    var c = this.c, h = this.h, nx = this.nx, lb = this.lb, ls = this.ls, lq = this.lq, sz = this.sz, k, q, x, a, b, dead = 0, dp = 0, foe = 3 - col, alone = true, e = this.at[p], l = this.em[--this.ne]; this.em[e] = l; this.at[l] = e; this.ko = 0; this.last = p;
    c[p] = col; h[p] = p; nx[p] = p; sz[p] = 1; lb[p] = ls[p] = lq[p] = 0; for (k = 0; k < 4; k++) { q = p + D[k]; x = c[q]; if (!x) { lb[p]++; ls[p] += q; lq[p] += q * q; alone = false; } else if (x !== 3) { a = h[q]; lb[a]--; ls[a] -= p; lq[a] -= p * p; if (x === col) alone = false; } }
    for (k = 0; k < 4; k++) { q = p + D[k]; if (c[q] === col && h[q] !== h[p]) { a = h[p]; b = h[q]; if (sz[a] < sz[b]) { x = a; a = b; b = x; } var s = b; do { h[s] = a; s = nx[s]; } while (s !== b); s = nx[a]; nx[a] = nx[b]; nx[b] = s; lb[a] += lb[b]; ls[a] += ls[b]; lq[a] += lq[b]; sz[a] += sz[b]; } }
    for (k = 0; k < 4; k++) { q = p + D[k]; if (c[q] === foe && !lb[h[q]]) { dead += sz[h[q]]; dp = q; this.take(h[q]); } } this.cap[col] += dead; if (dead === 1 && alone) this.ko = dp; return dead;
  };
  Bd.prototype.take = function (a) { var c = this.c, s = a, k, q, n; do { c[s] = 0; this.at[s] = this.ne; this.em[this.ne++] = s; s = this.nx[s]; } while (s !== a); do { n = this.nx[s]; for (k = 0; k < 4; k++) { q = s + D[k]; if (c[q] === 1 || c[q] === 2) { var g = this.h[q]; this.lb[g]++; this.ls[g] += s; this.lq[g] += s * s; } } s = n; } while (s !== a); };
  function load(b) { var o = new Bd().clear(); for (var k = 0; k < 81; k++) if (b[k] !== '0') o.play(IN[k], +b[k]); o.ko = 0; o.last = 0; o.cap = [0, 0, 0]; return o; }
  function str(o) { var s = ''; for (var k = 0; k < 81; k++) s += o.c[IN[k]]; return s; }

  // ---------- one quick game to the end: save or take a chain that was just put in danger, otherwise anything that isn't your own eye ----------
  function urgent(o, col) {
    var l = o.last, k, q, x, a, p; if (!l) return 0; for (k = 0; k < 4; k++) { q = l + D[k]; x = o.c[q]; if ((x === 1 || x === 2) && o.atari(o.h[q])) { p = o.lib(o.h[q]); if (x !== col && o.ok(p, col)) return p; } }
    if (o.c[l] === 3 - col && o.atari(o.h[l])) { p = o.lib(o.h[l]); if (o.ok(p, col)) return p; }
    for (k = 0; k < 4; k++) { q = l + D[k]; if (o.c[q] === col && o.atari(o.h[q])) { a = o.lib(o.h[q]); if (!o.ok(a, col)) continue; var free = 0; for (var j = 0; j < 4; j++) { var y = o.c[a + D[j]]; if (!y) free++; else if (y === col && o.h[a + D[j]] !== o.h[q] && !o.atari(o.h[a + D[j]])) free += 2; } if (free > 1) return a; } } return 0;
  }
  function pickAny(o, col) { var n = o.ne, s = Math.floor(Math.random() * n), k, p; for (k = 0; k < n; k++) { p = o.em[(s + k) % n]; if (o.ok(p, col) && !o.eye(p, col)) return p; } return 0; }
  function finish(o, col, seq) { // seq: remembers who played where first
    var pass = 0, n = 0, p; while (pass < 2 && n++ < 180) { p = Math.random() < .85 ? urgent(o, col) : 0; if (!p) p = pickAny(o, col); if (p) { o.play(p, col); if (seq && !seq[p]) seq[p] = col; pass = 0; } else { pass++; o.ko = 0; o.last = 0; } col = 3 - col; }
  }
  function area(o, own) { // black's points minus white's. own: adds who holds each point
    var t = 0; for (var k = 0; k < 81; k++) { var p = IN[k], x = o.c[p]; if (!x) { var b = 0, w = 0; for (var j = 0; j < 4; j++) { var y = o.c[p + D[j]]; if (y === 1) b = 1; else if (y === 2) w = 1; } x = b && !w ? 1 : w && !b ? 2 : 0; } if (x === 1) { t++; if (own) own[k]++; } else if (x === 2) { t--; if (own) own[k]--; } } return t;
  }

  // ---------- the search ----------
  function node(o, col, bar) { var m = [], k, p; for (k = 0; k < o.ne; k++) { p = o.em[k]; if (o.ok(p, col) && !o.eye(p, col) && !(bar && bar[p])) m.push(p); } var n = m.length, x = { m: m, n: new Int32Array(n), w: new Float32Array(n), s: new Float32Array(n), rn: new Float32Array(n), rw: new Float32Array(n), kid: new Array(n), v: 0 };
    for (k = 0; k < n; k++) { p = m[k]; var r = 6, w = 3, i = OUT[p], e = Math.min(i % 9, 8 - i % 9, Math.floor(i / 9), 8 - Math.floor(i / 9)); if (e === 0 && o.ne > 45) w -= 1.6; else if (e > 1 && o.ne > 60) w += .8; for (var j = 0; j < 4; j++) { var q = p + D[j], c = o.c[q]; if ((c === 1 || c === 2) && o.atari(o.h[q])) { w += c === col ? 1.2 : 2; r += 2; } if (q === o.last) w += .5; } x.rn[k] = r; x.rw[k] = w; } return x; } // a few virtual results to start with: danger first, the edge last
  function search(G, n, ms, only) { // only: look at these points alone. Gives { mv: best first [{ p, n, w chance to win, s points ahead }], own }, for whoever is to move
    var base = load(G.b), me = G.cur, bar = {}, k, t0 = Date.now(), own = new Float32Array(81), o = new Bd(), seq = new Uint8Array(121), done = 0; for (k = 0; k < base.ne; k++) { var z = base.em[k]; if (base.ok(z, me) && !legal(G, { p: OUT[z] })) bar[z] = 1; } if (only) for (k = 0; k < 81; k++) if (only.indexOf(k) < 0) bar[IN[k]] = 1; base.last = G.last >= 0 ? IN[G.last] : 0;
    var root = node(base, me, bar), path = [], pick = []; if (!root.m.length) return { mv: [], own: own, runs: 0 };
    for (; done < n && ((done & 15) || !ms || Date.now() - t0 < ms); done++) {
      o.copy(base); seq.fill(0); var x = root, col = me, d = 0, b, bv, q; path.length = pick.length = 0;
      while (x && d < 60) { if (!x.m.length) break; b = 0; bv = -1; var lg = Math.log(x.v + 1); for (k = 0; k < x.m.length; k++) { var a = x.n[k], be = Math.sqrt(800 / (3 * a + 800)), rv = x.rw[k] / x.rn[k], v = a ? (1 - be) * x.w[k] / a + be * rv + .12 * Math.sqrt(lg / a) : rv + .25; if (v > bv) { bv = v; b = k; } }
        path.push(x); pick.push(b); q = x.m[b]; if (!o.ok(q, col)) break; o.play(q, col); if (!seq[q]) seq[q] = col; col = 3 - col; d++; if (!x.kid[b]) { if (x.n[b] >= 6 || x === root) x.kid[b] = node(o, col); else break; if (!x.n[b]) break; } x = x.kid[b]; }
      finish(o, col, seq); var sc = area(o, own) - KOMI, win = sc > 0 ? 1 : 2, who = me; for (d = 0; d < path.length; d++) { x = path[d]; b = pick[d]; x.v++; x.n[b]++; if (win === who) x.w[b]++; x.s[b] += who === 1 ? sc : -sc; for (k = 0; k < x.m.length; k++) if (seq[x.m[k]] === who) { x.rn[k]++; if (win === who) x.rw[k]++; } who = 3 - who; }
    }
    var mv = root.m.map(function (p, k) { return { p: OUT[p], n: root.n[k], w: root.n[k] ? root.w[k] / root.n[k] : 0, s: root.n[k] ? root.s[k] / root.n[k] : 0 }; }).sort(function (a, b) { return b.n - a.n; }); for (k = 0; k < 81; k++) own[k] = own[k] / Math.max(1, done) * (me === 1 ? 1 : -1); return { mv: mv, own: own, runs: done };
  }

  // ---------- the real game ----------
  function create(lv, me) { return { b: new Array(82).join('0'), cur: 1, me: me || 1, hist: [0], cap: [0, 0], n: 0, last: -1, pass: 0, ph: 'play', lv: lv || 8, end: null }; }
  function after(G, a) { var o = load(G.b), p = IN[a.p]; if (o.c[p]) return null; var ok = o.ok(p, G.cur); if (!ok) return null; var d = o.play(p, G.cur), s = str(o); return { b: s, took: d, h: hash(s) }; }
  function legal(G, a) { if (a.pass || a.quit) return true; var x = after(G, a); return !!x && G.hist.indexOf(x.h) < 0; }
  function apply(G, a) {
    if (a.quit) { G.ph = 'done'; G.end = { win: 3 - G.cur, quit: G.cur, by: 0, own: null }; return 0; } if (a.pass) { G.pass++; G.last = -1; G.n++; G.cur = 3 - G.cur; if (G.pass > 1) count(G); return 0; }
    var x = after(G, a); G.b = x.b; G.hist.push(x.h); G.cap[G.cur - 1] += x.took; G.last = a.p; G.pass = 0; G.n++; G.cur = 3 - G.cur; if (G.n > 220) count(G); return x.took;
  }
  function dead(G) { // stones the quick games almost never save. A chain lives or dies together
    var r = owner(G, 400), o = load(G.b), g = {}, k, out = []; for (k = 0; k < 81; k++) if (G.b[k] !== '0') { var h = o.h[IN[k]]; (g[h] = g[h] || []).push(k); } Object.keys(g).forEach(function (h) { var a = g[h], s = a.reduce(function (t, k) { return t + r[k]; }, 0) / a.length * (G.b[a[0]] === '1' ? 1 : -1); if (s < -.35) out = out.concat(a); }); return out;
  }
  function owner(G, n) { var base = load(G.b), o = new Bd(), own = new Float32Array(81), k; for (k = 0; k < n; k++) { o.copy(base); finish(o, k & 1 ? 1 : 2, null); area(o, own); } for (k = 0; k < 81; k++) own[k] /= n; return own; } // 1 black's, -1 white's
  function score(G) { // with the dead stones gone, who holds each point: empty land counts when only one colour touches it
    var gone = dead(G), b = G.b.split('').map(Number), own = new Array(81).fill(0), seen = {}, k; gone.forEach(function (k) { b[k] = 0; }); for (k = 0; k < 81; k++) { if (b[k]) { own[k] = b[k]; continue; } if (seen[k]) continue; var st = [k], reg = [], t = 0; seen[k] = 1; while (st.length) { var q = st.pop(); reg.push(q); near(q).forEach(function (r) { if (b[r]) t |= b[r]; else if (!seen[r]) { seen[r] = 1; st.push(r); } }); } reg.forEach(function (r) { own[r] = t === 3 ? 0 : t; }); }
    var B = own.filter(function (x) { return x === 1; }).length, W = own.filter(function (x) { return x === 2; }).length; return { own: own.join(''), dead: gone, black: B, white: W + KOMI, win: B > W + KOMI ? 1 : 2, by: Math.abs(B - W - KOMI) };
  }
  function count(G) { G.end = score(G); G.ph = 'done'; }
  function near(k) { var o = []; if (k % 9) o.push(k - 1); if (k % 9 < 8) o.push(k + 1); if (k > 8) o.push(k - 9); if (k < 72) o.push(k + 9); return o; }
  function chain(b, k) { var c = b[k], seen = {}, st = [k], cs = [], lib = {}; seen[k] = 1; while (st.length) { var q = st.pop(); cs.push(q); near(q).forEach(function (r) { if (b[r] === '0') lib[r] = 1; else if (b[r] === c && !seen[r]) { seen[r] = 1; st.push(r); } }); } return { cs: cs, lib: Object.keys(lib).map(Number) }; }
  function chains(b, col) { var seen = {}, o = []; for (var k = 0; k < 81; k++) if (b[k] === String(col) && !seen[k]) { var x = chain(b, k); x.cs.forEach(function (c) { seen[c] = 1; }); o.push(x); } return o; }

  var RUNS = [0, 25, 60, 140, 320, 700, 1500, 3500, 9000], WILD = [0, .4, .28, .18, .1, .05, .02, 0, 0];
  function think(G, ms) {
    var r = search(G, RUNS[G.lv], ms || 800), mv = r.mv, a = mv[0], open = settled(r.own); if (!a) return { pass: 1 }; if (G.n > 24 && r.runs > 200 && a.w < .03) return { quit: 1 };
    if (G.pass && G.n > 20) { var s = score(G); if (s.win === G.cur) return { pass: 1 }; } if (open === 0 || (G.n > 30 && Math.abs(r.own[a.p]) > .97 && open < 2)) return { pass: 1 };
    if (Math.random() < WILD[G.lv]) { var few = mv.filter(function (x) { return x.n > 0; }).slice(1, 8); if (few.length) a = few[Math.floor(Math.random() * few.length)]; } return { p: a.p };
  }
  function settled(own) { var n = 0; for (var k = 0; k < 81; k++) if (Math.abs(own[k]) < .9) n++; return n; } // points still open to either side
  function step(G, ms) { var a = think(G, ms); a.took = apply(G, a); return a; }
  return { KOMI: KOMI, create: create, legal: legal, after: after, apply: apply, search: search, think: think, step: step, score: score, owner: owner, chain: chain, chains: chains, near: near, settled: settled, load: load, hash: hash, IN: IN, OUT: OUT };
})();
if (typeof module !== 'undefined') module.exports = GO;
