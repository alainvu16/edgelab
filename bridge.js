// ===================== BRIDGE: RULES, BIDDING AND PLAY (v93) =====================
// Scoring from pagat.com/auctionwhist/bridge.html (duplicate). Seats: 0 you, 1 left, 2 partner, 3 right. Cards as in cards-app.js (suits 0 spades, 1 hearts, 2 diamonds, 3 clubs).
// A call is 0 pass, 1 to 35 a bid (level by level, clubs diamonds hearts spades no trump), 36 double.
// Bidding is a list of rules that everyone can read. The same rule that makes a bot bid tells the others what the bid means, so bots, coach and explanations always agree.
// G: h, dealer, vul (who is vulnerable: bit 1 your side, bit 2 theirs), calls [[seat, call]], ph 'bid' 'play' 'done', cur, con { lv, st, by, x }, t the trick, won per side, out, last, no (suits a seat has run out of), hand, res.
var BR = (function () {
  var CS = typeof module !== 'undefined' ? require('./cardsim.js') : window.CS, HANDS = 4, SU = [3, 2, 1, 0], VUL = [0, 1, 2, 3]; // strain to suit
  function rk(c) { return c >> 2; } function su(c) { return c & 3; } function lvl(c) { return Math.floor((c - 1) / 5) + 1; } function st(c) { return (c - 1) % 5; } function bid(l, s) { return (l - 1) * 5 + s + 1; }
  function sorted(h, tr) { var ord = [0, 1, 3, 2]; if (tr > 0) ord = { 1: [1, 0, 2, 3], 2: [2, 0, 1, 3], 3: [3, 1, 0, 2] }[tr]; /* trumps first, black and red in turn */ return h.slice().sort(function (a, b) { return ord.indexOf(su(a)) - ord.indexOf(su(b)) || b - a; }); }
  function hcp(h) { var t = 0; for (var i = 0; i < h.length; i++) t += Math.max(0, rk(h[i]) - 8); return t; } // jack 1, queen 2, king 3, ace 4
  function look(h) { var n = [0, 0, 0, 0], top = [0, 0, 0, 0], p = hcp(h), x = 0, i; for (i = 0; i < h.length; i++) { n[su(h[i])]++; top[su(h[i])] += Math.max(0, rk(h[i]) - 8); } for (i = 0; i < 4; i++) x += Math.max(0, n[i] - 4); return { h: p, t: p + x, n: n, top: top, bal: Math.min.apply(0, n) > 1 && n.filter(function (k) { return k === 2; }).length < 2 }; } // t: a point for each card past four in a suit

  // ---------- what every bid means ----------
  function blank() { return [0, 1, 2, 3].map(function () { return { lo: 0, hi: 37, n: [0, 0, 0, 0] }; }); }
  function rules(calls, p, I) { // the calls that make sense here, best first: { c, h or t [low, high], n least cards per suit, bal, stop }
    var o = [], q = (p + 2) % 4, top = 0, by = -1, x = 0, mine = [], his = [], foe = [], i; calls.forEach(function (k) { if (k[1] && k[1] < 36) { top = k[1]; by = k[0]; x = 0; (k[0] === p ? mine : k[0] === q ? his : foe).push(k[1]); } else if (k[1] === 36) x = 1; });
    var P = I[q], fs = foe.length && st(foe[foe.length - 1]) < 4 ? SU[st(foe[foe.length - 1])] : -1; function n(s, k) { var a = [0, 0, 0, 0]; if (s < 4) a[SU[s]] = k; return a; } function add(l, s, r) { if (l > 7 || bid(l, s) <= top) return; r.c = bid(l, s); r.n = r.n || [0, 0, 0, 0]; o.push(r); } function low(s) { var l = Math.max(1, lvl(top || 1)); return bid(l, s) > top ? l : l + 1; }
    function pass() { o.push({ c: 0, n: [0, 0, 0, 0] }); return o; }
    if (!mine.length && !his.length) {
      if (!foe.length) { // opening
        add(1, 4, { h: [15, 17], bal: 1 }); add(2, 4, { h: [20, 22], bal: 1 }); add(3, 4, { h: [23, 27], bal: 1 }); [3, 2].forEach(function (s) { add(1, s, { t: [13, 37], n: n(s, 5), big: 1 }); }); add(1, 1, { t: [13, 37], n: n(1, 4), big: 1 }); add(1, 0, { t: [13, 37], n: n(0, 3), big: 1 }); add(1, 1, { t: [13, 37], n: n(1, 3) });
        [3, 2, 1, 0].forEach(function (s) { add(3, s, { h: [5, 10], n: n(s, 7) }); }); [3, 2, 1].forEach(function (s) { add(2, s, { h: [6, 10], n: n(s, 6) }); }); return pass();
      }
      if (top < 16) { if (lvl(top) === 1) add(1, 4, { h: [15, 18], bal: 1, stop: fs }); [3, 2, 1, 0].forEach(function (s) { var l = low(s); if (l < 3) add(l, s, { h: [l === 1 ? 8 : 11, 17], n: n(s, l === 1 ? 5 : top > 5 ? 6 : 5), big: 1 }); }); } dbl(); return pass();
    }
    if (!mine.length) { // answering partner
      var a = his[his.length - 1], s = st(a), l = lvl(a), over = foe.length && foe[0] < his[0]; if (his.length === 1) {
        if (a === 5 || (s === 4 && l === 1)) { [3, 2].forEach(function (m) { add(4, m, { t: [10, 16], n: n(m, 6) }); add(3, m, { h: [10, 17], n: n(m, 5), force: 1 }); }); add(6, 4, { h: [18, 40] }); add(3, 4, { h: [10, 17] }); [3, 2].forEach(function (m) { add(2, m, { h: [0, 7], n: n(m, 5) }); }); add(2, 4, { h: [8, 9] }); return pass(); }
        if (s === 4) { [3, 2].forEach(function (m) { add(4, m, { t: [4, 12], n: n(m, 6) }); }); add(6, 4, { h: [13, 40] }); add(3, 4, { h: [4, 12] }); return pass(); }
        if (l > 1 && !foe.length) { if (s > 1) add(4, s, { t: [15, 40], n: n(s, l === 3 ? 2 : 3) }); add(3, 4, { h: [16, 40], bal: 1 }); if (l === 2) add(3, s, { t: [8, 14], n: n(s, 3) }); return pass(); }
        var up = over ? 2 : 0; if (s > 1) { add(4, s, { t: [13 + up, 18], n: n(s, 3) }); add(3, s, { t: [10 + up, 12 + up], n: n(s, l > 1 ? 3 : 4) }); add(2, s, { t: [6 + up, 9 + up], n: n(s, 3) }); }
        [2, 3].forEach(function (m) { if (m !== s && low(m) === 1) add(1, m, { t: [6 + up, 37], n: n(m, over ? 5 : 4), force: 1, big: 1 }); }); if (s === 0) add(1, 1, { t: [6, 37], n: n(1, 4), force: 1 });
        [0, 1, 2, 3].forEach(function (m) { if (m !== s && low(m) === 2) add(2, m, { t: [11 + up, 37], n: n(m, m === 2 ? 5 : 4), force: 1, big: 1 }); }); if (s < 2) { add(3, s, { t: [10 + up, 12 + up], n: n(s, 4) }); add(2, s, { t: [6 + up, 9 + up], n: n(s, 4) }); }
        add(3, 4, { h: [13 + up, 17], stop: fs, bal: 1 }); add(2, 4, { h: [11 + up, 12 + up], stop: fs, bal: 1 }); add(1, 4, { h: [6 + up, 10 + up], stop: fs }); dbl(); return pass(); }
    }
    if (mine.length === 1 && his.length === 1 && his[0] > mine[0] && I[p].opened) { // opener's second bid
      var m1 = st(mine[0]), r = his[0], rs = st(r), rl = lvl(r), raise = rs === m1; if (raise) { if (m1 > 1) { add(4, m1, { t: rl === 2 ? [18, 37] : [15, 37] }); if (rl === 2) add(3, m1, { t: [16, 17] }); } else { add(3, 4, { h: rl === 2 ? [18, 37] : [15, 37], bal: 1 }); } return pass(); }
      if (rs === 4 && m1 < 4) { add(3, 4, { h: rl === 1 ? [19, 37] : [14, 37] }); if (rl === 1) add(2, 4, { h: [17, 18], bal: 1 }); add(low(m1), m1, { t: [13, 37], n: n(m1, 6) }); if (rl === 1) for (i = m1 - 1; i >= 0; i--) add(2, i, { t: [13, 18], n: n(i, 4) }); return pass(); }
      if (m1 < 4 && P.force) { if (rs > 1) { add(4, rs, { t: [19, 37], n: n(rs, 4) }); if (rl === 1) add(3, rs, { t: [16, 18], n: n(rs, 4) }); add(rl === 1 ? 2 : 3, rs, { t: [13, rl === 1 ? 15 : 18], n: n(rs, rl === 1 ? 4 : 3) }); }
        if (rl === 1) { for (i = rs + 1; i < 4; i++) if (i !== m1) add(1, i, { t: [13, 18], n: n(i, 4) }); add(2, 4, { h: [18, 19], bal: 1 }); add(1, 4, { h: [11, 14], bal: 1 }); add(3, m1, { t: [16, 37], n: n(m1, 6) }); } else { add(3, 4, { h: [15, 37], bal: 1 }); add(2, 4, { h: [11, 14], bal: 1 }); } add(low(m1), m1, { t: [13, 18], n: n(m1, 6) }); for (i = 3; i >= 0; i--) if (i !== m1 && i !== rs) add(low(i), i, { t: [low(i) > 2 ? 16 : 13, 37], n: n(i, 4) }); add(low(m1), m1, { t: [13, 37], n: n(m1, 5) }); add(low(4), 4, { h: [0, 40] }); return pass(); }
    }
    // everything later: add up what both hands have shown and place the contract
    var L = P.lo, mid = (P.lo + Math.min(P.hi, P.lo + 4)) / 2, cur = by === p || by === q ? st(top) : -1, forced = P.force && his.length && his[his.length - 1] === top; [3, 2].forEach(function (m) { var k = P.n[SU[m]] ? Math.max(1, 8 - P.n[SU[m]]) : 7; add(6, m, { t: [33 - L, 40], n: n(m, k) }); if (!(cur === m && lvl(top) >= 4)) add(4, m, { t: [25 - L, 40], n: n(m, k) }); if (!(cur === m && lvl(top) >= 3)) add(3, m, { t: [Math.ceil(25 - mid), 24 - L], n: n(m, k) }); });
    add(6, 4, { h: [33 - L, 40] }); if (!(cur > 1 && lvl(top) === 4) && !(cur === 4 && lvl(top) >= 3)) add(3, 4, { h: [25 - L, 40], stop: fs }); if (cur === 4 && lvl(top) < 3 || cur < 2) add(2, 4, { h: [Math.ceil(25 - mid), 24 - L], stop: fs });
    if (cur >= 0 && cur < 4 && P.n[SU[cur]] > 0 && !forced && by === q) o.push({ c: 0, n: n(cur, Math.max(1, 7 - P.n[SU[cur]])) }); [3, 2, 1, 0].forEach(function (m) { var k = P.n[SU[m]] ? Math.max(2, 8 - P.n[SU[m]]) : 6; if (cur !== m && low(m) < 4) add(low(m), m, { t: [0, 40], n: n(m, k) }); }); if (forced) add(low(4), 4, { h: [0, 40] }); dbl(); return pass();
    function dbl() { if (by >= 0 && by % 2 !== p % 2 && !x && lvl(top) > 2) o.push({ c: 36, h: [Math.max(12, (lvl(top) > 3 ? 21 : 24) - P.lo), 40], n: [0, 0, 0, 0] }); }
  }
  function fits(r, f) { if (r.h && (f.h < r.h[0] || f.h > r.h[1])) return false; if (r.t && (f.t < r.t[0] || f.t > r.t[1])) return false; if (r.bal && !f.bal) return false; if (r.stop >= 0 && f.top[r.stop] < 2) return false; var b = -1; for (var s = 0; s < 4; s++) { if (f.n[s] < r.n[s]) return false; if (r.n[s]) b = s; } if (r.big && b >= 0) for (s = 0; s < 4; s++) if (f.n[s] > f.n[b] && (r.c > 5 || s !== 3 || f.n[s] > 4)) return false; return true; } // big: it has to be your longest suit
  function learn(calls) { // what each hand has shown so far, reading every call by the rules
    var I = blank(), done = []; calls.forEach(function (k) { var p = k[0], c = k[1], R = rules(done, p, I), m = R.filter(function (r) { return r.c === c; }), me = I[p]; if (c && c < 36 && !done.some(function (d) { return d[1] && d[1] < 36; })) me.opened = 1; me.force = 0;
      if (m.length && c) { var lo = 99, hi = 0, n = [9, 9, 9, 9], f = 1; m.forEach(function (r) { var a = r.h || (r.t ? [r.t[0] - (r.t[0] > 11 ? 2 : 1), r.t[1]] : [0, 40]); lo = Math.min(lo, a[0]); hi = Math.max(hi, a[1]); f = f && r.force; for (var s = 0; s < 4; s++) n[s] = Math.min(n[s], r.n[s]); }); me.lo = Math.max(me.lo, Math.min(lo, me.hi)); me.hi = Math.max(me.lo, Math.min(me.hi, hi)); for (var s = 0; s < 4; s++) me.n[s] = Math.max(me.n[s], n[s]); me.force = f ? 1 : 0; }
      else if (c && c < 36 && st(c) < 4) me.n[SU[st(c)]] = Math.max(me.n[SU[st(c)]], 4); // not in the rules: take it as natural
      else if (!c && !me.opened && me.lo === 0 && !done.some(function (d) { return d[1]; })) me.hi = Math.min(me.hi, 12); done.push(k); }); return I;
  }
  function system(G, p) { var f = look(G.h[p]), R = rules(G.calls, p, learn(G.calls)); for (var i = 0; i < R.length; i++) if (fits(R[i], f)) return R[i]; return { c: 0, n: [0, 0, 0, 0] }; }
  function means(calls, p, c) { return rules(calls, p, learn(calls)).filter(function (r) { return r.c === c; }); }

  // ---------- the deal ----------
  function create(lv) { return start({ lv: lv || [8, 8, 8, 8], hand: 0, imps: 0, dealer: CS.rnd(4), win: -1 }); }
  function start(G) { var d = []; for (var i = 0; i < 52; i++) d.push(i); d = CS.shuffle(d); G.h = [0, 1, 2, 3].map(function (p) { return sorted(d.slice(p * 13, p * 13 + 13)); }); G.all = G.h.map(function (h) { return h.slice(); }); G.hand++; if (G.hand > 1) G.dealer = (G.dealer + 1) % 4; G.vul = VUL[(G.hand - 1) % 4]; G.calls = []; G.cur = G.dealer; G.ph = 'bid'; G.con = null; G.t = []; G.won = [0, 0]; G.out = []; G.last = null; G.no = [0, 0, 0, 0]; G.res = null; return G; }
  function top(G) { for (var i = G.calls.length - 1, x = 0; i >= 0; i--) { if (G.calls[i][1] === 36) x = 1; else if (G.calls[i][1]) return { c: G.calls[i][1], by: G.calls[i][0], x: x }; } return null; }
  function legalCall(G, c) { var t = top(G); return c === 0 || (c === 36 ? !!t && !t.x && t.by % 2 !== G.cur % 2 : c > 0 && c < 36 && (!t || c > t.c)); }
  function tr(G) { return G.con && G.con.st < 4 ? SU[G.con.st] : -1; } function dummy(G) { return (G.con.by + 2) % 4; }
  function call(G, c) {
    G.calls.push([G.cur, c]); var n = G.calls.length, t = top(G); if (n > 3 && G.calls.slice(-3).every(function (k) { return !k[1]; })) { if (!t) { G.ph = 'done'; G.res = { pts: 0, made: 0, none: 1 }; return; } var by = G.calls.filter(function (k) { return k[1] && k[1] < 36 && k[0] % 2 === t.by % 2 && st(k[1]) === st(t.c); })[0][0]; G.con = { lv: lvl(t.c), st: st(t.c), by: by, x: t.x }; G.ph = 'play'; G.cur = (by + 1) % 4; if (tr(G) > 0) G.h = G.h.map(function (h) { return sorted(h, tr(G)); }); return; } G.cur = (G.cur + 1) % 4;
  }
  function legal(G) { var h = G.h[G.cur]; if (!G.t.length) return h; var s = su(G.t[0][1]), f = h.filter(function (c) { return su(c) === s; }); return f.length ? f : h; }
  function beats(G, a, b) { var t = tr(G); return su(a) === su(b) ? a > b : su(a) === t; } function best(G) { for (var i = 1, w = G.t[0]; i < G.t.length; i++) if (beats(G, G.t[i][1], w[1])) w = G.t[i]; return w; }
  function play(G, c) { var p = G.cur; G.h[p].splice(G.h[p].indexOf(c), 1); if (G.t.length && su(c) !== su(G.t[0][1])) G.no[p] |= 1 << su(G.t[0][1]); G.t.push([p, c]); G.out.push(c); if (G.t.length < 4) { G.cur = (p + 1) % 4; return; } var w = best(G)[0]; G.won[w % 2]++; G.last = { t: G.t, w: w }; G.t = []; G.cur = w; if (G.out.length === 52) finish(G); }
  function finish(G) { var d = G.con.by % 2, k = G.won[d]; G.ph = 'done'; G.res = { made: k - 6 - G.con.lv, pts: points(G.con, k, G.vul >> d & 1) * (d ? -1 : 1) }; }
  function points(c, k, v) { // for the side that plays it, with k tricks
    var n = k - 6 - c.lv, m = c.x ? 2 : 1, i; if (n < 0) { n = -n; if (!c.x) return -n * (v ? 100 : 50); for (var t = 0, i = 1; i <= n; i++) t += v ? (i === 1 ? 200 : 300) : i === 1 ? 100 : i < 4 ? 200 : 300; return -t; }
    var e = c.st < 2 ? 20 : 30, b = (c.lv * e + (c.st === 4 ? 10 : 0)) * m, r = b + (b >= 100 ? (v ? 500 : 300) : 50) + (c.x ? 50 : 0); if (c.lv === 6) r += v ? 750 : 500; if (c.lv === 7) r += v ? 1500 : 1000; return r + n * (c.x ? (v ? 200 : 100) : e);
  }
  var IMP = [20, 50, 90, 130, 170, 220, 270, 320, 370, 430, 500, 600, 750, 900, 1100, 1300, 1500, 1750, 2000, 2250, 2500, 3000, 3500, 4000]; function imps(d) { var a = Math.abs(d), n = 0; while (n < 24 && a >= IMP[n]) n++; return d < 0 ? -n : n; }
  function apply(G, a) { if (G.ph === 'bid') call(G, a.call); else play(G, a); }

  // ---------- quick play, used to finish imagined deals ----------
  function boss(G, c) { for (var x = c + 4; x < 52; x += 4) if (G.out.indexOf(x) < 0 && G.h[G.cur].indexOf(x) < 0) return false; return true; }
  function cheap(G, l) { var h = G.h[G.cur], n = [0, 0, 0, 0], t = tr(G); h.forEach(function (c) { n[su(c)]++; }); return l.slice().sort(function (a, b) { return (su(a) === t) * 60 - (su(b) === t) * 60 + rk(a) * 2 - n[su(a)] - rk(b) * 2 + n[su(b)]; })[0]; }
  function natural(G) {
    if (G.ph === 'bid') return { call: system(G, G.cur).c }; var L = legal(G), p = G.cur, t = tr(G), i; if (L.length === 1) return L[0]; var up = L.slice().sort(function (a, b) { return a - b; });
    if (!G.t.length) { var mine = p % 2 === G.con.by % 2, trumps = t < 0 ? [] : L.filter(function (c) { return su(c) === t; }), left = t < 0 ? 0 : 13 - G.out.filter(function (c) { return su(c) === t; }).length - trumps.length - (mine ? G.h[(p + 2) % 4].filter(function (c) { return su(c) === t; }).length : 0);
      if (mine && left > 0 && trumps.length > 1) return boss(G, trumps[0]) ? trumps[0] : trumps[trumps.length - 1]; var sure = L.filter(function (c) { return su(c) !== t && boss(G, c); }); if (sure.length && (G.out.length > 12 || mine)) return sure[CS.rnd(sure.length)];
      var n = [0, 0, 0, 0]; L.forEach(function (c) { n[su(c)] += 1; }); if (!mine && !G.out.length) { var I = G.shown || (G.shown = learn(G.calls)), q = I[(p + 2) % 4].n, b = q.indexOf(Math.max.apply(0, q)); if (q[b] > 3 && n[b] && b !== t) n[b] += 4; } if (t >= 0) n[t] = 0; if (mine) G.h[(p + 2) % 4].forEach(function (c) { if (su(c) !== t) n[su(c)]++; }); var s = -1; for (i = 0; i < 4; i++) if (L.some(function (c) { return su(c) === i; }) && (s < 0 || n[i] > n[s])) s = i; var o = L.filter(function (c) { return su(c) === s; }).sort(function (a, b) { return b - a; });
      if (o.length > 1 && rk(o[0]) > 7 && rk(o[0]) - rk(o[1]) === 1) return o[0]; return o[mine ? o.length - 1 : Math.min(3, o.length - 1)]; }
    var w = best(G), ours = w[0] % 2 === p % 2, win = up.filter(function (c) { return beats(G, c, w[1]); }), last = G.t.length === 3; if (!win.length) return cheap(G, L); if (ours && (last || G.t.length === 1 || boss(G, w[1]) || rk(w[1]) > 9)) return cheap(G, L);
    if (last) return win[0]; if (su(win[0]) !== su(G.t[0][1])) return win[0]; if (G.t.length === 1) { var x = win[win.length - 1]; return boss(G, x) && rk(x) === 12 && CS.rnd(2) ? x : rk(w[1]) > 8 ? win[0] : cheap(G, L); } var hi = win[win.length - 1], j = win.length - 1; while (j > 0 && (win[j - 1] >> 2) === (win[j] >> 2) - 1) j--; return rk(hi) > rk(w[1]) ? win[j] : cheap(G, L);
  }

  // ---------- looking ahead ----------
  function copy(G) { return { h: G.h.map(function (x) { return x.slice(); }), dealer: G.dealer, vul: G.vul, calls: G.calls.slice(), ph: G.ph, cur: G.cur, con: G.con, t: G.t.slice(), won: G.won.slice(), out: G.out.slice(), last: G.last, no: G.no.slice(), res: G.res, lv: G.lv, shown: G.shown, hand: G.hand, imps: 0, win: -1 }; }
  function sees(G, p) { var o = [p]; if (G.ph === 'play' && (G.out.length || p === dummy(G))) o.push(dummy(G)); if (G.ph === 'play' && p % 2 === G.con.by % 2) o = [G.con.by, dummy(G)]; return o; } // whose cards you can see
  function hide(G, p) { // the hidden cards dealt again so they fit the bidding and what's been played: the best of a few tries
    var X = copy(G), see = sees(G, p), un = [], who = [0, 1, 2, 3].filter(function (q) { return see.indexOf(q) < 0; }), I = G.shown || (G.shown = learn(G.calls)), bestV = 1e9, keep = null, had = [[], [], [], []]; who.forEach(function (q) { un = un.concat(G.h[q]); }); if (G.last || G.t.length) seenBy(G, had);
    for (var k = 0; k < 14 && bestV > 0; k++) {
      var d = CS.shuffle(un), hs = {}, bad = 0; who.forEach(function (q) { hs[q] = []; }); d.sort(function (a, b) { return open(b) - open(a); }); function open(c) { var n = 0; who.forEach(function (q) { if (G.no[q] >> su(c) & 1) n++; }); return n; }
      for (var i = 0; i < d.length; i++) { var c = d[i], f = who.filter(function (q) { return hs[q].length < G.h[q].length && !(G.no[q] >> su(c) & 1); }); if (!f.length) { f = who.filter(function (q) { return hs[q].length < G.h[q].length; }); bad += 9; } var tot = 0, r; f.forEach(function (q) { tot += G.h[q].length - hs[q].length; }); r = CS.rnd(tot); for (var j = 0; j < f.length; j++) { r -= G.h[f[j]].length - hs[f[j]].length; if (r < 0) break; } hs[f[j]].push(c); }
      who.forEach(function (q) { var full = hs[q].concat(had[q]), a = look(full); bad += Math.max(0, I[q].lo - a.h) + Math.max(0, a.h - I[q].hi); for (var s = 0; s < 4; s++) bad += 2 * Math.max(0, I[q].n[s] - a.n[s]); }); if (bad < bestV) { bestV = bad; keep = hs; }
    } who.forEach(function (q) { X.h[q] = keep[q]; }); return X;
  }
  function seenBy(G, had) { var i = 0, lead = (G.con.by + 1) % 4, o = G.out; while (i < o.length) { var t = []; for (var k = 0; k < 4 && i < o.length; k++, i++) { var p = (lead + k) % 4; t.push([p, o[i]]); had[p].push(o[i]); } if (t.length === 4) { var w = t[0]; t.forEach(function (x) { if (beats(G, x[1], w[1])) w = x; }); lead = w[0]; } } }
  function run(G) { var n = 0; while (G.ph !== 'done' && n++ < 200) apply(G, natural(G)); } function util(G, p) { return !G.res ? 0 : G.res.pts * (p % 2 ? -1 : 1); }
  var E = { hide: hide, copy: copy, apply: apply, run: run, util: util };
  function wide(G) { // cards worth comparing: of touching cards only one
    var L = legal(G).slice().sort(function (a, b) { return a - b; }), gone = {}; G.out.forEach(function (c) { gone[c] = 1; }); return L.filter(function (c, i) { for (var x = c + 4; x < 52 && su(x) === su(c); x += 4) { if (L.indexOf(x) >= 0) return false; if (!gone[x]) return true; } return true; });
  }
  function step(G, ms) { var p = G.cur, k = CS.skill(G.lv[p]), a; if (G.ph === 'bid') a = { call: system(G, p).c }; else { var L = wide(G); a = L.length === 1 ? L[0] : G.lv[p] < 3 || Math.random() < k.slip ? natural(G) : CS.price(E, G, p, L, k.n, ms || 0)[0].a; } apply(G, a); return a; }
  function other(G, ms) { // the same deal with four bots: what your result is compared with
    var X = start({ lv: [6, 6, 6, 6], hand: 0, imps: 0, dealer: G.dealer, win: -1 }), t0 = Date.now(); X.h = G.all.map(function (h) { return h.slice(); }); X.vul = G.vul; X.dealer = X.cur = G.dealer; while (X.ph !== 'done') { if (X.ph === 'bid' || Date.now() - t0 > ms) apply(X, natural(X)); else { var L = wide(X); apply(X, L.length === 1 ? L[0] : CS.price(E, X, X.cur, L, 16, 14)[0].a); } } return { pts: X.res.pts, con: X.con, made: X.res.made };
  }
  return { HANDS: HANDS, SU: SU, rk: rk, su: su, lvl: lvl, st: st, bid: bid, look: look, hcp: hcp, sorted: sorted, rules: rules, learn: learn, system: system, means: means, fits: fits, create: create, start: start, top: top, legalCall: legalCall, legal: legal, wide: wide, tr: tr, dummy: dummy, beats: beats, best: best, boss: boss, points: points, imps: imps, apply: apply, natural: natural, sees: sees, E: E, step: step, other: other };
})();
if (typeof module !== 'undefined') module.exports = BR;
