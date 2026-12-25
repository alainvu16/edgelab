// ===================== POKER IDEAS for LEARN =====================
// Every question is dealt fresh and answered by typing: the hand's name, a number, a seat or a plan. The card maths comes from poker.js.
// Multiple choice about players and concepts stays in the old drills, where choosing is the point.
(function () {
  var CAT = PK.CAT, rk = PK.rk, su = PK.su, SEATS = ['UTG', 'hijack', 'cutoff', 'button'];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function low(s) { return s.toLowerCase(); }
  function table(h, b) { return PK.qTable({ hero: h || null, board: b || null, q: '', opts: [] }); }
  function N(q, a, u, steps, bad, x) { a = Math.round(a * 10) / 10; return Object.assign({ kind: 'num', q: q, a: a, u: u, tol: 0, bad: bad || [], steps: steps, full: ML.show(a, u) }, x || {}); }
  function W(q, full, steps, check, opts, x) { return Object.assign({ kind: 'word', q: q, full: full, steps: steps, check: check, opts: opts }, x || {}); }
  function $m(n) { return ML.show(n, '$'); }

  // ---------- reading what you typed ----------
  function catOf(t) {
    t = low(t).replace(/[’']/g, ''); var P = [[8, /straight ?flush|royal/], [7, /quad|four|\b4/], [6, /full|boat/], [2, /two ?pair|2 ?pair/], [3, /three|trip|\bset\b|\b3/], [4, /straight|strait/], [5, /flush/], [0, /high|no ?pair|nothing/], [1, /pair/]];
    for (var i = 0; i < P.length; i++) if (P[i][1].test(t)) return P[i][0]; return -1;
  }
  function seatOf(t) { t = low(t); return /never|fold|none|no/.test(t) ? 4 : /utg|under|gun|first/.test(t) ? 0 : /hi|hj/.test(t) ? 1 : /cut|co\b/.test(t) ? 2 : /but|btn|dealer/.test(t) ? 3 : /small|sb/.test(t) ? 5 : -1; }
  // why the hand isn't what you said
  function whyNot(cards, said, real) {
    var sc = [0, 0, 0, 0], rs = {}; cards.forEach(function (c) { sc[su(c)]++; rs[rk(c)] = (rs[rk(c)] || 0) + 1; }); var n = Object.keys(rs).map(function (r) { return rs[r]; }), pairs = n.filter(function (x) { return x >= 2; }).length, run = 0, best = 0;
    for (var r = 1; r <= 14; r++) { run = rs[r === 1 ? 14 : r] ? run + 1 : 0; best = Math.max(best, run); }
    if (said < real) return 'You do have that, but the same cards make something better, and only your best five count.';
    return { 1: 'No two cards share a rank here.', 2: 'You need two different pairs, and there’s only ' + (pairs ? 'one' : 'none') + '.', 3: 'You need three cards of one rank; the most here is ' + Math.max.apply(null, n) + '.', 4: 'A straight needs five ranks in a row. The longest run here is ' + best + '.', 5: 'A flush needs five of one suit. The most here is ' + Math.max.apply(null, sc) + '.', 6: 'A full house is three of one rank plus a pair of another, and that isn’t all here.', 7: 'You need all four cards of one rank; the most here is ' + Math.max.apply(null, n) + '.', 8: 'That needs five in a row and all in one suit.' }[said] || '';
  }
  function catOpts(real, why, from) { var o = []; [real, real + 1, real - 1, real + 2, real - 2, real + 3, real - 3].forEach(function (c) { if (c >= (from || 0) && c <= 8 && o.length < 4) o.push(c); }); return o.map(function (c) { return [CAT[c], c === real, c === real ? '' : why(c)]; }); }
  // the points for a starting hand, step by step
  function score(h) {
    var a = Math.max(rk(h[0]), rk(h[1])), b = Math.min(rk(h[0]), rk(h[1])), base = { 14: 10, 13: 8, 12: 7, 11: 6 }[a] || a / 2, st = ['High card ' + PK.rname(a) + ': ' + base + ' points.'], gap = a - b - 1, off = [0, 1, 2, 4][gap] === undefined ? 5 : [0, 1, 2, 4][gap], suited = su(h[0]) === su(h[1]), t = PK.chen(h);
    if (a === b) { st.push('A pair doubles it: ' + base * 2 + (base * 2 < 5 ? ', but a pair is never below 5' : '') + '.'); return { t: t, steps: st, pair: 1, base: base }; }
    if (suited) st.push('Same suit: +2.'); if (off) st.push((gap === 1 ? 'One rank' : gap + ' ranks') + ' missing between them: −' + off + '.'); if (gap <= 1 && a < 12) st.push('Close together and below a queen: +1.');
    st.push('Total: ' + t + (base % 1 ? ' (halves round up)' : '') + '.'); return { t: t, steps: st, suited: suited, off: off, near: gap <= 1 && a < 12 ? 1 : 0, base: base };
  }
  function seatQ(q, h, at, names, tail) { // the earliest seat from which this hand is good enough
    var s = score(h), real = 4; for (var i = 3; i >= 0; i--) if (at[i] != null && s.t >= at[i]) real = i; var say = function (i) { return i === 4 ? 'Never: fold it' : names[i][0].toUpperCase() + names[i].slice(1); };
    var list = names.map(function (n, i) { return n + ' ' + at[i]; }).join(', '), why = function (i) { return i === 4 ? 'It’s good enough from the ' + names[real] + ': it scores ' + s.t + ' and that seat needs ' + at[real] + '.' : real === 4 || i < real ? 'Too early. It scores ' + s.t + ' and the ' + names[i] + ' needs ' + at[i] + '.' : 'You can start earlier. It scores ' + s.t + ', and the ' + names[real] + ' needs only ' + at[real] + '.'; };
    return { real: real, d: W(q, say(real), s.steps.concat(['Needed: ' + list + '.' + (tail || '')]), null, names.map(function (n, i) { return [say(i), i === real, i === real ? '' : why(i)]; }).concat([[say(4), real === 4, real === 4 ? '' : why(4)]]), { show: table(h), ph: 'A seat, or never' }), why: why };
  }
  function openHand(lo, hi) { for (var i = 0; i < 200; i++) { var h = PK.deal(2), c = PK.chen(h); if (c >= lo && c <= hi) return h; } return h; }
  function drawHand(want, max) { for (var i = 0; i < 6000; i++) { var h = PK.deal(2), b = PK.deal(3, h), d = PK.drawInfo(h, b); if (d.o.cur <= 1 && (want ? want(d) : d.o.outs >= 4 && d.o.outs <= (max || 15))) return { h: h, b: b, d: d }; } return null; }
  function kindOfDraw(d) { return /combo/.test(d.label) ? 3 : /^Flush/.test(d.label) ? 0 : /^Open/.test(d.label) ? 1 : /^Gut/.test(d.label) ? 2 : 4; }
  var DR = ['Flush draw', 'Open-ended straight draw', 'Gutshot', 'Both: flush draw and straight draw', 'No draw'];

  var MAKE = {
    name: function () {
      var want = pick([1, 2, 2, 3, 4, 4, 5, 5, 6, 6]), h, b, c; for (var i = 0; i < 4000; i++) { h = PK.deal(2); b = PK.deal(5, h); c = PK.cat(PK.evalHand(h.concat(b))); if (c === want) break; }
      var all = h.concat(b), why = function (x) { return whyNot(all, x, c); };
      return W('What’s your best hand?', CAT[c], [PK.bestFiveNote(h, b, c) || CAT[c] + ': ' + PK.CATD[c] + '.', 'Order, best first: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, one pair, high card.', 'Check from the top: three of a kind and a pair? Five of a suit? Five in a row?'],
        function (t) { var x = catOf(t); return x < 0 ? { hint: 'Name the type of hand, like “two pair” or “flush”.' } : { ok: x === c, why: why(x) }; }, catOpts(c, why), { show: table(h, b), ph: 'The type of hand' });
    },
    chen: function () {
      var h = Math.random() < .25 ? openHand(5, 20) : openHand(4, 14), s = score(h), bad = s.pair ? [[s.base, 'You forgot that a pair doubles the points.']] : [];
      if (s.suited) bad.push([s.t - 2, 'You left out the +2 for two cards of one suit.']); if (s.off) bad.push([s.t + s.off, 'You left out the −' + s.off + ' for the gap between the cards.']); if (s.near) bad.push([s.t - 1, 'You left out the +1 for close cards below a queen.']); if (!s.suited && !s.pair) bad.push([s.t + 2, 'The +2 is only for two cards of the same suit, and these aren’t.']);
      return N('How many points is this starting hand worth?', s.t, '', s.steps, bad, { show: table(h) });
    },
    seat: function () { var O = PK.OPEN_CHEN, at = [O.UTG, O.HJ, O.CO, O.BTN], h = openHand(4, 11), r = seatQ('Six players. Everyone before you folds. What’s the earliest seat where you’d raise this hand: UTG (first to act), hijack, cutoff, button, or never?', h, at, SEATS); r.d.check = function (t) { var x = seatOf(t); return x < 0 || x === 5 ? { hint: 'Type a seat: UTG, hijack, cutoff or button. Or “never”.' } : { ok: x === r.real, why: r.why(x) }; }; return r.d; },
    shove: function () {
      var bb = pick([6, 8, 10, 12]), m = bb >= 12 ? 1 : bb <= 6 ? -1 : 0, names = ['UTG', 'cutoff', 'button', 'small blind'], at = [8 + m, 6 + m, 4 + m, 3 + m], h = openHand(1, 9), r = seatQ('Tournament, <b>' + bb + ' big blinds</b> left. Everyone before you folds. What’s the earliest seat where you’d go all-in: UTG, cutoff, button, small blind, or never?', h, at, names, ' With fewer blinds left you can’t wait, so each number drops by one at 6 or less.');
      r.d.check = function (t) { var x = { 0: 0, 2: 1, 3: 2, 5: 3, 4: 4 }[seatOf(t)]; return x === undefined ? { hint: 'Type a seat: UTG, cutoff, button or small blind. Or “never”.' } : { ok: x === r.real, why: r.why(x) }; }; return r.d;
    },
    pot: function () { var P = rand(3, 30) * 10, B = Math.round(P * pick([.5, .75, 1]) / 5) * 5; return N('The pot is <b>' + $m(P) + '</b>. They bet <b>' + $m(B) + '</b> and you call. How big is the pot now?', P + 2 * B, '$', ['Pot before: ' + $m(P) + '.', 'Their bet: +' + $m(B) + ' = ' + $m(P + B) + '.', 'Your call: +' + $m(B) + ' = ' + $m(P + 2 * B) + '.'], [[P + B, 'You counted their bet but not your call.'], [2 * B, 'That’s only the two bets. The money already in the pot counts too.'], [P + 3 * B, 'That’s one bet too many: theirs and yours make two.']]); },
    nuts: function () {
      for (var i = 0; i < 200; i++) { var b = PK.deal(pick([3, 4, 5])), n = PK.nutsInfo(b); if (n.nuts.length <= 300 && n.cat >= 3) break; }
      var f = PK.boardFeatures(b), why = function (x) { return x < n.cat ? 'That’s possible, but someone can hold better here.' : x === 8 ? 'A straight flush needs three cards of one suit close together on the board.' : x >= 6 ? 'That takes a pair on the board, and this board has ' + (f.paired ? 'one, but not the cards for it' : 'none') + '.' : x === 5 ? 'A flush needs three of one suit on the board.' : x === 4 ? 'No three cards on the board fit inside five ranks in a row.' : 'No two cards make that here.'; };
      return W('Any two cards are possible. What’s the best type of hand someone could have on this board?', CAT[n.cat], ['Is the board paired? ' + (f.paired ? 'Yes: a full house or four of a kind is possible.' : 'No: no full house, no four of a kind.'), 'Three of one suit? ' + (f.flush ? 'Yes: a flush is possible.' : 'No: no flush.'), 'Three cards inside five ranks? ' + (f.straight ? 'Yes: a straight is possible.' : 'No: no straight, so three of a kind is the best there can be.')],
        function (t) { var x = catOf(t); return x < 0 ? { hint: 'Name the type of hand, like “flush” or “full house”.' } : { ok: x === n.cat, why: why(x) }; }, catOpts(n.cat, why, 1), { show: table(null, b), ph: 'The type of hand' });
    },
    beats: function () {
      var h, b, i, bi, up; for (i = 0; i < 300; i++) { h = PK.deal(2); b = PK.deal(pick([3, 4]), h); bi = PK.beatInfo(h, b); up = [2, 3, 4, 5, 6, 7, 8].filter(function (c) { return c > bi.hc && bi.groups.some(function (g) { return g.k === CAT[c]; }); }); if (bi.hc >= 1 && bi.hc <= 4 && up.length) break; }
      var ok = function (x) { return up.indexOf(x) >= 0; }, why = function (x) { return x < bi.hc ? CAT[x] + ' is below your ' + low(CAT[bi.hc]) + '.' : x === bi.hc ? 'That’s the same type as yours. Name one that ranks above it.' : 'It would beat you, but no two cards make ' + low(CAT[x]) + ' on this board. ' + PK.checklist(b); }, wrong = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(function (x) { return !ok(x) && x !== bi.hc; }).sort(function () { return Math.random() - .5; }).slice(0, 3), a = up[0];
      return W('You have ' + low(CAT[bi.hc]) + '. Name one type of hand that would beat you right now.', up.map(function (c) { return CAT[c]; }).join(' or '), ['Hands ahead of you: ' + bi.groups.slice(0, 5).map(function (g) { return low(g.k) + ' (' + g.n + ')'; }).join(', ') + '.', 'That’s ' + bi.beat.length + ' of the ' + bi.total + ' hands they could hold, ' + Math.round(bi.pct * 100) + '%.', 'Before you put money in, ask which of those they would play this way.'],
        function (t) { var x = catOf(t); return x < 0 ? { hint: 'Name a type of hand, like “two pair” or “flush”.' } : { ok: ok(x), why: why(x) }; }, [[CAT[a], true]].concat(wrong.map(function (x) { return [CAT[x], false, why(x)]; })), { show: table(h, b), ph: 'A type of hand' });
    },
    draw: function () {
      var k = pick([0, 1, 1, 2, 2, 3, 4]), z = drawHand(function (d) { return kindOfDraw(d) === k; }), n = z.d.o.outs;
      var W0 = { 0: 'That needs four cards of one suit, counting yours and the board.', 1: 'Open-ended means two different ranks finish the straight, 8 cards.', 2: 'A gutshot has one missing rank in the middle, 4 cards.', 3: 'You’d need four of one suit and four toward a straight at the same time.', 4: 'Look again: count each suit, then look for four ranks inside five.' }, why = function (x) { return (k === 3 && x < 3 ? 'You have that, and more: there’s a second draw too.' : k === 1 && x === 2 ? 'Two ranks finish it, not one.' : k === 2 && x === 1 ? 'Only one rank finishes it, not two.' : W0[x]); };
      return W('You haven’t made a straight or flush yet. What draw do you have, if any?', DR[k], [k === 4 ? 'No suit has four cards, and no four ranks sit inside five in a row.' : k === 0 || k === 3 ? 'Four of one suit: 13 in the suit minus the 4 you see leaves 9 cards.' : k === 1 ? 'Two ranks finish the straight, 4 cards each: 8.' : 'One rank finishes the straight: 4 cards.', k === 4 ? 'Needing two perfect cards in a row isn’t a draw to pay for.' : 'Cards that help: ' + PK.outsText(z.d.o.list) + '. That’s ' + n + '.'],
        function (t) {
          t = low(t); var fl = /flush|fd/.test(t), op = /open|oesd|two.?(sided|ended)|double/.test(t), gut = /gut|inside|belly/.test(t), st = /straight|strait/.test(t), x = /both|combo/.test(t) || (fl && (op || gut || st)) ? 3 : fl ? 0 : op ? 1 : gut ? 2 : /\bno|none|nothing/.test(t) ? 4 : -1;
          return x < 0 ? { hint: st ? 'Which kind of straight draw: open-ended or gutshot?' : 'Type flush draw, open-ended, gutshot, both, or none.' } : { ok: x === k, why: why(x) };
        }, [k].concat([0, 1, 2, 3, 4].filter(function (x) { return x !== k; }).sort(function () { return Math.random() - .5; }).slice(0, 3)).map(function (x) { return [DR[x], x === k, x === k ? '' : why(x)]; }), { show: table(z.h, z.b), ph: 'Your draw, or none' });
    },
    outs: function () {
      var k = pick([0, 1, 2, 3, 3]), z = drawHand(function (d) { return kindOfDraw(d) === k; }) || drawHand(), o = z.d.o, both = o.fl && o.st, bad = [];
      if (o.fl) bad.push([o.outs + 4, 'You counted the whole suit. Four of those cards are already on the table or in your hand.']); if (both) bad.push([9 + (o.st >= 6 ? 8 : 4), 'You counted some cards twice: the ones that finish the straight and are also in your suit.'], [9, 'That’s the flush alone. The straight cards count too.']);
      if (!o.fl) bad.push([o.st >= 8 ? 4 : 8, o.st >= 8 ? 'Two ranks finish it, so it’s 4 + 4.' : 'Only one rank finishes it, and there are 4 of each rank.']);
      return N('How many cards left in the deck give you a straight or a flush?', o.outs, '', [].concat(o.fl ? ['Your suit: 13 minus the 4 you see = 9.'] : [], both ? ['Straight cards you haven’t counted yet: ' + (o.outs - 9) + '.'] : o.st ? [(o.st >= 8 ? 'Two ranks finish' : 'One rank finishes') + ' the straight, 4 cards each: ' + o.st + '.'] : [], ['The cards: ' + PK.outsText(o.list) + '. Total ' + o.outs + '.']), bad, { show: table(z.h, z.b) });
    },
    hit: function () {
      var o = pick([4, 5, 6, 8, 9, 10, 12]), two = Math.random() < .5, k = two ? 4 : 2; return N('You have <b>' + o + ' outs</b>. ' + (two ? 'It’s the flop, with two cards to come. About how often do you hit by the river?' : 'It’s the turn, with one card to come. About how often do you hit?'), o * k, '%', [two ? 'Two cards to come: multiply by 4.' : 'One card to come: multiply by 2.', o + ' × ' + k + ' = ' + o * k + '%.', 'The exact number is ' + (two ? Math.round((1 - (47 - o) / 47 * (46 - o) / 46) * 1000) / 10 : Math.round(o / 46 * 1000) / 10) + '%, so the shortcut is close enough to decide with.'], [[o * (6 - k), two ? 'You multiplied by 2. That’s for one card; here two are still coming.' : 'You multiplied by 4. That’s for two cards; here only one is coming.'], [o, 'That’s the number of cards. Turn it into a percent.']], { tol: 3.5 });
    },
    price: function () {
      var P = rand(3, 30) * 10, B = Math.round(P * pick([.33, .5, .75, 1, 1.5]) / 5) * 5, a = B / (P + 2 * B) * 100; return N('The pot is <b>' + $m(P) + '</b>. They bet <b>' + $m(B) + '</b>. How often do you have to win for a call to break even?', a, '%', ['You pay ' + $m(B) + '.', 'The pot after your call: ' + $m(P) + ' + ' + $m(B) + ' + ' + $m(B) + ' = ' + $m(P + 2 * B) + '.', $m(B) + ' ÷ ' + $m(P + 2 * B) + ' = ' + ML.show(Math.round(a * 10) / 10, '%') + '. Win more often than that and calling makes money.'], [[B / (P + B) * 100, 'You left your own call out of the pot. The final pot has their bet and yours.'], [B / P * 100, 'You divided by the old pot. Use the pot after both bets are in.']], { tol: 1.5 });
    },
    most: function () {
      var W0 = rand(6, 40) * 10, o = pick([4, 8, 9, 12]), e = o * 2 / 100, a = Math.round(e * W0 / (1 - e)); return N('Turn. You have <b>' + o + ' outs</b>, so about ' + o * 2 + '%. The pot is <b>' + $m(W0) + '</b> including their bet. What’s the most you can call?', a, '$', ['You win ' + o * 2 + '% and lose ' + (100 - o * 2) + '% of the time.', 'Break-even call = pot × ' + o * 2 + ' ÷ ' + (100 - o * 2) + '.', $m(W0) + ' × ' + o * 2 + ' ÷ ' + (100 - o * 2) + ' = ' + $m(a) + '.'], [[W0 * e, 'Close: that’s ' + o * 2 + '% of the pot before your call. Your call makes the pot bigger, so you can pay a bit more.'], [e * 2 * W0 / (1 - 2 * e), 'You used the chance with two cards to come. On the turn only one is left.']], { tol: Math.max(2, a * .06) });
    },
    bluff: function () { var P = rand(3, 30) * 10, B = Math.round(P * pick([.33, .5, .75, 1, 1.5]) / 5) * 5, a = B / (P + B) * 100; return N('You bluff <b>' + $m(B) + '</b> into a pot of <b>' + $m(P) + '</b>. How often must they fold for the bluff to break even?', a, '%', ['You risk ' + $m(B) + ' to win ' + $m(P) + '.', 'Risk ÷ (risk + reward) = ' + $m(B) + ' ÷ ' + $m(P + B) + ' = ' + ML.show(Math.round(a * 10) / 10, '%') + '.', 'Bigger bluffs need more folds: half the pot 33%, the full pot 50%.'], [[B / (P + 2 * B) * 100, 'That’s the price for the player who calls. When you bluff, nobody has called yet.'], [P / (P + B) * 100, 'That’s how often they have to keep playing. You need the other side of it.'], [B / P * 100, 'You divided by the pot alone. Divide by the pot plus your bet.']], { tol: 1.5 }); },
    defend: function () { var P = rand(3, 30) * 10, B = Math.round(P * pick([.33, .5, .75, 1, 1.5]) / 5) * 5, a = P / (P + B) * 100; return N('They bet <b>' + $m(B) + '</b> into <b>' + $m(P) + '</b>. What share of your hands must you keep playing so they can’t profit by bluffing every time?', a, '%', ['Their bluff works if you fold more than ' + $m(B) + ' ÷ ' + $m(P + B) + ' = ' + ML.show(Math.round(1000 - a * 10) / 10, '%') + ' of the time.', 'So keep playing the rest: ' + $m(P) + ' ÷ ' + $m(P + B) + ' = ' + ML.show(Math.round(a * 10) / 10, '%') + '.', 'Against someone who rarely bluffs, fold more than this.'], [[100 - a, 'That’s how often you can fold. The question asks for the other side.'], [B / (P + 2 * B) * 100, 'That’s how often one call has to win. This is about how many of your hands to keep.']], { tol: 1.5 }); },
    equity: function () {
      var h = PK.deal(2), b = PK.deal(3, h), e = Math.round(PK.equity(h, b, 1500) * 100), c = PK.cat(PK.evalHand(h.concat(b))), d = PK.drawInfo(h, b); return N('Against one unknown hand, about how often do you win from here? Within 12 points counts.', e, '%', ['Right now you have ' + low(CAT[c]) + (d.outs ? ' and a draw with ' + d.outs + ' outs' : '') + '.', 'Rough guide on the flop: nothing 25 to 45%, small pair 55 to 65%, top pair 75 to 85%, two pair or better 90%.', 'Dealt out 1,500 times, you win ' + e + '%.'], [[100 - e, 'That’s their share.']], { tol: 12, show: table(h, b) });
    },
    texture: function () {
      var k = pick([0, 1, 1, 2, 3]), b, t, i; for (i = 0; i < 500; i++) { b = PK.deal(3); t = PK.texture(b); if ((t.mono ? 3 : t.paired ? 2 : t.wet ? 1 : 0) === k) break; } var L = ['Dry', 'Wet', 'Paired', 'One suit'], why = function (x) { return { 0: 'Dry means the cards are far apart and mixed in suit. Here ', 1: 'Wet means straights and flushes are being drawn to. Here ', 2: 'Paired means two cards of one rank. Here ', 3: 'That means all three cards share a suit. Here ' }[x] + ['the ranks are far apart and few draws exist.', 'the cards are close together or share a suit.', 'two cards share a rank.', 'all three do, so a flush is already possible.'][k]; };
      return W('What kind of flop is this: dry, wet, paired, or one suit?', L[k], [t.why, ['Few draws, so a small bet does the job.', 'Many cards change who’s ahead, so bet bigger or check.', 'Most hands miss this flop, so a small bet often wins it.', 'Without a card of that suit, slow down.'][k]], function (x) { x = low(x); var s = /pair/.test(x) ? 2 : /suit|mono|flush/.test(x) ? 3 : /wet/.test(x) ? 1 : /dry/.test(x) ? 0 : -1; return s < 0 ? { hint: 'Type dry, wet, paired or one suit.' } : { ok: s === k, why: why(s) }; }, L.map(function (l, i) { return [l, i === k, i === k ? '' : why(i)]; }), { show: table(null, b), ph: 'Dry, wet, paired or one suit' });
    },
    plan: function () {
      var g; for (var i = 0; i < 20; i++) { g = PK.GEN.betplan(); if (g.kind === 'betplan') break; } var L = ['Bet for value', 'Semi-bluff', 'Check', 'Give up'], k = /^Bet/.test(g.ans) ? 0 : /^Semi/.test(g.ans) ? 1 : /^Check/.test(g.ans) ? 2 : 3;
      var why = function (x) { return [['', 'You’re usually ahead already, so you aren’t bluffing. Bet because worse hands will pay.', 'Checking lets weaker hands see a card for free. You’re ahead: make them pay.', 'You’re well ahead. This is a hand to bet.'], ['Worse hands won’t call often enough: you’re behind now. You bet because you can win two ways, by a fold or by hitting.', '', 'Checking is playable, but betting gives you a second way to win: they fold.', 'You have a real draw, too good to throw away.'], ['Better hands call and worse ones fold, so a bet gains little.', 'There’s no real draw to fall back on.', '', 'You still beat their bluffs. Check and call a fair bet.'], ['Almost nothing worse calls you.', 'A semi-bluff needs a real draw, and you don’t have one.', 'There’s little here to protect or show down. If they bet, let it go.', '']][k][x]; };
      return W('First to act on the flop, one opponent. What’s your plan: bet for value, semi-bluff, check, or give up?', L[k], [g.why], function (t) { t = low(t); var s = /semi|draw/.test(t) ? 1 : /give|fold/.test(t) ? 3 : /check/.test(t) ? 2 : /value|bet|raise/.test(t) ? 0 : /bluff/.test(t) ? 1 : -1; return s < 0 ? { hint: 'Type value, semi-bluff, check or give up.' } : { ok: s === k, why: why(s) }; }, L.map(function (l, i) { return [l, i === k, i === k ? '' : why(i)]; }), { show: table(g.hero, g.board), ph: 'Value, semi-bluff, check, give up' });
    },
    threebet: function () {
      var want = pick(['3-bet', '3-bet', 'Call', 'Call', 'Fold']), g; for (var i = 0; i < 300; i++) { g = PK.GEN.threebet(); if (g.ans === want) break; } var c = PK.chen(g.hero), why = function (x) { return x === '3-bet' ? 'Not strong enough to raise again: it scores ' + c + ', and re-raising wants 10 or more.' : x === 'Call' ? (want === 'Fold' ? 'Too weak: it scores ' + c + '. You’d pay to see flops you mostly miss.' : 'Too strong to just call at ' + c + ' points. Make weaker hands pay before the flop.') : want === 'Call' ? 'It’s good enough to see a flop at this price.' : 'This is one of your best hands. Never fold it here.'; };
      return W(g.q.replace('What now?', 'Re-raise, call or fold?'), want === '3-bet' ? 'Re-raise (3-bet)' : want, [g.why], function (t) { t = low(t); var x = /3|three|raise/.test(t) ? '3-bet' : /call/.test(t) ? 'Call' : /fold/.test(t) ? 'Fold' : ''; return !x ? { hint: 'Type re-raise, call or fold.' } : { ok: x === want, why: why(x) }; }, ['3-bet', 'Call', 'Fold'].map(function (x) { return [x === '3-bet' ? 'Re-raise (3-bet)' : x, x === want, x === want ? '' : why(x)]; }), { show: table(g.hero), ph: 'Re-raise, call or fold' });
    },
    implied: function () {
      for (var i = 0; i < 400; i++) { var o = pick([4, 8, 9]), P = rand(2, 10) * 10, B = Math.round(P * pick([.5, .66, .75, 1]) / 5) * 5, e = o * 2 / 100, now = P + B, X = (1 - e) * B / e - now; if (X >= 20 && X <= 500) break; } X = Math.round(X);
      return N('Turn. The pot is <b>' + $m(P) + '</b> and they bet <b>' + $m(B) + '</b>. You have ' + o + ' outs, about ' + o * 2 + '%. The price is too high by itself. How much more must you win on the river, when you hit, to make the call right?', X, '$', ['Calling risks ' + $m(B) + ' and you lose it ' + (100 - o * 2) + '% of the time.', 'To break even, each hit has to win ' + $m(B) + ' × ' + (100 - o * 2) + ' ÷ ' + o * 2 + ' = ' + $m(Math.round((1 - e) * B / e)) + '.', 'The pot already gives you ' + $m(now) + ', so you need ' + $m(X) + ' more.', 'If they don’t have that much left, or wouldn’t pay it, fold.'], [[Math.round((1 - e) * B / e), 'That’s the total you need. Take off the ' + $m(now) + ' that’s already in the pot.'], [Math.round((1 - e) * B / e) - P, 'You took off the old pot but not the bet they just made.']], { tol: Math.max(5, X * .08) });
    }
  };
  // id | name | level | needs | kind it counts under in your poker record | teach
  var T = [
    ['name', 'Name your hand', 1, '', 'name', 'You have seven cards and use the best five. Check from the top down: four of a kind, full house, flush, straight, three of a kind, two pair, one pair, high card.'],
    ['pot', 'Keep track of the pot', 1, '', 'betmath', 'Every price in poker depends on the pot. When someone bets and you call, the pot grows by both bets.'],
    ['chen', 'Score a starting hand', 1, '', 'pre', 'High card points: ace 10, king 8, queen 7, jack 6, anything else half its number. A pair doubles it. Same suit +2. Ranks missing between the cards: one −1, two −2, three −4, more −5. Close cards below a queen +1.'],
    ['beats', 'What beats you', 2, 'name', 'beats', 'Before you bet, list the types of hand above yours and ask if this board allows them. A pair on the board allows a full house, three of a suit a flush, three close ranks a straight.'],
    ['nuts', 'The best possible hand', 2, 'name', 'nuts', 'Three checks, in order. Is the board paired? Then a full house or better is possible. Three of one suit? A flush. Three cards inside five ranks? A straight. If none, three of a kind is the best there is.'],
    ['seat', 'Which seat you can raise from', 2, 'chen', 'pre', 'The fewer players still to act, the weaker a hand you can raise. First in, you need 9 points from UTG, 8 from the hijack, 7 from the cutoff and 6 on the button.'],
    ['draw', 'See your draw', 2, 'name', 'draws', 'Count each suit: four of one is a flush draw. Then look for four ranks inside five: if two ranks finish it, it’s open-ended; if only one does, it’s a gutshot.'],
    ['texture', 'Read the flop', 2, 'draw', 'texture', 'A dry flop has ranks far apart and mixed suits, so few draws. A wet one has cards close together or two of a suit. The wetter it is, the more the next card can change who’s ahead.'],
    ['outs', 'Count your outs', 2, 'draw', 'outs', 'Outs are the unseen cards that finish your hand. Flush draw 9, open-ended straight 8, gutshot 4. With two draws at once, don’t count the shared cards twice.'],
    ['price', 'The price of a call', 2, 'pot', 'odds', 'What you pay ÷ the pot after your call = how often you need to win. A half-pot bet needs 25%, a full-pot bet 33%.'],
    ['hit', 'From outs to a percent', 3, 'outs', 'outs', 'Multiply your outs by 4 with two cards to come and by 2 with one. Nine outs on the flop is about 36%, on the turn about 18%.'],
    ['equity', 'How far ahead you are', 3, 'name draw', 'eq', 'Guess your share before you act. On the flop against an unknown hand: nothing at all wins about a third, a small pair a bit over half, top pair around 80%.'],
    ['most', 'The most you can pay', 3, 'price hit', 'odds', 'Your most is the pot × your chance of winning ÷ your chance of losing. At 20% that’s a quarter of the pot, so anything bigger is a fold unless you’ll win more later.'],
    ['bluff', 'When a bluff pays', 3, 'price', 'betmath', 'A bluff has to work risk ÷ (risk + reward) of the time. Half the pot needs 33% folds, the full pot 50%.'],
    ['plan', 'Know why you’re betting', 3, 'equity draw', 'betplan', 'Usually ahead: bet for value. Behind with a real draw: semi-bluff. In the middle: check and keep it small. Behind with nothing: give up.'],
    ['threebet', 'Facing a raise', 4, 'seat', 'threebet', 'When someone raises before you, re-raise hands with 10 points or more, call with middling ones that play well after the flop, and fold the rest. The big blind can call wider because it has money in already.'],
    ['shove', 'Short stack: all-in or fold', 4, 'seat', 'icm', 'With about 10 big blinds left, small raises stop working: go all-in or fold. You need 8 points from UTG, 6 from the cutoff, 4 on the button and 3 in the small blind.'],
    ['defend', 'Don’t fold too much', 4, 'bluff', 'betmath', 'If you fold too often, they can bluff every time. Keep playing pot ÷ (pot + bet) of your hands: two thirds against a half-pot bet, half against a full-pot bet.'],
    ['implied', 'Money you’ll win later', 5, 'most', 'implied', 'A call that’s too expensive now can still be right if you win enough extra when you hit. Work out the total you need, take off what’s already in the pot, and ask if they’d really pay the rest.']
  ];
  var KIND = {}; T.forEach(function (t) { KIND[t[0]] = t[4]; });
  LN.add('poker', {
    title: 'Poker ideas', perDay: 3, ext: 'poker',
    ideas: T.map(function (t) { return { id: t[0], name: t[1], lv: t[2], needs: t[3] ? t[3].split(' ') : [], teach: t[5] }; }),
    aim: function () { return Math.max(1, Math.min(5, 1 + (PK.stt().level - 1) / 2.5)); },
    make: function (id) { var d = MAKE[id](); d.id = id; return d; },
    record: function (d, credit) { PK.tally(KIND[d.id], credit); },
    // what the old drills say you already do well
    old: function (today) { var k = PK.stt().kinds || {}, n = 0; return T.map(function (t) { var r = k[t[4]]; return r && r.n >= 5 && r.ok / r.n >= .6 ? { id: t[0], s: r.ok / r.n >= .8 ? 1 : 0, due: today + Math.floor(n++ / 4), last: null } : null; }).filter(Boolean); }
  });
})();
