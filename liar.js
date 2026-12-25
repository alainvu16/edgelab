// ===================== LIAR'S DICE: RULES AND BOTS (v89) =====================
// Everyone hides their dice and takes turns saying how many of one number there are in total. Ones are wild and can't be bid.
// G: d dice for each player, cur, bid [count, face, who] or null, log of bids this round, ph 'play' or 'show', n round, end { by, count, loser }, win.
var LD = (function () {
  var CS = typeof module !== 'undefined' ? require('./cardsim.js') : window.CS;
  function roll(n) { var a = []; while (a.length < n) a.push(1 + CS.rnd(6)); return a.sort(); }
  function create(lv, n) { return start({ d: [5, 5, 5, 5].slice(0, n || 4).map(roll), lv: lv || [8, 8, 8, 8], cur: CS.rnd(n || 4), n: 0, win: -1, out: [] }, true); }
  function start(G, kept) { if (!kept) G.d = G.d.map(function (x) { return roll(x.length); }); G.bid = null; G.log = []; G.ph = 'play'; G.end = null; G.n++; while (!G.d[G.cur].length) G.cur = (G.cur + 1) % G.d.length; return G; }
  function total(G) { return G.d.reduce(function (a, x) { return a + x.length; }, 0); }
  function hits(d, f) { var n = 0; for (var i = 0; i < d.length; i++) if (d[i] === f || d[i] === 1) n++; return n; }
  function count(G, f) { return G.d.reduce(function (a, x) { return a + hits(x, f); }, 0); }
  function higher(b, c) { return !b || c[0] > b[0] || (c[0] === b[0] && c[1] > b[1]); }
  function legal(G, a) { return G.ph === 'play' && (a.call ? !!G.bid : a.b && a.b[0] >= 1 && a.b[0] <= total(G) && a.b[1] >= 2 && a.b[1] <= 6 && higher(G.bid, a.b)); }
  function next(G) { do G.cur = (G.cur + 1) % G.d.length; while (!G.d[G.cur].length); }
  function apply(G, a) {
    if (!a.call) { G.bid = [a.b[0], a.b[1], G.cur]; G.log.push(G.bid); next(G); return; }
    var c = count(G, G.bid[1]), l = c >= G.bid[0] ? G.cur : G.bid[2]; G.end = { by: G.cur, count: c, loser: l }; G.ph = 'show'; // the loser drops a die and starts the next round
  }
  function settle(G) { var l = G.end.loser; G.d[l].pop(); G.cur = l; if (!G.d[l].length) G.out.push(l); var left = G.d.filter(function (x) { return x.length; }).length; if (left === 1) G.win = G.d.findIndex(function (x) { return x.length; }); return G; }
  // ---------- odds ----------
  function atLeast(n, k, p) { if (k <= 0) return 1; if (k > n) return 0; var t = 0, c = 1, i; for (i = 0; i <= n; i++) { if (i >= k) t += c * Math.pow(p, i) * Math.pow(1 - p, n - i); c = c * (n - i) / (i + 1); } return t; }
  function chance(G, p, q, f) { var mine = hits(G.d[p], f), n = total(G) - G.d[p].length; return atLeast(n, q - mine, 1 / 3); } // from your own dice only
  // the same with what the bids say: someone who named a number usually holds more of it
  function lean(G, p, f) { var n = 0, w = 0; for (var i = 0; i < G.d.length; i++) if (i !== p && G.d[i].length) { var said = 0, all = 0; G.log.forEach(function (b) { if (b[2] === i) { all++; if (b[1] === f) said++; } }); n += G.d[i].length; w += G.d[i].length * (all ? (said ? .45 : .28) : 1 / 3); } return n ? w / n : 0; }
  function read(G, p, q, f) { return atLeast(total(G) - G.d[p].length, q - hits(G.d[p], f), lean(G, p, f)); }
  function bids(G) { var o = [], b = G.bid, T = total(G), q = b ? b[0] : Math.max(1, Math.floor(T / 5)), f, k; for (k = q; k <= Math.min(T, q + 2); k++) for (f = 2; f < 7; f++) if (higher(b, [k, f])) o.push([k, f]); return o; }
  // quick play: back your own dice, now and then a bluff, and call when the claim is less likely than your best raise
  function natural(G) {
    var p = G.cur, o = bids(G), best = null, bv = -1; for (var i = 0; i < o.length; i++) { var b = o[i], v = read(G, p, b[0], b[1]) + (b[0] - (G.bid ? G.bid[0] : b[0])) * .03 + Math.random() * .16; if (v > bv) { bv = v; best = b; } }
    if (!best) return { call: 1 }; if (!G.bid) return { b: best }; var c = 1 - read(G, p, G.bid[0], G.bid[1]); return c > bv * .72 - .02 + Math.random() * .1 ? { call: 1 } : { b: best };
  }
  // looking ahead: deal the hidden dice again in a way that fits the bids, then play the round out
  function hide(G, p) { var X = copy(G); X.d = G.d.map(function (d, i) { if (i === p || !d.length) return d; var best = null, bw = -1; for (var k = 0; k < 3; k++) { var r = roll(d.length), w = Math.random() * .6; G.log.forEach(function (b) { if (b[2] === i) w += hits(r, b[1]) / d.length; }); if (w > bw) { bw = w; best = r; } } return best; }); return X; }
  function copy(G) { return { d: G.d.map(function (x) { return x.slice(); }), lv: G.lv, cur: G.cur, bid: G.bid, log: G.log.slice(), ph: G.ph, n: G.n, end: null, win: -1, out: [] }; }
  function run(G) { var n = 0; while (G.ph === 'play' && n++ < 80) apply(G, natural(G)); }
  function util(G, p) { var l = G.end ? G.end.loser : -1; return l === p ? -1 : 1 / Math.max(1, G.d.filter(function (x) { return x.length; }).length - 1); }
  var E = { hide: hide, copy: copy, apply: apply, run: run, util: util };
  function acts(G) { var o = bids(G).map(function (b) { return { b: b, v: read(G, G.cur, b[0], b[1]) }; }).sort(function (x, y) { return y.v - x.v; }).slice(0, 8).map(function (x) { return { b: x.b }; }); return G.bid ? [{ call: 1 }].concat(o) : o; }
  function step(G, ms) { var s = CS.skill(G.lv[G.cur]), a; if (Math.random() < s.slip) a = natural(G); else { var r = CS.price(E, G, G.cur, acts(G), s.n * 5, ms || 200); a = r[0].a; var c = r.filter(function (x) { return x.gap < .05; }); a = c[CS.rnd(c.length)].a; } apply(G, a); return a; }
  return { create: create, start: start, total: total, hits: hits, count: count, legal: legal, higher: higher, apply: apply, settle: settle, atLeast: atLeast, chance: chance, read: read, bids: bids, natural: natural, acts: acts, step: step, E: E };
})();
if (typeof module !== 'undefined') module.exports = LD;
