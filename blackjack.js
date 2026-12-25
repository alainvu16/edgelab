// ===================== GAMES: BLACKJACK (v81) =====================
// A game for when you're bored: never on today's plan, never counted in your pace. You play a dealer bot that follows casino rules
// (6 decks, stands on every 17, blackjack pays 3 to 2, double any two cards, double after a split, split up to 4 hands, aces get one card).
// The coach doesn't use a memorized chart. It works out what every choice is worth, so it can price your exact mistake.
// Play: real shuffles, with play money from The House or for nothing. Practice: 10 spots picked for you, spaced by real days like Markets.
// Progress lives in App.S.bj. The next side games (spades, hearts, Daihinmin) can sit beside this one on the Games page.
var BJ = (function () {
  var $ = App.$, $$ = App.$$, esc = App.esc;
  var SUIT = ['♠', '♥', '♦', '♣'], FACE = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  function rk(c) { return (c >> 2) + 2; } // same card numbers as poker.js: 0 to 51
  function val(c) { var r = rk(c); return r === 14 ? 11 : Math.min(10, r); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pickOf(a) { return a[rnd(a.length)]; }

  // ---------- what a hand is worth ----------
  // Chances use an endless deck (every rank 1 in 13, tens 4 in 13). Against 6 decks that is off by a few cents per $100. Choices less than $1 per $100 apart both count as right (CLOSE), which covers the two cells where 6 decks would tip the other way.
  var CLOSE = .01;
  function pr(v) { return v === 10 ? 4 / 13 : 1 / 13; }
  function add(t, soft, v) { // one card onto a total. v 11 is an ace
    if (v === 11) { if (t + 11 <= 21) return [t + 11, 1]; v = 1; }
    t += v; if (t > 21 && soft) return [t - 10, 0]; return [t, soft];
  }
  function total(cs) { var t = 0, a = 0; cs.forEach(function (c) { var v = val(c); t += v; if (v === 11) a++; }); while (t > 21 && a) { t -= 10; a--; } return { t: t, soft: a > 0 }; }
  function isBJ(cs) { return cs.length === 2 && total(cs).t === 21; }
  var dMemo = {}, hMemo = {};
  function dealer(up) { // how the dealer ends up, once you know they don't have blackjack: {17..21: chance, bust: chance}
    if (dMemo[up]) return dMemo[up];
    var out = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bust: 0 };
    (function go(t, soft, p, first) {
      if (t > 21) { out.bust += p; return; } if (t >= 17) { out[t] += p; return; }
      var no = first ? (up === 11 ? 10 : up === 10 ? 11 : 0) : 0, all = no ? 1 - pr(no) : 1;
      for (var v = 2; v <= 11; v++) if (v !== no) { var n = add(t, soft, v); go(n[0], n[1], p * pr(v) / all, false); }
    })(up, up === 11 ? 1 : 0, 1, true);
    return dMemo[up] = out;
  }
  function stand(t, up) { if (t > 21) return -1; var d = dealer(up), e = d.bust; for (var k = 17; k <= 21; k++) e += d[k] * (t > k ? 1 : t < k ? -1 : 0); return e; }
  function hit(t, soft, up) { // one card, then the best play
    var key = t + (soft ? 's' : 'h') + up; if (key in hMemo) return hMemo[key];
    var e = 0; for (var v = 2; v <= 11; v++) { var n = add(t, soft, v); e += pr(v) * (n[0] > 21 ? -1 : Math.max(stand(n[0], up), hit(n[0], n[1], up))); } return hMemo[key] = e;
  }
  function dbl(t, soft, up) { var e = 0; for (var v = 2; v <= 11; v++) e += pr(v) * stand(add(t, soft, v)[0], up); return 2 * e; }
  function split(v, up) { // two hands that each start with one of the cards
    var e = 0; for (var w = 2; w <= 11; w++) { var n = add(v, v === 11 ? 1 : 0, w), s = stand(n[0], up); e += pr(w) * (v === 11 ? s : Math.max(s, hit(n[0], n[1], up), dbl(n[0], n[1], up))); } return 2 * e;
  }
  // every allowed choice and what it wins or loses on average, per $1 bet
  function worth(cs, up, can) {
    var x = total(cs), o = { S: stand(x.t, up), H: hit(x.t, x.soft, up) }; if (can.D) o.D = dbl(x.t, x.soft, up); if (can.P) o.P = split(val(cs[0]), up); return o;
  }
  function best(o) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; })[0]; }
  function pairOf(cs) { return cs.length === 2 && val(cs[0]) === val(cs[1]) ? val(cs[0]) : 0; }

  // ---------- the 12 ideas: which spots they cover, the rule, and where else it holds ----------
  var IDEAS = {
    pat: ['Leave a good hand alone', 'Stand on hard 17 or more, and on soft 19 or more.', 'When the answer is already yes, stop selling. Every extra move is mostly a new way to lose it.'],
    bust: ['Let the dealer make the mistake', 'With 13 to 16, stand when the dealer shows 2 to 6.', 'Sometimes the strong move is to do nothing. In a negotiation: say your number, then stop talking.'],
    stiff: ['Pick the least bad choice', 'With 12 to 16, hit when the dealer shows 7 or higher.', 'Every choice here loses money. You still pick the one that loses least, and you judge it by the odds, not by how it turned out.'],
    dbl: ['Press when you’re ahead', 'Double 11 against 2 to 10. Double 10 against 2 to 9.', 'Most of the profit comes from a few moments when the odds are yours. Stay small the rest of the time so you can afford them.'],
    soft: ['Take the free card', 'Never stand on soft 17 or less. Hit, or double against a weak dealer.', 'When trying can’t hurt you, try. A cold email, a question, an application: those are free cards.'],
    a8: ['Break up a bad start', 'Always split aces and 8s.', '16 is the worst hand there is, and two 8s are two fresh starts. Some positions shouldn’t be repaired. They should be restarted.'],
    keep: ['Don’t break what works', 'Never split 10s or 5s.', '20 wins far more than it loses. Trading a strong sure thing for two maybes feels bold and costs money.'],
    twelve: ['Know which calls are close', 'With 12: hit against 2 and 3, stand against 4 to 6.', 'These choices are only a few dollars apart per $100. Knowing which decisions are close tells you where not to lose sleep.'],
    small: ['Read who you’re up against', 'Split 2s, 3s and 7s against 2 to 7, 6s against 2 to 6, 4s only against 5 and 6.', 'Same cards, different answer, because of who is across the table. What your hand is worth depends on theirs.'],
    nine: ['Wait for the right moment', 'With 9: double against 3 to 6. Otherwise hit.', 'A decent idea needs the right opening. The same 9 is worth doubling against a 5 and not against a 7.'],
    s18: ['Good enough compared to what?', 'Soft 18: double against 3 to 6, stand against 2, 7 and 8, hit against 9, 10 and ace.', '18 feels finished. Against a 9 or better it’s behind. Good enough depends on what it has to beat.'],
    nines: ['Do the math, not the habit', 'Split 9s against 2 to 6, 8 and 9. Stand against 7, 10 and ace.', 'Against a 7 the dealer is often headed for 17, and your 18 already beats that. The habit says split. The situation says relax.']
  }, ORDER = Object.keys(IDEAS);
  function idea(cs, up, can) { // which idea a spot belongs to. '' = nothing to learn there (a small hand you'd always hit)
    var x = total(cs), p = can.P ? pairOf(cs) : 0;
    if (p === 11 || p === 8) return 'a8'; if (p === 10 || p === 5) return 'keep'; if (p === 9) return 'nines'; if (p) return 'small';
    if (x.soft) return x.t >= 19 ? 'pat' : x.t === 18 ? 's18' : 'soft';
    if (x.t >= 17) return 'pat'; if (x.t >= 12) return up >= 7 ? 'stiff' : x.t === 12 ? 'twelve' : 'bust';
    if (!can.D) return ''; return x.t >= 10 ? 'dbl' : x.t === 9 ? 'nine' : '';
  }

  // ---------- progress ----------
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function int(x, lo, hi) { return typeof x === 'number' && x === Math.floor(x) && x >= lo && x <= hi; }
  function nums(a, lo, hi, n) { return (Array.isArray(a) ? a : []).filter(function (x) { return typeof x === 'number' && x >= lo && x <= hi; }).slice(-n); }
  function cardsOK(a, n) { return Array.isArray(a) && a.length >= n && a.length < 22 && a.every(function (c) { return int(c, 0, 51); }); }
  function handOK(h) { return isObj(h) && int(h.bet, 0, 1e9) && cardsOK(h.d, 2) && Array.isArray(h.p) && h.p.length > 0 && h.p.length < 5 && int(h.i, 0, h.p.length - 1) && h.p.every(function (x) { return isObj(x) && cardsOK(x.c, 1) && int(x.x, 1, 2); }) && Array.isArray(h.bad) && h.bad.every(isObj) && int(h.n, 0, 99); }
  var checked = null;
  function st() { // the saved progress, with anything damaged repaired
    var S = App.S; if (checked && checked === S.bj) return checked;
    var b = isObj(S.bj) ? S.bj : {}, sp = isObj(b.sp) ? b.sp : {}, ok = {};
    ORDER.forEach(function (k) { var r = sp[k]; if (isObj(r) && int(r.s, 0, 4) && int(r.due, 0, 1e6) && int(r.last, 0, 1e6)) ok[k] = { s: r.s, due: r.due, last: r.last, miss: int(r.miss, 0, 1e6) ? r.miss : 0 }; });
    b.sp = ok; b.win = nums(b.win, 0, 1, 50); b.cost = nums(b.cost, 0, 100, 100); // win: your last 50 choices. cost: what each of your last 100 hands gave away, per $1 bet
    b.hands = int(b.hands, 0, 1e9) ? b.hands : 0; b.bet = int(b.bet, 0, 3) ? b.bet : 1; if (!handOK(b.hand)) b.hand = null; // bet: 0 none, 1 to 3 small to reckless
    S.bj = checked = b; return b;
  }
  function rate(n) { var w = st().win.slice(-n); return w.length ? w.reduce(function (a, x) { return a + x; }, 0) / w.length : null; }
  // same schedule as Markets (1, 3, 7, 16, 35 days): only a right answer on a due day moves an idea up; a miss brings it back tomorrow
  function grade(id, credit) {
    var b = st(), t = ML.dayNo(), r = b.sp[id], fresh = !r; b.win.push(credit); if (b.win.length > 50) b.win.shift(); if (!id) return;
    if (fresh) r = b.sp[id] = { s: 0, due: t, last: t, miss: 0 };
    if (!credit) { r.s = 0; r.due = t + 1; r.miss = t; }
    else if (r.miss !== t && (fresh || r.due <= t)) { if (!fresh && credit === 1) r.s = Math.min(4, r.s + 1); r.due = t + ML.STEPS[r.s]; }
    r.last = t;
  }
  function due() { var t = ML.dayNo(), s = st().sp; return ORDER.filter(function (k) { return s[k] && s[k].due <= t; }); }

  // ---------- saying it in words ----------
  var DO = { S: 'Stand', H: 'Hit', D: 'Double', P: 'Split' }, DID = { S: 'stood', H: 'hit', D: 'doubled', P: 'split' }, DOING = { S: 'standing', H: 'hitting', D: 'doubling', P: 'splitting' };
  function pc(x) { return Math.round(x * 100) + '%'; }
  function per100(x) { var r = Math.round(x * 100); return (r < 0 ? '−$' : r > 0 ? '+$' : '$') + Math.abs(r); }
  function upName(u) { return u === 11 ? 'an ace' : u === 8 ? 'an 8' : 'a ' + u; }
  function handName(cs, can) { var x = total(cs), p = can.P ? pairOf(cs) : 0; return p ? 'a pair of ' + (p === 11 ? 'aces' : p + 's') : (x.soft ? 'soft ' : '') + x.t; }
  function bustP(t) { var p = 0; for (var v = 2; v <= 10; v++) if (t + v > 21) p += pr(v); return p; }
  // the reason your choice was worse, from the numbers of this exact hand
  function why(cs, up, did, b, can) {
    var x = total(cs), d = dealer(up), me = handName(cs, can), u = upName(up), risk = !x.soft && x.t >= 12;
    var start = 'You ' + DID[did] + (did === 'S' || did === 'H' ? ' on ' : ' ') + me + ' against ' + u + '. ';
    if (did === 'S' && b === 'H') return start + (risk ? 'Standing only wins if the dealer busts, and with ' + u + ' showing that’s ' + pc(d.bust) + ' of the time. A hit busts you ' + pc(bustP(x.t)) + ' of the time, and it still loses less.' : x.t === 18 ? 'The dealer beats 18 ' + pc(d[19] + d[20] + d[21]) + ' of the time from here, and no single card can bust you.' : 'No single card can bust you, so standing turned down a free card.');
    if (did === 'H' && b === 'S') return start + (risk && x.t < 17 ? 'That hit busts ' + pc(bustP(x.t)) + ' of the time. The dealer busts ' + pc(d.bust) + ' of the time with ' + u + ' showing. Let them take the risk.' : risk ? 'A hit busts ' + pc(bustP(x.t)) + ' of the time, and few cards help you.' : 'The dealer ends below ' + x.t + ' or busts ' + pc(below(d, x.t)) + ' of the time. More cards make this hand worse than they make it better.');
    if (b === 'D') return start + (did === 'P' ? 'Two weak starts are worth less than one strong hand here. ' : did === 'S' ? 'One more card can’t hurt you here. ' : '') + 'You’re the favorite in this spot, so this is when to have twice the money out.';
    if (b === 'P') return start + (val(cs[0]) === 11 ? 'Together they’re a weak soft 12. Apart, each ace has a 4 in 13 chance of becoming 21.' : val(cs[0]) === 8 ? 'As one hand it’s 16, the worst total in the game. As two, each 8 can still become 18.' : 'Played as ' + x.t + ' it’s worth ' + per100(Math.max(stand(x.t, up), hit(x.t, x.soft, up))) + ' per $100. Split, it’s worth ' + per100(split(val(cs[0]), up)) + '.');
    if (did === 'D') return start + 'Doubling buys exactly one card at twice the price. ' + (b === 'S' ? 'This hand was better left alone.' : 'Here you may need a second card, or the dealer is too strong to bet more against.');
    if (did === 'P') return start + (val(cs[0]) === 10 ? 'You had 20. The dealer ends below 20 or busts ' + pc(below(d, 20)) + ' of the time. You broke up a winner.' : 'That puts twice the money on two hands that start from ' + val(cs[0]) + (b === 'S' ? ', when ' + x.t + ' was fine.' : ', against a dealer who busts only ' + pc(d.bust) + ' of the time.'));
    return start;
  }
  function below(d, t) { var p = d.bust; for (var k = 17; k < t; k++) p += d[k]; return p; }
  function oddsHTML(o, did, b) {
    return '<div class="bjodds">' + Object.keys(o).sort(function (x, y) { return o[y] - o[x]; }).map(function (k) { return '<div class="' + (k === b ? 'best' : k === did ? 'did' : '') + '"><span>' + DO[k] + (k === did ? ' (you)' : '') + '</span><b>' + per100(o[k]) + '</b></div>'; }).join('') + '</div><p class="foot" style="padding:0">What each choice wins or loses on average, per $100 bet.</p>';
  }

  // ---------- drawing cards ----------
  function card(c, down) { if (down) return '<span class="pcard back" aria-label="Face-down card"></span>'; var s = c & 3, n = FACE[rk(c)] || rk(c); return '<span class="pcard ' + (s === 1 || s === 2 ? 'red' : 'blk') + '" aria-label="' + n + SUIT[s] + '"><span class="r">' + n + '</span><span class="s">' + SUIT[s] + '</span></span>'; }
  function said(cs) { var x = total(cs); return isBJ(cs) ? 'Blackjack' : x.t > 21 ? x.t + ', bust' : (x.soft && x.t < 21 ? 'soft ' : '') + x.t; }
  function tableHTML(d, hidden, hands, at, tag) {
    return '<div class="table bjt"><div class="seat"><span class="nm">Dealer <span class="chips">' + (hidden ? 'shows ' + (val(d[0]) === 11 ? 'an ace' : val(d[0])) : said(d)) + '</span></span><div class="cards">' + d.map(function (c, i) { return card(c, hidden && i); }).join('') + '</div></div>' +
      '<div class="bjhands">' + hands.map(function (h, i) { return '<div class="seat' + (at >= 0 && hands.length > 1 ? (i === at ? ' on' : ' off') : '') + '"><div class="cards">' + h.c.map(function (c) { return card(c); }).join('') + '</div><span class="nm">' + (hands.length > 1 ? 'Hand ' + (i + 1) : 'You') + ' <span class="chips">' + said(h.c) + '</span>' + (tag ? tag(h, i) : '') + '</span></div>'; }).join('') + '</div></div>';
  }
  function btnsHTML(can) { return '<div class="bjbtns">' + ['H', 'S', 'D', 'P'].filter(function (k) { return k === 'H' || k === 'S' || can[k]; }).map(function (k) { return '<button class="btn" data-do="' + k + '">' + DO[k] + '</button>'; }).join('') + '</div><button class="btn ghost sm" id="bjstuck">I’m stuck: show the odds (half credit)</button>'; }

  // ---------- one choice, judged. Used by Play and Practice ----------
  function judge(cs, up, can, did, stuck) {
    var o = worth(cs, up, can), b = best(o), cost = o[b] - o[did], right = cost < CLOSE, id = idea(cs, up, can), was = id && st().sp[id];
    if (id) grade(id, right ? (stuck ? .5 : 1) : 0); // small hands anyone would hit don't count, or they'd flatter your score
    return { o: o, b: b, did: did, right: right, cost: cost, id: id, fresh: !!id && !was, stuck: stuck, why: right ? '' : why(cs, up, did, b, can) };
  }
  function verdictHTML(j, full) {
    var I = IDEAS[j.id], n = Math.max(1, Math.round(j.cost * 100));
    if (j.right) return '<div class="panel"><h3 class="bjok">' + (j.stuck ? 'Right, for half credit' : 'Right') + ': ' + DO[j.did].toLowerCase() + '</h3>' + (j.did === j.b ? '' : '<p class="mute">' + DO[j.b] + ' is worth the same here, give or take a few cents. Too close to matter.</p>') + (full && I ? '<p><b>' + I[0] + '.</b> ' + I[1] + '</p>' + oddsHTML(j.o, j.did, j.b) + '<p class="bjlife"><span>Away from the table</span>' + I[2] + '</p>' : '') + '</div>';
    return '<div class="panel"><h3 class="bjno">' + DO[j.b] + ' was better, by about $' + n + ' per $100</h3><p>' + j.why + '</p>' + (I ? '<p><b>' + I[0] + '.</b> ' + I[1] + '</p>' : '') + (full ? oddsHTML(j.o, j.did, j.b) + (I ? '<p class="bjlife"><span>Away from the table</span>' + I[2] + '</p>' : '') : '') + '</div>';
  }
  function wire(v, cs, up, can, act) {
    var stuck = false;
    $$('[data-do]', v).forEach(function (b) { b.onclick = function () { act(b.dataset.do, stuck); }; });
    $('#bjstuck', v).onclick = function () { stuck = true; var d = document.createElement('div'); d.className = 'panel'; d.innerHTML = oddsHTML(worth(cs, up, can)); this.replaceWith(d); };
  }

  // ---------- Practice: 10 spots, chosen for you ----------
  // two cards and a dealer card that ask for this idea. Doing well brings close calls, struggling brings clear ones (aims for 80 to 85% right).
  function spot(id) {
    var out = [], can, cs, up, r = rate(20);
    for (var i = 0; i < 4000 && out.length < 6; i++) {
      cs = [rnd(52), rnd(52)]; up = rnd(52); can = { D: 1, P: pairOf(cs) ? 1 : 0 }; if (isBJ(cs) || cs[0] === cs[1] || idea(cs, val(up), can) !== id) continue;
      var o = worth(cs, val(up), can), s = Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b - a; }); out.push({ id: id, cs: cs, up: up, can: can, gap: s[0] - s[1], key: total(cs).t + '/' + (total(cs).soft ? 's' : '') + val(up) });
    }
    out = out.filter(function (x) { return x.key !== lastKey[id]; }).concat(out).sort(function (a, b) { return a.gap - b.gap; }); // a retest never repeats the same numbers when it can
    var fresh = out.filter(function (x) { return x.key !== lastKey[id]; }); if (fresh.length) out = fresh;
    var x = r === null || (r >= .75 && r <= .88) ? pickOf(out) : r > .88 ? out[0] : out[out.length - 1]; lastKey[id] = x.key; return x;
  }
  var lastKey = {};
  function queue() { // due first, then new ideas (fewer when you're missing a lot), then your weakest
    var s = st().sp, r = rate(20), q = due(), news = ORDER.filter(function (k) { return !s[k]; }).slice(0, r === null ? 4 : r >= .75 ? 3 : 1), t = ML.dayNo();
    q = q.concat(news); var rest = ORDER.filter(function (k) { return s[k] && q.indexOf(k) < 0; }).sort(function (a, b) { return (s[b].miss === t) - (s[a].miss === t) || s[a].s - s[b].s || s[a].last - s[b].last; });
    q = q.concat(rest).slice(0, 10); for (var i = 0, n = q.length; q.length < 10; i++) q.push(q[i % n]); return q;
  }
  function practice(replace) {
    var q = queue(), n = 0, got = 0, j = null, x = null, missed = [];
    App.screen('Blackjack practice', function draw(v) {
      if (!x && n < 10) x = spot(q[n]);
      if (!x) {
        v.innerHTML = '<div class="hsline"><span class="v">' + String(got) + ' of 10</span><span class="k">' + (missed.length ? 'Back tomorrow: ' + missed.map(function (k) { return IDEAS[k][0].toLowerCase(); }).join('; ') + '.' : 'Nothing missed. The next review is spaced further out.') + '</span></div><button class="btn primary big" id="bjplay">Play some hands</button><button class="btn big" id="bjmore">10 more</button>';
        $('#bjplay', v).onclick = function () { play(true); }; $('#bjmore', v).onclick = function () { practice(true); }; return;
      }
      v.innerHTML = '<div class="hcap" style="padding:0"><span>' + (n + 1) + ' of 10</span><span>' + String(got) + ' right</span></div>' + tableHTML([x.up, 0], true, [{ c: x.cs }], -1) + (j ? verdictHTML(j, true) + '<button class="btn primary big" id="bjnext">Next</button>' : btnsHTML(x.can));
      if (j) { $('#bjnext', v).onclick = function () { j = null; x = null; n++; draw(v); $('#main').scrollTop = 0; }; return; }
      wire(v, x.cs, val(x.up), x.can, function (did, stuck) {
        j = judge(x.cs, val(x.up), x.can, did, stuck); got += j.right ? (stuck ? .5 : 1) : 0;
        if (!j.right) { if (missed.indexOf(x.id) < 0) missed.push(x.id); if (n < 9) q[Math.min(9, n + 2)] = x.id; } // comes back two spots later with other cards
        App.save(); draw(v);
      });
    }, { replace: replace });
  }

  // ---------- Play: real shuffles against the dealer ----------
  function drawCard(h) { // from a full 6-deck shoe, minus the cards already on this table
    var used = {}; h.d.concat.apply(h.d, h.p.map(function (x) { return x.c; })).forEach(function (c) { used[c] = (used[c] || 0) + 1; });
    var c; do { c = rnd(52); } while (rnd(6) < (used[c] || 0)); return c;
  }
  function staked(h) { return h.p.reduce(function (a, x) { return a + x.x * h.bet; }, 0); }
  function canDo(h) { var c = h.p[h.i].c, more = !h.bet || staked(h) + h.bet <= HS.free(); return { D: c.length === 2 && more ? 1 : 0, P: pairOf(c) && h.p.length < 4 && !(val(c[0]) === 11 && h.p.length > 1) && more ? 1 : 0 }; }
  function deal(bet) {
    var h = { bet: bet, d: [], p: [{ c: [], x: 1 }], i: 0, bad: [], n: 0 }; h.p[0].c.push(drawCard(h)); h.d.push(drawCard(h)); h.p[0].c.push(drawCard(h)); h.d.push(drawCard(h));
    st().hand = h; App.save(); return h;
  }
  function full(h) { var c = h.p[h.i].c; return total(c).t >= 21 || h.p[h.i].x === 2 || (h.p.length > 1 && val(c[0]) === 11 && c.length > 1); } // nothing left to decide on this hand
  function advance(h) { // moves on to the next hand that needs a choice. true when all are played
    for (;;) { if (h.p[h.i].c.length < 2) h.p[h.i].c.push(drawCard(h)); if (!h.p[h.i].stood && !full(h)) return false; if (h.i === h.p.length - 1) return true; h.i++; }
  }
  function act(h, did) {
    var x = h.p[h.i];
    if (did === 'S') x.stood = 1; else if (did === 'H') x.c.push(drawCard(h)); else if (did === 'D') { x.x = 2; x.c.push(drawCard(h)); }
    else h.p.splice(h.i + 1, 0, { c: [x.c.pop()], x: 1 });
  }
  function natural(h) { return h.p.length === 1 && isBJ(h.p[0].c); }
  function settle(h) { // the dealer plays, then everything is paid. Returns the result of each hand, in bets
    var live = h.p.some(function (x) { return total(x.c).t <= 21; });
    if (live && !natural(h) && !isBJ(h.d)) while (total(h.d).t < 17) h.d.push(drawCard(h));
    var d = total(h.d).t; return h.p.map(function (x) {
      var t = total(x.c).t; if (t > 21) return -x.x; if (natural(h)) return isBJ(h.d) ? 0 : 1.5; if (isBJ(h.d)) return -x.x; return x.x * (d > 21 || t > d ? 1 : t < d ? -1 : 0);
    });
  }
  var LINES = {
    wonright: ['Right plays, right result. Enjoy it, they don’t always travel together.', 'You played it by the numbers and got paid. That’s the job.', 'Earned. The dealer nods, barely.'],
    lostright: ['You played it right and lost anyway. Good decision, bad card. Play it the same way next time.', 'The cards went against you. The choices didn’t.', 'Nothing to fix here. Losing correctly is most of the work.'],
    wonbad: ['You won, but not because of how you played it. That’s luck, and it doesn’t repeat.', 'The money says yes, the odds say no. Believe the odds.'],
    lostbad: ['This one had something to fix.', 'Some of that was the cards. Some of it wasn’t.'],
    push: ['Nobody wins. The dealer is used to it.', 'Your bet comes back. No hard feelings.'],
    none: ['Nothing to decide on that one. It was all cards.', 'The cards did that by themselves.']
  };
  function line(k) { return App.freshPick('bjline', LINES[k], function (x) { return x.slice(0, 24); }, 6); }
  function finish(h) { // one place where a hand ends: pays, remembers what the mistakes cost, clears the table
    var b = st(), r = settle(h), units = r.reduce(function (a, x) { return a + x; }, 0), net = Math.round(units * h.bet), cost = h.bad.reduce(function (a, x) { return a + x.cost; }, 0);
    b.hands++; b.cost.push(Math.round(cost * 1e4) / 1e4); if (b.cost.length > 100) b.cost.shift(); b.hand = null;
    var broke = h.bet && net ? HS.table('Blackjack', net) : false; App.save();
    var k = !units ? 'push' : !h.n ? 'none' : (units > 0 ? 'won' : 'lost') + (h.bad.length ? 'bad' : 'right');
    return { r: r, units: units, net: net, say: broke ? 'You’re out of money. The House stakes you again, and will mention it.' : line(k) };
  }
  function play(replace) {
    var h = st().hand, res = null, note = null;
    function after() { if (natural(h) || isBJ(h.d) || advance(h)) res = finish(h); else App.save(); } // the dealer checks for blackjack before you act
    App.screen('Blackjack', function draw(v) {
      if (!h) { v.innerHTML = betHTML(); return wireBets(v, start); }
      var on = !res, can = on ? canDo(h) : null;
      v.innerHTML = (res ? '<div class="hsres ' + (res.units > 0 ? 'up' : res.units < 0 ? 'dn' : '') + '" style="padding:0"><span class="v">' + (h.bet ? (res.net > 0 ? '+' : '') + HS.usd(res.net) : res.units > 0 ? 'You win' : res.units < 0 ? 'Dealer wins' : 'Push') + '</span>' + (h.bet ? '<span class="k">Bankroll ' + HS.bank() + '</span>' : '') + '<p>' + esc(res.say) + '</p></div>' : '') +
        tableHTML(h.d, on, h.p, on ? h.i : -1, function (x, i) { return h.bet ? ' <span class="betchip">' + HS.usd(h.bet * x.x) + '</span>' : res && h.p.length > 1 ? ' <span class="betchip">' + (res.r[i] > 0 ? 'won' : res.r[i] < 0 ? 'lost' : 'push') + '</span>' : ''; }) +
        (on ? btnsHTML(can) + (note ? verdictHTML(note) : '') : (h.bad.length ? h.bad.map(function (j) { return j.full ? verdictHTML(j.full) : ''; }).join('') : '') + '<button class="btn primary big" id="bjagain">Deal again' + (st().bet && HS.on() ? ', ' + HS.usd(HS.stakes()[st().bet - 1].stake) : '') + '</button><button class="btn ghost" id="bjbet">Change the bet</button>');
      if (res) { $('#bjagain', v).onclick = function () { start(st().bet); }; $('#bjbet', v).onclick = function () { h = null; draw(v); }; return; }
      wire(v, h.p[h.i].c, val(h.d[0]), can, function (did, stuck) {
        note = judge(h.p[h.i].c, val(h.d[0]), can, did, stuck); if (note.id || !note.right) h.n++; if (!note.right) h.bad.push({ cost: Math.round(note.cost * 1e4) / 1e4, full: note });
        act(h, did); after(); draw(v); if (res) $('#main').scrollTop = 0;
      });
      function start(k) { st().bet = k; res = note = null; h = deal(k && HS.on() ? HS.stakes()[k - 1].stake : 0); after(); draw(v); $('#main').scrollTop = 0; }
    }, { replace: replace });
    // a hand left open is picked up where it was, so closing the app never saves you from a bad one
  }
  function betHTML() {
    var on = HS.on(); return '<div class="hsline"><span class="k">' + (on ? 'Bankroll' : 'Bets are off in The House') + '</span>' + (on ? '<span class="v">' + HS.bank() + '</span>' : '') + '</div>' +
      (on ? '<div class="hsbets">' + HS.stakes().map(function (z, i) { return '<button class="btn" data-stake="' + (i + 1) + '">' + z.name + '<b>' + HS.usd(z.stake) + '</b></button>'; }).join('') + '</div>' : '') +
      '<button class="btn ' + (on ? '' : 'primary ') + 'big" data-stake="0">Deal with no money on it</button><p class="foot" style="text-align:center">Play money, shared with The House. Even perfect play loses about 40 cents per $100 here, so this table is for practice, not for getting ahead.</p>';
  }
  function wireBets(v, go) { $$('[data-stake]', v).forEach(function (b) { b.onclick = function () { go(+b.dataset.stake); }; }); }

  // ---------- its own screen ----------
  function homeText() { var b = st(), n = due().length; return b.hand ? 'A hand is waiting for you' : n ? n + (n === 1 ? ' idea' : ' ideas') + ' to review' : b.win.length ? 'For when you’re bored' : 'The dealer is patient'; }
  function when(r) { var d = r.due - ML.dayNo(); return d <= 0 ? 'Due' : d === 1 ? 'Tomorrow' : 'In ' + d + ' days'; }
  function rules() {
    var s = App.modal('<div class="grab"></div><h2>How it’s played</h2><ul class="steps"><li>Get closer to 21 than the dealer without going over. Going over is a bust, and you lose at once.</li><li>Face cards count 10. An ace counts 11, or 1 when 11 would bust you. While it still counts 11, the hand is called soft.</li><li>Hit takes a card, stand stops. Double takes exactly one card for twice the bet. Split turns a pair into two hands, each with its own bet.</li><li>The dealer has no choices: draws to 16, stops at 17.</li><li>An ace with a 10 on the deal is blackjack. It pays 3 to 2. At a table that pays 6 to 5, walk away: it costs about 1.4% more.</li><li>There’s no insurance here. It pays 2 to 1 and hits 4 times in 13, so it loses about 8% of whatever you put on it.</li></ul><button class="btn primary big" id="bjrk">Got it</button>', true);
    $('#bjrk', s).onclick = App.closeModal;
  }
  function screen() {
    App.screen('Blackjack', function (v) {
      var b = st(), r = rate(50), c = b.cost, avg = c.length ? c.reduce(function (a, x) { return a + x; }, 0) / c.length * 100 : 0, n = due().length, first = !b.win.length && !b.hand;
      v.innerHTML = (first ? '<p class="mute">A quick game against a dealer who never bluffs, never tires and never thinks. All the skill is in your choices, and the coach prices each one.</p>' :
          '<div class="group"><div class="cell"><span class="grow">Right choices, last ' + b.win.length + '</span><span class="end">' + (r === null ? 'None yet' : pc(r)) + '</span></div><div class="cell"><span class="grow">Mistakes cost you, per $100</span><span class="end">' + (c.length ? '$' + avg.toFixed(2) : 'Play to find out') + '</span></div><div class="cell"><span class="grow">Hands played</span><span class="end">' + b.hands + '</span></div></div>') +
        '<button class="btn primary big" id="' + (b.hand ? 'bjplay' : 'bjprac') + '">' + (b.hand ? 'Finish your hand' : n ? 'Practice: ' + n + ' to review' : 'Practice 10 spots') + '</button><button class="btn big" id="' + (b.hand ? 'bjprac' : 'bjplay') + '">' + (b.hand ? 'Practice 10 spots' : 'Play the dealer') + '</button>' +
        '<div><h3 class="gh">What it teaches</h3><div class="group">' + ORDER.map(function (k) { var x = b.sp[k]; return x ? '<button class="cell" data-idea="' + k + '"><span class="grow"><span class="t">' + IDEAS[k][0] + '</span></span><span class="end">' + when(x) + '</span></button>' : '<div class="cell"><span class="grow mute">' + IDEAS[k][0] + '</span><span class="end">New</span></div>'; }).join('') + '</div><p class="foot">Reviews come back after 1, 3, 7, 16 and 35 days. Tap one you’ve met for the rule.</p></div>' +
        '<div class="group"><button class="cell" id="bjrules"><span class="grow">How it’s played</span></button></div>';
      $('#bjprac', v).onclick = function () { practice(); }; $('#bjplay', v).onclick = function () { play(); }; $('#bjrules', v).onclick = rules;
      $$('[data-idea]', v).forEach(function (e) { e.onclick = function () { var I = IDEAS[e.dataset.idea], s = App.modal('<div class="grab"></div><h2>' + I[0] + '</h2><p>' + I[1] + '</p><p class="bjlife"><span>Away from the table</span>' + I[2] + '</p><button class="btn primary big" id="bjik">Got it</button>', true); $('#bjik', s).onclick = App.closeModal; }; });
    });
  }
  App.game({ k: 'cards', group: 'Cards', name: 'Blackjack', text: homeText, go: screen });
  return { screen: screen, homeText: homeText, st: st, worth: worth, best: best, dealer: dealer, idea: idea, spot: spot, why: why, total: total, IDEAS: IDEAS, ORDER: ORDER, deal: deal, act: act, advance: advance, settle: settle, natural: natural, isBJ: isBJ, canDo: canDo, val: val, judge: judge, queue: queue, finish: finish, grade: grade, pairOf: pairOf };
})();
