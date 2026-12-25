// ===================== SPADES AND HEARTS: RULES AND BOTS (v87) =====================
// You are seat 0; play goes 0, 1, 2, 3. In spades 0 and 2 are partners. No screen code here (cards-app.js draws it), so it also runs in Node.
// G: h hands, cur whose move, t the trick so far [[seat, card]], out cards already played, won tricks, pts points taken this hand (hearts),
//    no[p] suits seat p has shown it doesn't have, bid, ph 'bid' 'pass' 'play' 'done', score, bags, to where passed cards went.
var TK = (function () {
  var CS = typeof module !== 'undefined' ? require('./cardsim.js') : window.CS, QS = 40, C2 = 3;
  function su(c) { return c & 3; } function rk(c) { return c >> 2; }
  function pv(c) { return su(c) === 1 ? 1 : c === QS ? 13 : 0; }
  function create(g, o) { o = o || {}; return start({ g: g, lv: o.lv || [8, 8, 8, 8], score: g === 'spades' ? [0, 0] : [0, 0, 0, 0], bags: [0, 0], hand: 0, dealer: o.dealer === undefined ? CS.rnd(4) : o.dealer, win: -1 }); }
  function start(G) { // deals the next hand
    G.h = CS.deal(52).map(sorted); G.hand++; G.dealer = (G.dealer + 1) % 4; G.t = []; G.out = []; G.won = [0, 0, 0, 0]; G.pts = [0, 0, 0, 0]; G.no = [0, 0, 0, 0]; G.bid = [-1, -1, -1, -1]; G.open = false; G.last = null; G.sent = [null, null, null, null]; G.gain = null;
    G.cur = (G.dealer + 1) % 4; G.dir = G.g === 'hearts' ? [1, 3, 2, 0][(G.hand - 1) % 4] : 0; G.ph = G.g === 'spades' ? 'bid' : G.dir ? 'pass' : 'play'; if (G.ph === 'play') lead2(G); return G;
  }
  function lead2(G) { for (var p = 0; p < 4; p++) if (G.h[p].indexOf(C2) >= 0) G.cur = p; }
  function sorted(h) { var o = [0, 1, 3, 2]; return h.slice().sort(function (a, b) { return o.indexOf(su(a)) - o.indexOf(su(b)) || b - a; }); }
  function nTricks(G) { return G.won[0] + G.won[1] + G.won[2] + G.won[3]; }

  // ---------- what may be played ----------
  function legal(G, p) {
    var h = G.h[p], s, o; if (G.t.length) { s = su(G.t[0][1]); o = h.filter(function (c) { return su(c) === s; }); if (o.length) return o; if (G.g === 'hearts' && !G.out.length) { o = h.filter(function (c) { return !pv(c); }); return o.length ? o : h; } return h; }
    if (G.g === 'hearts' && !G.out.length) return [C2];
    if (G.open) return h; s = G.g === 'spades' ? 0 : 1; o = h.filter(function (c) { return su(c) !== s; }); return o.length ? o : h; // spades or hearts can't be led until one has been thrown
  }
  function beats(G, a, b) { return su(a) === su(b) ? a > b : G.g === 'spades' && su(a) === 0; } // a played after b
  function winner(G) { var w = G.t[0]; for (var i = 1; i < G.t.length; i++) if (beats(G, G.t[i][1], w[1])) w = G.t[i]; return w; }

  // ---------- doing it. a: a card, or in the bidding { bid }, or in the passing { p, pass: [3 cards] } ----------
  function apply(G, a) {
    if (G.ph === 'bid') { G.bid[G.cur] = a.bid; G.cur = (G.cur + 1) % 4; if (G.bid.every(function (b) { return b >= 0; })) G.ph = 'play'; return; }
    if (G.ph === 'pass') { G.sent[a.p] = a.pass; if (G.sent.every(Boolean)) { G.sent.forEach(function (x, p) { G.h[p] = G.h[p].filter(function (c) { return x.indexOf(c) < 0; }); }); G.sent.forEach(function (x, p) { var q = (p + G.dir) % 4; G.h[q] = sorted(G.h[q].concat(x)); }); G.ph = 'play'; lead2(G); } return; }
    var p = G.cur, h = G.h[p]; h.splice(h.indexOf(a), 1); if (G.t.length && su(a) !== su(G.t[0][1])) G.no[p] |= 1 << su(G.t[0][1]); if (su(a) === (G.g === 'spades' ? 0 : 1)) G.open = true; G.t.push([p, a]); G.out.push(a);
    if (G.t.length < 4) { G.cur = (p + 1) % 4; return; }
    var w = winner(G)[0]; G.won[w]++; if (G.g === 'hearts') for (var i = 0; i < 4; i++) G.pts[w] += pv(G.t[i][1]); G.last = { t: G.t, w: w }; G.t = []; G.cur = w; if (!h.length && !G.h[(p + 1) % 4].length) finish(G);
  }
  function handScore(G) { // what the hand is worth. Spades: [us, them] with bags apart. Hearts: points each
    if (G.g === 'hearts') { var m = G.pts.indexOf(26); return m >= 0 ? [0, 1, 2, 3].map(function (p) { return p === m ? 0 : 26; }) : G.pts.slice(); }
    return [0, 1].map(function (k) { var a = k, b = k + 2, x = { pts: 0, bags: 0 }, need = 0, got = 0; [a, b].forEach(function (p) { if (G.bid[p] === 0) { x.pts += G.won[p] ? -100 : 100; } need += G.bid[p]; got += G.won[p]; }); // a nil that takes tricks still helps its partner
      if (need) { if (got >= need) { x.pts += 10 * need + (got - need); x.bags = got - need; } else x.pts -= 10 * need; } else x.bags = got; return x; });
  }
  function finish(G) {
    var s = handScore(G); G.ph = 'done'; G.gain = s;
    if (G.g === 'hearts') { s.forEach(function (x, p) { G.score[p] += x; }); if (Math.max.apply(0, G.score) >= 50) { var lo = Math.min.apply(0, G.score); if (G.score.filter(function (x) { return x === lo; }).length === 1) G.win = G.score.indexOf(lo); } return; }
    s.forEach(function (x, k) { G.score[k] += x.pts; G.bags[k] += x.bags; if (G.bags[k] >= 10) { G.bags[k] -= 10; G.score[k] -= 100; x.over = true; } });
    if ((G.score[0] >= 250 || G.score[1] >= 250 || G.score[0] <= -200 || G.score[1] <= -200) && G.score[0] !== G.score[1]) G.win = G.score[0] > G.score[1] ? 0 : 1;
  }

  // ---------- quick, sensible play: what everyone does in an imagined deal ----------
  function low(a) { var b = a[0]; for (var i = 1; i < a.length; i++) if (rk(a[i]) < rk(b)) b = a[i]; return b; }
  function high(a) { var b = a[0]; for (var i = 1; i < a.length; i++) if (rk(a[i]) > rk(b)) b = a[i]; return b; }
  function boss(G, p, c) { for (var x = c + 4; x < 52; x += 4) if (G.out.indexOf(x) < 0 && G.h[p].indexOf(x) < 0) return false; return true; } // nothing higher left in the suit
  function natural(G) { return G.g === 'spades' ? spade(G) : heart(G); }
  function spade(G) {
    var p = G.cur, L = legal(G, p), q = (p + 2) % 4; if (L.length === 1) return L[0];
    var team = G.bid[p] + G.bid[q], got = G.won[p] + G.won[q], nil = G.bid[p] === 0 && !G.won[p], want = got < team || team <= 0, side = L.filter(function (c) { return su(c) !== 0; });
    var foe = [(p + 1) % 4, (p + 3) % 4].filter(function (k) { return G.bid[k] === 0 && !G.won[k]; })[0]; // someone to push off their nil: lead low, and stay under them
    if (foe !== undefined && !nil) { if (!G.t.length) return low(side.length ? side : L); var w0 = winner(G); if (w0[0] === foe) { var u = L.filter(function (c) { return !beats(G, c, w0[1]); }); if (u.length) return high(u); } else if (G.t.length < 3 && !G.t.some(function (x) { return x[0] === foe; })) return low(L); }
    if (!G.t.length) { if (nil) return low(L); if (want) { var b = (side.length ? side : L).filter(function (c) { return boss(G, p, c); }); if (b.length) return b[CS.rnd(b.length)]; } return low(side.length ? side : L); }
    var w = winner(G), up = L.filter(function (c) { return beats(G, c, w[1]); }), dn = L.filter(function (c) { return !beats(G, c, w[1]); }), pal = w[0] === q, nilPal = G.bid[q] === 0 && !G.won[q];
    if (nil) return dn.length ? (su(dn[0]) === su(G.t[0][1]) ? high(dn) : throwAway(dn)) : low(up);
    if (pal && nilPal && up.length) return low(up); // cover a partner who bid nil
    if (!up.length) return throwLow(dn); if (pal && (G.t.length === 3 || rk(w[1]) >= 10)) return dn.length ? throwLow(dn) : low(up);
    if (!want && dn.length) return high(dn); if (G.t.length === 3) return cheap(up); if (G.t.length === 1 && su(up[0]) === su(w[1]) && !boss(G, p, high(up))) return dn.length ? throwLow(dn) : low(up);
    return su(up[0]) === su(w[1]) ? high(up) : cheap(up);
  }
  function cheap(a) { return low(a); }
  function throwLow(a) { var s = a.filter(function (c) { return su(c) !== 0; }); return low(s.length ? s : a); }
  function throwAway(a) { var s = a.filter(function (c) { return su(c) === 0; }); return high(s.length ? s : a); }
  function heart(G) {
    var p = G.cur, L = legal(G, p); if (L.length === 1) return L[0]; var qOut = G.out.indexOf(QS) < 0 && G.h[p].indexOf(QS) < 0;
    if (!G.t.length) { var s = L.filter(function (c) { return !(su(c) === 0 && (c === QS || (qOut && rk(c) > 10))); }); return low(s.length ? s : L); }
    var w = winner(G), f = su(G.t[0][1]);
    if (su(L[0]) !== f || !L.some(function (c) { return su(c) === f; })) { if (L.indexOf(QS) >= 0) return QS; if (qOut) { var ak = L.filter(function (c) { return c > QS + 3 && su(c) === 0; }); if (ak.length) return ak[0]; } var hh = L.filter(function (c) { return su(c) === 1; }); return hh.length && rk(high(hh)) > 6 ? high(hh) : high(L); }
    var dn = L.filter(function (c) { return !beats(G, c, w[1]); }); if (dn.length) { if (dn.indexOf(QS) >= 0) return QS; return high(dn); }
    var safe = L.filter(function (c) { return c !== QS; }); if (!safe.length) return L[0]; var pt = G.t.reduce(function (a, x) { return a + pv(x[1]); }, 0); return G.t.length === 3 || (!pt && nTricks(G) < 2) ? high(safe.filter(function (c) { return !(qOut && f === 0 && rk(c) > 10 && G.t.length < 3); }).length && f === 0 && G.t.length < 3 ? safe.filter(function (c) { return !(qOut && rk(c) > 10); }) : safe) : low(safe);
  }

  // ---------- imagining the hidden cards ----------
  var E = {
    copy: function (G) { return { g: G.g, h: [G.h[0].slice(), G.h[1].slice(), G.h[2].slice(), G.h[3].slice()], cur: G.cur, t: G.t.slice(), out: G.out.slice(), won: G.won.slice(), pts: G.pts.slice(), no: G.no.slice(), bid: G.bid.slice(), ph: G.ph, open: G.open, dir: G.dir, sent: G.sent.slice(), score: G.score.slice(), bags: G.bags.slice(), win: -1, last: null }; },
    hide: function (G, p) {
      var X = E.copy(G), mine = G.h[p], un = [], fix = {}, c, q = (p + G.dir) % 4, need = [0, 1, 2, 3].map(function (k) { return k === p ? 0 : G.h[k].length; });
      if (G.ph === 'play' && G.sent[p] && G.dir) G.sent[p].forEach(function (x) { if (G.h[q].indexOf(x) >= 0) { fix[x] = 1; need[q]--; } }); // you know where the cards you passed are
      for (c = 0; c < 52; c++) if (mine.indexOf(c) < 0 && G.out.indexOf(c) < 0 && !fix[c]) un.push(c);
      if (G.ph === 'pass') X.sent = [null, null, null, null];
      var o = CS.spread(un, need, function (k, x) { return !(G.no[k] >> su(x) & 1); }); for (var k = 0; k < 4; k++) if (k !== p) X.h[k] = o[k]; for (c in fix) X.h[q].push(+c); return X;
    },
    apply: apply,
    run: function (G) { if (G.ph === 'bid') while (G.ph === 'bid') apply(G, { bid: G.h[G.cur] && count(G.h[G.cur]) }); if (G.ph === 'pass') for (var p = 0; p < 4; p++) if (!G.sent[p]) apply(G, { p: p, pass: passes(G.h[p])[0] }); while (G.ph === 'play') apply(G, natural(G)); },
    util: function (G, p) { var s = G.gain; if (G.g === 'hearts') return s[p] === 0 && G.pts[p] === 26 ? 26 : -s[p]; var k = p % 2; return s[k].pts - 6 * s[k].bags - s[1 - k].pts + 6 * s[1 - k].bags; } // an extra trick is 1 point now and a tenth of a 100-point penalty later
  };
  function count(h) { // the tricks a hand should take, counted the way people do: high cards that will stand up, and long spades
    var n = 0; for (var s = 0; s < 4; s++) { var x = h.filter(function (c) { return su(c) === s; }).map(rk), l = x.length; if (x.indexOf(12) >= 0) n += s && l > 6 ? .5 : 1; if (x.indexOf(11) >= 0) n += l === 1 ? .2 : s && l > 5 ? .3 : .75; if (x.indexOf(10) >= 0 && l > 2) n += s ? .25 : .6; if (!s && l > 3) n += (l - 3) * .9; if (s && l < 2) n += Math.min(2 - l, 1) * .45 * (h.filter(function (c) { return su(c) === 0; }).length > 1 ? 1 : 0); }
    return Math.max(1, Math.min(13, Math.round(n - .15)));
  }
  function passes(h) { // sensible ways to pass three cards, most natural first
    function by(f) { return h.slice().sort(function (a, b) { return f(b) - f(a); }).slice(0, 3); }
    var sp = h.filter(function (c) { return su(c) === 0; }), lowS = sp.filter(function (c) { return c < QS; }).length, len = [0, 1, 2, 3].map(function (s) { return h.filter(function (c) { return su(c) === s; }).length; });
    function risk(c) { var s = su(c), r = rk(c); return s === 0 ? (r >= 10 ? (lowS >= 4 ? 2 : c === QS ? 20 : 16) : -4) : s === 1 ? r * .9 + (len[1] < 4 ? 2 : 0) : r * .8; }
    var o = [by(risk), by(function (c) { return rk(c); }), by(function (c) { return risk(c) + (su(c) > 1 && len[su(c)] <= 3 ? 7 : 0); }), by(function (c) { return risk(c) + (su(c) === 2 && len[2] <= 4 ? 9 : 0); }), by(function (c) { return risk(c) + (su(c) === 3 && len[3] <= 4 ? 9 : 0); }), by(function (c) { return su(c) === 1 ? 20 + rk(c) : risk(c); })], seen = {};
    return o.filter(function (x) { var k = x.slice().sort().join(); return !seen[k] && (seen[k] = 1); });
  }
  // how many tricks a hand really takes, and how often none, playing it out n times
  function tricksOf(G, p, n, nil) { var t = []; for (var i = 0; i < n; i++) { var X = E.hide(G, p); for (var k = 0; k < 4; k++) if (X.bid[k] < 0) X.bid[k] = k === p ? (nil ? 0 : count(X.h[p])) : count(X.h[k]); X.ph = 'play'; X.cur = (G.dealer + 1) % 4; E.run(X); t.push(X.won[p]); } return t; }
  function bidFor(G, p, n) { // the best bid, and what nil would do
    var t = tricksOf(G, p, n), z = tricksOf(G, p, n, true), m = CS.mean(t), nil = z.filter(function (x) { return !x; }).length / n; return { bid: Math.max(1, Math.round(m - .15)), mean: m, nil: nil, go: nil * 200 - 100 > m * 10 + 25 };
  }
  function moves(G, p) { return legal(G, p); }
  function think(G, ms) { // what the seat to move does, at its level. For passing, call with G.cur set to the seat
    var p = G.cur, k = CS.skill(G.lv[p]);
    if (G.ph === 'bid') { var b = bidFor(G, p, 10 + k.n); return { bid: b.go && G.lv[p] > 2 ? 0 : b.bid }; }
    if (Math.random() < k.slip) return natural(G); var L = moves(G, p); if (L.length === 1) return L[0]; return CS.price(E, G, p, L, k.n, ms || 0)[0].a;
  }
  function passFor(G, p, n) { return CS.price(E, G, p, passes(G.h[p]).map(function (x) { return { p: p, pass: x }; }), n || 12); }
  function step(G, ms) { if (G.ph === 'pass') { for (var p = 0; p < 4; p++) if (!G.sent[p]) { apply(G, passFor(G, p, CS.skill(G.lv[p]).n)[0].a); return; } } else apply(G, think(G, ms)); }
  return { QS: QS, su: su, rk: rk, pv: pv, create: create, start: start, legal: legal, beats: beats, winner: winner, apply: apply, natural: natural, think: think, passFor: passFor, passes: passes, bidFor: bidFor, count: count, boss: boss, handScore: handScore, sorted: sorted, step: step, E: E, nTricks: nTricks };
})();
if (typeof module !== 'undefined') module.exports = TK;
