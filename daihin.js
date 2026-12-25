// ===================== DAIHINMIN: RULES AND BOTS (v87) =====================
// Four players, 52 cards and a joker. Get rid of your cards first. Rules from pagat.com/climbing/daifugo.html, with four house rules that can be switched:
// eight (any 8 clears the pile), three (3 of spades beats a lone joker), jack (a jack turns the order over until the pile clears), rev (four of a kind turns it over for the rest of the hand).
// G: h hands, cur, pile { t 'set' or 'seq', n, r strength, cs, by }, idle passes in a row, rank who went out first, rev, back (jack), turn (revolution waiting for the pile to clear).
var DH = (function () {
  var CS = typeof module !== 'undefined' ? require('./cardsim.js') : window.CS, J = 52, S3 = 4, HANDS = 5, POINTS = [3, 2, 1, 0];
  function pw(c) { return c === J ? 13 : c < 4 ? 12 : (c >> 2) - 1; } // 3 is 0, ace is 11, 2 is 12, joker is 13
  function sorted(h) { return h.slice().sort(function (a, b) { return pw(a) - pw(b) || a - b; }); }
  function create(g, o) { o = o || {}; return start({ g: 'daihinmin', lv: o.lv || [8, 8, 8, 8], on: o.on || { eight: 1, three: 1, jack: 1, rev: 1 }, hand: 0, first: o.dealer === undefined ? CS.rnd(4) : o.dealer, score: [0, 0, 0, 0], rank: [], win: -1 }); }
  function start(G) {
    var was = G.rank; G.h = [[], [], [], []]; var d = [], s = G.first; for (var c = 0; c < 53; c++) d.push(c); CS.shuffle(d).forEach(function (x, i) { G.h[(s + i) % 4].push(x); }); G.h = G.h.map(sorted);
    G.was = was; G.hand++; G.out = []; G.pile = null; G.idle = 0; G.rank = []; G.rev = false; G.back = false; G.turn = false; G.sent = [null, null, null, null]; G.gain = null; G.cur = G.first; G.ph = 'play';
    if (was.length === 4) { G.ph = 'swap'; G.first = G.cur = was[3]; [[3, 0, 2], [2, 1, 1]].forEach(function (x) { G.sent[was[x[0]]] = { to: was[x[1]], cs: G.h[was[x[0]]].slice(-x[2]) }; }); } return G; // the poorest leads, and pays the richest their two best cards
  }
  function owed(G, p) { return G.ph === 'swap' && !G.sent[p] ? (G.was[0] === p ? 2 : 1) : 0; }
  function flip(G) { return G.rev !== G.back; }

  // ---------- what a group of cards is ----------
  function kind(cs) { // best reading of these cards, or null
    var n = cs.length, a = cs.filter(function (c) { return c !== J; }).map(pw).sort(function (x, y) { return x - y; }), j = n - a.length; if (!n) return null; if (!a.length) return { t: 'set', n: 1, r: 13 };
    if (a[0] === a[a.length - 1]) return n <= 4 ? { t: 'set', n: n, r: a[0] } : null; var s = cs.filter(function (c) { return c !== J; }).map(function (c) { return c & 3; }); if (n < 3 || s.some(function (x) { return x !== s[0]; })) return null;
    for (var i = 1; i < a.length; i++) if (a[i] === a[i - 1]) return null; var gap = a[a.length - 1] - a[0] + 1 - a.length; if (gap > j) return null; if (gap === j) return { t: 'seq', n: n, r: a[0] };
    return a[a.length - 1] < 12 ? { t: 'seq', n: n, r: a[0], alt: a[0] - 1 } : { t: 'seq', n: n, r: a[0] - 1 }; // a joker on the end counts high, or low when low is what helps
  }
  function beats(G, k, cs) { // does this play go on the pile?
    var q = G.pile; if (!k) return false; if (!q) return true; if (k.t !== q.t || k.n !== q.n) return false;
    if (q.r === 13) return !!G.on.three && cs[0] === S3; if (k.r === 13) return true; if (flip(G)) return (k.alt !== undefined && k.alt >= 0 ? k.alt : k.r) < q.r; return k.r > q.r;
  }
  function legal(G, a) { if (a.pass) return !!G.pile; return a.cs.length > 0 && a.cs.every(function (c, i) { return G.h[G.cur].indexOf(c) >= 0 && a.cs.indexOf(c) === i; }) && beats(G, kind(a.cs), a.cs); }
  function group(h) { var by = [[], [], [], [], [], [], [], [], [], [], [], [], []]; for (var i = 0; i < h.length; i++) if (h[i] !== J) by[pw(h[i])].push(h[i]); return by; }
  function moves(G, p) { // every different play (suits that don't matter are left out), and passing when there is a pile
    var h = G.h[p], q = G.pile, by = group(h), joker = h.indexOf(J) >= 0, o = [], r, n, i;
    function add(cs) { var k = kind(cs); if (beats(G, k, cs)) o.push({ cs: cs }); }
    if (!q || q.t === 'set') for (r = 0; r < 13; r++) { var x = by[r].slice().reverse(); if (!x.length) continue; for (n = q ? q.n : 1; n <= (q ? q.n : 4); n++) { if (x.length >= n) add(x.slice(0, n)); else if (joker && x.length === n - 1) add(x.concat(J)); } if (r === 0 && q && q.r === 13 && x.indexOf(S3) >= 0 && G.on.three && x[0] !== S3) o.push({ cs: [S3] }); }
    if (joker && (!q || (q.t === 'set' && q.n === 1))) add([J]);
    if (!q || q.t === 'seq') for (var s = 0; s < 4; s++) for (r = 0; r < 13; r++) { var run = [], used = false; for (i = r; i < 13; i++) { var c = by[i].filter(function (y) { return (y & 3) === s; })[0]; if (c === undefined) { if (!joker || used || !run.length) break; used = true; c = J; } run.push(c); if (run.length >= 3 && run[run.length - 1] !== J && (!q || run.length === q.n)) add(run.slice()); if (q && run.length >= q.n) break; } }
    if (q) o.push({ pass: 1 }); return o;
  }

  // ---------- doing it ----------
  function next(G, p) { for (var i = 1; i <= 4; i++) { var q = (p + i) % 4; if (G.h[q].length) return q; } return p; }
  function clear(G) { var b = G.pile.by; G.pile = null; G.idle = 0; G.back = false; if (G.turn) { G.rev = !G.rev; G.turn = false; } G.cur = G.h[b].length ? b : next(G, b); }
  function apply(G, a) {
    if (G.ph === 'swap') { G.sent[a.p] = { to: G.was[a.p === G.was[0] ? 3 : 2], cs: a.cs }; if (G.sent.every(Boolean)) { G.sent.forEach(function (x, p) { G.h[p] = G.h[p].filter(function (c) { return x.cs.indexOf(c) < 0; }); }); G.sent.forEach(function (x) { G.h[x.to] = sorted(G.h[x.to].concat(x.cs)); }); G.ph = 'play'; } return; }
    var p = G.cur, i; if (a.pass) { G.idle++; var left = 0; for (i = 0; i < 4; i++) if (i !== G.pile.by && G.h[i].length) left++; if (G.idle >= left) clear(G); else { G.cur = next(G, p); if (G.cur === G.pile.by) G.cur = next(G, G.cur); } return; }
    var k = kind(a.cs), h = G.h[p], r = k.r, e8 = false; if (G.pile && k.alt !== undefined && flip(G) && k.alt >= 0) r = k.alt; for (i = 0; i < a.cs.length; i++) { h.splice(h.indexOf(a.cs[i]), 1); G.out.push(a.cs[i]); if (pw(a.cs[i]) === 5) e8 = true; if (pw(a.cs[i]) === 8 && G.on.jack) G.back = true; }
    G.pile = { t: k.t, n: k.n, r: r, cs: a.cs, by: p }; G.idle = 0; if (k.t === 'set' && k.n === 4 && G.on.rev) G.turn = !G.turn; if (!h.length) G.rank.push(p);
    if (G.rank.length === 3) { for (i = 0; i < 4; i++) if (G.h[i].length) G.rank.push(i); finish(G); return; } if (e8 && G.on.eight) { clear(G); return; } G.cur = next(G, p); if (G.cur === p) clear(G);
  }
  function finish(G) { G.ph = 'done'; G.gain = [0, 0, 0, 0]; G.rank.forEach(function (p, i) { G.gain[p] = POINTS[i]; G.score[p] += POINTS[i]; }); if (G.hand >= HANDS) { var m = Math.max.apply(0, G.score); G.win = G.rank.filter(function (p) { return G.score[p] === m; })[0]; } } // level on points: the better last hand wins

  // ---------- quick, sensible play ----------
  function force(G, r) { return r === 13 ? 13 : flip(G) ? 12 - r : r; } // how hard a rank is to beat right now
  function natural(G) {
    var p = G.cur, h = G.h[p], q = G.pile, L = moves(G, p), i, best = null, bs = 1e9; if (L.length === 1) return L[0]; var by = group(h), few = 13; for (i = 0; i < 4; i++) if (i !== p && G.h[i].length) few = Math.min(few, G.h[i].length);
    for (i = 0; i < L.length; i++) { var a = L[i]; if (a.pass) continue; if (a.cs.length === h.length) return a; var k = kind(a.cs), f = force(G, k.r), s;
      if (!q) s = f - a.cs.length * 2.2 + (a.cs.indexOf(J) >= 0 ? 8 : 0) + (k.t === 'set' ? (by[k.r] ? (by[k.r].length - k.n) * 3 : 0) : -1) - (h.length - a.cs.length <= 2 && f >= 10 ? 14 : 0) + (few <= 2 && a.cs.length === 1 ? 5 - f : 0);
      else s = f + (k.t === 'set' && by[k.r] ? (by[k.r].length - k.n) * 3 : 0) + (a.cs.indexOf(J) >= 0 ? 4 : 0) - (G.on.eight && k.r === 5 ? 2 : 0);
      if (s < bs) { bs = s; best = a; } }
    if (!best) return { pass: 1 }; if (!q) return best; return bs > 9 + (13 - h.length) * .35 + (few < 5 ? (5 - few) * 1.2 : 0) + Math.random() * 2 ? { pass: 1 } : best;
  }

  // ---------- imagining the hidden cards ----------
  var E = {
    copy: function (G) { return { g: G.g, on: G.on, h: [G.h[0].slice(), G.h[1].slice(), G.h[2].slice(), G.h[3].slice()], cur: G.cur, pile: G.pile, idle: G.idle, rank: G.rank.slice(), was: G.was, rev: G.rev, back: G.back, turn: G.turn, sent: G.sent.slice(), out: G.out.slice(), ph: G.ph, score: G.score.slice(), hand: G.hand, win: -1 }; },
    hide: function (G, p) {
      var X = E.copy(G), un = [], fix = {}, sent = G.sent[p], need = [0, 1, 2, 3].map(function (k) { return k === p ? 0 : G.h[k].length; }); if (sent && G.ph === 'play') sent.cs.forEach(function (c) { if (G.h[sent.to].indexOf(c) >= 0) { fix[c] = 1; need[sent.to]--; } });
      for (var c = 0; c < 53; c++) if (G.h[p].indexOf(c) < 0 && G.out.indexOf(c) < 0 && !fix[c]) un.push(c); var mine = G.ph === 'swap' ? [0, 1, 2, 3].filter(function (k) { return k !== p && G.sent[k] && G.sent[k].to === p; })[0] : undefined; if (mine !== undefined) { un = un.filter(function (c) { return G.sent[mine].cs.indexOf(c) < 0; }); need[mine] -= G.sent[mine].cs.length; } // the cards you're being paid
      var o = CS.spread(un, need, function () { return true; }); for (var k = 0; k < 4; k++) if (k !== p) X.h[k] = o[k]; for (c in fix) X.h[sent.to].push(+c);
      if (G.ph === 'swap') { if (mine !== undefined) X.h[mine] = X.h[mine].concat(G.sent[mine].cs); for (k = 0; k < 4; k++) if (k !== p && k !== mine) { X.h[k] = sorted(X.h[k]); if (G.was[3] === k || G.was[2] === k) X.sent[k] = { to: G.sent[k].to, cs: X.h[k].slice(-G.sent[k].cs.length) }; else X.sent[k] = null; } } return X;
    },
    apply: apply,
    run: function (G) { if (G.ph === 'swap') for (var p = 0; p < 4; p++) if (!G.sent[p]) apply(G, { p: p, cs: gifts(G, p)[0] }); for (var n = 0; G.ph === 'play' && n < 600; n++) apply(G, natural(G)); },
    util: function (G, p) { var i = G.rank.indexOf(p); return i < 0 ? 0 : POINTS[i]; }
  };
  function gifts(G, p) { // ways to give cards back: the weakest loose ones first
    var n = owed(G, p), h = G.h[p], by = group(h), one = h.filter(function (c) { return c !== J && by[pw(c)].length === 1 && c !== S3 && pw(c) !== 5; }), o = [one.slice(0, n), h.filter(function (c) { return c !== J; }).slice(0, n)], i; if (n === 2) { for (i = 0; i < Math.min(4, one.length); i++) for (var k = i + 1; k < Math.min(5, one.length); k++) o.push([one[i], one[k]]); for (i = 0; i < 6; i++) if (by[i].length === 2) o.push(by[i].slice()); } else for (i = 0; i < Math.min(6, h.length); i++) o.push([h[i]]);
    var seen = {}; return o.filter(function (x) { var k = x.slice().sort().join(); return x.length === n && !seen[k] && (seen[k] = 1); });
  }
  function think(G, ms) { var p = G.cur, k = CS.skill(G.lv[p]); if (Math.random() < k.slip) return natural(G); var L = moves(G, p); if (L.length === 1) return L[0]; return CS.price(E, G, p, L, k.n, ms || 0)[0].a; }
  function swapFor(G, p, n) { return CS.price(E, G, p, gifts(G, p).map(function (x) { return { p: p, cs: x }; }), n || 12); }
  function step(G, ms) { if (G.ph === 'swap') { for (var p = 0; p < 4; p++) if (!G.sent[p]) { apply(G, swapFor(G, p, CS.skill(G.lv[p]).n)[0].a); return; } } else apply(G, think(G, ms)); }
  return { J: J, S3: S3, HANDS: HANDS, pw: pw, sorted: sorted, create: create, start: start, owed: owed, flip: flip, kind: kind, beats: beats, legal: legal, group: group, moves: moves, apply: apply, natural: natural, think: think, step: step, swapFor: swapFor, gifts: gifts, force: force, E: E };
})();
if (typeof module !== 'undefined') module.exports = DH;
