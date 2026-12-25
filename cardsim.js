// ===================== CARD GAMES: LOOKING AHEAD (v87) =====================
// Shared by spades, hearts and Daihinmin. Nobody can see the other hands, so to price a card we deal the unseen cards out many times,
// in ways that fit everything seen so far, play each deal to the end, and average. The bots choose this way and so does the coach.
// Cards are numbers: rank * 4 + suit. Rank 0 is a 2 and 12 an ace. Suits: 0 spades, 1 hearts, 2 diamonds, 3 clubs. 52 is the joker.
var CS = (function () {
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function deal(n) { var d = []; for (var i = 0; i < n; i++) d.push(i); shuffle(d); var h = [[], [], [], []]; d.forEach(function (c, k) { h[k % 4].push(c); }); return h; }
  // hands out unseen cards: need[p] each, and only where can(p, card). Hardest cards to place go first
  function spread(cards, need, can) {
    for (var t = 0; t < 12; t++) {
      var left = need.slice(), out = [[], [], [], []], ok = true, list = shuffle(cards.slice()).map(function (c) { var n = 0; for (var p = 0; p < 4; p++) if (need[p] && can(p, c)) n++; return [c, n]; }).sort(function (a, b) { return a[1] - b[1]; });
      for (var i = 0; i < list.length && ok; i++) { var c = list[i][0], sum = 0, p; for (p = 0; p < 4; p++) if (left[p] && can(p, c)) sum += left[p]; if (!sum) { ok = false; break; } var k = rnd(sum); for (p = 0; p < 4; p++) if (left[p] && can(p, c)) { k -= left[p]; if (k < 0) break; } out[p].push(c); left[p]--; }
      if (ok) return out;
    }
    var h = [[], [], [], []], q = 0; shuffle(cards.slice()).forEach(function (c) { while (h[q].length >= need[q]) q++; h[q].push(c); }); return h; // nothing fits: ignore what was seen
  }
  // prices each choice on the same deals. E: { hide(G, p), copy(G), apply(G, a), run(G), util(G, p) }. Stops at n deals or after ms
  function price(E, G, p, acts, n, ms) {
    var t0 = Date.now(), s = acts.map(function () { return []; }), i, k;
    for (i = 0; i < n && (i < 8 || !ms || Date.now() - t0 < ms); i++) { var H = E.hide(G, p); for (k = 0; k < acts.length; k++) { var X = E.copy(H); E.apply(X, acts[k]); E.run(X); s[k].push(E.util(X, p)); } }
    var o = acts.map(function (a, j) { return { a: a, s: s[j], m: mean(s[j]) }; }).sort(function (a, b) { return b.m - a.m; });
    o.forEach(function (x) { var d = x.s.map(function (v, j) { return o[0].s[j] - v; }), m = mean(d); x.gap = m; x.se = Math.sqrt(mean(d.map(function (v) { return (v - m) * (v - m); })) / Math.max(1, d.length - 1)); }); // gap: how much worse than the best, and how sure
    return o;
  }
  function mean(a) { var t = 0; for (var i = 0; i < a.length; i++) t += a[i]; return a.length ? t / a.length : 0; }
  // a bot's skill, 1 to 8: how many deals it imagines, and how often it just plays what looks natural
  function skill(lv) { return { n: Math.round(4 + lv * lv * .7), slip: Math.max(0, (8 - lv) * .09) }; }
  return { rnd: rnd, shuffle: shuffle, deal: deal, spread: spread, price: price, mean: mean, skill: skill };
})();
if (typeof module !== 'undefined') module.exports = CS;
