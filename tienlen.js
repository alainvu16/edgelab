// ===================== TIEN LEN: RULES AND BOTS (v91) =====================
// Rules from pagat.com/climbing/thirteen.html. Cards are numbered as in cards-app.js; from low to high 3 4 ... K A 2, then spades, clubs, diamonds, hearts.
// G: h hands, cur, pile { t 'set', 'seq' or 'pairs', n, v value of its top card, cs, by }, gone who has passed this pile, rank who went out first, on.two (2s allowed on top of a run).
var TL = (function () {
  var CS = typeof module !== 'undefined' ? require('./cardsim.js') : window.CS, HANDS = 5, POINTS = [3, 2, 1, 0], ORD = [0, 3, 2, 1], S3 = 4;
  function pw(c) { return c < 4 ? 12 : (c >> 2) - 1; } function val(c) { return pw(c) * 4 + ORD[c & 3]; }
  function sorted(h) { return h.slice().sort(function (a, b) { return val(a) - val(b); }); }
  function create(g, o) { o = o || {}; return start({ g: 'tienlen', lv: o.lv || [8, 8, 8, 8], on: o.on || { two: 0 }, hand: 0, score: [0, 0, 0, 0], rank: [], win: -1 }); }
  function start(G) { var was = G.rank[0], d = []; for (var c = 0; c < 52; c++) d.push(c); d = CS.shuffle(d); G.h = [0, 1, 2, 3].map(function (i) { return sorted(d.slice(i * 13, i * 13 + 13)); }); G.hand++; G.out = []; G.pile = null; G.gone = [0, 0, 0, 0]; G.rank = []; G.gain = null; G.ph = 'play'; G.must = was === undefined ? 1 : 0; G.cur = was === undefined ? G.h.findIndex(function (h) { return h[0] === S3; }) : was; return G; }
  function kind(cs, on) { // what these cards are, or null
    var s = sorted(cs), n = s.length, r = s.map(pw), v = n && val(s[n - 1]), i; if (!n) return null; if (r[0] === r[n - 1]) return n < 5 ? { t: 'set', n: n, v: v } : null; if (n < 3) return null; if (r[n - 1] === 12 && !(on && on.two)) return null;
    for (i = 1; i < n && r[i] === r[i - 1] + 1; i++); if (i === n) return { t: 'seq', n: n, v: v }; if (n < 6 || n % 2 || r[n - 1] === 12) return null; for (i = 0; i < n; i += 2) if (r[i] !== r[i + 1] || (i && r[i] !== r[i - 1] + 1)) return null; return { t: 'pairs', n: n, v: v };
  }
  function bomb(q, k) { return q.t === 'set' && q.v >= 48 && ((q.n === 1 && k.t === 'set' && k.n === 4) || (k.t === 'pairs' && k.n === 4 + 2 * q.n)); } // four of a kind or three pairs in a row beat one 2, four pairs two 2s, five pairs three
  function beats(G, k) { var q = G.pile; if (!k) return false; if (!q) return true; return (k.t === q.t && k.n === q.n && k.v > q.v) || bomb(q, k); }
  function legal(G, a) { if (a.pass) return !!G.pile; var h = G.h[G.cur], k = kind(a.cs, G.on); return a.cs.length > 0 && a.cs.every(function (c, i) { return h.indexOf(c) >= 0 && a.cs.indexOf(c) === i; }) && beats(G, k) && (!G.must || a.cs.indexOf(S3) >= 0) && (!G.gone[G.cur] || bomb(G.pile, k)); }
  function group(h) { var by = [[], [], [], [], [], [], [], [], [], [], [], [], []]; h.forEach(function (c) { by[pw(c)].push(c); }); return by; }
  function moves(G, p) { // every play that differs in a way that matters: the rest of a combination uses the lowest suits, its top card any
    var h = G.h[p], q = G.pile, by = group(h), o = [], r, n, i, top = G.on.two ? 13 : 12; function add(cs) { var k = kind(cs, G.on); if (beats(G, k) && (!G.must || cs.indexOf(S3) >= 0) && (!G.gone[p] || bomb(q, k))) o.push({ cs: cs }); }
    for (r = 0; r < 13; r++) { var x = by[r]; for (n = 1; n <= x.length; n++) for (i = n - 1; i < x.length; i++) add(x.slice(0, n - 1).concat(x[i])); if (!x.length) continue;
      var run = [x[0]]; for (i = r + 1; i < top && by[i].length; i++) { if (i - r >= 2 && (!q || (q.t === 'seq' && q.n === i - r + 1))) by[i].forEach(function (c) { add(run.concat(c)); }); run.push(by[i][0]); }
      var two = []; for (i = r; i < 12 && by[i].length > 1; i++) { if (i - r >= 2) by[i].slice(1).forEach(function (c) { add(two.concat(by[i][0], c)); }); two.push(by[i][0], by[i][1]); } }
    if (q) o.push({ pass: 1 }); return o;
  }
  function can(G, p) { return G.h[p].length && (!G.gone[p] || (G.pile && G.pile.t === 'set' && G.pile.v >= 48 && moves(G, p).length > 1)); }
  function next(G, p) { for (var i = 1; i <= 4; i++) { var q = (p + i) % 4; if (G.h[q].length && i < 4) return q; } return p; }
  function clear(G) { var b = G.pile.by; G.pile = null; G.gone = [0, 0, 0, 0]; G.cur = G.h[b].length ? b : next(G, b); }
  function move(G, p) { for (var i = 1; i < 4; i++) { var q = (p + i) % 4; if (q === G.pile.by) continue; if (can(G, q)) { G.cur = q; return; } } if (p !== G.pile.by && can(G, p) && !G.gone[p]) { G.cur = p; return; } clear(G); }
  function apply(G, a) {
    var p = G.cur; if (a.pass) { G.gone[p] = 1; if (G.pile.v >= 48) G.gone[p] = 2; var left = [1, 2, 3].map(function (i) { return (p + i) % 4; }).filter(function (q) { return q !== G.pile.by && G.gone[q] < 2 && can(G, q); }); if (left.length) G.cur = left[0]; else clear(G); return; }
    var k = kind(a.cs, G.on); a.cs.forEach(function (c) { G.h[p].splice(G.h[p].indexOf(c), 1); G.out.push(c); }); G.must = 0; G.pile = { t: k.t, n: k.n, v: k.v, cs: sorted(a.cs), by: p }; G.gone = G.gone.map(function (x) { return x ? 1 : 0; }); if (!G.h[p].length) G.rank.push(p); if (G.rank.length === 3) { for (var i = 0; i < 4; i++) if (G.h[i].length) G.rank.push(i); return finish(G); } move(G, p);
  }
  function finish(G) { G.ph = 'done'; G.gain = [0, 0, 0, 0]; G.rank.forEach(function (p, i) { G.gain[p] = POINTS[i]; G.score[p] += POINTS[i]; }); if (G.hand >= HANDS) { var m = Math.max.apply(0, G.score); G.win = G.rank.filter(function (p) { return G.score[p] === m; })[0]; } }
  function turns(h) { // about how many plays it takes to empty this hand: sets go together, and so does a run of loose cards
    var by = group(h), n = 0, run = 0, r; for (r = 0; r < 13; r++) { if (by[r].length) n++; if (by[r].length === 1 && r < 12) run++; else { if (run > 2) n -= run - 1; run = 0; } } if (run > 2) n -= run - 1; return n;
  }
  var K = { turn: 4, lead: 1.1, over: .64, size: 1.3, pass: 9.4, slope: .4, near: 1.2, two: 3 };
  function natural(G, dull, W) { // dull: how carelessly a weak bot plays
    W = W || K; var p = G.cur, h = G.h[p], q = G.pile, L = moves(G, p), t0 = turns(h), best = null, bs = 1e9, few = 13, i; if (L.length === 1) return L[0]; for (i = 0; i < 4; i++) if (i !== p && G.h[i].length) few = Math.min(few, G.h[i].length);
    for (i = 0; i < L.length; i++) { var a = L[i]; if (a.pass) continue; if (a.cs.length === h.length) return a; var k = kind(a.cs, G.on), f = k.v / 4, left = turns(h.filter(function (c) { return a.cs.indexOf(c) < 0; })), s = (left - t0 + 1) * W.turn + f * (q ? W.over : W.lead) + (k.v >= 48 ? W.two : 0) + (dull ? Math.random() * dull * 1.6 : 0);
      if (!q) s -= a.cs.length * W.size; if (left <= 1 && f > 9) s -= 9; if (few <= 2 && k.t === 'set' && k.n <= few) s -= q ? f * .5 : f * 1.1 - 4; if (q && bomb(q, k)) s -= 6; if (s < bs) { bs = s; best = a; } }
    if (!best) return { pass: 1 }; if (!q) return best; return bs > W.pass + (13 - h.length) * W.slope + (few < 5 ? (5 - few) * W.near : 0) + Math.random() * 2 ? { pass: 1 } : best;
  }
  var E = {
    copy: function (G) { return { g: G.g, on: G.on, h: G.h.map(function (x) { return x.slice(); }), cur: G.cur, pile: G.pile, gone: G.gone.slice(), rank: G.rank.slice(), out: G.out.slice(), ph: G.ph, score: G.score.slice(), hand: G.hand, must: G.must, win: -1 }; },
    hide: function (G, p) { var X = E.copy(G), un = []; G.h.forEach(function (h, i) { if (i !== p) un = un.concat(h); }); un = CS.shuffle(un); G.h.forEach(function (h, i) { if (i !== p) X.h[i] = sorted(un.splice(0, h.length)); }); return X; },
    apply: apply, run: function (G) { for (var n = 0; G.ph === 'play' && n < 500; n++) apply(G, natural(G)); }, util: function (G, p) { var i = G.rank.indexOf(p); return i < 0 ? 0 : POINTS[i]; }
  };
  function wide(G, p) { var L = moves(G, p); if (L.length < 15) return L; var h = G.h[p]; return L.map(function (a) { return { a: a, s: a.pass ? -9 : turns(h.filter(function (c) { return a.cs.indexOf(c) < 0; })) * 4 + kind(a.cs, G.on).v / 5 }; }).sort(function (x, y) { return x.s - y.s; }).slice(0, 14).map(function (x) { return x.a; }); }
  function step(G, ms) { var p = G.cur, k = CS.skill(G.lv[p]), L = wide(G, p), a = L.length === 1 ? L[0] : G.lv[p] < 5 || Math.random() < k.slip ? natural(G, 8 - G.lv[p]) : CS.price(E, G, p, L, k.n, ms || 0)[0].a; apply(G, a); return a; }
  return { HANDS: HANDS, S3: S3, pw: pw, val: val, sorted: sorted, create: create, start: start, kind: kind, bomb: bomb, beats: beats, legal: legal, group: group, K: K, moves: moves, wide: wide, turns: turns, apply: apply, natural: natural, step: step, E: E };
})();
if (typeof module !== 'undefined') module.exports = TL;
