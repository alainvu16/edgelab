// ===================== BACKGAMMON: RULES AND BOT (v89) =====================
// A side is an array of 26: [0] borne off, [1..24] checkers on each point seen from that side (1 is your own ace point, home is 1 to 6), [25] on the bar.
// A position is { me, op }: me is the side about to roll, op the other, each from its own seat, so op's point p is my 25 - p.
// What a position is worth comes from a small network trained here by playing itself (tests/bg-train.js); its numbers are in bgnet.js.
var BG = (function () {
  var START = { 6: 5, 8: 3, 13: 5, 24: 2 };
  function side() { var a = new Array(26).fill(0); Object.keys(START).forEach(function (k) { a[k] = START[k]; }); return a; }
  function fresh() { return { me: side(), op: side() }; }
  function flip(x) { return { me: x.op, op: x.me }; }
  function pips(a) { var n = 0; for (var i = 1; i < 26; i++) n += a[i] * i; return n; }
  function home(a) { for (var i = 7; i < 26; i++) if (a[i]) return false; return true; }
  // one checker, one die. Returns where it lands (0 is off), or -1
  function to(x, from, d) {
    var a = x.me; if (!a[from] || (a[25] && from !== 25)) return -1; var t = from - d; if (t > 0) return x.op[25 - t] >= 2 ? -1 : t;
    if (!home(a)) return -1; if (t < 0) for (var i = from + 1; i < 7; i++) if (a[i]) return -1; return 0;
  }
  function put(x, from, t) { var m = x.me.slice(), o = x.op; m[from]--; m[t]++; if (t && o[25 - t] === 1) { o = o.slice(); o[25 - t] = 0; o[25]++; } return { me: m, op: o }; }
  // every different way to play a roll: [{ x: position after, m: [[from, to], ...] }]. As many dice as possible must be used, and the higher if only one can be
  function plays(x, d1, d2) { var o = fill(x, d1 === d2 ? [d1, d1, d1, d1] : [d1, d2]); if (d1 !== d2 && o[0].m.length === 1) { var hi = Math.max(d1, d2), h = o.filter(function (p) { return p.m[0][2] === hi; }); if (h.length) o = h; } return o; }
  function fill(x, left) { // every way to play these dice from here
    var best = 0, out = [], seen = {}, dbl = left.length > 1 && left[0] === left[1]; function go(y, dice, m) {
      var moved = false; for (var k = 0; k < dice.length; k++) { if (k && dice[k] === dice[k - 1]) continue; for (var f = 25; f > 0; f--) { if (!y.me[f]) continue; if (dbl && m.length && f > m[m.length - 1][0]) continue; var t = to(y, f, dice[k]); if (t < 0) { if (f === 25) break; continue; } moved = true; go(put(y, f, t), dice.slice(0, k).concat(dice.slice(k + 1)), m.concat([[f, t, dice[k]]])); if (f === 25) break; } }
      if (moved) return; var n = m.length; if (n < best) return; if (n > best) { best = n; out = []; seen = {}; } var key = y.me.join() + '|' + y.op.join(); if (!seen[key]) { seen[key] = 1; out.push({ x: y, m: m }); }
    }
    go(x, left, []); return out;
  }
  function won(x) { return x.me[0] === 15 ? (x.op[0] ? 1 : back(x.op) ? 3 : 2) : 0; } // for the side in me: 1, 2 a gammon, 3 a backgammon
  function back(o) { for (var i = 19; i < 26; i++) if (o[i]) return true; return false; }

  // ---------- the network: 196 inputs, H hidden, 3 answers: win, win a gammon, lose a gammon. Seen by the side that has just moved ----------
  var H = 40, NI = 196, W = null;
  function feed(x, idx, val) { // only the inputs that aren't zero
    var n = 0; for (var s = 0; s < 2; s++) { var a = s ? x.op : x.me, b = s * 98; for (var i = 1; i < 25; i++) { var c = a[i], j = b + (i - 1) * 4; if (!c) continue; idx[n] = j; val[n++] = 1; if (c > 1) { idx[n] = j + 1; val[n++] = 1; } if (c > 2) { idx[n] = j + 2; val[n++] = 1; } if (c > 3) { idx[n] = j + 3; val[n++] = (c - 3) / 2; } } if (a[25]) { idx[n] = b + 96; val[n++] = a[25] / 2; } if (a[0]) { idx[n] = b + 97; val[n++] = a[0] / 15; } } return n;
  }
  var IX = new Int32Array(200), VL = new Float64Array(200), HO = new Float64Array(64), OU = new Float64Array(3);
  function sig(z) { return 1 / (1 + Math.exp(-z)); }
  function run(x) { var n = feed(x, IX, VL), h, i, k; for (h = 0; h < H; h++) { var z = W.b[h], r = h * NI; for (i = 0; i < n; i++) z += W.a[r + IX[i]] * VL[i]; HO[h] = sig(z); } for (k = 0; k < 3; k++) { z = W.d[k]; for (h = 0; h < H; h++) z += W.c[k * H + h] * HO[h]; OU[k] = sig(z); } return n; }
  function guess(x) { // x.me has just moved and op is about to roll: [win, gammon win, gammon loss]
    var w = won(x); if (w) return [1, w > 1 ? 1 : 0, 0]; run(x); return [OU[0], x.op[0] ? 0 : Math.min(OU[0], OU[1]), x.me[0] ? 0 : Math.min(1 - OU[0], OU[2])];
  }
  function eq(g) { return 2 * g[0] - 1 + g[1] - g[2]; } // average points a game at 1 point, before any doubling
  function load(net) { W = net; }
  function unpack(s) { var b = typeof atob === 'function' ? atob(s.w) : Buffer.from(s.w, 'base64').toString('binary'), all = new Float64Array(b.length / 2); for (var i = 0; i < all.length; i++) { var v = b.charCodeAt(2 * i) | b.charCodeAt(2 * i + 1) << 8; all[i] = (v > 32767 ? v - 65536 : v) / 32767 * s.k; } H = s.h; var p = 0, cut = function (n) { var o = all.slice(p, p + n); p += n; return o; }; W = { a: cut(H * NI), b: cut(H), c: cut(3 * H), d: cut(3) }; }

  // ---------- choosing ----------
  function rank(x, d1, d2, deep) { // every play with what it's worth, best first. deep: how many of the best to check against all 21 replies
    var o = plays(x, d1, d2).map(function (p) { p.g = guess(p.x); p.e = eq(p.g); return p; }).sort(function (a, b) { return b.e - a.e; }); if (!deep || o.length < 2) return o;
    o.slice(0, deep).forEach(function (p) { p.g = look(p.x); p.e = eq(p.g); }); return o.slice(0, deep).sort(function (a, b) { return b.e - a.e; }).concat(o.slice(deep));
  }
  function look(x) { // one more roll ahead: the other side plays its best on each of the 21 rolls
    var w = won(x); if (w) return [1, w > 1 ? 1 : 0, 0]; var y = flip(x), t = [0, 0, 0]; for (var a = 1; a < 7; a++) for (var b = a; b < 7; b++) { var r = plays(y, a, b), q = null, e = -9; for (var i = 0; i < r.length; i++) { var g = guess(r[i].x), z = eq(g); if (z > e) { e = z; q = g; } } var m = (a === b ? 1 : 2) / 36; t[0] += m * (1 - q[0]); t[1] += m * q[2]; t[2] += m * q[1]; } return t;
  }
  function rolling(x, deep) { var g = (deep ? look : guess)(flip(x)); return [1 - g[0], g[2], g[1]]; } // chances of the side about to roll
  function same(a, b) { return a.me.join() === b.me.join() && a.op.join() === b.op.join(); }
  function shots(x) { var y = flip(x), n = 0; for (var a = 1; a < 7; a++) for (var b = a; b < 7; b++) if (plays(y, a, b).some(function (p) { return p.x.op[25] > y.op[25]; })) n += a === b ? 1 : 2; return n; } // x.me has just moved: how many of the 36 rolls hit
  function touch(x) { var a = 25, b = 25; while (a && !x.me[a]) a--; while (b && !x.op[b]) b--; return a + b > 25; } // can the two sides still meet
  // a bot's roll: weaker bots misjudge positions more
  function choose(x, d1, d2, lv) { var o = rank(x, d1, d2, lv >= 8 ? 3 : 0), n = (8 - lv) * .045; o.forEach(function (p) { p.v = p.e + (n ? (Math.random() + Math.random() - 1) * n * 2.4 : 0); }); return o.sort(function (a, b) { return b.v - a.v; })[0]; }
  return { fill: fill, same: same, shots: shots, touch: touch, choose: choose, fresh: fresh, flip: flip, pips: pips, home: home, to: to, put: put, plays: plays, won: won, guess: guess, eq: eq, load: load, unpack: unpack, rank: rank, look: look, rolling: rolling, NI: NI, net: function () { return { W: W, H: H, IX: IX, VL: VL, HO: HO, OU: OU, run: run, size: function (n) { H = n; } }; } };
})();
if (typeof module !== 'undefined') module.exports = BG;
