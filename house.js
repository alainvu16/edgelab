// ===================== YOU AGAINST THE HOUSE (v80) =====================
// Play money, never real money. Before an item on today's plan, The House sets a line from your own last 20 answers:
// "4 of 5 or better". You bet a slice of your bankroll on beating it, or pass. The odds are fair (no cut for the house), so over time
// the bankroll only grows if you do better than your own average, and the size of the bet matters as much as being right.
// pace.js counts the answers and calls note(); core.js shows the offer, the running score and the result. Progress lives in App.S.house.
var HS = (function () {
  var $ = App.$, $$ = App.$$, esc = App.esc;
  var START = 1000, STAKED = 500, FLOOR = 50;
  var SIZES = [['Small', .02], ['Big', .1], ['Reckless', .25]];
  var RANKS = [[0, 'Tourist'], [1500, 'Regular'], [2500, 'Card counter'], [5000, 'Shark'], [10000, 'Asked to leave']];
  // subjects where every answer counts, right or wrong. In chess and xiangqi only correct moves are counted, so a line there would be a gift.
  var KINDS = { review: 1, new: 1, weak: 1, round: 1 }, SUBJ = { mkt: 1, poker: 1, words: 1, math: 1, quotes: 1, street: 1 };
  var SAY = {
    offer: ['The House has read your file.', 'Nothing personal. It’s arithmetic.', 'The line is fair. Whether you are is another matter.', 'Confidence is free. This isn’t.', 'You know something the line doesn’t, or you don’t.', 'Passing is also a position.'],
    win: ['The House would like a recount.', 'Well played. Don’t let it change you.', 'Paid in full, without a smile.', 'The House calls that variance. You may call it skill.', 'Noted. The line will be less polite next time.'],
    lose: ['The House thanks you for your contribution.', 'The line was right. It usually is.', 'An education, competitively priced.', 'You were due, you said. You weren’t.', 'The House has been called worse by better.'],
    big: ['A quarter of the stack on one line. The House sends flowers.', 'Right or wrong, that was too big. Today it was also wrong.'],
    bigwin: ['It worked. That doesn’t make it a good bet.', 'Paid. Size like that again and the House gets it back.'],
    home: ['The House is open.', 'The House remembers you.', 'The lights are on. No clocks, as usual.', 'Your seat is still warm.', 'The House always has time for you.']
  };
  function pick(a) { return App.freshPick('house', a, function (x) { return x.slice(0, 24); }, 4); }
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x, d, lo, hi) { return typeof x === 'number' && isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; }
  function usd(x) { return (x < 0 ? '−' : '') + '$' + Math.abs(Math.round(x)).toLocaleString('en-US'); }
  function signed(x) { return (x > 0 ? '+' : '') + usd(x); }
  function today() { return App.dayKey(new Date()); }

  // reads the saved bankroll, repairing anything damaged. Checked once per loaded save, then trusted.
  var checked = null;
  function st() {
    var S = App.S; if (checked && checked === S.house) return checked;
    var h = isObj(S.house) ? S.house : {};
    h.off = h.off ? 1 : 0; h.bank = Math.round(num(h.bank, START, FLOOR, 1e9)); h.peak = Math.max(h.bank, num(h.peak, START, 0, 1e9));
    ['w', 'l', 'busts'].forEach(function (k) { h[k] = Math.round(num(h[k], 0, 0, 1e6)); });
    h.log = (Array.isArray(h.log) ? h.log : []).filter(function (x) { return isObj(x) && typeof x.d === 'string' && typeof x.t === 'string' && isFinite(x.net) && isFinite(x.bank); }).slice(-60);
    var b = h.bet; if (!(isObj(b) && typeof b.id === 'string' && ['stake', 'pays', 'need', 'of', 'n', 'ok'].every(function (k) { return typeof b[k] === 'number' && isFinite(b[k]); }))) h.bet = null;
    S.house = checked = h; return h;
  }
  function on() { return !st().off; }
  function id(it) { return it.k + '|' + it.kind + '|' + it.label; }

  // ---------- the line ----------
  function chance(n, m, p) { // m or more right out of n
    var t = 0, c = 1; for (var i = 0; i <= n; i++) { if (i) c = c * (n - i + 1) / i; if (i >= m) t += c * Math.pow(p, i) * Math.pow(1 - p, n - i); } return t;
  }
  function known(k) { var x = App.S.pace.k[k]; return !!x && x.r.length >= 10; }
  function form(k) { // how often you're right, from your last 20 answers, pulled toward 75% while there are few
    var x = App.S.pace.k[k], r = (x && x.r) || []; return Math.max(.4, Math.min(.93, (r.reduce(function (a, b) { return a + b; }, 0) + 6) / (r.length + 8)));
  }
  function line(k, of) { // the score closest to a coin flip for you
    var p = form(k), best = null; for (var m = 1; m <= of; m++) { var c = chance(of, m, p); if (!best || Math.abs(c - .5) < Math.abs(best.c - .5)) best = { need: m, of: of, c: c, p: p }; } return best;
  }
  function five(x) { return Math.max(5, Math.round(x / 5) * 5); }
  function sizes(l) { var b = st().bank; return SIZES.map(function (s) { var stake = Math.min(b, five(b * s[1])); return { name: s[0], stake: stake, pays: five(stake * (1 - l.c) / l.c), big: s[1] >= .25 }; }); }
  function canBet(it) { return on() && !!it && !!KINDS[it.kind] && !!SUBJ[it.k] && !it.n && !st().bet; }

  // the offer, as part of whatever sheet is about to start this item. go() starts it, with or without a bet.
  function offerHTML(it) {
    var l = line(it.k, it.kind === 'round' ? Math.min(5, it.target) : Math.min(10, it.target)), h = st(), first = !h.w && !h.l && !h.log.length; offerHTML.l = l; offerHTML.z = sizes(l);
    return '<div class="hsline"><span class="k">The House’s line</span><span class="v">' + l.need + ' of ' + l.of + '</span><span class="k">or better. ' + (known(it.k) ? 'Your last 20 answers say ' + Math.round(l.p * 100) + '%.' : 'It assumes 75% until it knows you.') + '</span></div>' +
      '<p class="mute hsq">' + (first ? 'You start with ' + usd(h.bank) + ' of play money. Beat the line and you get paid; miss it and the House keeps your stake. The odds are fair.' : pick(SAY.offer)) + '</p>' +
      '<div class="hsbets">' + offerHTML.z.map(function (z, i) { return '<button class="btn" data-bet="' + i + '">' + z.name + '<b>' + usd(z.stake) + '</b><span>wins ' + usd(z.pays) + '</span></button>'; }).join('') + '</div>' +
      '<button class="btn primary big" id="hsno">Start without a bet</button><p class="foot" style="text-align:center;padding:0">Bankroll ' + usd(h.bank) + '. Half credit counts half. Skipping loses the stake.</p>';
  }
  function wireOffer(sheet, it, go) {
    var l = offerHTML.l, z = offerHTML.z;
    $$('[data-bet]', sheet).forEach(function (b) { b.onclick = function () { var x = z[+b.dataset.bet]; st().bet = { d: today(), id: id(it), t: it.label, k: it.k, stake: x.stake, pays: x.pays, big: x.big ? 1 : 0, need: l.need, of: l.of, n: 0, ok: 0 }; App.save(); go(); }; });
    $('#hsno', sheet).onclick = go;
  }
  function offer(it, go) { // from the Start button on Home
    if (!canBet(it)) return go();
    wireOffer(App.modal('<div class="grab"></div><h2>' + esc(it.label) + '</h2>' + offerHTML(it)), it, go);
  }

  // ---------- the running score ----------
  function note(it, credit) { var b = st().bet; if (b && b.id === id(it) && b.d === today() && b.n < b.of) { b.n++; b.ok += credit; return true; } return false; }
  function regrade(diff) { var b = st().bet; if (b) b.ok = Math.max(0, b.ok + diff); }
  function score(x) { return String(Math.round(x * 10) / 10); }
  function barHTML(it) {
    var b = st().bet; if (!b || !it || b.id !== id(it) || b.d !== today()) return '';
    var won = b.ok >= b.need, lost = b.ok + b.of - b.n < b.need;
    return '<div class="hsbar' + (won ? ' up' : lost ? ' dn' : '') + '"><span>' + (won ? 'Line beaten' : lost ? 'The House has this one' : score(b.need - b.ok) + ' more right, ' + (b.of - b.n) + ' to go') + '</span><span>' + (won ? '+' + usd(b.pays) : lost ? '−' + usd(b.stake) : usd(b.stake) + ' to win ' + usd(b.pays)) + '</span></div>';
  }

  // ---------- paying out ----------
  function book(t, net, won) { // one place where money moves
    var h = st(); h.bank += net; if (won) h.w++; else h.l++; h.peak = Math.max(h.peak, h.bank);
    var bust = h.bank < FLOOR; if (bust) { h.busts++; h.bank = STAKED; }
    h.log.push({ d: today(), t: t, net: net, bank: h.bank }); if (h.log.length > 60) h.log.shift(); return bust;
  }
  // side games (blackjack.js) play from the same bankroll: a day's hands at one table share one line, and don't count in You against the House
  function free() { var h = st(); return h.bank - (h.bet ? h.bet.stake : 0); } // what isn't already riding on today's plan
  function stakes() { return SIZES.map(function (s) { return { name: s[0], stake: Math.max(5, Math.min(five(st().bank * s[1]), Math.floor(free() / 5) * 5)) }; }); }
  function table(t, net) {
    var h = st(), x = h.log[h.log.length - 1]; h.bank += net; h.peak = Math.max(h.peak, h.bank);
    var bust = h.bank < FLOOR; if (bust) { h.busts++; h.bank = STAKED; }
    if (x && x.t === t && x.d === today()) { x.net += net; x.bank = h.bank; } else { h.log.push({ d: today(), t: t, net: net, bank: h.bank }); if (h.log.length > 60) h.log.shift(); } return bust;
  }
  function rank(peak) { return RANKS.filter(function (r) { return peak >= r[0]; }).pop(); }
  // decides an open bet once its item is over. Returns what to show, or '' when there's nothing to say.
  function settle() {
    var h = st(), b = h.bet; if (!b) return '';
    if (b.d !== today()) { h.bet = null; App.save(); return ''; } // left open overnight: stake returned
    var it = PC.plan().items.filter(function (i) { return id(i) === b.id; })[0], won = b.ok >= b.need, lost = b.ok + b.of - b.n < b.need, left = it && it.skip;
    if (it && !left && !PC.isDone(it)) return '';
    h.bet = null;
    if (!won && !lost && !(left && b.n)) { App.save(); told = 'Bet called off. Your stake is back'; return b.n ? resHTML('Push', 'Too few answers to decide it. Your stake is back.', '') : ''; }
    var r0 = rank(h.peak), bust = book(b.t, won ? b.pays : -b.stake, won), r1 = rank(h.peak); App.save(); if (won) App.celebrate('win');
    told = signed(won ? b.pays : -b.stake) + (won ? '. You beat the line' : '. The House beat you');
    return resHTML(signed(won ? b.pays : -b.stake), bust ? 'You’re out of money. The House stakes you ' + usd(STAKED) + ', and will mention it.' : r1 !== r0 ? 'You’re now known here as: ' + r1[1] + '.' : !won && left ? 'You left the table. The House kept your seat, and your stake.' : pick(b.big ? (won ? SAY.bigwin : SAY.big) : won ? SAY.win : SAY.lose), won ? 'up' : 'dn', score(b.ok) + ' of ' + b.n + ', needed ' + b.need);
  }
  var told = ''; function said() { return told; } // the last result in one line, for when there's no sheet to show it on
  function resHTML(v, say, c, sc) { return '<div class="hsres ' + c + '"><span class="v">' + v + '</span><span class="k">' + (sc ? sc + '. ' : '') + 'Bankroll ' + usd(st().bank) + '</span><p>' + esc(say) + '</p></div>'; }

  // ---------- last call: one question at even money, once a day, after the plan ----------
  function lastStake() { return Math.min(st().bank, five(st().bank * .1)); }
  function canLast() { return on() && st().last !== today() && !!(App.S.mkt || {}).placed; }
  function lastCall() {
    var h = st(), stake = lastStake(); h.last = today(); App.save();
    App.tab('mkt'); var fx = document.getElementById('fx'); if (fx) fx.remove(); // the plan's money rain stops when real stakes start
    MK.one('Last call', function (right) {
      var won = right >= 1, push = right > 0 && right < 1, bust = !push && book('Last call', won ? stake : -stake, won); App.save(); if (won) App.celebrate('win');
      var s = App.modal((push ? resHTML('Push', 'You needed the choices, so nobody wins. Your stake is back.', '') : resHTML(signed(won ? stake : -stake), bust ? 'You’re out of money. The House stakes you ' + usd(STAKED) + ', and will mention it.' : won ? 'Even money, paid. The House regrets being sentimental.' : 'One too many. The House will see you tomorrow.', won ? 'up' : 'dn')) + '<button class="btn primary big" id="hsd">Done</button>', false);
      $('#hsd', s).onclick = function () { App.closeModal(); App.tab('home'); };
    });
  }

  // ---------- Home and its own screen ----------
  function week() { var from = App.dayKey(App.addDays(new Date(), -6)); return st().log.filter(function (x) { return x.d >= from; }); }
  function net(a) { return a.reduce(function (s, x) { return s + x.net; }, 0); }
  function homeText() { var w = week(), n = net(w); return !w.length ? SAY.home[ML.dayNo() % SAY.home.length] : n > 0 ? 'You’re up ' + usd(n) + ' this week' : n < 0 ? 'The House is up ' + usd(-n) + ' this week' : 'Even this week'; }
  function bank() { return usd(st().bank); }
  function chart(log) {
    var a = [log[0].bank - log[0].net].concat(log.map(function (x) { return x.bank; })), lo = Math.min.apply(null, a), hi = Math.max.apply(null, a), W = 320, H = 90;
    var pt = a.map(function (v, i) { return (i / (a.length - 1) * W).toFixed(1) + ' ' + (H - 6 - (hi > lo ? (v - lo) / (hi - lo) : .5) * (H - 12)).toFixed(1); });
    return '<svg class="hschart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Your bankroll after each bet"><path d="M' + pt.join('L') + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
  }
  function screen() {
    App.screen('The House', function (v) {
      var h = st(), r = rank(h.peak), nx = RANKS.filter(function (x) { return x[0] > h.peak; })[0], w = week();
      v.innerHTML = '<div><p class="foot" style="padding:0">Bankroll</p><h1 class="hsbank">' + usd(h.bank) + '</h1><p class="mute">Known here as: ' + r[1] + '.' + (nx ? ' ' + usd(nx[0]) + ' makes you: ' + nx[1] + '.' : ' There is nothing above this.') + '</p></div>' +
        (h.log.length ? '<div class="group">' + chart(h.log) + '<div class="cell"><span class="grow">This week</span><span class="end">' + signed(net(w)) + '</span></div><div class="cell"><span class="grow">You against the House</span><span class="end">' + h.w + ' to ' + h.l + '</span></div>' + (h.busts ? '<div class="cell"><span class="grow">Times the House staked you</span><span class="end">' + h.busts + '</span></div>' : '') + '</div>' : '<div class="group"><p class="cell mute">No bets yet. The House makes an offer when you tap Start on today’s plan.</p></div>') +
        (h.log.length ? '<div><h3 class="gh">Last bets</h3><div class="group">' + h.log.slice(-8).reverse().map(function (x) { return '<div class="cell"><span class="grow"><span class="t" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.t) + '</span></span><span class="end hsn ' + (x.net > 0 ? 'up' : x.net < 0 ? 'dn' : '') + '">' + signed(x.net) + '</span></div>'; }).join('') + '</div></div>' : '') +
        '<div><h3 class="gh">How the line works</h3><div class="group"><p class="cell"><span>It comes from your last 20 answers in that subject and sits as close to a coin flip as it can. The payout matches the odds and the House takes no cut.</span></p><p class="cell"><span>So a bet only pays over time when you know you’ll beat your average. When you don’t, pass, or keep it small.</span></p><p class="cell"><span>These stakes are for drama. On a real trade, the rule you’re learning is 1% of the account.</span></p></div><p class="foot">Play money. It can’t be bought, cashed out or turned into anything.</p></div>' +
        '<div class="group"><button class="cell" id="hstog"><span class="grow">Bets on today’s plan</span><span class="end">' + (h.off ? 'Off' : 'On') + '</span></button></div>';
      $('#hstog', v).onclick = function () { h.off = h.off ? 0 : 1; h.bet = null; App.save(); $('#hstog .end', v).textContent = h.off ? 'Off' : 'On'; };
    });
  }
  return { st: st, on: on, canBet: canBet, offer: offer, offerHTML: offerHTML, wireOffer: wireOffer, note: note, regrade: regrade, barHTML: barHTML, settle: settle, said: said, canLast: canLast, lastCall: lastCall, lastStake: lastStake, homeText: homeText, bank: bank, usd: usd, screen: screen, line: line, chance: chance, free: free, stakes: stakes, table: table };
})();
