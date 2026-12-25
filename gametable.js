// ===================== ONE TABLE FOR THE NEWER GAMES (v89) =====================
// What every game against bots needs around it: the saved match, the bots' turns, the coach's note, the end screen, and practice spots.
// A game describes itself to GT.game({ ... }); progress is kept in App.S[key] = { sp, win, lv, games, wins, rounds, game }:
//   create(lv)  a new match; lv() gives a bot its level     next(G)  the next round     ok(G)  is a saved match sound
//   mine(G), done(G), win(G)  your turn; round over; -1 or who won the match (0 is you)
//   view(G, o)  the table. o.res in practice once answered: { a, j }       choose(d, G, go, o)  the controls; calls go(action)
//   coach(G, a, r)  { id, credit, why, trivial, gap, best }. r: prices worked out before, in practice        apply(G, a), bot(G)  play; give back what happened, in words
//   line(G), result(G) [title, words, rows], level(G) how far the bots move, opts(G, x) [{ a, t }] choices when you're stuck
var GT = (function () {
  var $ = App.$, $$ = App.$$, int = GP.int;
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function row(k, x) { return '<div class="cell"><span class="grow">' + k + '</span><span class="end">' + x + '</span></div>'; }
  function seats(list) { return '<div class="ctseats" style="grid-template-columns:repeat(' + list.length + ',1fr)">' + list.map(function (x) { return '<div class="' + (x[3] ? 'on' : '') + '"><span>' + x[0] + '</span><b>' + x[1] + '</b><small>' + x[2] + '</small></div>'; }).join('') + '</div>'; }
  // from prices (best first, with gap and se) to a mark. T: how big a difference counts
  function mark(r, me, T) { var bar = Math.max(T, 2 * me.se), ok = me === r[0] || me.gap <= bar, i; for (i = 0; i < r.length && r[i].gap <= Math.max(T, 2 * r[i].se); i++); return { ok: ok, credit: ok ? 1 : me.gap < 2.5 * T ? .5 : 0, trivial: i >= r.length, gap: ok ? 0 : me.gap, best: r[0].a }; }

  function game(T) {
    T.L = GP.make({ key: T.key, name: T.name, icon: T.icon, group: T.group, ideas: T.ideas, play: function (r) { play(T, r); }, playText: T.playText, openText: 'Finish your game', waiting: 'A game is waiting for you', tag: T.tag, open: function () { return !!T.L.st().game; }, intro: T.intro, rules: T.rules, extra: T.extra, foot: T.foot,
      fix: function (b) { b.lv = typeof b.lv === 'number' && b.lv >= 1 && b.lv <= 8 ? b.lv : 2; b.rounds = int(b.rounds, 0, 1e7) ? b.rounds : 0; b.games = int(b.games, 0, 1e6) ? b.games : 0; b.wins = int(b.wins, 0, b.games) ? b.wins : 0; if (b.game && !sound(T, b.game)) b.game = null; if (T.fix) T.fix(b); },
      rows: function (b, r) { return r('Matches won', b.wins + ' of ' + b.games) + r(T.lvText || 'Bots play at level', Math.floor(b.lv) + ' of 8') + (T.rows ? T.rows(b, r) : ''); }, spot: function (id, aim) { return T.spot(id, aim); },
      sane: function (G) { return okay(T, G) && T.mine(G) && !T.done(G); }, again: function (G, id) { return spot(T, id, { G: G, q: T.line(G, '').replace(/^You were given[^.]*\. /, '') }); } });
    T.asks = GP.asks(function (id, c, t, b) { return T.L.verdict(id, c, t, b, true); }); return T;
  }
  function okay(T, G) { try { return GP.isObj(G) && !!T.ok(G); } catch (e) { return false; } }
  function sound(T, G) { try { return GP.isObj(G) && Array.isArray(G.miss) && Array.isArray(G.dec) && G.dec.length === 2 && G.dec.every(function (x) { return typeof x === 'number' && x >= 0; }) && G.miss.every(function (m) { return GP.isObj(m) && typeof m.t === 'string'; }) && !!T.ok(G); } catch (e) { return false; } }

  // a practice question on a real position: tap your play, then see what the coach says. x: { G, q, r (prices), top }
  function spot(T, id, x) {
    var res = null, G = x.G; return { id: id, show: function () { return '<h2 class="ctq">' + x.q + '</h2>' + (x.top || '') + T.view(G, { quiz: true, res: res }); }, ask: function (v, done) {
      var d = $$('.gpq', v)[1], half = false, b = document.createElement('button');
      function go(a) { var j = T.coach(G, a, x.r) || { credit: 1, why: 'It was the only move.' }, c = half ? Math.min(.5, j.credit) : j.credit; res = { a: a, j: j }; done(c, T.L.verdict(id, c, j.credit === 1 ? (half ? 'Right, for half credit' : 'Right') : j.credit ? 'Close, but there was better' : j.no || 'There was better', j.why, true)); }
      T.choose(d, G, go, { quiz: true, v: v }); if (!T.opts || !(x.r || (T.lazy && T.lazy(G)))) return; b.className = 'btn ghost sm'; b.id = 'gtstuck'; b.textContent = 'I’m stuck: show choices (half credit)'; v.appendChild(b);
      b.onclick = function () { half = true; b.remove(); var o = T.opts(G, x); d.innerHTML = '<div class="ctopts">' + o.map(function (y, i) { return '<button class="btn" data-n="' + i + '">' + y.t + '</button>'; }).join('') + '</div>'; $$('[data-n]', d).forEach(function (e) { e.onclick = function () { go(o[+e.dataset.n].a); }; }); };
    } };
  }

  function play(T, replace) {
    var b = T.L.st(), G = b.game, said = '', note = null, timer = null, hold = 0, fast = false, moved = null, count = 0, undo = null, missed = []; if (!G) { G = b.game = fresh(); App.save(); }
    function lv() { return Math.max(1, Math.min(8, Math.floor(b.lv) + (Math.random() < b.lv % 1 ? 1 : 0))); }
    function fresh() { var x = T.create(lv, b); x.miss = []; x.dec = [0, 0]; return x; }
    App.screen(T.name, function (v) { paint(v); }, { replace: replace, full: true, info: T.L.screen });
    function live(v) { return document.contains(v) && T.L.st().game === G; }
    // a weak move is kept with its position: take it back now, or meet it again another day
    function grade(j, was) {
      if (!j || j.trivial) return; note = { c: j.credit, id: j.id, t: j.credit === 1 ? j.good || 'Good choice' : j.credit ? 'Close, but there was better' : j.no || 'There was better', why: j.why }; if (was.redo) return; /* a second try is for learning, not for the score */
      T.L.grade(j.id, j.credit); G.dec[1]++; G.dec[0] += j.credit; if (j.credit) return; if (G.miss.length < 20) G.miss.push({ g: j.gap || 0, t: j.why }); undo = was; missed.push(T.L.keep(j.id, bare(was)));
    }
    function bare(x) { x = copy(x); delete x.miss; delete x.dec; delete x.redo; return x; }
    function takeBack(v) { clearTimeout(timer); undo.miss = G.miss; undo.dec = G.dec; undo.redo = 1; b.game = G = undo; undo = note = null; hold = 0; said = ''; count++; App.save(); paint(v); }
    function after(v, t, h) { if (t) said = t; hold = h || (T.hold ? T.hold(G) : 0); if (T.done(G)) over(); if (T.mine(G) || T.done(G)) App.save(); paint(v); }
    function over() { var up = T.level(G) * (b.rounds < 6 ? 2 : 1), was = Math.floor(b.lv); b.rounds++; b.lv = Math.max(1, Math.min(8, b.lv + up)); moved = Math.floor(b.lv) - was; if (T.win(G) >= 0) { b.games++; if (T.win(G) === 0) { b.wins++; App.celebrate('win'); } b.game = null; } }
    function me(a, v) { if (T.solo) return alone(a, v); // the slow coaches think after your move is on the screen, so tapping never feels stuck
      note = undo = null; var was = copy(G), t; if (!T.slow) { grade(T.coach(G, a), was); delete G.redo; return after(v, T.apply(G, a)); } delete G.redo; t = T.apply(G, a); if (T.done(G)) { grade(T.coach(was, a), was); return after(v, t); }
      said = t || said; hold = -1; App.save(); paint(v); setTimeout(function () { if (!live(v)) return; grade(T.coach(was, a), was); hold = 0; after(v, ''); }, 40);
    }
    function alone(a, v) { // one player: the coach thinks in the background, and never holds up the next tap
      var was = copy(G), t = T.apply(G, a), turn = ++count; delete G.redo; note = undo = null; after(v, t || ' '); if (a.undo || a.quit) return; setTimeout(function () { var j = T.coach(was, a); if (T.done(G) || !live(v) || turn !== count && was.redo) return; grade(j, was); if (turn !== count) undo = null; if (note && turn === count && note.c < 1) { App.save(); paint(v); } }, 60);
    }
    function bots(v) { clearTimeout(timer); if (hold < 0) return; timer = setTimeout(function () { if (!document.contains(v)) return; if (hold) { hold = 0; if (T.unhold) T.unhold(G); return paint(v); } if (!live(v) || T.mine(G) || T.done(G)) return; after(v, T.bot(G)); }, fast ? 60 : hold || (typeof T.pace === 'function' ? T.pace(G) : T.pace) || 700); } // tap the line to speed up
    function paint(v) {
      if (!document.contains(v)) return; if (T.done(G) && !hold) return end(v); var mine = !hold && T.mine(G); if (mine) fast = false;
      v.innerHTML = T.view(G, { hold: hold }) + '<button class="ctline" id="cgl"><span>' + (mine ? T.line(G, said) : said || '&nbsp;') + '</span>' + (note ? '<span class="' + (note.c === 1 ? 'ok' : note.c ? 'mid' : 'no') + '">' + note.t + '. <u>Why?</u></span>' : '') + '</button>' + (undo && note && !T.noback ? '<button class="btn sm ctback" id="cgback">Take it back and try again</button>' : '') + '<div class="ctact"></div>'; if ($('#cgback', v)) $('#cgback', v).onclick = function () { takeBack(v); };
      $('#cgl', v).onclick = function () { if (note) GP.sheet(note.t, '<p>' + note.why + '</p>' + T.L.rule(note.id) + T.L.life(note.id)); else if (!mine) { fast = true; bots(v); } }; var d = $('.ctact', v);
      if (T.wire) T.wire(v, G); if (!mine) { if (T.idle) d.innerHTML = T.idle(G); return bots(v); } T.choose(d, G, function (a) { me(a, v); }, { v: v });
    }
    function end(v) {
      clearTimeout(timer); var r = T.result(G), w = T.win(G), m = G.miss.slice().sort(function (x, y) { return y.g - x.g; }).slice(0, 2), q = G.dec[1] ? G.dec[0] / G.dec[1] : null, l = Math.floor(b.lv);
      v.innerHTML = '<div class="hsline"><span class="v">' + r[0] + '</span><span class="k">' + r[1] + (moved > 0 ? ' The bots move up to level ' + l + '.' : moved < 0 ? ' The bots ease off to level ' + l + '.' : '') + '</span></div>' + (r[3] || '') + '<div class="group">' + (q === null ? '' : row('Your choices', GP.pc(q) + ' right')) + r[2].map(function (x) { return row(x[0], x[1]); }).join('') + '</div>' + (m.length ? '<div><h3 class="gh">What to fix</h3><div class="group">' + m.map(function (x) { return '<p class="cell"><span>' + App.esc(x.t) + '</span></p>'; }).join('') + '</div></div>' : '') + '<button class="btn primary big" id="cgnext">' + (w >= 0 ? T.again || 'New match' : T.more || 'Next round') + '</button>' + (missed.length ? '<button class="btn big" id="cgprac">Replay ' + (missed.length === 1 ? 'that weak move' : 'your last ' + Math.min(3, missed.length) + ' weak moves') + '</button>' : '');
      $('#cgnext', v).onclick = function () { App.checkpoint(function () { if (w >= 0) return play(T, true); T.next(G, lv); G.miss = []; G.dec = [0, 0]; said = ''; note = undo = moved = null; missed = []; App.save(); paint(v); }); }; if (missed.length) $('#cgprac', v).onclick = function () { var list = missed.slice(-3); missed = []; T.L.replay(list, function () { App.back(); }); };
    }
  }
  return { game: game, play: play, spot: spot, mark: mark, seats: seats, copy: copy, sound: sound };
})();
