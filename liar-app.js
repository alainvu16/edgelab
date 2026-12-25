// ===================== LIAR'S DICE ON THE SCREEN (v89) =====================
// Rules and bots are in liar.js, the match around it is in gametable.js. Progress: S.ld
var LG = (function () {
  var $ = App.$, $$ = App.$$, int = GP.int, ME = 0, WHO = ['You', 'Left', 'Across', 'Right'], NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six'], PIP = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  function die(n, cls, attr) { var t = attr ? 'button' : 'span', p = ''; for (var i = 0; i < 9; i++) p += '<i' + (PIP[n].indexOf(i) >= 0 ? ' class="on"' : '') + '></i>'; return '<' + t + ' class="die ' + (cls || '') + '" ' + (attr || '') + ' aria-label="' + NUM[n] + '">' + p + '</' + t + '>'; }
  function dice(d, f) { return '<div class="ldd">' + d.map(function (x) { return die(x, f && (x === f || x === 1) ? 'hit' : f ? 'dim' : ''); }).join('') + '</div>'; }
  function plural(f) { return f === 6 ? 'sixes' : NUM[f] + 's'; }
  function say(b) { return b[0] + ' ' + (b[0] === 1 ? NUM[b[1]] : plural(b[1])); }
  function nd(n) { return n + (n === 1 ? ' die' : ' dice'); }
  function pc(x) { return Math.max(1, Math.min(99, Math.round(x * 100))) + '%'; }
  function last(G, p) { for (var i = G.log.length - 1; i >= 0; i--) if (G.log[i][2] === p) return G.log[i]; return null; }
  function hid(G) { return LD.total(G) - G.d[ME].length; }

  function coach(G, a, r) {
    r = r || CS.price(LD.E, G, ME, LD.acts(G), 160, 220); var key = function (x) { return x.call ? 'c' : x.b.join(); }, me = r.filter(function (x) { return key(x.a) === key(a); })[0];
    if (!me) { var y = CS.price(LD.E, G, ME, [r[0].a, a], 160, 160); me = y.filter(function (x) { return key(x.a) === key(a); })[0]; if (me === y[0]) { r = y; } else r = [y[0], me].concat(r.slice(1)); }
    var j = GT.mark(r, me, .13), b = r[0].a, f = G.bid, pf = f && LD.chance(G, ME, f[0], f[1]), rd = f && LD.read(G, ME, f[0], f[1]), mine = f && LD.hits(G.d[ME], f[1]), w = '', risk = function (x) { var k = 1 / Math.max(1, G.d.filter(function (d) { return d.length; }).length - 1); return pc((k - x.m) / (1 + k)); };
    if (f) w = 'You hold ' + mine + ' of the ' + f[0] + ' ' + plural(f[1]) + ' bid, so the other ' + hid(G) + ' dice need ' + Math.max(0, f[0] - mine) + ' more. By the odds that’s ' + pc(pf) + (Math.abs(rd - pf) > .07 ? ', and what they bid makes it more like ' + pc(rd) : '') + '. ';
    var talk = function (x) { return x.call ? 'calling' : 'bidding ' + say(x.b); }; j.id = !f ? 'open' : b.call ? 'call' : a.call ? 'raise' : LD.hits(G.d[ME], b.b[1]) === 0 ? 'bluff' : Math.abs(rd - pf) > .1 ? 'read' : 'raise';
    j.why = (j.ok ? (a.call ? w + 'Calling is right.' : w + GP.cap(say(a.b)) + ' is true ' + pc(LD.chance(G, ME, a.b[0], a.b[1])) + ' of the time from what you can see.') : w + 'Better: ' + talk(b) + '. Played out many ways, ' + talk(a) + ' loses you a die ' + risk(me) + ' of the time, ' + talk(b) + ' ' + risk(r[0]) + '.'); j.good = a.call ? 'Good call' : 'Good bid'; return j;
  }

  var T = GT.game({
    key: 'ld', name: 'Liar’s dice', icon: 'dice', group: 'More', tag: 'Bluff, and catch the bluff', playText: 'Play liar’s dice', again: 'New match', more: 'Next round', pace: 900,
    intro: 'Everyone hides five dice and bids on how many there are in total. Raise the bid or call the bluff. It’s quick, and it trains your feel for odds.',
    rules: ['Four players, five dice each. You see only yours.', 'A bid names how many dice show one number, counting everybody’s: “five fours”.', 'Ones are wild. They count as any number, and nobody can bid on ones.', 'On your turn, raise the bid or call it. A raise needs more dice, or the same count of a higher number.', 'After a call, everyone shows. If there are at least as many as the bid, the caller loses a die. If not, the bidder does.', 'Whoever lost the die starts the next round. The last player with dice wins.'],
    foot: 'The coach sees only your dice and the bids. It rolls the hidden dice many times over and plays each round out.',
    ideas: { expect: ['Know the normal amount', 'With ones wild, each hidden die matches a number 1 time in 3. Take a third of the hidden dice and add what you hold.', 'Know what normal looks like before you judge a claim. Most big claims fail that one test.'], chance: ['Turn a claim into odds', 'Take away what you hold. Ask how many more the hidden dice need, and compare that with a third of them.', 'Part of any claim you can check yourself. Judge only the part you can’t see.'], open: ['Open with room to move', 'Start near what’s likely, on a number you hold. Too low gives the others an easy raise, too high gets called.', 'A first offer sets the range. Make it strong enough to matter and safe enough to defend.'], call: ['Call when it needs luck', 'When the hidden dice must beat their average by a lot, call. Waiting only passes the same problem back to you.', 'If a promise only works when everything goes right, say so early.'], raise: ['Raise on what you hold', 'Raise when your own dice carry the bid. The next player then has to deal with it.', 'Push hardest where you have the evidence in your hand.'], bluff: ['Bluff where it could be true', 'A bluff works when the bid is likely enough without you. Bid a number you don’t hold only when the average covers it.', 'The best cover story is one that’s probably true anyway.'], read: ['Bids are evidence', 'Someone who names a number usually holds some of it. When two players push the same number, believe it more.', 'What people push for tells you what they have.'] },
    create: function (lv) { return LD.create([8, lv(), lv(), lv()]); }, next: function (G, lv) { G.lv = [8, lv(), lv(), lv()]; LD.start(G); G.shown = null; },
    ok: function (G) { return Array.isArray(G.d) && G.d.length === 4 && G.d.every(function (d) { return Array.isArray(d) && d.length <= 5 && d.every(function (x) { return int(x, 1, 6); }); }) && int(G.cur, 0, 3) && G.lv.length === 4 && G.lv.every(function (x) { return int(x, 1, 8); }) && Array.isArray(G.log) && G.log.every(function (b) { return Array.isArray(b) && int(b[0], 1, 20) && int(b[1], 2, 6) && int(b[2], 0, 3); }) && (G.bid === null || (int(G.bid[0], 1, 20) && int(G.bid[1], 2, 6) && int(G.bid[2], 0, 3))) && G.win === -1 && G.d[0].length > 0 && (G.ph === 'show' ? !!G.shown && !!G.end && int(G.end.loser, 0, 3) : G.ph === 'play' && G.d[G.cur].length > 0) && Array.isArray(G.out); },
    mine: function (G) { return G.ph === 'play' && G.cur === ME; }, done: function (G) { return G.ph === 'show'; }, win: function (G) { return G.win >= 0 ? G.win : G.d[ME].length ? -1 : 1; },
    view: function (G, o) {
      return GT.seats(WHO.map(function (w, p) { var b = last(G, p); return [w, G.d[p].length ? nd(G.d[p].length) : 'Out', b ? say(b) : '&nbsp;', G.cur === p && G.ph === 'play']; })) + '<div class="ldb">' + (G.bid ? '<b>' + G.bid[0] + '</b><span>×</span>' + die(G.bid[1]) : '<small>No bid yet</small>') + '</div>' + (o.quiz ? '<p class="mute ldn">' + nd(LD.total(G)) + ' in play. Yours:</p>' : '') + dice(G.d[ME]);
    },
    choose: function (d, G, go) {
      var o = LD.bids(G), q = o.length ? o[0][0] : 0, f = 0, T0 = LD.total(G); (function draw() {
        var a = f && q ? { b: [q, f] } : null, good = a && LD.legal(G, a);
        d.innerHTML = '<div class="ldq"><button class="btn" id="ldm" aria-label="Fewer">−</button><b>' + q + '</b><button class="btn" id="ldp" aria-label="More">+</button><div>' + [2, 3, 4, 5, 6].map(function (n) { return die(n, n === f ? 'sel' : LD.higher(G.bid, [q, n]) ? '' : 'dim', 'data-f="' + n + '"'); }).join('') + '</div></div><div class="ctend">' + (G.bid ? '<button class="btn" id="ldcall">Call it</button>' : '') + '<button class="btn primary" id="cggo"' + (good ? '' : ' disabled') + '>' + (good ? 'Bid ' + say(a.b) : a ? 'Too low to raise' : 'Pick a number') + '</button></div>';
        $('#ldm', d).onclick = function () { if (q > 1 && (!G.bid || q > G.bid[0])) q--; draw(); }; $('#ldp', d).onclick = function () { if (q < T0) q++; draw(); }; $$('[data-f]', d).forEach(function (b) { b.onclick = function () { f = +b.dataset.f; draw(); }; }); $('#cggo', d).onclick = function () { if (good) go(a); }; if (G.bid) $('#ldcall', d).onclick = function () { go({ call: 1 }); };
      })();
    },
    opts: function (G, x) { return CS.shuffle([x.r[0]].concat(CS.shuffle(x.r.slice(1)).slice(0, 2))).map(function (y) { return { a: y.a, t: y.a.call ? 'Call it' : GP.cap(say(y.a.b)) }; }); },
    coach: coach, tell: function (G, a) { return a.call ? 'Call it' : 'Bid ' + say(a.b); }, apply: function (G, a) { return did(G, function () { LD.apply(G, a); return a; }); }, bot: function (G) { return did(G, function () { return LD.step(G, 200); }); },
    line: function (G, said) { return G.bid ? WHO[G.bid[2]] + ' bid ' + say(G.bid) + '. Raise or call?' : 'You start. What do you bid?'; },
    result: function (G) {
      var e = G.end, b = G.bid, me = e.loser === ME, out = !G.d[ME].length, place = 4 - G.out.indexOf(ME);
      return [G.win === 0 ? 'You won' : out ? 'You’re out' : me ? 'You lose a die' : WHO[e.loser] + ' loses a die', (e.by === ME ? 'You called ' : WHO[e.by] + ' called ') + (b[2] === ME ? 'your ' : WHO[b[2]] + '’s ') + say(b) + '. There ' + (e.count === 1 ? 'was ' : 'were ') + e.count + '.' + (out ? ' You finish ' + ['', 'first', 'second', 'third', 'last'][place] + '.' : ''), [], '<div class="group">' + G.shown.map(function (d, p) { return d.length ? '<div class="cell"><span class="grow">' + WHO[p] + '</span>' + dice(d, b[1]) + '</div>' : ''; }).join('') + '</div>'];
    },
    level: function (G) { return G.end.loser === ME ? -.3 : .12; }, // one round in four is a fair share of the losses
    spot: function (id, aim) { return ask(id, aim); }
  });
  function did(G, f) { var p = G.cur, a = f(); if (!a.call) return WHO[p] + ' bid ' + say(a.b); G.shown = GT.copy(G.d); LD.settle(G); return ''; }

  function ask(id, aim) {
    var G, d, f, n, k, a, mine, hidn; if (id === 'expect' || id === 'chance') {
      d = LD.create(null).d[0].slice(0, 3 + CS.rnd(3)); f = 2 + CS.rnd(5); mine = LD.hits(d, f); hidn = id === 'expect' ? 3 * (1 + CS.rnd(aim === 0 ? 3 : 5)) : 3 + CS.rnd(aim === 0 ? 5 : 10);
      if (id === 'expect') { a = mine + hidn / 3; return T.asks.num('expect', 'These are yours. The others hold ' + hidn + ' dice. How many ' + plural(f) + ' would you expect in total?', a, '', 0, 'You hold ' + mine + ', counting ones. A third of ' + hidn + ' is ' + hidn / 3 + '. Together ' + a + '.', [[hidn / 3, 'That’s only the hidden dice. Add yours.'], [mine + hidn / 6, 'You used 1 in 6. Ones are wild, so it’s 2 numbers out of 6, 1 in 3.'], [LD.hits(d, f) - d.filter(function (x) { return x === 1; }).length + hidn / 3, 'Your ones count too.']].filter(function (x) { return x[0] !== a; }), dice(d)); }
      n = 0; do { k = Math.max(1, Math.round(hidn / 3) - 2 + CS.rnd(5)); a = LD.atLeast(hidn, k, 1 / 3); } while ((a < .04 || a > .96) && n++ < 40); a = Math.round(a * 100);
      return T.asks.num('chance', 'Someone bids ' + say([k + mine, f]) + '. The others hold ' + hidn + ' dice. How likely is it to be true?', a, '%', aim === 2 ? 10 : 15, 'You hold ' + mine + ', so the ' + hidn + ' hidden dice need ' + k + '. They average ' + near(hidn / 3) + '. ' + (k > hidn / 3 + .5 ? 'That’s above average' : k < hidn / 3 - .5 ? 'That’s below average' : 'That’s right around average') + ': ' + a + '%. Anything within ' + (aim === 2 ? 10 : 15) + ' counts.', [[Math.round(LD.atLeast(hidn, k + mine, 1 / 3) * 100), 'That leaves out the ' + mine + ' you hold.'], [Math.round(LD.atLeast(hidn, k, 1 / 6) * 100), 'That uses 1 in 6. Ones are wild, so each die is 1 in 3.'], [100 - a, 'That’s the chance it’s false.']].filter(function (x) { return Math.abs(x[0] - a) > 1; }), dice(d));
    }
    var t0 = Date.now(), back = null; for (n = 0; n < 3000; n++) {
      G = LD.create([8, 8, 8, 8]); G.d = G.d.map(function (x, i) { return x.slice(0, i ? 1 + CS.rnd(5) : 2 + CS.rnd(4)); }); G.cur = id === 'open' ? 0 : CS.rnd(4); while (G.ph === 'play' && !(G.cur === ME && (id === 'open' || (G.bid && (CS.rnd(2) || G.log.length > 5))))) LD.apply(G, LD.natural(G)); if (G.ph !== 'play') continue;
      var r = CS.price(LD.E, G, ME, LD.acts(G), 24, 40), bad = r.filter(function (x) { return x.gap > .25; }).length / r.length; if (!bad) continue; var j = coach(G, r[0].a, r), late = Date.now() - t0 > 900, x = { G: G, q: G.bid ? WHO[G.bid[2]] + ' bid ' + say(G.bid) + '. What do you do?' : 'You start the round. What do you bid?' };
      if (j.id !== id && !(id === 'bluff' && late)) continue; back = x; if (late || aim === 1 || (aim === 0 ? bad > .4 : bad < .75)) break;
    }
    if (!back) back = x; back.r = CS.price(LD.E, back.G, ME, LD.acts(back.G), 200, 350); return GT.spot(T, id, back);
  }
  function near(x) { return String(Math.round(x * 10) / 10); }
  return { T: T, die: die, say: say, coach: coach };
})();
