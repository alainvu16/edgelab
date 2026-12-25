// ===================== CATAN: THE GAME AND THE BOTS (v82) =====================
// The rules of the 4-player base game and the bots that play it. No screen code here (that is catan-app.js), so tests can play thousands of games.
// A game is one plain object (G) that can be saved as it is. Everything that happens goes through apply(G, action), for you and the bots alike.
// Unofficial practice tool. Catan is a trademark of Catan GmbH, which has nothing to do with this app.
var CT = (function () {
  var RES = ['wood', 'brick', 'sheep', 'wheat', 'ore'], DEV = ['knight', 'point', 'roads', 'plenty', 'monopoly'];
  var COST = { R: [1, 1, 0, 0, 0], S: [1, 1, 1, 1, 0], C: [0, 0, 0, 2, 3], D: [0, 0, 1, 1, 1] };
  var N = 4, WIN = 10;
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sum(a) { return a[0] + a[1] + a[2] + a[3] + a[4]; }
  function dots(n) { return n ? 6 - Math.abs(7 - n) : 0; } // ways out of 36 to roll it

  // ---------- the board's shape: 19 hexes, 54 corners, 72 edges, 9 ports. x and y are in hex sizes ----------
  var HX = [], VX = [], ED = [], PORTS = [];
  (function () {
    var vi = {}, ei = {}, r3 = Math.sqrt(3);
    for (var r = -2; r <= 2; r++) for (var q = Math.max(-2, -2 - r); q <= Math.min(2, 2 - r); q++) HX.push({ x: r3 * (q + r / 2), y: 1.5 * r, v: [], q: q, r: r });
    HX.forEach(function (h, i) { for (var k = 0; k < 6; k++) { var a = Math.PI / 180 * (60 * k - 90), x = h.x + Math.cos(a), y = h.y + Math.sin(a), key = Math.round(x * 50) + ',' + Math.round(y * 50); if (!(key in vi)) { vi[key] = VX.length; VX.push({ x: x, y: y, h: [], e: [], n: [] }); } h.v.push(vi[key]); VX[vi[key]].h.push(i); } });
    HX.forEach(function (h) { for (var k = 0; k < 6; k++) { var a = h.v[k], b = h.v[(k + 1) % 6], key = Math.min(a, b) + '-' + Math.max(a, b); if (key in ei) { ED[ei[key]].hs++; continue; } ei[key] = ED.length; VX[a].e.push(ED.length); VX[b].e.push(ED.length); VX[a].n.push(b); VX[b].n.push(a); ED.push({ a: a, b: b, hs: 1 }); } });
    HX.forEach(function (h, i) { h.n = HX.map(function (o, j) { return j; }).filter(function (j) { var o = HX[j], d = Math.pow(o.x - h.x, 2) + Math.pow(o.y - h.y, 2); return j !== i && d < 3.1; }); });
    var coast = ED.map(function (e, i) { return i; }).filter(function (i) { return ED[i].hs === 1; }).sort(function (i, j) { function an(k) { return Math.atan2(VX[ED[k].a].y + VX[ED[k].b].y, VX[ED[k].a].x + VX[ED[k].b].x); } return an(i) - an(j); });
    PORTS = [0, 3, 7, 10, 13, 17, 20, 23, 27].map(function (k) { return coast[k]; });
  })();
  function other(e, v) { return ED[e].a === v ? ED[e].b : ED[e].a; }

  // ---------- a new game ----------
  // hx: [resource (-1 desert), number]. port: type of each port (5 = any three for one). vo, vl: owner and size of what stands on each corner. eo: owner of each edge
  function board() {
    var land = shuffle([0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, -1]), hx, ok, tries = 0;
    do { var t = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]), k = 0; hx = land.map(function (r) { return [r, r < 0 ? 0 : t[k++]]; }); ok = hx.every(function (h, i) { return dots(h[1]) < 5 || HX[i].n.every(function (j) { return dots(hx[j][1]) < 5; }); }); } while (!ok && tries++ < 500); // no two red numbers side by side
    return { hx: hx, port: shuffle([0, 1, 2, 3, 4, 5, 5, 5, 5]), rob: hx.findIndex(function (h) { return h[0] < 0; }) };
  }
  function create(lv, first) { // lv: skill of each seat, 1 to 8
    var G = board(); G.vo = VX.map(function () { return -1; }); G.vl = VX.map(function () { return 0; }); G.eo = ED.map(function () { return -1; });
    G.p = [0, 1, 2, 3].map(function (i) { return { r: [0, 0, 0, 0, 0], d: [0, 0, 0, 0, 0], nd: [0, 0, 0, 0, 0], kn: 0, lv: lv[i] || 5, got: 0, due: 0 }; }); // d: cards you can play, nd: bought this turn. got and due: cards the dice gave, and what they give on average
    G.bank = [19, 19, 19, 19, 19]; G.deck = shuffle([].concat(Array(14).fill(0), Array(5).fill(1), 2, 2, 3, 3, 4, 4)); G.first = first || 0; G.cur = G.first; G.step = 0; G.ph = 'setS'; G.lr = -1; G.la = -1; G.lrn = 0; G.round = 0; G.dice = null; G.done = 0; G.free = 0; G.asked = 0; G.win = -1; return G;
  }

  // ---------- reading the position ----------
  function portAt(G, v) { for (var i = 0; i < 9; i++) if (ED[PORTS[i]].a === v || ED[PORTS[i]].b === v) return G.port[i]; return -1; }
  function rates(G, p) { var o = [4, 4, 4, 4, 4]; VX.forEach(function (x, v) { if (G.vo[v] !== p) return; var t = portAt(G, v); if (t === 5) o = o.map(function (n) { return Math.min(n, 3); }); else if (t >= 0) o[t] = 2; }); return o; }
  function spotProd(G, v, robbed) { var o = [0, 0, 0, 0, 0]; VX[v].h.forEach(function (h) { if (G.hx[h][0] >= 0 && !(robbed && G.rob === h)) o[G.hx[h][0]] += dots(G.hx[h][1]); }); return o; }
  function prod(G, p, robbed) { var o = [0, 0, 0, 0, 0]; for (var v = 0; v < 54; v++) if (G.vo[v] === p) { var s = spotProd(G, v, robbed); for (var r = 0; r < 5; r++) o[r] += s[r] * G.vl[v]; } return o; }
  function count(G, p, lvl) { var n = 0; for (var v = 0; v < 54; v++) if (G.vo[v] === p && G.vl[v] === lvl) n++; return n; }
  function roads(G, p) { var n = 0; for (var e = 0; e < 72; e++) if (G.eo[e] === p) n++; return n; }
  function open(G, p) { return count(G, p, 1) + 2 * count(G, p, 2) + (G.lr === p ? 2 : 0) + (G.la === p ? 2 : 0); } // points everyone can see
  function points(G, p) { return open(G, p) + G.p[p].d[1] + G.p[p].nd[1]; }
  function farOK(G, v) { return G.vo[v] < 0 && VX[v].n.every(function (n) { return G.vo[n] < 0; }); }
  function touches(G, p, v) { return VX[v].e.some(function (e) { return G.eo[e] === p; }); }
  function edgeOK(G, p, e) { if (G.eo[e] >= 0) return false; return [ED[e].a, ED[e].b].some(function (v) { return G.vo[v] === p || (G.vo[v] < 0 && touches(G, p, v)); }); }
  function has(h, c) { for (var i = 0; i < 5; i++) if (h[i] < c[i]) return false; return true; }
  function longest(G, p) {
    var best = 0, used = {};
    function go(v, n) { if (n > best) best = n; if (n && G.vo[v] >= 0 && G.vo[v] !== p) return; VX[v].e.forEach(function (e) { if (G.eo[e] !== p || used[e]) return; used[e] = 1; go(other(e, v), n + 1); used[e] = 0; }); }
    for (var e = 0; e < 72; e++) if (G.eo[e] === p) { go(ED[e].a, 0); go(ED[e].b, 0); } return best;
  }
  function victims(G, h, me) { var o = []; HX[h].v.forEach(function (v) { var q = G.vo[v]; if (q >= 0 && q !== me && o.indexOf(q) < 0 && sum(G.p[q].r)) o.push(q); }); return o; }

  // ---------- what is allowed ----------
  function legal(G, a, p) {
    if (G.ph === 'over') return false; if (p === undefined) p = G.cur; var P = G.p[p], main = G.ph === 'main', dev = (main || G.ph === 'roll') && !G.done && !G.free;
    if (a.t === 'disc') return G.ph === 'disc' && G.owe[a.p] > 0 && sum(a.c) === G.owe[a.p] && has(G.p[a.p].r, a.c) && a.c.every(function (x) { return x >= 0; });
    if (p !== G.cur) return false;
    switch (a.t) {
      case 'S': return G.ph === 'setS' ? farOK(G, a.v) : main && !G.free && farOK(G, a.v) && touches(G, p, a.v) && has(P.r, COST.S) && count(G, p, 1) < 5;
      case 'R': return G.ph === 'setR' ? G.eo[a.e] < 0 && (ED[a.e].a === G.last || ED[a.e].b === G.last) : (main || (G.free && G.ph === 'roll')) && edgeOK(G, p, a.e) && roads(G, p) < 15 && (G.free > 0 || has(P.r, COST.R));
      case 'C': return main && !G.free && G.vo[a.v] === p && G.vl[a.v] === 1 && has(P.r, COST.C) && count(G, p, 2) < 4;
      case 'D': return main && !G.free && G.deck.length > 0 && has(P.r, COST.D);
      case 'roll': return G.ph === 'roll' && !G.free;
      case 'rob': return G.ph === 'rob' && a.h !== G.rob && a.h >= 0 && a.h < 19 && (victims(G, a.h, p).length ? victims(G, a.h, p).indexOf(a.q) >= 0 : a.q === -1);
      case 'kn': return dev && P.d[0] > 0; case 'roads': return dev && P.d[2] > 0 && roads(G, p) < 15 && ED.some(function (e, i) { return edgeOK(G, p, i); });
      case 'plenty': return dev && P.d[3] > 0 && G.bank[a.a] > (a.a === a.b ? 1 : 0) && G.bank[a.b] > 0; case 'mono': return dev && P.d[4] > 0 && a.r >= 0 && a.r < 5;
      case 'bank': return main && !G.free && a.g !== a.r && P.r[a.g] >= rates(G, p)[a.g] && G.bank[a.r] > 0;
      case 'swap': return main && !G.free && a.q !== p && sum(a.give) > 0 && sum(a.get) > 0 && has(P.r, a.give) && has(G.p[a.q].r, a.get) && a.give.every(function (x, i) { return x >= 0 && a.get[i] >= 0 && !(x && a.get[i]); });
      case 'end': return main && !G.free;
    } return false;
  }

  // ---------- doing it ----------
  function pay(G, p, c) { for (var i = 0; i < 5; i++) { G.p[p].r[i] -= c[i]; G.bank[i] += c[i]; } }
  function roadRace(G) { // who holds Longest Road now
    var L = [0, 1, 2, 3].map(function (p) { return longest(G, p); }), m = Math.max.apply(null, L); if (m < 5) { G.lr = -1; G.lrn = m; return; }
    if (G.lr >= 0 && L[G.lr] === m) { G.lrn = m; return; } var top = [0, 1, 2, 3].filter(function (p) { return L[p] === m; }); G.lr = top.length === 1 ? top[0] : -1; G.lrn = m;
  }
  function won(G) { if (points(G, G.cur) >= WIN) { G.ph = 'over'; G.win = G.cur; } }
  function apply(G, a) { // does one legal action. Returns what there is to tell: {t, p, ...}
    var p = G.cur, P = G.p[p], ev = { t: a.t, p: p };
    switch (a.t) {
      case 'S':
        G.vo[a.v] = p; G.vl[a.v] = 1; ev.v = a.v;
        if (G.ph === 'setS') { G.last = a.v; G.ph = 'setR'; if (G.step >= N) VX[a.v].h.forEach(function (h) { var r = G.hx[h][0]; if (r >= 0) { P.r[r]++; G.bank[r]--; } }); } else { pay(G, p, COST.S); roadRace(G); won(G); } break;
      case 'R':
        G.eo[a.e] = p; ev.e = a.e;
        if (G.ph === 'setR') { G.step++; if (G.step === 2 * N) { G.ph = 'roll'; G.cur = G.first; G.round = 1; } else { G.ph = 'setS'; G.cur = (G.first + (G.step < N ? G.step : 2 * N - 1 - G.step)) % N; } }
        else { if (G.free) { G.free--; if (G.free && (roads(G, p) >= 15 || !ED.some(function (e, i) { return edgeOK(G, p, i); }))) G.free = 0; } else pay(G, p, COST.R); roadRace(G); won(G); } break;
      case 'C': G.vl[a.v] = 2; pay(G, p, COST.C); ev.v = a.v; won(G); break;
      case 'D': pay(G, p, COST.D); ev.card = G.deck.pop(); P.nd[ev.card]++; won(G); break;
      case 'roll': roll(G, ev, a.n); break;
      case 'disc': pay(G, a.p, a.c); G.owe[a.p] = 0; ev.p = a.p; ev.c = a.c; if (!sum4(G.owe)) G.ph = 'rob'; break;
      case 'rob': G.rob = a.h; ev.h = a.h; ev.q = a.q; if (a.q >= 0) { ev.got = steal(G, p, a.q); } G.ph = G.back || 'main'; G.back = null; won(G); break;
      case 'kn': P.d[0]--; P.kn++; G.done = 1; G.back = G.ph; G.ph = 'rob'; if (P.kn >= 3 && (G.la < 0 || P.kn > G.p[G.la].kn)) { ev.army = G.la !== p; G.la = p; } won(G); break;
      case 'roads': P.d[2]--; G.done = 1; G.free = Math.min(2, 15 - roads(G, p)); break;
      case 'plenty': P.d[3]--; G.done = 1; [a.a, a.b].forEach(function (r) { P.r[r]++; G.bank[r]--; }); ev.a = a.a; ev.b = a.b; break;
      case 'mono': P.d[4]--; G.done = 1; ev.r = a.r; ev.n = 0; G.p.forEach(function (o, q) { if (q !== p) { ev.n += o.r[a.r]; P.r[a.r] += o.r[a.r]; o.r[a.r] = 0; } }); break;
      case 'bank': var k = rates(G, p)[a.g]; P.r[a.g] -= k; G.bank[a.g] += k; P.r[a.r]++; G.bank[a.r]--; ev.g = a.g; ev.r = a.r; ev.n = k; break;
      case 'swap': for (var i = 0; i < 5; i++) { var x = a.get[i] - a.give[i]; P.r[i] += x; G.p[a.q].r[i] -= x; } ev.q = a.q; ev.give = a.give; ev.get = a.get; break;
      case 'end': for (var j = 0; j < 5; j++) { P.d[j] += P.nd[j]; P.nd[j] = 0; } G.cur = (p + 1) % N; if (G.cur === G.first) G.round++; G.ph = 'roll'; G.done = 0; G.asked = 0; G.told = 0; G.dice = null; won(G); if (G.ph === 'over') break; break;
    } return ev;
  }
  function sum4(a) { return a[0] + a[1] + a[2] + a[3]; }
  function steal(G, p, q) { var k = rnd(sum(G.p[q].r)), r = 0; while (k >= G.p[q].r[r]) k -= G.p[q].r[r++]; G.p[q].r[r]--; G.p[p].r[r]++; return r; }
  function roll(G, ev, fixed) {
    var a = 1 + rnd(6), b = 1 + rnd(6), n = fixed || a + b; if (fixed) { a = Math.max(1, n - 6); b = n - a; } G.dice = [a, b]; ev.n = n; ev.dice = G.dice; ev.got = [0, 1, 2, 3].map(function () { return [0, 0, 0, 0, 0]; });
    G.p.forEach(function (P, p) { P.due += sum(prod(G, p, true)) / 36; });
    if (n === 7) { G.owe = G.p.map(function (P) { var s = sum(P.r); return s > 7 ? Math.floor(s / 2) : 0; }); G.ph = sum4(G.owe) ? 'disc' : 'rob'; G.back = 'main'; return; }
    G.hx.forEach(function (h, i) { if (h[1] !== n || i === G.rob) return; HX[i].v.forEach(function (v) { if (G.vo[v] >= 0) ev.got[G.vo[v]][h[0]] += G.vl[v]; }); });
    for (var r = 0; r < 5; r++) { var need = 0, who = []; ev.got.forEach(function (g, p) { if (g[r]) { need += g[r]; who.push(p); } }); if (need > G.bank[r]) { if (who.length === 1) ev.got[who[0]][r] = G.bank[r]; else who.forEach(function (p) { ev.got[p][r] = 0; }); } } // the bank ran short: nobody gets it, unless only one player is owed
    ev.got.forEach(function (g, p) { for (var r = 0; r < 5; r++) { G.p[p].r[r] += g[r]; G.bank[r] -= g[r]; G.p[p].got += g[r]; } }); G.ph = 'main';
  }

  // ---------- how the bots (and the coach) judge things ----------
  // K was set by letting versions of the bots play each other: see tests/catan-lab.js
  var K = { w: [1, 1, .8, 1.1, 1.1], pow: .82, kind: 1, p2: .28, p3: .07, grow: .12, num: .35, turn: 2.2, card: 5, disc: .79, dev: .8, army: 1.1, road: 1.2 };
  // how good an income is, in dots: more of the same counts less and less, a new kind of card counts extra, ports count for what you can feed them
  function income(pr, ports) { var u = 0, s = 0; for (var r = 0; r < 5; r++) if (pr[r]) { u += K.w[r] * Math.pow(pr[r], K.pow) * 1.45 + K.kind; s += pr[r]; } if (ports) { for (r = 0; r < 5; r++) if (ports[r]) u += K.p2 * pr[r]; if (ports[5]) u += K.p3 * s; } return u; }
  function portsOf(G, p) { var o = [0, 0, 0, 0, 0, 0]; for (var v = 0; v < 54; v++) if (G.vo[v] === p) { var t = portAt(G, v); if (t >= 0) o[t] = 1; } return o; }
  function plus(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3], a[4] + b[4]]; }
  function spotValue(G, p, v, pr, po, setup) { // what a settlement here adds to your income
    pr = pr || prod(G, p); po = po || portsOf(G, p); var add = spotProd(G, v), t = portAt(G, v), po2 = po; if (t >= 0 && !po[t]) { po2 = po.slice(); po2[t] = 1; }
    var u = income(plus(pr, add), po2) - income(pr, po);
    if (setup) { // room to grow: the best free corner two steps away. And different numbers, so fewer rolls leave you empty-handed
      var far = 0, seen = {}, mine = {}; VX[v].n.forEach(function (n) { VX[n].n.forEach(function (m) { if (m !== v && farOK(G, m)) far = Math.max(far, sum(spotProd(G, m))); }); }); u += K.grow * far;
      for (var x = 0; x < 54; x++) if (G.vo[x] === p) VX[x].h.forEach(function (h) { mine[G.hx[h][1]] = 1; }); VX[v].h.forEach(function (h) { var n = G.hx[h][1]; if (n && !mine[n] && !seen[n]) { seen[n] = 1; u += K.num; } });
    } return u;
  }
  function eta(hand, inc, rate, cost) { // about how many of your turns until you can pay, trading what you don't need
    for (var t = 0; t < 25; t += (t < 6 ? 1 : 2)) { var short = 0, extra = 0; for (var r = 0; r < 5; r++) { var x = hand[r] + inc[r] * t - cost[r]; if (x < 0) short -= x; else extra += x / rate[r]; } if (short <= (t ? extra : Math.floor(extra + 1e-9)) + 1e-9) { if (t) return t; var ex = 0; for (r = 0; r < 5; r++) ex += Math.floor(Math.max(0, hand[r] - cost[r]) / rate[r]); if (ex >= short) return 0; } } return 25;
  }
  function reach(G, p) { // every free corner you could road your way to, up to 3 roads: {corner: [edges]}
    var out = {}, q = [], seen = {}; for (var v = 0; v < 54; v++) if (G.vo[v] === p || (G.vo[v] < 0 && touches(G, p, v))) { q.push([v, []]); seen[v] = 1; }
    while (q.length) { var x = q.shift(), at = x[0], path = x[1]; if (farOK(G, at)) out[at] = path; if (path.length === 3) continue; if (G.vo[at] >= 0 && G.vo[at] !== p) continue; VX[at].e.forEach(function (e) { if (G.eo[e] >= 0) return; var o = other(e, at); if (seen[o]) return; seen[o] = 1; q.push([o, path.concat(e)]); }); } return out;
  }
  function add2(c, k) { return [c[0] + k, c[1] + k, c[2], c[3], c[4]]; }
  function goals(G, p, hand) { // everything worth saving for, best first: {t, v, path, cost, val, wait, score}
    var P = G.p[p], h = hand || P.r, pr = prod(G, p), po = portsOf(G, p), inc = pr.map(function (x) { return x / 9; }), rate = rates(G, p), lead = 0, me = points(G, p), out = [], q;
    for (q = 0; q < 4; q++) lead = Math.max(lead, q === p ? me : open(G, q)); var T = Math.max(1.5, (WIN - lead) * K.turn), per = T / (9 * K.card), base = income(pr, po);
    function push(o) { var need = WIN - me; o.wait = eta(h, inc, rate, o.cost); if (o.vp >= need) o.val += 4; o.score = o.val * Math.pow(K.disc, o.wait); out.push(o); }
    if (count(G, p, 2) < 4) for (var v = 0; v < 54; v++) if (G.vo[v] === p && G.vl[v] === 1) push({ t: 'C', v: v, cost: COST.C, vp: 1, val: 1 + per * (income(plus(pr, spotProd(G, v)), po) - base) });
    if (count(G, p, 1) < 5) { var R = reach(G, p), left = 15 - roads(G, p); for (var k in R) if (R[k].length <= left) push({ t: 'S', v: +k, path: R[k], cost: add2(COST.S, R[k].length), vp: 1, val: (1 + per * spotValue(G, p, +k, pr, po)) * Math.pow(.92, R[k].length) }); }
    if (G.deck.length) { var kn = P.kn + P.d[0] + P.nd[0], top = G.la >= 0 && G.la !== p ? G.p[G.la].kn + 1 : 3, army = G.la === p ? .1 : kn + 1 >= top ? K.army : kn + 2 >= top ? K.army * .55 : K.army * .3; push({ t: 'D', cost: COST.D, vp: 0, val: K.dev + .56 * army }); }
    if (G.lr !== p && roads(G, p) >= 3) { var L = longest(G, p), need = Math.max(5, G.lr >= 0 ? G.lrn + 1 : 5) - L; if (need <= 3 && roads(G, p) + need <= 15) { var line = extend(G, p, need, L); if (line) push({ t: 'L', path: line, cost: add2([0, 0, 0, 0, 0], need), vp: 2, val: (2 * K.road + (G.lr >= 0 ? .5 : 0)) * Math.pow(.93, need) * (T < 6 ? 1 : .8) }); } }
    return out.sort(function (a, b) { return b.score - a.score; });
  }
  function extend(G, p, k, L) { // edges that lengthen your longest road by k, or null
    for (var e = 0; e < 72; e++) if (edgeOK(G, p, e)) { G.eo[e] = p; var n = longest(G, p), rest = n > L ? (k === 1 ? [] : extend(G, p, k - 1, n)) : null; G.eo[e] = -1; if (rest) return [e].concat(rest); } return null;
  }
  function worth(G, p, hand) { var g = goals(G, p, hand); return g.length ? g[0].score + .25 * (g[1] ? g[1].score : 0) + .012 * sum(hand || G.p[p].r) : 0; } // how well a hand serves your plans
  function threat(G, q) { var v = open(G, q); return .5 + v * v / 25; } // the leader matters most
  function robValue(G, p, h) { // what moving the robber here does for you, in dots you take from others
    var r = G.hx[h][0], d = dots(G.hx[h][1]), u = 0, best = -1, bt = 0; if (r >= 0) HX[h].v.forEach(function (v) { var q = G.vo[v]; if (q < 0) return; u += (q === p ? -2.2 : threat(G, q)) * d * G.vl[v]; });
    victims(G, h, p).forEach(function (q) { var t = threat(G, q) * Math.min(1.5, .6 + sum(G.p[q].r) / 6); if (t > bt) { bt = t; best = q; } }); return { u: u + bt * 2.5, q: best };
  }

  // ---------- the bots. lv 1 to 8: weaker ones see the same things through fog ----------
  function fog(lv, x) { return x * (1 + (Math.random() - .5) * 2 * Math.max(0, 8 - lv) * .16); }
  function top(list, f) { var b = null, s = -1e9; list.forEach(function (x) { var u = f(x); if (u > s) { s = u; b = x; } }); return b; }
  function spots(G, p) { var pr = prod(G, p), po = portsOf(G, p), o = []; for (var v = 0; v < 54; v++) if (farOK(G, v)) o.push({ v: v, u: spotValue(G, p, v, pr, po, true) }); return o.sort(function (a, b) { return b.u - a.u; }); }
  function setupRoad(G, p, v) { return VX[v].e.filter(function (e) { return G.eo[e] < 0; }).map(function (e) { var o = other(e, v), u = 0; VX[o].n.forEach(function (m) { if (m !== v && farOK(G, m)) u = Math.max(u, spotValue(G, p, m)); }); return { e: e, u: u }; }).sort(function (a, b) { return b.u - a.u; }); }
  function discard(G, p, n) { // gives up the cards that hurt your plans least
    var h = G.p[p].r.slice(), c = [0, 0, 0, 0, 0]; while (n--) { var r = top([0, 1, 2, 3, 4].filter(function (i) { return h[i] > 0; }), function (i) { var x = h.slice(); x[i]--; return worth(G, p, x) + x[i] * .001; }); h[r]--; c[r]++; } return c;
  }
  function accepts(G, q, p, give, get) { // would q take this trade from p? give goes to q, get leaves q
    if (!has(G.p[q].r, get)) return false; var h = G.p[q].r.slice(); for (var i = 0; i < 5; i++) h[i] += give[i] - get[i]; var lv = G.p[q].lv, gain = worth(G, q, h) / Math.max(.05, worth(G, q)) - 1; if (open(G, p) >= 8 && lv > 3) return false;
    return fog(lv, 1) * gain > .03 + (open(G, p) - open(G, q)) * .02 * (lv > 3 ? 1 : 0);
  }
  function offers(G, p, goal) { // one-for-one and two-for-one trades that would bring this goal closer
    var h = G.p[p].r, miss = [], spare = [], o = []; for (var r = 0; r < 5; r++) { if (h[r] < goal.cost[r]) miss.push(r); if (h[r] > goal.cost[r]) spare.push(r); }
    miss.forEach(function (m) { spare.forEach(function (s) { var a = [0, 0, 0, 0, 0], b = [0, 0, 0, 0, 0]; b[m] = 1; a[s] = 1; o.push([a, b]); if (h[s] - goal.cost[s] >= 2) { a = a.slice(); a[s] = 2; o.push([a, b]); } }); }); return o.sort(function (x, y) { return sum(x[0]) - sum(y[0]); });
  }
  function devPlay(G, p) { // a development card worth playing now, or null
    var P = G.p[p]; if (G.done || G.free) return null;
    if (P.d[0]) { var mine = HX[G.rob].v.some(function (v) { return G.vo[v] === p; }) && G.hx[G.rob][0] >= 0, army = G.la !== p && P.kn + 1 >= Math.max(3, G.la >= 0 ? G.p[G.la].kn + 1 : 3); if (mine || army || (P.d[0] > 1 && G.ph === 'main') || (G.ph === 'main' && P.kn < 2)) return { t: 'kn' }; }
    if (G.ph !== 'main') return null; var g = goals(G, p), x = g[0]; if (!x) return null;
    if (P.d[2]) { var y = g.filter(function (z) { return z.path && z.path.length; })[0]; if (y && (y.path.length >= 2 || y === x)) return { t: 'roads' }; }
    var miss = []; for (var r = 0; r < 5; r++) for (var k = P.r[r]; k < x.cost[r]; k++) miss.push(r);
    if (P.d[3] && miss.length && miss.length <= 2) { var a = { t: 'plenty', a: miss[0], b: miss.length > 1 ? miss[1] : top([0, 1, 2, 3, 4], function (i) { return K.w[i] - P.r[i] * .3; }) }; if (legal(G, a)) return a; }
    if (P.d[4]) { var m = top([0, 1, 2, 3, 4], function (r) { return G.p.reduce(function (s, o, q) { return s + (q === p ? 0 : o.r[r]); }, 0) * (miss.indexOf(r) >= 0 ? 1.6 : 1); }), n = G.p.reduce(function (s, o, q) { return s + (q === p ? 0 : o.r[m]); }, 0); if (n >= 4 || (n >= 2 && miss.indexOf(m) >= 0)) return { t: 'mono', r: m }; } return null;
  }
  function think(G, ask) { // the next action for the player whose move it is. ask(offer) may return a trade that needs a person's yes
    var p = G.cur, P = G.p[p], lv = P.lv, a;
    if (G.ph === 'setS') return { t: 'S', v: top(spots(G, p), function (s) { return fog(lv, s.u); }).v };
    if (G.ph === 'setR') return { t: 'R', e: top(setupRoad(G, p, G.last), function (s) { return fog(lv, s.u + 1); }).e };
    if (G.ph === 'disc') { var q = [0, 1, 2, 3].filter(function (i) { return G.owe[i]; })[0]; return { t: 'disc', p: q, c: discard(G, q, G.owe[q]) }; }
    if (G.ph === 'rob') { var hs = HX.map(function (h, i) { return i; }).filter(function (h) { return h !== G.rob; }), h = top(hs, function (h) { return fog(lv, robValue(G, p, h).u + 5); }); return { t: 'rob', h: h, q: robValue(G, p, h).q }; }
    if (G.free) { var y = goals(G, p).filter(function (z) { return z.path && z.path.length; })[0], e = y ? y.path[0] : top(ED.map(function (x, i) { return i; }).filter(function (i) { return edgeOK(G, p, i); }), Math.random); return { t: 'R', e: e }; }
    if ((a = devPlay(G, p)) && (lv > 2 || Math.random() < .5) && legal(G, a)) return a; if (G.ph === 'roll') return { t: 'roll' };
    var g = goals(G, p); g.forEach(function (x) { x.f = x.key ? 0 : fog(lv, x.score); }); g.sort(function (x, y) { return y.f - x.f; }); var goal = g[0]; if (!goal) return { t: 'end' };
    if ((a = start(G, p, goal))) return a;
    if (G.asked < (lv > 2 ? 3 : 1)) { G.asked++; var of = offers(G, p, goal); for (var i = 0; i < of.length; i++) for (var k = 1; k < 4; k++) { var o = (p + k) % 4; if (lv > 3 && open(G, o) >= 8) continue; if (ask && ask(o)) { if (!G.told && has(G.p[o].r, of[i][1])) { G.told = 1; return { t: 'offer', q: o, give: of[i][0], get: of[i][1] }; } continue; } if (accepts(G, o, p, of[i][0], of[i][1])) return { t: 'swap', q: o, give: of[i][0], get: of[i][1] }; } }
    if ((a = bankFor(G, p, goal, lv))) return a;
    for (i = 1; i < g.length; i++) { var x = g[i]; if (x.wait === 0 && x.val > .55) { var rest = P.r.map(function (n, r) { return n - x.cost[r]; }); if (rest.every(function (n) { return n >= 0; }) && (sum(P.r) > 7 || eta(rest, prod(G, p).map(function (n) { return n / 9; }), rates(G, p), goal.cost) <= goal.wait + 1)) if ((a = start(G, p, x))) return a; } } // something else you can afford that doesn't delay the plan much
    if (sum(P.r) > 7) for (i = 0; i < g.length; i++) if ((a = start(G, p, g[i]))) return a;
    return { t: 'end' };
  }
  function start(G, p, g) { // the first step of a plan, if you can pay for it now
    var a = g.path && g.path.length ? { t: 'R', e: g.path[0] } : g.t === 'D' ? { t: 'D' } : { t: g.t, v: g.v }; if (!legal(G, a)) return null;
    if (a.t === 'R' && g.t === 'S' && !G.free && g.wait > 3) return null; return a;
  }
  function bankFor(G, p, goal, lv) { // a bank or port trade that finishes the plan now, or keeps a big hand from being robbed
    var P = G.p[p], rt = rates(G, p), miss = [], r; for (r = 0; r < 5; r++) if (P.r[r] < goal.cost[r]) miss.push(r); if (!miss.length) return null;
    var big = sum(P.r) > 7; if (goal.wait > 0 && !big) return null;
    var s = top([0, 1, 2, 3, 4].filter(function (i) { return P.r[i] - goal.cost[i] >= rt[i]; }), function (i) { return P.r[i] - goal.cost[i] - rt[i]; }); if (s === null) return null; var a = { t: 'bank', g: s, r: top(miss, function (i) { return goal.cost[i] - P.r[i]; }) }; return legal(G, a) ? a : null;
  }
  function playOut(G, cap) { var n = 0; while (G.ph !== 'over' && n++ < (cap || 4000)) apply(G, think(G)); return G; } // bots play every seat to the end

  return { RES: RES, DEV: DEV, COST: COST, HX: HX, VX: VX, ED: ED, PORTS: PORTS, K: K, create: create, board: board, legal: legal, apply: apply, think: think, playOut: playOut, dots: dots, sum: sum, portAt: portAt, rates: rates, prod: prod, spotProd: spotProd, points: points, open: open, longest: longest, roads: roads, count: count, victims: victims, has: has, farOK: farOK, edgeOK: edgeOK, touches: touches,
    income: income, spots: spots, spotValue: spotValue, setupRoad: setupRoad, goals: goals, worth: worth, robValue: robValue, discard: discard, accepts: accepts, eta: eta, portsOf: portsOf, plus: plus, devPlay: devPlay, start: start };
})();
if (typeof module !== 'undefined') module.exports = CT;
