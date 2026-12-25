// ===================== GIN RUMMY: RULES AND BOT (v91) =====================
// Rules from pagat.com/rummy/ginrummy.html: knock with 10 or less, gin pays 20 extra, an undercut 10 extra. First to 100.
// Cards are numbered as in cards-app.js. G: h two hands, S stock, P discard pile, cur, ph 'first' (take the first upcard or pass), 'draw', 'drop' (discard, knock or gin), 'done'; took the card just picked up from the pile; seen cards each side is known to hold; score, end.
var GR = (function () {
  var CS = typeof module !== 'undefined' ? require('./cardsim.js') : window.CS, TO = 100;
  function rk(c) { return c >> 2 === 12 ? 0 : (c >> 2) + 1; } function su(c) { return c & 3; } function pts(c) { return Math.min(10, rk(c) + 1); }
  function sorted(h) { return h.slice().sort(function (a, b) { return rk(a) - rk(b) || su(a) - su(b); }); }
  function sum(h) { var t = 0; for (var i = 0; i < h.length; i++) t += pts(h[i]); return t; }
  // every set and run in a hand, as bit masks over its positions
  function melds(h) {
    var o = [], at = {}, i, r, s, k; for (i = 0; i < h.length; i++) at[rk(h[i]) * 4 + su(h[i])] = i;
    for (r = 0; r < 13; r++) { var m = []; for (s = 0; s < 4; s++) if (at[r * 4 + s] !== undefined) m.push(1 << at[r * 4 + s]); if (m.length === 3) o.push(m[0] | m[1] | m[2]); if (m.length === 4) { var all = m[0] | m[1] | m[2] | m[3]; o.push(all); for (i = 0; i < 4; i++) o.push(all & ~m[i]); } }
    for (s = 0; s < 4; s++) for (r = 0; r < 11; r++) { var b = 0; for (k = r; k < 13 && at[k * 4 + s] !== undefined; k++) { b |= 1 << at[k * 4 + s]; if (k - r > 1) o.push(b); } } return o;
  }
  function best(h) { // the melds that leave the least: { dead points, mask of cards used, m [masks] }
    var M = melds(h), P = h.map(pts), full = sum(h), top = { v: 0, mask: 0, m: [] }; if (!M.length) return { dead: full, mask: 0, m: [] };
    var V = M.map(function (m) { var t = 0; for (var i = 0; i < h.length; i++) if (m >> i & 1) t += P[i]; return t; }); (function go(i, mask, v, used) { if (v > top.v) top = { v: v, mask: mask, m: used }; for (; i < M.length; i++) if (!(M[i] & mask)) go(i + 1, mask | M[i], v + V[i], used.concat(M[i])); })(0, 0, 0, []); return { dead: full - top.v, mask: top.mask, m: top.m };
  }
  function dead(h) { return best(h).dead; }
  function split(h) { var b = best(h); return { dead: b.dead, melds: b.m.map(function (m) { return sorted(h.filter(function (c, i) { return m >> i & 1; })); }), loose: sorted(h.filter(function (c, i) { return !(b.mask >> i & 1); })) }; }
  function create(lv) { return start({ lv: lv || 8, score: [0, 0], first: CS.rnd(2), n: 0, wins: [0, 0] }); }
  function start(G) { var d = []; for (var i = 0; i < 52; i++) d.push(i); d = CS.shuffle(d); G.h = [sorted(d.slice(0, 10)), sorted(d.slice(10, 20))]; G.P = [d[20]]; G.S = d.slice(21); G.cur = G.first; G.ph = 'first'; G.said = 0; G.took = -1; G.seen = [[], []]; G.end = null; G.n++; return G; } // first: who isn't the dealer
  function drop(G, c) { var h = G.h[G.cur]; h.splice(h.indexOf(c), 1); G.P.push(c); var s = G.seen[G.cur], i = s.indexOf(c); if (i >= 0) s.splice(i, 1); }
  function layOff(m, loose) { // cards the other side can add to the knocker's melds
    var left = loose.slice(), on = m.map(function (x) { return x.slice(); }), go = true; while (go) { go = false; for (var i = 0; i < left.length && !go; i++) for (var k = 0; k < on.length; k++) { var x = on[k], c = left[i], set = rk(x[0]) === rk(x[1]); if (set ? rk(c) === rk(x[0]) : su(c) === su(x[0]) && (rk(c) === rk(x[0]) - 1 || rk(c) === rk(x[x.length - 1]) + 1)) { on[k] = sorted(x.concat(c)); left.splice(i, 1); go = true; break; } } } return left;
  }
  function finish(G, p) { // p knocks
    var a = split(G.h[p]), q = 1 - p, b = split(G.h[q]), gin = !a.dead, h = G.h[q], bd = b.dead, laid = []; if (!gin) { var L = layOff(a.melds, b.loose), k = sum(L); laid = b.loose.filter(function (c) { return L.indexOf(c) < 0; }); bd = k; var L2 = layOff(a.melds, h), h2 = dead(L2); if (h2 < bd) { bd = h2; laid = h.filter(function (c) { return L2.indexOf(c) < 0; }); } }
    var w = gin || bd > a.dead ? p : q, n = gin ? bd + 20 : w === p ? bd - a.dead : a.dead - bd + 10; G.end = { by: p, gin: gin, win: w, n: n, dead: p ? [bd, a.dead] : [a.dead, bd], laid: laid }; G.score[w] += n; G.wins[w]++; G.first = 1 - w; G.ph = 'done'; // the winner deals next
  }
  function apply(G, a) { // { pass }, { take }, { stock }, { drop: card }, { knock: card }
    var h = G.h[G.cur]; if (a.pass) { G.said++; G.cur = 1 - G.cur; if (G.said > 1) G.ph = 'draw'; if (G.said > 1) G.must = 1; return; }
    if (a.take) { var c = G.P.pop(); h.push(c); G.took = c; G.seen[G.cur].push(c); G.ph = 'drop'; G.must = 0; return; } if (a.stock) { h.push(G.S.pop()); G.took = -1; G.ph = 'drop'; G.must = 0; return; }
    if (a.knock !== undefined) { drop(G, a.knock); return finish(G, G.cur); } drop(G, a.drop); if (G.S.length <= 2) { G.end = { by: -1, win: -1, n: 0, dead: [dead(G.h[0]), dead(G.h[1])] }; G.ph = 'done'; return; } G.cur = 1 - G.cur; G.ph = 'draw'; G.took = -1;
  }
  function acts(G) { // must: both passed the first upcard, so this draw is from the stock
    var h = G.h[G.cur], o = []; if (G.ph === 'first') return [{ take: 1 }, { pass: 1 }]; if (G.ph === 'draw') return G.must ? [{ stock: 1 }] : [{ take: 1 }, { stock: 1 }];
    h.forEach(function (c) { if (c === G.took) return; var k = dead(h.filter(function (x) { return x !== c; })); if (k <= 10) o.push({ knock: c, k: k }); o.push({ drop: c, k: k }); }); return o;
  }
  // ---------- quick play ----------
  function help(c, h) { var n = 0; for (var i = 0; i < h.length; i++) { var x = h[i]; if (x === c) continue; if (rk(x) === rk(c)) n += 1; else if (su(x) === su(c)) { var d = Math.abs(rk(x) - rk(c)); if (d === 1) n += 1.1; else if (d === 2) n += .6; } } return n; } // how close it is to becoming a meld
  function wants(G, c, p) { var s = G.seen[1 - p], n = 0; for (var i = 0; i < s.length; i++) if (rk(s[i]) === rk(c) || (su(s[i]) === su(c) && Math.abs(rk(s[i]) - rk(c)) < 2)) n++; return n; } // the other side picked up something this goes with
  var K = { help: 1.1, late: .5, want: 3, take: .5, early: 40, low: 10 }; // found by self-play
  function natural(G, dull, W) {
    W = W || K; // dull: how carelessly a weak bot throws cards away
    var p = G.cur, h = G.h[p]; if (G.ph !== 'drop') { if (G.must) return { stock: 1 }; var u = G.P[G.P.length - 1], now = best(h), h2 = h.concat(u), t = best(h2), uses = t.mask >> h.length & 1, after = 99; if (uses) for (var i = 0; i < h.length; i++) after = Math.min(after, t.dead - (t.mask >> i & 1 ? 0 : pts(h[i]))); return uses && (after < now.dead - W.take || after <= 10) ? { take: 1 } : G.ph === 'first' ? { pass: 1 } : { stock: 1 }; }
    var b = best(h), pick = -1, pv = -99, turn = G.P.length; for (i = 0; i < h.length; i++) { if (h[i] === G.took) continue; var v = b.mask >> i & 1 ? -40 : pts(h[i]) - W.help * help(h[i], h) * (turn > 14 ? W.late : 1) - (dull > 3 ? 0 : W.want) * wants(G, h[i], p) + Math.random() * (1 + (dull || 0) * 2.2); if (v > pv) { pv = v; pick = h[i]; } }
    var k = dead(h.filter(function (x) { return x !== pick; })); if (b.mask === (1 << h.length) - 1 && h.length === 11) { for (i = 0; i < 11; i++) if (h[i] !== G.took && !dead(h.filter(function (x, j) { return j !== i; }))) { pick = h[i]; k = 0; } } return k <= 10 && (!k || turn < W.early || k <= W.low) ? { knock: pick, k: k } : { drop: pick, k: k };
  }
  function copy(G) { return { h: [G.h[0].slice(), G.h[1].slice()], S: G.S.slice(), P: G.P.slice(), cur: G.cur, ph: G.ph, said: G.said, took: G.took, must: G.must, seen: [G.seen[0].slice(), G.seen[1].slice()], score: [0, 0], wins: [0, 0], end: null, first: 0, n: 0 }; }
  function hide(G, p) { // the cards p can't see, dealt again. The other hand is picked to look like one a player would have kept by now
    var X = copy(G), q = 1 - p, sure = G.seen[q], rest = CS.shuffle(G.h[q].filter(function (c) { return sure.indexOf(c) < 0; }).concat(G.S)), n = G.h[q].length - sure.length, t = Math.min(4, 1 + Math.floor(G.P.length / 4)), b = null, bd = 999; for (var i = 0; i < t; i++) { var r = i ? CS.shuffle(rest) : rest, h = sure.concat(r.slice(0, n)), d = dead(h); if (d < bd) { bd = d; b = r; } } X.h[q] = sorted(sure.concat(b.slice(0, n))); X.S = b.slice(n); return X;
  }
  function run(G) { var n = 0; while (G.ph !== 'done' && n++ < 90) apply(G, natural(G)); }
  function util(G, p) { return !G.end || G.end.win < 0 ? 0 : (G.end.win === p ? 1 : -1) * (G.end.n + 12); } // the hand itself is worth something on top of its points
  var E = { hide: hide, copy: copy, apply: apply, run: run, util: util };
  function wide(G) { // the choices worth comparing: drop the hopeless ones
    var A = acts(G); if (G.ph !== 'drop') return A; var h = G.h[G.cur], b = best(h), kn = A.filter(function (a) { return a.knock !== undefined; }).sort(function (x, y) { return x.k - y.k; }).slice(0, 2), d = A.filter(function (a) { return a.drop !== undefined; }).sort(function (x, y) { return f(y) - f(x); }).slice(0, 5); function f(a) { return (b.mask >> h.indexOf(a.drop) & 1 ? -30 : 0) + pts(a.drop) - 2 * help(a.drop, h); } return kn.concat(d);
  }
  function step(G, ms) { var s = CS.skill(G.lv), a, A = wide(G); if (A.length < 2) a = A[0]; else if (G.lv < 5 || Math.random() < s.slip) a = natural(G, 8 - G.lv); else a = CS.price(E, G, G.cur, A, s.n * 4, ms || 250)[0].a; apply(G, a); return a; }
  function outs(h, seen) { // cards that would finish a meld that isn't there yet, and haven't been seen
    var b = split(h), o = []; for (var c = 0; c < 52; c++) if (h.indexOf(c) < 0 && seen.indexOf(c) < 0) { var t = best(h.concat(c)); if (t.mask >> h.length & 1 && t.dead < b.dead) o.push(c); } return sorted(o);
  }
  return { TO: TO, rk: rk, su: su, pts: pts, sorted: sorted, sum: sum, best: best, dead: dead, split: split, create: create, start: start, apply: apply, acts: acts, wide: wide, K: K, natural: natural, step: step, layOff: layOff, help: help, wants: wants, outs: outs, finish: finish, E: E };
})();
if (typeof module !== 'undefined') module.exports = GR;
