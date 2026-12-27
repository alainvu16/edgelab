// ===================== CATAN: THE TABLE, THE COACH AND PRACTICE (v84) =====================
// Draws the game in catan.js, plays the three bots, and teaches. The coach judges you with the same thinking the strongest bot uses.
// Bots set their own level from your results. Progress and the open game live in App.S.ct.
var CA = (function () {
  var $ = App.$, $$ = App.$$, int = GP.int, pc = GP.pc, RES = CT.RES;
  var WHO = ['You', 'Red', 'Blue', 'White'], INK = ['#ffb73d', '#f0524d', '#4c93ff', '#f1f1f4'], LAND = ['#2f6b45', '#a5532f', '#6f9e47', '#b98d22', '#5d6675'], DEVN = ['Knight', 'Point', 'Road building', 'Year of plenty', 'Monopoly'];
  var ME = 0;
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pickOf(a) { return a[rnd(a.length)]; }
  function z5() { return [0, 0, 0, 0, 0]; }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function cards(c) { return list(c.map(function (n, r) { return n ? n + ' ' + RES[r] : ''; }).filter(Boolean)) || 'nothing'; }
  function s(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // ---------- the ideas ----------
  var IDEAS = {
    dots: ['Count the dots', 'The dots under a number are the ways to roll it out of 36: 6 and 8 have 5, 5 and 9 have 4, 4 and 10 have 3, 3 and 11 have 2, 2 and 12 have 1. Add them up for a corner.', 'Put a number on it before you like it. A good feeling and a good expected return are different things, and only one of them can be compared.'],
    first: ['Win the start', 'Take the corner with the most dots, on three different cards if you can. A port or a repeated number breaks ties.', 'Where you start decides more than how hard you work later. Choosing the market, the job or the city deserves more time than anything you do inside it.'],
    second: ['Cover what you’re missing', 'Your second settlement should bring the cards and numbers the first one doesn’t have.', 'Hire, partner and invest for what you lack, not for more of what you already have.'],
    rob: ['Slow down the leader', 'Put the robber on the best number of whoever is closest to winning, and never on your own.', 'You have one lever and three rivals. Use it on the one who can actually beat you, not the one who annoyed you last.'],
    sevens: ['Don’t sit on a big hand', 'A 7 comes up 1 roll in 6. Over a full round of 4 rolls that’s 52%, so spend down to 7 cards before you pass the dice.', 'A small risk taken again and again becomes a likely one. Ask what the chance is over the whole stretch, not just today.'],
    build: ['Build what keeps paying', 'Early on, take what brings more cards every turn. Late, take whatever gets you to 10 first.', 'Early money goes into things that earn. Near the finish, stop investing and close.'],
    trade: ['Trade for what it does, not what it looks like', 'Take a trade when it speeds up your plan more than theirs. Don’t feed anyone with 8 points or more.', 'A fair-looking deal can still be a bad one. Ask what each side can do the day after it’s signed.'],
    disc: ['Protect the plan', 'When you must give cards up, keep the ones your next build needs and drop the pile you have too much of.', 'When you have to cut, decide what you’re building first. Then the cuts pick themselves.'],
    race: ['Ties keep the title', 'Longest Road needs 5 and Largest Army needs 3. To take either from someone you must beat them, not match them.', 'Being as good as the one who’s already there isn’t enough to replace them. You have to be clearly better.'],
    dev: ['Know what’s left in the deck', '25 cards: 14 knights, 5 points, 2 each of road building, year of plenty and monopoly. Take away what you’ve seen.', 'Every card you see changes the odds of the ones you don’t. Update when the facts change, not when the mood does.']
  };

  // ---------- progress ----------
  function arr(a, n, lo, hi) { return Array.isArray(a) && a.length === n && a.every(function (x) { return int(x, lo, hi); }); }
  function gameOK(G) {
    try {
      return GP.isObj(G) && Array.isArray(G.hx) && G.hx.length === 19 && G.hx.every(function (h) { return Array.isArray(h) && int(h[0], -1, 4) && int(h[1], 0, 12); }) && arr(G.port, 9, 0, 5) && int(G.rob, 0, 18) && arr(G.vo, 54, -1, 3) && arr(G.vl, 54, 0, 2) && arr(G.eo, 72, -1, 3) &&
        Array.isArray(G.p) && G.p.length === 4 && G.p.every(function (P) { return GP.isObj(P) && arr(P.r, 5, 0, 19) && arr(P.d, 5, 0, 25) && arr(P.nd, 5, 0, 25) && int(P.kn, 0, 14) && int(P.lv, 1, 8) && isFinite(P.got) && isFinite(P.due); }) && arr(G.bank, 5, 0, 19) && Array.isArray(G.deck) && G.deck.length <= 25 && G.deck.every(function (d) { return int(d, 0, 4); }) &&
        int(G.cur, 0, 3) && int(G.first, 0, 3) && int(G.step, 0, 8) && ['setS', 'setR', 'roll', 'disc', 'rob', 'main'].indexOf(G.ph) >= 0 && (G.ph !== 'setR' || int(G.last, 0, 53)) && (G.ph !== 'disc' || arr(G.owe, 4, 0, 95)) && int(G.free, 0, 2) && int(G.lr, -1, 3) && int(G.la, -1, 3) && Array.isArray(G.miss) && G.miss.every(function (m) { return typeof m === 'string'; }) &&
        [0, 1, 2, 3, 4].every(function (r) { return G.bank[r] + G.p.reduce(function (a, P) { return a + P.r[r]; }, 0) === 19; });
    } catch (e) { return false; }
  }
  var L = GP.make({ key: 'ct', name: 'Catan', icon: 'catan', group: 'Board', ideas: IDEAS, play: function (r) { play(r); }, playText: 'Play a game', openText: 'Finish your game', waiting: 'A game is waiting for you', tag: 'Build, trade and outplay three bots', open: function () { return !!L.st().game; },
    tips: true, intro: 'Build, trade and race three bots to 10 points. The coach watches your choices, and the bots get stronger as you do.', foot: 'An unofficial practice tool. Catan is a trademark of Catan GmbH.',
    fix: function (b) { // lv: how strong the bots are, 1 to 8. games and wins. game: the one left open
      b.lv = typeof b.lv === 'number' && b.lv >= 1 && b.lv <= 8 ? b.lv : 2; b.games = int(b.games, 0, 1e6) ? b.games : 0; b.wins = int(b.wins, 0, b.games) ? b.wins : 0; if (!gameOK(b.game)) b.game = null;
    },
    rows: function (b, row) { return row('Games won', b.wins + ' of ' + b.games) + row('Bots play at level', Math.floor(b.lv) + ' of 8'); },
    spot: function (id, aim) { return ASK[id](aim); }, sane: function (G, id) { return !!PHASE[id] && sane(G, id); }, again: function (G, id) { return again(G, id); },
    rules: ['First to 10 points on their own turn wins. A settlement is 1 point, a city 2. Longest Road and Largest Army are 2 each.', 'You start with two settlements and two roads. The second settlement gives you one card from each land it touches.', 'Each turn starts with a roll. Every land with that number pays its card to each settlement on its corners, and two to each city.', 'Settlements need at least two edges between them, and must connect to your roads.', 'On a 7 nobody gets cards. Anyone holding 8 or more gives up half. The roller moves the robber, which blocks that land and steals one card.', 'Trade with the bank 4 for 1, or better at a port you’ve built on. You can also ask the bots.', 'Development cards can’t be played the turn you buy them, and only one a turn. Point cards count by themselves.', 'Road: wood, brick. Settlement: wood, brick, sheep, wheat. City: 2 wheat, 3 ore. Card: sheep, wheat, ore.']
  }), st = L.st;

  // ---------- drawing the board ----------
  function P2(n) { return n.toFixed(2); }
  function hexPath(h, k) { return 'M' + CT.HX[h].v.map(function (v) { var x = CT.VX[v], c = CT.HX[h]; return P2(c.x + (x.x - c.x) * k) + ' ' + P2(c.y + (x.y - c.y) * k); }).join('L') + 'Z'; }
  // o: { v, e, h: what can be tapped, sel: chosen one, good: corners or lands to show as the best, dim }
  function boardSVG(G, o) {
    o = o || {}; var H = '', i;
    G.hx.forEach(function (x, h) {
      var c = CT.HX[h], n = x[1], red = CT.dots(n) === 5;
      H += '<path d="' + hexPath(h, .97) + '" fill="' + (x[0] < 0 ? '#8f8268' : LAND[x[0]]) + '"' + (o.good && o.good.h === h ? ' stroke="#32d374" stroke-width=".12"' : '') + '/>' + (x[0] >= 0 ? '<use href="#i-' + RES[x[0]] + '" x="' + P2(c.x - .27) + '" y="' + P2(c.y - .82) + '" width=".54" height=".54" color="rgba(255,255,255,.82)"/>' : '');
      if (n) { H += '<circle cx="' + P2(c.x) + '" cy="' + P2(c.y + .16) + '" r=".41" fill="#f6efdf"/><text x="' + P2(c.x) + '" y="' + P2(c.y + .25) + '" text-anchor="middle" font-size=".46" font-weight="700" fill="' + (red ? '#c4262e' : '#22201b') + '">' + n + '</text>'; for (var d = 0, k = CT.dots(n); d < k; d++) H += '<circle cx="' + P2(c.x + (d - (k - 1) / 2) * .11) + '" cy="' + P2(c.y + .4) + '" r=".038" fill="' + (red ? '#c4262e' : '#22201b') + '"/>'; }
      if (G.rob === h) H += '<g transform="translate(' + P2(c.x + .5) + ' ' + P2(c.y + .1) + ')" fill="#111" stroke="#fff" stroke-width=".05"><path d="M-.2 .38L-.13 0A.17 .17 0 1 1 .13 0L.2 .38Z"/></g>';
    });
    CT.PORTS.forEach(function (e, k) { var a = CT.VX[CT.ED[e].a], b = CT.VX[CT.ED[e].b], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, m = Math.sqrt(mx * mx + my * my), x = mx + mx / m * .5, y = my + my / m * .5, t = G.port[k]; H += '<path d="M' + P2(a.x) + ' ' + P2(a.y) + 'L' + P2(x) + ' ' + P2(y) + 'L' + P2(b.x) + ' ' + P2(b.y) + '" stroke="#8a8a92" stroke-width=".05" fill="none"/><circle cx="' + P2(x) + '" cy="' + P2(y) + '" r=".33" fill="' + (t === 5 ? '#48484d' : LAND[t]) + '"/>' + (t === 5 ? '<text x="' + P2(x) + '" y="' + P2(y + .11) + '" text-anchor="middle" font-size=".3" font-weight="700" fill="#fff">3:1</text>' : '<use href="#i-' + RES[t] + '" x="' + P2(x - .19) + '" y="' + P2(y - .19) + '" width=".38" height=".38" color="#fff"/>'); });
    function road(e, col, extra) { var a = CT.VX[CT.ED[e].a], b = CT.VX[CT.ED[e].b], f = .2; return '<path d="M' + P2(a.x + (b.x - a.x) * f) + ' ' + P2(a.y + (b.y - a.y) * f) + 'L' + P2(b.x + (a.x - b.x) * f) + ' ' + P2(b.y + (a.y - b.y) * f) + '" stroke-linecap="round" ' + (extra || 'stroke="#141416" stroke-width=".27"/>') + (col ? '<path d="M' + P2(a.x + (b.x - a.x) * f) + ' ' + P2(a.y + (b.y - a.y) * f) + 'L' + P2(b.x + (a.x - b.x) * f) + ' ' + P2(b.y + (a.y - b.y) * f) + '" stroke-linecap="round" stroke="' + col + '" stroke-width=".17"/>' : ''); }
    for (i = 0; i < 72; i++) if (G.eo[i] >= 0) H += road(i, INK[G.eo[i]]);
    (o.e || []).forEach(function (e) { H += road(e, '', o.sel === e ? 'stroke="#fff" stroke-width=".24"/>' : 'stroke="#fff" stroke-opacity=".6" stroke-width=".12" stroke-dasharray=".02 .2"/>'); });
    for (i = 0; i < 54; i++) if (G.vo[i] >= 0) { var q = CT.VX[i]; H += '<g transform="translate(' + P2(q.x) + ' ' + P2(q.y) + ')"><path d="' + (G.vl[i] === 2 ? 'M-.36 .26V-.06H-.08V-.22L.14 -.42L.36 -.22V.26Z' : 'M-.23 .22V-.06L0 -.29L.23 -.06V.22Z') + '" fill="' + INK[G.vo[i]] + '" stroke="#141416" stroke-width=".08" stroke-linejoin="round"/></g>'; }
    (o.v || []).forEach(function (v) { var x = CT.VX[v]; H += '<circle cx="' + P2(x.x) + '" cy="' + P2(x.y) + '" r="' + (o.sel === v ? '.3' : '.15') + '" fill="' + (o.sel === v ? '#fff' : 'rgba(255,255,255,.55)') + '" stroke="#141416" stroke-width=".05"/>'; });
    (o.h || []).forEach(function (h) { H += '<path d="' + hexPath(h, .9) + '" fill="' + (o.sel === h ? 'rgba(255,255,255,.35)' : 'none') + '" stroke="#fff" stroke-opacity="' + (o.sel === h ? 1 : .45) + '" stroke-width=".06"/>'; });
    if (o.mine !== undefined) H += ring(o.mine, '#ff9f0a'); if (o.good && o.good.v !== undefined) H += ring(o.good.v, '#32d374');
    function ring(v, col) { var x = CT.VX[v]; return '<circle cx="' + P2(x.x) + '" cy="' + P2(x.y) + '" r=".42" fill="none" stroke="' + col + '" stroke-width=".12"/>'; }
    return '<svg class="ctb" viewBox="-5.25 -4.75 10.5 9.5" role="img" aria-label="Catan board">' + H + '</svg>';
  }
  // taps go to the nearest thing that can be chosen, so small corners are easy to hit
  function wireBoard(v, kind, ids, cb) {
    var b = $('.ctb', v); b.onclick = function (ev) {
      var r = b.getBoundingClientRect(), k = 10.5 / r.width, x = (ev.clientX - r.left) * k - 5.25, y = (ev.clientY - r.top) * k - 4.75, best = null, bd = kind === 'h' ? 1 : .75;
      ids.forEach(function (i) { var p = kind === 'v' ? CT.VX[i] : kind === 'h' ? CT.HX[i] : { x: (CT.VX[CT.ED[i].a].x + CT.VX[CT.ED[i].b].x) / 2, y: (CT.VX[CT.ED[i].a].y + CT.VX[CT.ED[i].b].y) / 2 }, d = Math.sqrt(Math.pow(p.x - x, 2) + Math.pow(p.y - y, 2)); if (d < bd) { bd = d; best = i; } });
      if (best !== null) cb(best);
    };
  }
  function tiles(h, need) { return '<div class="cthand">' + h.map(function (n, r) { return '<div class="' + (n ? '' : 'none') + '" style="--c:' + LAND[r] + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + RES[r] + '"/></svg><b>' + n + '</b><span>' + GP.cap(RES[r]) + '</span></div>'; }).join('') + '</div>'; }

  // ---------- explaining ----------
  function lands(G, v) { return CT.VX[v].h.map(function (h) { return G.hx[h]; }).filter(function (x) { return x[0] >= 0; }); }
  function spotText(G, v) { var t = CT.portAt(G, v), l = lands(G, v), d = CT.sum(CT.spotProd(G, v)); return s(d, 'dot') + ' (' + l.map(function (x) { return RES[x[0]] + ' on ' + x[1]; }).join(', ') + ')' + (t === 5 ? ', any-card port' : t >= 0 ? ', ' + RES[t] + ' port' : ''); }
  function judgeSpot(G, p, v) { // G before you build there
    var a = CT.spots(G, p), b = a[0], me = a.filter(function (x) { return x.v === v; })[0], q = me.u / b.u, pr = CT.prod(G, p), have = CT.sum(pr) > 0, id = have ? 'second' : 'first';
    var k1 = kinds(CT.plus(pr, CT.spotProd(G, v))), k2 = kinds(CT.plus(pr, CT.spotProd(G, b.v))), d1 = CT.sum(CT.spotProd(G, v)), d2 = CT.sum(CT.spotProd(G, b.v)), rank = a.indexOf(me) + 1, why = [];
    if (d2 > d1) why.push('it has ' + s(d2 - d1, 'more dot') .replace('more dots', 'more dots') + ', about ' + ((d2 - d1) / 9).toFixed(1) + ' extra cards every round'); if (k2.length > k1.length) why.push('it brings ' + list(k2.filter(function (r) { return k1.indexOf(r) < 0; }).map(function (r) { return RES[r]; })) + (have ? ', which you don’t have' : '')); if (CT.portAt(G, b.v) >= 0 && CT.portAt(G, v) < 0) why.push('it sits on a port');
    if (!why.length) why.push('its numbers and cards fit together better, and there’s more room to grow');
    return { id: id, q: q, credit: q >= .92 ? 1 : q >= .8 ? .5 : 0, best: b.v, rank: rank, of: a.length, why: 'Yours: ' + spotText(G, v) + '. Best: ' + spotText(G, b.v) + '.', because: v === b.v ? '' : 'The best one wins because ' + list(why) + '.' };
  }
  function kinds(p) { return [0, 1, 2, 3, 4].filter(function (r) { return p[r]; }); }
  function judgeRob(G, p, h) { // compares what the robber takes from others here and at the best place
    var a = G.hx.map(function (x, i) { return { h: i, u: i === G.rob ? -1e9 : CT.robValue(G, p, i).u }; }).sort(function (x, y) { return y.u - x.u; }), b = a[0], u = CT.robValue(G, p, h).u, q = b.u > 0 ? u / b.u : 1, me = hurt(G, h), lead = leader(G, p), best = hurt(G, b.h);
    return { id: 'rob', q: q, credit: h === b.h || q >= .85 ? 1 : q >= .6 ? .5 : 0, best: b.h, why: (me[p] ? 'That land pays you too, so you blocked yourself. ' : !me.some(Boolean) ? 'Nobody builds on that land, so it blocks no one. ' : 'Your choice costs ' + hurtText(me, p) + '. ') + (h === b.h ? '' : 'The best one, ' + landName(G, b.h) + ', costs ' + hurtText(best, p) + '. ') + WHO[lead] + ' lead' + 's with ' + s(CT.open(G, lead), 'point') + ' showing.' };
  }
  function hurt(G, h) { var o = [0, 0, 0, 0]; if (G.hx[h][0] >= 0) CT.HX[h].v.forEach(function (v) { if (G.vo[v] >= 0) o[G.vo[v]] += CT.dots(G.hx[h][1]) * G.vl[v]; }); return o; }
  function hurtText(a, p) { return list(a.map(function (n, q) { return n && q !== p ? WHO[q] + ' ' + s(n, 'dot') : ''; }).filter(Boolean)) || 'nobody anything'; }
  function landName(G, h) { return G.hx[h][0] < 0 ? 'the desert' : 'the ' + RES[G.hx[h][0]] + ' on ' + G.hx[h][1]; }
  function leader(G, not) { return [0, 1, 2, 3].filter(function (q) { return q !== not; }).sort(function (a, b) { return CT.open(G, b) - CT.open(G, a); })[0]; }
  function planName(G, g) { function on(v) { return ' on ' + lands(G, v).map(function (x) { return RES[x[0]] + ' ' + x[1]; }).join(', '); } return g.t === 'C' ? 'a city' + on(g.v) : g.t === 'S' ? (g.path.length ? s(g.path.length, 'road') + ' toward a settlement' : 'a settlement') + on(g.v) : g.t === 'D' ? 'a development card' : s(g.path.length, 'road') + ' for Longest Road'; }
  function planWhy(G, p, g) { var d = g.v !== undefined ? CT.sum(CT.spotProd(G, g.v)) : 0; return g.t === 'C' || g.t === 'S' ? '1 point, and ' + s(d, 'more dot') + ' of income, about ' + (d / 9).toFixed(1) + ' cards every round' : g.t === 'L' ? '2 points' + (G.lr >= 0 ? ', taken from ' + WHO[G.lr] : '') : 'more than half the deck is knights, which move the robber and count toward Largest Army'; }
  function waitText(g) { return g.wait === 0 ? 'you can pay for it now' : 'about ' + s(Math.round(g.wait), 'turn') + ' away'; }

  // ---------- practice questions ----------
  function played(rounds, okay) { // a real position: bots play until it's your move somewhere in the middle of a game
    for (var t = 0; t < 40; t++) { var G = CT.create([8, 8, 8, 8], rnd(4)), stop = rounds[0] + rnd(rounds[1] - rounds[0] + 1), n = 0; while (G.ph !== 'over' && n++ < 3000 && !(G.round >= stop && G.cur === ME && G.ph === 'main' && !G.free)) CT.apply(G, CT.think(G)); if (G.ph === 'main' && G.cur === ME && okay(G)) return G; } return null;
  }
  function seats(G) { return '<div class="ctseats">' + [0, 1, 2, 3].map(function (p) { return '<div class="' + (G.cur === p ? 'on' : '') + '"><span><i style="background:' + INK[p] + '"></i>' + WHO[p] + '</span><b>' + (p === ME || G.ph === 'over' ? CT.points(G, p) : CT.open(G, p)) + '</b><small>' + s(CT.sum(G.p[p].r), 'card') + '</small>' + (G.p[p].kn ? '<small>' + s(G.p[p].kn, 'knight') + '</small>' : '') + (G.lr === p || G.la === p ? '<small class="t">' + [G.lr === p ? 'Road' : '', G.la === p ? 'Army' : ''].filter(Boolean).join(', ') + '</small>' : '') + '</div>'; }).join('') + '</div>'; }
  function verdict(id, credit, title, body) { return L.verdict(id, credit, title, body, !/^(dots|sevens|race|dev)$/.test(id)); }
  // choose something on the board: tap to select, then confirm
  function tapQ(id, q, G, kind, ids, btn, judge) {
    var sel = null, res = null;
    return { id: id, show: function () { return '<h2 class="ctq">' + q + '</h2>' + (kind === 'h' ? seats(G) : '') + '<div class="ctwrap">' + (res ? boardSVG(G, res.show) : boardSVG(G, opt())) + '</div>'; }, ask: function (v, done) {
      var d = $$('.gpq', v)[1]; d.innerHTML = '<button class="btn primary big" id="cto" disabled>' + btn + '</button>';
      function again(x) { sel = x; $('.ctwrap', v).innerHTML = boardSVG(G, opt()); wireBoard(v, kind, ids, again); $('#cto', v).disabled = false; } wireBoard(v, kind, ids, again);
      $('#cto', v).onclick = function () { if (sel === null) return; res = judge(sel); done(res.credit, res.html); };
    } }; function opt() { var o = { sel: sel }; o[kind] = ids; return o; }
  }
  var Q = GP.asks(verdict), numQ = Q.num, choiceQ = Q.pick;
  function spotQ(id, aim, before) {
    var G; for (var t = 0; t < 60; t++) { G = CT.create([8, 8, 8, 8], id === 'first' ? (4 - before) % 4 : 0); while (!(G.ph === 'setS' && G.cur === ME && G.step === (id === 'first' ? before : 7))) CT.apply(G, CT.think(G)); var a = CT.spots(G, ME), gap = a[4].u / a[0].u; if (aim === 1 || t > 50 || (aim === 0 ? gap < .84 : gap > .9)) break; }
    return cornerQ(id, G);
  }
  // each of these asks about one position: a new one for practice, or one you got wrong in a game
  function cornerQ(id, G) {
    var before = G.step; return tapQ(id, id === 'first' ? (before ? 'You place ' + ['', 'second', 'third', 'last'][before] + '. ' : 'You place first. ') + 'Tap your best corner.' : 'Place your second settlement. Yours is the gold one.', G, 'v', CT.spots(G, ME).map(function (x) { return x.v; }), 'Place it here', function (v) {
      var j = judgeSpot(G, ME, v); return { credit: j.credit, show: { mine: v, good: { v: j.best } }, html: verdict(id, j.credit, v === j.best ? 'The best corner on the board' : j.credit === 1 ? 'Right: as good as the best' : j.credit ? 'Good, not the best: number ' + j.rank + ' of ' + j.of : 'There was much better: yours is number ' + j.rank + ' of ' + j.of, j.why + ' ' + j.because) };
    });
  }
  function robQ(G) { return tapQ('rob', 'You rolled a 7. Where does the robber go?', G, 'h', G.hx.map(function (x, i) { return i; }).filter(function (i) { return i !== G.rob; }), 'Send the robber here', function (h) { var j = judgeRob(G, ME, h); return { credit: j.credit, show: { sel: h, h: [h], good: { h: j.best } }, html: verdict('rob', j.credit, h === j.best ? 'The best place for it' : j.credit === 1 ? 'Right: as good as the best' : j.credit ? 'It hurts, but another place hurts more' : 'That one doesn’t do much for you', j.why) }; }); }
  function uses(G) { var seen = {}, out = []; CT.goals(G, ME).forEach(function (x) { var k = x.t + (x.t === 'S' && !x.path.length ? 0 : 1); if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out; } // one of each kind of plan
  function buildQ(G) {
    var g = uses(G).slice(0, 4), o = g.slice(); for (var i = o.length - 1; i > 0; i--) { var j = rnd(i + 1), t = o[i]; o[i] = o[j]; o[j] = t; }
    return choiceQ('build', 'It’s your turn. What should your cards go toward?', seats(G) + '<div class="ctwrap sm">' + boardSVG(G) + '</div>' + tiles(G.p[ME].r), o.map(function (x) { return planName(G, x); }), function (i) { var x = o[i], b = g[0], q = x.score / b.score, c = q >= .9 ? 1 : q >= .72 ? .5 : 0; return [c, x === b ? 'Right' : c === 1 ? 'Right: as good as the best' : c ? 'Reasonable, but there’s better' : 'Your cards had a better use', (x === b ? '' : 'You chose ' + planName(G, x) + ': ' + planWhy(G, ME, x) + ', ' + waitText(x) + '. ') + 'Best: ' + planName(G, b) + '. It’s worth ' + planWhy(G, ME, b) + ', and ' + waitText(b) + '.']; });
  }
  function dealQ(G, q, give, get) { return choiceQ('trade', WHO[q] + ' offers you ' + cards(give) + ' for your ' + cards(get) + '.', seats(G) + '<div class="ctwrap sm">' + boardSVG(G) + '</div>' + tiles(G.p[ME].r), ['Take it', 'Turn it down'], function (i) { var x = judgeDeal(G, q, give, get, i === 0); return [x.credit, x.credit ? 'Right' : x.yes ? 'That was worth taking' : 'Better to say no', x.why]; }); }
  function discQ(G) {
    var P = G.p[ME], n = Math.floor(CT.sum(P.r) / 2), c = z5(), res = null;
    return { id: 'disc', show: function () { return '<h2 class="ctq">A 7. You hold ' + CT.sum(P.r) + ' cards and must give up ' + n + '. Which ones?</h2><div class="ctwrap">' + boardSVG(G) + '</div>' + (res ? tiles(P.r) : ''); }, ask: function (v, done) { discardUI($$('.gpq', v)[1], P.r, n, c, function () { var j = judgeDisc(G, ME, c); res = 1; done(j.credit, verdict('disc', j.credit, j.credit === 1 ? 'Right' : j.credit ? 'Close, but you gave up something useful' : 'You gave up cards your plan needed', j.why)); }); } };
  }
  var PHASE = { first: 'setS', second: 'setS', rob: 'rob', disc: 'disc', build: 'main', trade: 'main' };
  function sane(G, id) { var d = G.deal; return PHASE[id] === G.ph && gameOK(Object.assign({}, G, { miss: [] })) && (id === 'disc' ? G.owe[ME] > 0 : id === 'trade' ? isDeal(d) : G.cur === ME) && (id !== 'build' || uses(G).length > 1) && (PHASE[id] !== 'setS' || CT.spots(G, ME).length > 0); }
  function isDeal(d) { return GP.isObj(d) && int(d.q, 1, 3) && arr(d.give, 5, 0, 19) && arr(d.get, 5, 0, 19); }
  function again(G, id) { return id === 'rob' ? robQ(G) : id === 'disc' ? discQ(G) : id === 'build' ? buildQ(G) : id === 'trade' ? dealQ(G, G.deal.q, G.deal.give, G.deal.get) : cornerQ(id, G); }
  var ASK = {
    dots: function (aim) {
      var n = aim === 0 ? 2 : 3, a = [], all = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12]; while (a.length < n) { var x = pickOf(all); if (a.indexOf(x) < 0) a.push(x); } var d = a.reduce(function (t, x) { return t + CT.dots(x); }, 0), city = aim === 2 ? Math.random() < .5 : Math.random() < .3, how = a.map(function (x) { return x + ' has ' + CT.dots(x); }).join(', ');
      if (!city && aim && Math.random() < .5) { // two corners against each other, so no set of numbers comes back with the same answer
        var b = [], e; do { b = [pickOf(all), pickOf(all), pickOf(all)]; e = b.reduce(function (t, x) { return t + CT.dots(x); }, 0); } while (e === d || b[0] === b[1] || b[1] === b[2] || b[0] === b[2]); var hi = Math.max(d, e), lo = Math.min(d, e), x = d > e ? a : b, y = d > e ? b : a, tell = function (z) { return z.map(function (n) { return CT.dots(n); }).join(' + '); }, sm = function (z) { return z.reduce(function (t, n) { return t + n; }, 0); };
        return numQ('dots', 'One corner touches ' + list(a) + ', another ' + list(b) + '. How many dots apart are they?', hi - lo, '', 0, list(x) + ' is ' + tell(x) + ' = ' + hi + ' dots. ' + list(y) + ' is ' + tell(y) + ' = ' + lo + '. The difference is ' + (hi - lo) + '.', [[Math.abs(sm(a) - sm(b)), 'You compared the numbers on the tiles. Compare their dots.'], [hi, 'That’s the better corner alone. Take the other one away.']]);
      }
      return city ? numQ('dots', 'A city touches ' + list(a) + '. How many cards does it bring in 36 rolls, on average?', d * 2, '', 0, 'Dots: ' + how + ', so ' + d + '. A city collects two at a time: ' + d * 2 + '.', [[d, 'That’s a settlement. A city collects two cards each time.'], [a.reduce(function (t, x) { return t + x; }, 0), 'You added the numbers. Add the dots.']])
        : numQ('dots', 'A corner touches ' + list(a) + '. How many dots is that?', d, '', 0, 'Dots: ' + how + '. Together ' + d + ', so about ' + d + ' cards in 36 rolls.', [[a.reduce(function (t, x) { return t + x; }, 0), 'You added the numbers. Count the dots: the ways to roll each one.'], [d + 1, 'One too many. A number’s dots are 6 minus its distance from 7.'], [d - 1, 'One short. A number’s dots are 6 minus its distance from 7.']]);
    },
    first: function (aim) { return spotQ('first', aim, rnd(4)); }, second: function (aim) { return spotQ('second', aim); },
    rob: function (aim) {
      var G = played([4, 11], function (G) { var a = G.hx.map(function (x, i) { return i === G.rob ? -9 : CT.robValue(G, ME, i).u; }).sort(function (x, y) { return y - x; }); return aim === 1 || (aim === 0 ? a[2] < a[0] * .75 : a[2] > a[0] * .7); }) || played([4, 11], function () { return true; });
      return robQ(G);
    },
    sevens: function (aim) {
      if (Math.random() < .4) { // the same sum with your own numbers instead of the 7
        var h = pickOf([4, 5, 6, 8, 9, 10]), w = CT.dots(h), m = (aim === 0 ? 3 : 2) + rnd(aim === 0 ? 4 : 9), no = Math.pow(1 - w / 36, m), g = Math.round((1 - no) * 100);
        return numQ('sevens', 'Your only wheat is on ' + h + '. What’s the chance you get some in the next ' + m + ' rolls?', g, '%', 5, h + ' comes ' + w + ' times in 36, so it misses ' + Math.round((1 - w / 36) * 100) + '% of the time. ' + m + ' misses running: ' + (100 - g) + '%. So at least one: ' + g + '%. Within 5 counts.', [[Math.min(100, Math.round(w / 36 * m * 100)), 'You multiplied one roll by ' + m + '. That counts the lucky runs twice.'], [100 - g, 'That’s the chance it never comes. Take it away from 100.'], [Math.round(w / 36 * 100), 'That’s one roll only.']]);
      }
      var k = aim === 0 ? 2 + rnd(4) : 1 + rnd(8), a = Math.round((1 - Math.pow(5 / 6, k)) * 100); if (aim === 2 && Math.random() < .5) { var c = 9 + rnd(6); return numQ('sevens', 'You pass the dice holding ' + c + ' cards. On average, how many do you lose to 7s before your next turn? (4 rolls, one decimal)', Math.round(.518 * Math.floor(c / 2) * 10) / 10, '', .3, 'The chance of at least one 7 in 4 rolls is 52%, and a 7 takes ' + Math.floor(c / 2) + ' of your ' + c + ' cards. 0.52 × ' + Math.floor(c / 2) + ' = ' + (.518 * Math.floor(c / 2)).toFixed(1) + ', before any second 7.', [[Math.floor(c / 2), 'That’s what one 7 takes. Multiply it by the 52% chance that one comes.'], [Math.floor(c / 2) / 6, 'That’s the risk of a single roll. There are 4 before you act again.']]); }
      return numQ('sevens', 'The dice will be rolled ' + s(k, 'time') + ' before you can spend. What’s the chance of at least one 7?', a, '%', 4, 'No 7 on one roll: 5 in 6, or 83%. No 7 ' + s(k, 'time') + ' running: ' + (100 - a) + '%. So at least one: ' + a + '%.', [[Math.round(k / 6 * 100), 'You added 1/6 for each roll. That counts the cases with two 7s twice, and it would pass 100% after 6 rolls.'], [100 - a, 'That’s the chance of no 7 at all. Take it away from 100.'], [17, 'That’s the chance on a single roll.']]);
    },
    build: function () { return buildQ(played([3, 13], function (G) { var a = uses(G); return a.length >= 3 && a[0].wait <= 3 && a[1].score < a[0].score * .82 && CT.sum(G.p[ME].r) > 1; }) || played([3, 13], function (G) { return uses(G).length > 1; })); },
    trade: function (aim) {
      var G, q, give, get, j; for (var t = 0; t < 60; t++) { G = played([3, 12], function (G) { return CT.sum(G.p[ME].r) >= 3; }); q = 1 + rnd(3); give = z5(); get = z5(); var mine = kinds(G.p[ME].r), his = kinds(G.p[q].r); if (!his.length) continue; give[pickOf(his)] = 1; get[pickOf(mine)] = 1; if (give.some(function (x, i) { return x && get[i]; })) continue; j = judgeDeal(G, q, give, get, true); if (t > 45 || (Math.abs(j.gain) > (aim === 2 ? .04 : .12) && j.yes === (t % 2 === 0 || t > 25))) break; }
      if (!j) return ASK.dots(aim);
      return dealQ(G, q, give, get);
    },
    disc: function () { var G = played([4, 13], function (G) { return CT.sum(G.p[ME].r) >= 5; }) || played([4, 13], function () { return true; }), P = G.p[ME]; while (CT.sum(P.r) < 8 + rnd(3)) { var k = rnd(5); if (P.r[k] < 6) P.r[k]++; } return discQ(G); },
    race: function () {
      var army = Math.random() < .5, you = army ? rnd(4) : 2 + rnd(5), has = Math.random() < .75, them = army ? 3 + rnd(3) : 5 + rnd(4), min = army ? 3 : 5, need, w = army ? 'knight' : 'road'; if (!has) { them = min - 1; you = Math.min(you, min - 1); } if (has && you >= them) you = them - 1; need = Math.max(min, has ? them + 1 : min) - you;
      return numQ('race', (has ? 'Red holds ' + (army ? 'Largest Army with ' + them + ' knights' : 'Longest Road with ' + them) + '. ' : 'Nobody holds ' + (army ? 'Largest Army' : 'Longest Road') + ' yet. ') + 'You have ' + (army ? 'played ' + you : 'a road of ' + you) + '. How many more ' + w + 's until it’s yours?', need, '', 0, has ? 'Red has ' + them + ', and a tie keeps the title where it is. You need ' + (them + 1) + ', so ' + need + ' more.' : 'It starts at ' + min + '. You have ' + you + ', so ' + need + ' more.', [[has ? them - you : -1, 'That only ties, and Red keeps it on a tie.'], [min - you, 'That reaches the minimum of ' + min + ', but Red is already past it.']]);
    },
    dev: function (aim) {
      var kn = 1 + rnd(8), pt = aim === 2 ? rnd(4) : 0, o = rnd(4), seen = kn + pt + o, a = Math.round((14 - kn) / (25 - seen) * 100);
      return numQ('dev', (seen ? 'You’ve seen ' + list([s(kn, 'knight'), pt ? s(pt, 'point card') : '', o ? s(o, 'other card') : ''].filter(Boolean)) + '. ' : 'No development cards are out yet. ') + 'What’s the chance the next one is a knight?', a, '%', 4, 'Knights left: ' + (14 - kn) + ' of 14. Cards left: ' + (25 - seen) + ' of 25. ' + (14 - kn) + ' ÷ ' + (25 - seen) + ' = ' + a + '%.', seen ? [[56, 'That’s the chance with a full deck. Take away what you’ve seen.'], [Math.round((14 - kn) / 25 * 100), 'You took the knights away but not the cards. ' + (25 - seen) + ' are left, not 25.']] : [[20, 'That’s the chance of a point card. There are 14 knights in 25.'], [50, 'Close, but count them: 14 of 25.']]);
    }
  };
  function judgeDeal(G, q, give, get, yes) { // give: what you'd receive from q. get: what you'd hand over
    function after(p, plus, minus) { return G.p[p].r.map(function (n, r) { return n + plus[r] - minus[r]; }); } var a = CT.worth(G, ME), b = CT.worth(G, ME, after(ME, give, get)), gain = b / Math.max(.05, a) - 1, lead = CT.open(G, q) >= 8, h0 = CT.worth(G, q), h1 = CT.worth(G, q, after(q, get, give)), his = h1 / Math.max(.05, h0) - 1, want = !lead && gain > .02 && gain > his * .35;
    var g = CT.goals(G, ME, after(ME, give, get))[0], g0 = CT.goals(G, ME)[0], close = !lead && Math.abs(gain - Math.max(.02, his * .35)) < .03;
    return { gain: gain, yes: want, credit: want === yes || close ? 1 : 0, id: 'trade', why: lead ? WHO[q] + ' has ' + s(CT.open(G, q), 'point') + '. At that score every card you hand over helps them finish.' : (gain > .02 ? 'It moves you closer to ' + planName(G, g) + ' (' + waitText(g) + ', was ' + waitText(g0) + ').' : gain < -.02 ? 'It gives away something you need for ' + planName(G, g0) + '.' : 'It changes nothing for you.') + (his > Math.max(.05, gain) ? ' It helps ' + WHO[q] + ' more than it helps you.' : his > .02 ? ' It helps ' + WHO[q] + ' a little too.' : ' It does little for ' + WHO[q] + '.') + (close ? ' It’s close either way.' : '') };
  }
  function judgeDisc(G, p, c) { var n = CT.sum(c), b = CT.discard(G, p, n), h = G.p[p].r, f = function (x) { return CT.worth(G, p, h.map(function (y, i) { return y - x[i]; })); }, q = f(c) / Math.max(.01, f(b)), g = CT.goals(G, p, h.map(function (y, i) { return y - b[i]; }))[0]; return { id: 'disc', credit: q >= .94 ? 1 : q >= .8 ? .5 : 0, why: (q >= .94 ? '' : 'You gave up ' + cards(c) + '. Better: ' + cards(b) + '. ') + 'That keeps ' + planName(G, g) + ' ' + waitText(g).replace('you can pay for it now', 'ready to build') + '.' }; }
  function discardUI(d, h, n, c, go) { (function draw() { var t = CT.sum(c); d.innerHTML = '<div class="cthand pick">' + h.map(function (x, r) { return '<button data-r="' + r + '" class="' + (x - c[r] ? '' : 'none') + '" style="--c:' + LAND[r] + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + RES[r] + '"/></svg><b>' + (x - c[r]) + '</b><span>' + (c[r] ? 'giving ' + c[r] : GP.cap(RES[r])) + '</span></button>'; }).join('') + '</div><button class="btn primary big" id="ctd"' + (t === n ? '' : ' disabled') + '>' + (t === n ? 'Give up these ' + n : 'Tap ' + s(n - t, 'more card')) + '</button>' + (t ? '<button class="btn ghost sm" id="ctu">Start over</button>' : ''); $$('[data-r]', d).forEach(function (b) { b.onclick = function () { var r = +b.dataset.r; if (CT.sum(c) < n && h[r] - c[r] > 0) { c[r]++; draw(); } }; }); $('#ctd', d).onclick = function () { if (CT.sum(c) === n) go(); }; var u = $('#ctu', d); u.onclick = function () { for (var i = 0; i < 5; i++) c[i] = 0; draw(); }; })(); }

  // ---------- a game ----------
  function fresh() { var lv = Math.floor(st().lv), b = function () { return Math.max(1, Math.min(8, lv + (Math.random() < st().lv % 1 ? 1 : 0))); }, G = CT.create([8, b(), b(), b()], st().g ? 0 : rnd(4)); G.miss = []; G.dec = [0, 0]; st().game = G; App.save(); return G; }
  var NO = { first: 'There was a better corner', second: 'There was a better corner', rob: 'Another land hurts them more', trade: 'Not a good call on that trade', disc: 'You needed some of those', build: 'Your cards had a better use' };
  function tell(G, ev) { // what just happened, in one line
    var w = WHO[ev.p], me = ev.p === ME; function v(a, b) { return w + ' ' + (me ? a : b); }
    switch (ev.t) {
      case 'S': return v('built', 'built') + ' a settlement'; case 'R': return w + ' built a road' + (G.lr === ev.p && ev.lr ? ' and took Longest Road' : ''); case 'C': return w + ' built a city'; case 'D': return me ? 'You drew: ' + DEVN[ev.card].toLowerCase() : w + ' bought a development card';
      case 'roll': var g = ev.got[ME]; return w + ' rolled ' + ev.n + (ev.n === 7 ? '. The robber moves' : CT.sum(g) ? '. You get ' + cards(g) : '. Nothing for you'); case 'disc': return w + ' gave up ' + cards(ev.c);
      case 'rob': return w + ' moved the robber to ' + landName(G, ev.h) + (ev.q >= 0 ? ' and took ' + (me || ev.q === ME ? 'a ' + RES[ev.got] : 'a card') + ' from ' + (ev.q === ME ? 'you' : WHO[ev.q]) : '');
      case 'kn': return w + ' played a knight' + (ev.army ? ' and took Largest Army' : ''); case 'roads': return w + ' played road building'; case 'plenty': return w + ' took ' + RES[ev.a] + ' and ' + RES[ev.b] + ' from the bank'; case 'mono': return w + ' called ' + RES[ev.r] + ' and took ' + ev.n;
      case 'bank': return w + ' traded ' + ev.n + ' ' + RES[ev.g] + ' for ' + RES[ev.r]; case 'swap': return w + ' gave ' + (ev.q === ME ? 'you' : WHO[ev.q]) + ' ' + cards(ev.give) + ' for ' + cards(ev.get);
    } return '';
  }
  function play(replace) {
    var G = st().game || fresh(), said = '', note = null, mode = null, sel = null, over = null, helped = false, fast = false, timer = null, built = false, asks = 0, undo = null, missed = [];
    if (!Array.isArray(G.dec)) G.dec = [0, 0];
    App.screen('Catan', function draw(v) { paint(v); }, { replace: replace, full: true, info: L.screen });
    function live(v) { return document.contains(v) && st().game === G; }
    // the coach marks one choice: progress, what to show, what to remember for the end
    function coach(j, right, deal) {
      var c = helped ? Math.min(.5, j.credit) : j.credit; helped = false; undo = null; note = { c: j.credit, id: j.id, t: j.credit === 1 ? right : j.credit ? 'Fine, but there was better' : j.no || NO[j.id], why: j.why + (j.because ? ' ' + j.because : '') }; if (G.redo) { delete G.redo; return; } // a second try is for learning, not for the score
      L.grade(j.id, c); G.dec[1]++; G.dec[0] += j.credit; if (j.credit) return; var was = GT.copy(G); if (!deal) undo = was; var g = GT.copy(G); g.miss = []; delete g.dec; if (deal) g.deal = deal; if (PHASE[j.id] && sane(g, j.id)) missed.push(L.keep(j.id, g));
      if (G.miss.length < 12) G.miss.push('Round ' + G.round + ': ' + (j.no || NO[j.id]) + '. ' + j.why); }
    function takeBack(v) { clearTimeout(timer); undo.miss = G.miss; undo.dec = G.dec; undo.redo = 1; G = st().game = undo; undo = note = mode = sel = null; built = false; said = ''; App.save(); paint(v); }
    function act(a, v) { var lr = G.lr, ev = CT.apply(G, a); ev.lr = G.lr !== lr; if (a.t !== 'end') said = tell(G, ev); if (a.t === 'D' || a.t === 'roll' || a.t === 'end') undo = null; /* what you’ve seen can’t be unseen */ mode = null; sel = null; if (G.ph === 'over') finish(); App.save(); paint(v); }
    function finish() {
      var b = st(), won = G.win === ME, pts = [0, 1, 2, 3].map(function (p) { return CT.points(G, p); }), place = 1 + [1, 2, 3].filter(function (q) { return pts[q] > pts[ME] || q === G.win; }).length, lv = Math.floor(b.lv), step = b.games < 4 ? 2 : 1; if (b.g) { b.g.n++; if (GD.ready('ct', b.g)) L.known(); b.game = null; over = { won: won, pts: pts, place: place, up: 0, lv: lv }; if (won) App.celebrate('win'); return; } b.games++; if (won) b.wins++;
      b.lv = Math.max(1, Math.min(8, b.lv + (won ? .6 * step : place === 2 ? 0 : -.25 * step))); b.game = null; var n2 = Math.floor(b.lv); over = { won: won, pts: pts, place: place, up: n2 - lv, lv: n2 }; if (won) App.celebrate('win');
    }
    function bots(v) { // one bot action at a time, slow enough to follow. Tap the line to speed up
      clearTimeout(timer); timer = setTimeout(function () {
        if (!live(v) || mode === 'offer') return; if (waitsForMe()) return paint(v);
        var a = CT.think(G, function (q) { return q === ME; }); if (a.t === 'offer') { mode = 'offer'; offer = a; return paint(v); } act(a, v);
      }, fast ? 60 : G.ph === 'setS' || G.ph === 'setR' ? 500 : 750);
    }
    var offer = null;
    function waitsForMe() { return G.ph === 'disc' ? G.owe[ME] > 0 : G.cur === ME; }
    function can(t) { var i; if (t === 'R') { for (i = 0; i < 72; i++) if (CT.legal(G, { t: 'R', e: i })) return true; return false; } if (t === 'S' || t === 'C') { for (i = 0; i < 54; i++) if (CT.legal(G, { t: t, v: i })) return true; return false; } return CT.legal(G, { t: t }); }
    function ids(t) { return (t === 'R' ? CT.ED : CT.VX).map(function (x, i) { return i; }).filter(function (i) { return CT.legal(G, t === 'R' ? { t: t, e: i } : { t: t, v: i }); }); }

    function paint(v) {
      if (!document.contains(v)) return; if (over) return end(v);
      var mine = mode !== 'offer' && waitsForMe(), ph = G.ph, pickT = ph === 'setS' ? 'S' : ph === 'setR' || G.free ? 'R' : mode === 'R' || mode === 'S' || mode === 'C' ? mode : null, o = {}, kind = null, opts = [];
      if (mine && ph === 'rob') { kind = 'h'; opts = G.hx.map(function (x, i) { return i; }).filter(function (i) { return i !== G.rob; }); } else if (mine && pickT && ph !== 'disc') { kind = pickT === 'R' ? 'e' : 'v'; opts = ids(pickT); }
      if (kind) { o[kind] = opts; o.sel = sel; }
      var line = mode === 'offer' ? WHO[G.cur] + ' gives you ' + cards(offer.give) + ' for your ' + cards(offer.get) : !mine ? said || WHO[G.cur] + ' is thinking' : ph === 'setS' ? 'Tap a corner for your ' + (G.step < 4 ? 'first' : 'second') + ' settlement' : ph === 'setR' ? 'Now tap a road next to it' : ph === 'rob' ? 'Tap where the robber goes' : ph === 'disc' ? 'A 7. You hold ' + CT.sum(G.p[ME].r) + ' cards, so half must go' : G.free ? 'Tap a free road, ' + G.free + ' left' : pickT ? 'Tap where to build it' : said || 'Your turn';
      v.innerHTML = (mine ? L.tipHTML(G) : '') + seats(G) + '<div class="ctwrap">' + boardSVG(G, o) + '</div><button class="ctline" id="ctl">' + '<span>' + line + '</span>' + (note ? '<span class="' + (note.c === 1 ? 'ok' : note.c ? 'mid' : 'no') + '">' + note.t + '. <u>Why?</u></span>' : '') + '</button>' + (undo && note && !note.c && mode !== 'offer' ? '<button class="btn sm ctback" id="cgback">Take it back and try again</button>' : '') + (ph === 'setS' || ph === 'setR' ? '' : tiles(G.p[ME].r)) + '<div class="ctact"></div>';
      L.tipWire(v, G, function () { paint(v); }); if ($('#cgback', v)) $('#cgback', v).onclick = function () { takeBack(v); }; var d = $('.ctact', v); $('#ctl', v).onclick = function () { if (note) GP.sheet(note.t, '<p>' + note.why + '</p>' + L.rule(note.id) + L.life(note.id)); else if (!mine) { fast = !fast; App.toast(fast ? 'Bots play fast' : 'Bots play at normal speed'); } };
      if (mode === 'offer') { d.innerHTML = '<div class="bjbtns"><button class="btn" id="ctno">No</button><button class="btn primary" id="ctyes">Take it</button></div>'; [['#ctno', false], ['#ctyes', true]].forEach(function (x) { $(x[0], v).onclick = function () { coach(judgeDeal(G, G.cur, offer.give, offer.get, x[1]), 'Good call on that trade', { q: G.cur, give: offer.give, get: offer.get }); mode = null; if (x[1]) act({ t: 'swap', q: ME, give: offer.give, get: offer.get }, v); else { said = 'You turned it down'; App.save(); paint(v); } }; }); return; }
      if (!mine) return bots(v);
      if (ph === 'disc') { var c = z5(); return discardUI(d, G.p[ME].r, G.owe[ME], c, function () { coach(judgeDisc(G, ME, c), 'Good cards to give up'); act({ t: 'disc', p: ME, c: c }, v); }); }
      if (kind) {
        var back = mode && !G.free && ph === 'main'; d.innerHTML = (back ? '<div class="ctend"><button class="btn" id="ctx">Cancel</button>' : '') + '<button class="btn primary' + (back ? '' : ' big') + '" id="ctgo"' + (sel === null ? ' disabled' : '') + '>' + (ph === 'rob' ? 'Send the robber here' : 'Build it here') + '</button>' + (back ? '</div>' : '') + (mode && !G.free && ph === 'main' ? '' : ph === 'setR' ? '' : '<button class="btn ghost sm" id="cth">Hint, for half credit</button>');
        wireBoard(v, kind, opts, function (i) { sel = i; paint(v); }); $('#ctx', d).onclick = function () { mode = null; sel = null; paint(v); }; $('#cth', d).onclick = function () { helped = true; hint(); }; $('#ctgo', d).onclick = function () { if (sel !== null) choose(sel, v, pickT); }; return;
      }
      if (ph === 'roll') { var kn = CT.legal(G, { t: 'kn' }); d.innerHTML = '<button class="btn primary big" id="ctr">Roll the dice</button>' + (kn ? '<button class="btn big" id="ctk">Play a knight first</button>' : ''); $('#ctr', d).onclick = function () { note = null; built = false; asks = 0; act({ t: 'roll' }, v); }; $('#ctk', d).onclick = function () { note = null; act({ t: 'kn' }, v); }; return; }
      var D = G.p[ME].d, has = !G.done && (D[0] || D[2] || D[3] || D[4]);
      d.innerHTML = '<div class="ctgrid">' + [['R', 'Road'], ['S', 'Settlement'], ['C', 'City'], ['D', 'Buy a card'], ['trade', 'Trade'], ['card', 'Play a card']].filter(function (x) { return x[0] === 'trade' ? CT.sum(G.p[ME].r) > 0 : x[0] === 'card' ? has : can(x[0]); }).map(function (x) { return '<button class="btn" data-a="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="ctend"><button class="btn" id="cth">Hint</button><button class="btn primary" id="cte">End turn</button></div>';
      $$('[data-a]', d).forEach(function (b) { b.onclick = function () { var a = b.dataset.a; if (a === 'trade') return tradeSheet(v); if (a === 'card') return cardSheet(v); if (a === 'D') { judgeBuild({ t: 'D' }); return act({ t: 'D' }, v); } mode = a; sel = null; paint(v); }; });
      $('#cth', d).onclick = function () { helped = true; hint(); };
      $('#cte', d).onclick = function () { var j = judgeEnd(); if (j && !d.dataset.sure) { d.dataset.sure = 1; note = j; paint(v); $('.ctact', v).dataset.sure = 1; return; } if (!j) note = null; act({ t: 'end' }, v); said = ''; };
    }
    function choose(i, v, t) {
      if (G.ph === 'rob') { coach(judgeRob(G, ME, i), 'Good place for the robber'); var q = CT.victims(G, i, ME), go = function (x) { act({ t: 'rob', h: i, q: x }, v); }; if (q.length < 2) return go(q.length ? q[0] : -1); var sh = App.modal('<h2>Take a card from</h2><div class="bjbtns">' + q.map(function (x) { return '<button class="btn" data-q="' + x + '">' + WHO[x] + '<br><small>' + s(CT.sum(G.p[x].r), 'card') + ', ' + s(CT.open(G, x), 'point') + '</small></button>'; }).join('') + '</div>', false); $$('[data-q]', sh).forEach(function (b) { b.onclick = function () { App.closeModal(); go(+b.dataset.q); }; }); return; }
      if (G.ph === 'setS') coach(judgeSpot(G, ME, i), 'Strong corner'); else if (G.ph === 'main' && !G.free) judgeBuild(t === 'R' ? { t: 'R', e: i } : { t: t, v: i });
      act(t === 'R' ? { t: 'R', e: i } : { t: t, v: i }, v);
    }
    // was this the best use of your cards? Compared with the best plan you could have started now
    function judgeBuild(a) {
      var g = CT.goals(G, ME), b = g[0], x = g.filter(function (y) { return a.t === 'R' ? y.path && y.path.indexOf(a.e) >= 0 : y.t === a.t && (a.t === 'D' || (y.v === a.v && !(y.path && y.path.length))); })[0], q = x ? x.score / b.score : 0; if (built && q >= .72) return; built = true;
      if (x && a.t !== 'R' && x.val >= 1 && q < .72 && q > .5) q = .72; // a point on the board is never a bad build
      coach({ id: 'build', credit: q >= .85 ? 1 : q >= .72 ? .5 : 0, why: q >= .85 ? GP.cap(planName(G, x)) + ' is worth ' + planWhy(G, ME, x) + '.' : (x ? '' : 'That road doesn’t lead to a corner you can use. ') + 'A better use of these cards: ' + planName(G, b) + '. It’s worth ' + planWhy(G, ME, b) + ', and ' + waitText(b) + '.' }, 'Good build');
    }
    function judgeEnd() { // about to pass with something worth doing. Shown once, then it's your call
      if (built) return null; var b = CT.goals(G, ME)[0], n = CT.sum(G.p[ME].r); if (!b) return null;
      if (b.wait === 0 && CT.start(G, ME, b)) { var w = 'You can pay for ' + planName(G, b) + ' right now. It’s worth ' + planWhy(G, ME, b) + '.'; L.grade('build', 0); G.dec[1]++; built = true; return { c: 0, id: 'build', t: 'You can still build something', why: w }; }
      if (n > 7) { built = true; return { c: .5, id: 'sevens', t: 'You hold ' + n + ' cards, a risk on a 7', why: 'There are 4 rolls before you act again, a 52% chance of a 7, and it would take ' + Math.floor(n / 2) + ' cards. Trade with the bank or build something small.' }; } return null;
    }
    function hint() {
      var t; if (G.ph === 'setS') t = 'I’d look at the corner with ' + spotText(G, CT.spots(G, ME)[0].v) + '.'; else if (G.ph === 'rob') { var h = G.hx.map(function (x, i) { return i; }).filter(function (i) { return i !== G.rob; }).sort(function (a, b) { return CT.robValue(G, ME, b).u - CT.robValue(G, ME, a).u; })[0]; t = 'I’d block ' + landName(G, h) + '. It costs ' + hurtText(hurt(G, h), ME) + '.'; }
      else { var g = CT.goals(G, ME)[0], sv = G.p[ME].r.map(function (n, r) { return Math.max(0, (g ? g.cost[r] : 0) - n); }); t = !g ? 'I’d pass.' : 'I’d go for ' + planName(G, g) + ': ' + planWhy(G, ME, g) + '. ' + (g.wait === 0 ? 'You can pay for it now' + (CT.sum(sv) ? ' after trading for ' + cards(sv) : '') + '.' : 'You still need ' + cards(sv) + '.'); } GP.sheet('What I’d do', '<p>' + t + '</p>');
    }
    function cardSheet(v) {
      var D = G.p[ME].d, sh = App.modal('<div class="grab"></div><h2>Play a card</h2><div class="ctopts">' + [[0, 'kn', 'Move the robber and steal a card'], [2, 'roads', 'Two free roads'], [3, 'plenty', 'Any two cards from the bank'], [4, 'mono', 'Take every card of one kind']].filter(function (x) { return D[x[0]]; }).map(function (x) { return '<button class="btn" data-c="' + x[1] + '">' + DEVN[x[0]] + (D[x[0]] > 1 ? ' (' + D[x[0]] + ')' : '') + '<br><small>' + x[2] + '</small></button>'; }).join('') + '</div>');
      $$('[data-c]', sh).forEach(function (b) { b.onclick = function () { var c = b.dataset.c, a = { t: c }; if (c === 'kn' || c === 'roads') { App.closeModal(); if (CT.legal(G, a)) act(a, v); else App.toast('There’s nowhere to use it now'); return; } pickRes(c === 'mono' ? 1 : 2, function (r) { if (c === 'mono') a.r = r[0]; else { a.a = r[0]; a.b = r[1]; } if (CT.legal(G, a)) act(a, v); else App.toast('The bank is out of that'); }); }; });
    }
    function pickRes(n, cb) { var got = [], sh = App.modal('<h2>' + (n === 1 ? 'Which card do you call?' : 'Pick two cards') + '</h2><div class="ctopts">' + RES.map(function (r, i) { return '<button class="btn" data-r="' + i + '">' + GP.cap(r) + '</button>'; }).join('') + '</div>'); $$('[data-r]', sh).forEach(function (b) { b.onclick = function () { got.push(+b.dataset.r); if (got.length === n) { App.closeModal(); cb(got); } else $('h2', sh).textContent = 'One more, with your ' + RES[got[0]]; }; }); }
    function tradeSheet(v) { // two ways to trade, one at a time: a fixed price at the bank, or an offer the bots can refuse
      var give = z5(), get = z5(), h = G.p[ME].r, rt = CT.rates(G, ME), sh = App.modal('<div class="grab"></div><div id="cttr"></div>'), box = $('#cttr', sh), bank = true, able = [0, 1, 2, 3, 4].filter(function (i) { return h[i] >= rt[i]; }), bg = able.length === 1 ? able[0] : -1, bt = -1;
      function tile(i, at, cls, n, word) { return '<button data-' + at + '="' + i + '" class="' + cls + '" style="--c:' + LAND[i] + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + RES[i] + '"/></svg><b>' + n + '</b><span>' + word + '</span></button>'; }
      function row(name, f) { return '<h3 class="gh">' + name + '</h3><div class="cthand pick">' + RES.map(function (r, i) { return f(i, r); }).join('') + '</div>'; }
      function frame(body) { box.innerHTML = '<h2>Trade</h2><div class="seg"><button data-w="1" aria-pressed="' + bank + '">With the bank</button><button data-w="0" aria-pressed="' + !bank + '">With the bots</button></div>' + body; $$('[data-w]', box).forEach(function (b) { b.onclick = function () { bank = b.dataset.w === '1'; draw(); }; }); }
      function draw(msg) { if (bank) theBank(msg); else theBots(msg); }
      function theBank(msg) { // tap what you give, tap what you get. The price is filled in for you
        var most = Math.max.apply(0, h), top = h.indexOf(most), a = { t: 'bank', g: bg, r: bt }, ready = bg >= 0 && bt >= 0;
        frame(row('You give', function (i, r) { return tile(i, 'g', bg === i ? 'sel' : able.indexOf(i) < 0 ? 'none' : '', rt[i], 'of ' + h[i]); }) + row('You get', function (i, r) { return tile(i, 't', bt === i ? 'sel' : i === bg ? 'none' : '', 1, GP.cap(r)); }) +
          '<p class="mute">' + (msg || (able.length ? 'The bank gives any one card for this many of the same kind.' : 'Not yet: the bank wants ' + rt[top] + ' of the same card, and the most you have is ' + (most ? most + ' ' + RES[top] : 'none') + '. A settlement at a port lowers the price to 3 or 2.')) + '</p><button class="btn primary big" id="ctbank"' + (ready ? '' : ' disabled') + '>' + (!able.length ? 'Not enough cards yet' : bg < 0 ? 'Tap what you give' : bt < 0 ? 'Now tap what you get' : 'Give ' + rt[bg] + ' ' + RES[bg] + ', get 1 ' + RES[bt]) + '</button>');
        $$('[data-g]', box).forEach(function (b) { b.onclick = function () { var i = +b.dataset.g; if (able.indexOf(i) < 0) return draw('That takes ' + rt[i] + ' ' + RES[i] + ', and you have ' + h[i] + '.'); bg = i; if (bt === i) bt = -1; draw(); }; });
        $$('[data-t]', box).forEach(function (b) { b.onclick = function () { var i = +b.dataset.t; if (i === bg) return draw('You’re giving ' + RES[i] + ' already. Pick another card to get.'); if (!G.bank[i]) return draw('The bank is out of ' + RES[i] + '.'); bt = i; draw(); }; });
        $('#ctbank', box).onclick = function () { if (!CT.legal(G, a)) return draw('That trade isn’t possible right now.'); App.closeModal(); act(a, v); };
      }
      function theBots(msg) {
        var g = kinds(give), t = kinds(get), ready = g.length && t.length && !g.some(function (r) { return get[r]; });
        frame(row('You give', function (i) { return tile(i, 'g', give[i] ? 'sel' : h[i] ? '' : 'none', give[i], 'of ' + h[i]); }) + row('You get', function (i, r) { return tile(i, 't', get[i] ? 'sel' : '', get[i], GP.cap(r)); }) + '<p class="mute">' + (msg || 'Tap a card again for more of it.') + '</p><button class="btn primary big" id="ctask"' + (ready && asks < 5 ? '' : ' disabled') + '>Ask the bots</button><button class="btn ghost sm" id="ctclr">Clear</button>');
        $$('[data-g]', box).forEach(function (b) { b.onclick = function () { var r = +b.dataset.g; give[r] = give[r] < h[r] ? give[r] + 1 : 0; draw(); }; }); $$('[data-t]', box).forEach(function (b) { b.onclick = function () { var r = +b.dataset.t; get[r] = (get[r] + 1) % 4; draw(); }; }); $('#ctclr', box).onclick = function () { give = z5(); get = z5(); draw(); };
        $('#ctask', box).onclick = function () { asks++; var y = [1, 2, 3].filter(function (q) { return CT.legal(G, { t: 'swap', q: q, give: give, get: get }) && CT.accepts(G, q, ME, give, get); }); if (!y.length) return draw(asks < 5 ? 'Nobody takes it. Offer something they need, or more of it.' : 'Nobody takes it, and they’re done listening this turn.'); y.sort(function (a, b) { return CT.open(G, a) - CT.open(G, b); }); App.closeModal(); coach(judgeDeal(G, y[0], get, give, true), 'Good trade', { q: y[0], give: get, get: give }); act({ t: 'swap', q: y[0], give: give, get: get }, v); };
      }
      draw();
    }
    function end(v) {
      var P = G.p[ME], luck = Math.round(P.got - P.due), dec = G.dec[1] ? G.dec[0] / G.dec[1] : null, seen = {}, m = G.miss.slice().reverse().filter(function (x) { var k = x.replace(/^Round \d+: /, '').split('. ')[0]; return !seen[k] && (seen[k] = 1); }).slice(0, 3); // the same mistake twice is one thing to fix
      v.innerHTML = '<div class="hsline"><span class="v">' + (over.won ? 'You won' : WHO[G.win] + ' won') + '</span><span class="k">' + (over.up > 0 ? 'The bots move up to level ' + over.lv + '.' : over.up < 0 ? 'The bots ease off to level ' + over.lv + '.' : over.won ? 'In ' + s(G.round, 'round') + '.' : 'You finished ' + ['', 'first', 'second', 'third', 'fourth'][over.place] + '.') + '</span></div>' + seats(G) +
        '<div class="group"><div class="cell"><span class="grow">Your choices</span><span class="end">' + (dec === null ? 'None judged' : pc(dec) + ' right') + '</span></div><div class="cell"><span class="grow">The dice gave you</span><span class="end">' + (luck === 0 ? 'What you were due' : s(Math.abs(luck), 'card') + (luck > 0 ? ' extra' : ' too few')) + '</span></div></div><p class="mute">' + (over.won ? (luck > 5 ? 'You won with help from the dice. Look at the choices, not only the result.' : 'The dice didn’t do this for you. That win was yours.') : dec !== null && dec >= .8 && luck < 0 ? 'You chose well and the dice didn’t pay. Play it the same way next time.' : luck > 5 ? 'The dice were kind, so the result was about choices this time.' : luck < -7 ? 'The dice ran badly against you, but these were yours to fix.' : 'Fix one thing at a time. The first one is below.') + '</p>' +
        (m.length ? '<div><h3 class="gh">What to fix</h3><div class="group">' + m.map(function (x) { return '<p class="cell"><span>' + App.esc(x) + '</span></p>'; }).join('') + '</div></div>' : '') + '<button class="btn primary big" id="ctagain">Play again</button>' + (missed.length ? '<button class="btn big" id="ctprac">Replay ' + (missed.length === 1 ? 'that weak move' : 'your last ' + Math.min(3, missed.length) + ' weak moves') + '</button>' : '');
      $('#ctagain', v).onclick = function () { App.checkpoint(function () { play(true); }); }; if (missed.length) $('#ctprac', v).onclick = function () { var m3 = missed.slice(-3); missed = []; L.replay(m3, function () { App.back(); }); };
    }
  }
  return { screen: L.screen, st: st, ASK: ASK, IDEAS: IDEAS, judgeSpot: judgeSpot, judgeRob: judgeRob, judgeDeal: judgeDeal, judgeDisc: judgeDisc, boardSVG: boardSVG, played: played, gameOK: gameOK, play: play, L: L };
})();
