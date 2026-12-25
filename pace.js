// ===================== YOUR PACE AND TODAY'S PLAN (v78) =====================
// Three jobs, all on the phone with no internet and no AI:
//   1) MEASURE: how long you take per answer and how often you're right, per subject, plus active minutes per day.
//   2) PLAN: each day, pick the few things worth doing next (reviews first, then your next step or your weakest spot) and size them to your speed.
//   3) DOSE: how many new Markets ideas a day you can take in without the reviews piling up (mktlearn.js asks newPerDay()).
// core.js draws Home and runs the plan. Progress lives in App.S.pace; everything else is read from the fields other files already keep.
var PC = (function () {
  var $ = App.$, $$ = App.$$, esc = App.esc;
  var NAME = { mkt: 'Markets', chess: 'Chess', poker: 'Poker', xq: 'Xiangqi', words: 'Words', spell: 'Spelling', math: 'Quick Math', quotes: 'Quotes', street: 'Street Smarts' };
  var GUESS = { mkt: 35, chess: 40, xq: 40, poker: 25, words: 12, spell: 18, math: 15, quotes: 15, street: 30 }; // seconds per answer, used only until yours is measured
  var MIN_T = 8, MIN_R = 10, GAP_MAX = 180;
  var GAMES = ['mkt', 'chess', 'poker', 'xq'];
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x, d, lo, hi) { return typeof x === 'number' && isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; }
  function nums(a, keep, lo, hi) { return (Array.isArray(a) ? a : []).filter(function (x) { return typeof x === 'number' && isFinite(x) && x >= lo && x <= hi; }).slice(-keep); }
  function today() { return App.dayKey(new Date()); }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }

  // reads the saved pace, repairing anything damaged. Checked once per loaded save, then trusted.
  var checked = null, LIMITS = [30, 45, 60, 90, 0]; // daily limit in minutes, 0 is off
  function st() {
    var S = App.S; if (checked && checked === S.pace) return checked;
    var p = isObj(S.pace) ? S.pace : {}; if (!isObj(p.k)) p.k = {}; if (!isObj(p.days)) p.days = {};
    Object.keys(p.k).forEach(function (k) { var x = p.k[k]; if (!NAME[k] || !isObj(x)) { delete p.k[k]; return; } x.t = nums(x.t, 30, 1, GAP_MAX); x.r = nums(x.r, 20, 0, 1); x.n = num(x.n, x.r.length, 0, 1e7); });
    Object.keys(p.days).forEach(function (d) { var x = p.days[d]; if (!/^\d{4}-\d\d-\d\d$/.test(d) || !Array.isArray(x)) { delete p.days[d]; return; } p.days[d] = [num(x[0], 0, 0, 86400), num(x[1], 0, 0, 1e5), num(x[2], 0, 0, 1e5)]; });
    if (LIMITS.indexOf(p.limit) < 0) p.limit = 60; if (!isObj(p.nag) || typeof p.nag.d !== 'string') p.nag = { d: '', at: 0 }; p.nag.at = num(p.nag.at, 0, 0, 1440);
    p.goal = [10, 15, 20, 30].indexOf(p.goal) >= 0 ? p.goal : 0; p.lab = num(p.lab, 0, 0, 1e15);
    var ok = isObj(p.plan) && Array.isArray(p.plan.items) && p.plan.items.length && p.plan.items.every(function (i) { return isObj(i) && NAME[i.k] && typeof i.kind === 'string' && typeof i.label === 'string' && typeof i.why === 'string'; });
    if (!ok) p.plan = null; else p.plan.items.forEach(function (i) { i.n = num(i.n, 0, 0, 1e5); i.ok = num(i.ok, 0, 0, 1e5); i.s = num(i.s, 0, 0, 86400); i.target = num(i.target, 8, 1, 60); i.mins = num(i.mins, 4, 1, 60); if (i.kind === 'play') { i.net = num(i.net, 0, -1e6, 1e6); i.all = num(i.all, 0, 0, 1e5); if (!Array.isArray(i.res) || typeof i.res[0] !== 'string' || typeof i.res[1] !== 'string') delete i.res; } });
    S.pace = checked = p; return p;
  }
  function sub(k) { var p = st(); return p.k[k] || (p.k[k] = { t: [], r: [], n: 0 }); }
  function day() { var p = st(), d = today(); if (!p.days[d]) { p.days[d] = [0, 0, 0]; var ks = Object.keys(p.days).sort(); while (ks.length > 90) delete p.days[ks.shift()]; } return p.days[d]; }

  // ---------- 1) measure ----------
  var t0 = Date.now(), cur = null; // t0: when the current question appeared; cur: the plan item being worked on
  function mark() { t0 = Date.now(); }
  // called for every graded answer. A pause over 3 minutes is you being away, not you being slow, so it isn't timed.
  function note(k, credit) {
    var now = Date.now(), s = (now - t0) / 1000; t0 = now; if (!NAME[k]) return;
    var x = sub(k), d = day(); x.n++; x.r.push(credit); if (x.r.length > 20) x.r.shift();
    if (s >= 1 && s <= GAP_MAX) { x.t.push(Math.round(s * 10) / 10); if (x.t.length > 30) x.t.shift(); }
    d[1]++; d[2] += credit;
    var pl = st().plan; if (!pl || pl.d !== today()) return;
    var it = cur && cur.k === k && !isDone(cur) ? cur : pl.items.filter(function (i) { return i.k === k && i.kind !== 'play' && !i.skip && !isDone(i); })[0];
    last = null; if (!it || it.kind === 'play') return; // a game counts when it ends (played), not move by move
    it.n++; it.ok += credit; last = { k: k, credit: credit, it: it, bet: HS.note(it, credit) };
    if (cur) setTimeout(App.reheader, 0); // the bar at the top moves with every answer
  }
  // a game or a poker hand ended. o: { t: 'You won', f: one true thing about it } or, for a hand, { net, good, all }
  function played(k, o) {
    var pl = st().plan; if (!pl || pl.d !== today()) return;
    var it = cur && cur.k === k && cur.kind === 'play' ? cur : pl.items.filter(function (i) { return i.k === k && i.kind === 'play' && !i.skip && !isDone(i); })[0]; if (!it) return;
    it.n++; if (o.t) it.res = [o.t, o.f]; else { it.net = (it.net || 0) + o.net; it.ok += o.good; it.all = (it.all || 0) + o.all; }
    App.save(); if (cur) setTimeout(App.reheader, 0);
  }
  // you overruled the phone's grading on the answer just given: count it the way you said
  var last = null;
  function regrade(credit) {
    if (!last) return; var diff = credit - last.credit, r = sub(last.k).r; last.credit = credit;
    r[r.length - 1] = credit; day()[2] += diff; last.it.ok += diff; if (last.bet) HS.regrade(diff); if (cur) setTimeout(App.reheader, 0);
  }
  function tick(ms) { day()[0] += ms / 1000; if (cur) cur.s += ms / 1000; }
  // the daily limit: every training screen and side game counts. It warns, then again after each 15 more minutes. It never locks.
  function used() { return day()[0] / 60; }
  function warnAt() { var p = st(); return !p.limit ? Infinity : p.nag.d === today() ? Math.max(p.limit, p.nag.at) : p.limit; }
  function over() { var p = st(); return !!p.limit && used() >= p.limit; }
  function snooze() { st().nag = { d: today(), at: Math.min(1440, used() + 15) }; App.save(); }
  function secs(k) { var x = st().k[k]; return x && x.t.length >= MIN_T ? Math.max(4, median(x.t)) : GUESS[k]; }
  function right(k) { var x = st().k[k]; return x && x.r.length >= MIN_R ? x.r.reduce(function (a, b) { return a + b; }, 0) / x.r.length : null; }
  // minutes a day: your choice, or what you usually do (middle of your last 7 training days), between 10 and 30
  function usual() {
    var p = st(), t = today(), a = Object.keys(p.days).filter(function (d) { return d !== t && p.days[d][0] >= 180; }).sort().slice(-7).map(function (d) { return p.days[d][0] / 60; });
    if (a.length >= 3) return median(a);
    var n = App.activeDays(); return n >= 3 && App.totalHours() > .5 ? App.totalHours() / n * 60 : null;
  }
  function minutes() { var p = st(), u = usual(); return p.goal || (u == null ? 15 : Math.max(10, Math.min(30, Math.round(u / 5) * 5))); }

  // ---------- 3) dose: new Markets ideas a day ----------
  // Every new idea comes back about 5 times, so a day's answers can only carry about a fifth as many new ideas.
  function newPerDay() {
    var x = st().k.mkt; if (!x || x.n < 30) return 10;
    var r = right('mkt'), budget = Math.max(minutes() * .4 * 60 / secs('mkt'), (App.S.mkt && App.S.mkt.today) || 0);
    return Math.max(2, Math.min(20, Math.round(budget / 5 * (r >= .9 ? 1.5 : r < .75 ? .5 : 1))));
  }

  // ---------- 2) the plan ----------
  function lastOn(k) { if (k === 'spell') return SP.idle(); var e = App.S.edge, x = e && e.s && e.s[k]; return x && x.t ? (Date.now() - x.t) / 864e5 : 30; }
  function plain(h) { var d = document.createElement('div'); d.innerHTML = h; return d.textContent; }
  function steps(k) { try { return RM.steps(k).filter(function (s) { return !s.quiz; }); } catch (e) { return []; } }
  function weak(k) { try { return App.weakSpots().filter(function (x) { return x.k === k; })[0] || null; } catch (e) { return null; } }
  function item(k, kind, label, why, mins, cap) {
    var n = Math.max(4, Math.min(25, Math.round(mins * 60 / secs(k)))); if (cap) n = Math.max(3, Math.min(n, cap));
    return { k: k, kind: kind, label: label, why: why, target: n, mins: kind === 'level' ? 6 : Math.max(1, Math.round(kind === 'step' ? mins : n * secs(k) / 60)), n: 0, ok: 0, s: 0 };
  }
  // one of the four main subjects: find your level, fix a weak spot, or take the next step, depending on how you've been doing
  function subject(k, mins, ctx) {
    var S = App.S, r = right(k), w = weak(k), sp = steps(k)[0];
    if (!(S[k] || {}).placed && !ctx.level) { ctx.level = 1; return item(k, 'level', 'Find your level in ' + NAME[k], 'It finds what you already know, so your plan can skip it.', mins); }
    if (k === 'mkt') {
      var m = ML.memory(S.mkt), fresh = MK.nextIdea(), pct = r == null ? '' : Math.round(r * 100) + '% right lately';
      if (m.due) return item(k, 'review', 'Review ' + m.due + ' idea' + (m.due === 1 ? '' : 's') + ' in Markets', 'You’re about to forget ' + (m.due === 1 ? 'it' : 'them') + '. Answering now makes the memory last longer.' + (fresh && r !== null && r >= .7 ? ' New idea after that: ' + fresh + '.' : ''), mins);
      return item(k, 'new', fresh ? 'New idea: ' + fresh : 'Practice Markets', fresh ? 'Nothing is due for review' + (pct ? ' and you’re at ' + pct : '') + ', so today is for new ideas.' : 'You’ve started every idea that’s open to you. This keeps them sharp.', mins);
    }
    // reviews first; then a weak spot when you're struggling; then new ideas and the next step on the path, on alternate days
    var ln = LN.open(k) ? LN.memory(k) : null, idea = ln ? LN.fresh(k) : null;
    if (ln && ln.due) return item(k, 'review', 'Review ' + ln.due + ' idea' + (ln.due === 1 ? '' : 's') + ' in ' + NAME[k], 'You’re about to forget ' + (ln.due === 1 ? 'it' : 'them') + '. Answering now makes the memory last longer.', mins);
    var fix = w && (r !== null && r < .75 || !sp || (r === null || r < .9) && w.r.sev >= .5);
    if (fix) return item(k, 'weak', NAME[k] + ': ' + w.r.action, plain(w.r.text), mins);
    if (idea && (!ln.seen || !sp || ML.dayNo() % 2)) return item(k, 'new', 'New in ' + NAME[k] + ': ' + idea.name, 'You get the idea first, then find it yourself.', mins);
    if (!sp) return null;
    return stepItem(k, sp, r !== null && r >= .9 ? 'You got ' + Math.round(r * 100) + '% right lately, so you’re ready for something harder.' : 'The next step on your ' + NAME[k] + ' path' + (sp.stage ? ': ' + sp.stage.toLowerCase() : '') + '.', mins);
  }
  // a real game against the bot (App.botGame: each section says who you'd play). It's done when the game ends or the time is up; a half-played game is kept
  function playItem(k, mins) { var g = App.botGame(k); return g && { k: k, kind: 'play', label: g.label, why: g.why, target: g.target, mins: Math.max(4, Math.round(mins)), n: 0, ok: 0, s: 0 }; }
  // step: the exact name on the path, so the item is found again later
  function stepItem(k, sp, why, mins) { var i = item(k, 'step', k === 'mkt' ? sp.label : NAME[k] + ': ' + sp.label.replace(/^Course: /, ''), why, mins); i.step = sp.label; return i; }
  function wordsDue() { var a = 0, b = 0; try { a = LN.due('words'); } catch (e) {} try { b = GL.dueCount(); } catch (e) {} return [a, b]; }
  function warm(k, mins, ctx) { // the short closer: words due, else the one you've left longest
    if (ctx && !ctx.level && LN.has(k) && !App.baselines(k).length) { ctx.level = 1; var lv = item(k, 'level', 'Find your level in ' + NAME[k], 'A short test, once. It sets where you start and lets you see later how far you’ve come.', mins); lv.mins = LN.SETS[k].test.mins; return lv; }
    if (k === 'words') { var d = wordsDue(), n = d[0] || d[1]; return item(k, 'round', n ? 'Review ' + n + ' word' + (n === 1 ? '' : 's') : 'Learn new words', n ? 'They’re due before they fade.' : 'Ten quick ones from your word list.', mins, 10); }
    if (k === 'spell') { var sd = SP.due(); return item(k, 'round', sd ? 'Spell ' + sd + ' word' + (sd === 1 ? '' : 's') + ' again' : 'Spelling round', sd ? 'You missed ' + (sd === 1 ? 'it' : 'some of these') + ' before, or haven’t seen ' + (sd === 1 ? 'it' : 'them') + ' in a while.' : 'Hear a word, type it, see the letters you missed.', mins, 10); }
    return item(k, 'round', k === 'street' ? 'Street Smarts round' : k === 'math' ? 'Quick Math round' : 'Quotes round', k === 'street' ? 'Real situations: you make the call.' : k === 'math' ? 'Ten fast ones to finish on.' : 'Who said it, and when it applies.', mins, 10);
  }
  // everything worth doing today, best first
  function candidates(mins, ctx) {
    var out = [], due = wordsDue();
    var pull = { chess: 1, poker: .85, xq: .75 }; // chess is his favorite, so it comes up a bit more
    var games = Object.keys(pull).map(function (k) { var w = weak(k); return { score: pull[k] + Math.min(1, lastOn(k) / 4) + (w ? w.r.sev * .5 : 0), k: k, play: function (m) { return playItem(k, m); }, quick: function () { return subject(k, mins, ctx); }, make: function () { return playItem(k, mins * 2) || subject(k, mins, ctx); } }; });
    var lab = steps('mkt')[0]; // Tape School, Macro Desk, Momentum Lab, the ToneBot course: hands-on Markets work beyond questions
    if (lab && (App.S.mkt || {}).answered >= 30) games.push({ score: 1.1 + Math.min(1, (Date.now() - st().lab) / 864e5 / 4) - .5, make: function () { var i = stepItem('mkt', lab, lab.why || 'The next hands-on step on your Markets path.', mins); i.lab = 1; return i; } });
    games.sort(function (a, b) { return b.score - a.score; });
    var sharp = ['words', 'spell', 'math', 'street'].concat((function () { try { return WZ.sageCount() >= 4 ? ['quotes'] : []; } catch (e) { return []; } })())
      .map(function (k) { return { score: lastOn(k) + (k === 'words' && due[0] + due[1] >= 3 ? 100 : k === 'spell' && SP.due() >= 3 ? 90 : 0), make: function () { return warm(k, Math.min(3, mins), ctx); } }; }).sort(function (a, b) { return b.score - a.score; });
    return { main: { make: function () { return subject('mkt', mins * 1.4, ctx); } }, games: games, sharp: sharp };
  }
  function build() {
    // AV: more playing than answering. Half the time or more is a real game; the questions around it stay short
    var min = minutes(), n = min < 12 ? 3 : min < 25 ? 4 : 5, np = n > 4 ? 2 : 1, mins = min / 2 / (n - np), ctx = {}, c = candidates(mins, ctx);
    var plays = c.games.filter(function (x) { return x.play && x.play(1); }).slice(0, np), due = function (x) { var r = x.quick ? right(x.k) : null; return x.quick && LN.has(x.k) && LN.due(x.k) || (r !== null && r < .75 && weak(x.k) ? .5 : 0); };
    var rest = c.games.slice().sort(function (a, b) { return due(b) - due(a) || plays.indexOf(a) - plays.indexOf(b); }).slice(0, Math.max(0, n - 2 - plays.length)); // what's fading first, then what you're struggling with, else a subject you're not playing today
    var list = [c.main.make()].concat(plays.map(function (x) { return x.play(min / 2 / plays.length); }), rest.map(function (x) { var i = x.quick ? x.quick() : x.make(); if (i && (i.kind === 'review' || i.kind === 'new')) i.target = Math.min(i.target, 4); return i; }), c.sharp.slice(0, 1).map(function (x) { return x.make(); }));
    return { d: today(), min: min, items: list.filter(Boolean) };
  }
  function plan() { var p = st(); if (!p.plan || p.plan.d !== today()) { p.plan = build(); App.save(); } return p.plan; }
  function items() { return plan().items.filter(function (i) { return !i.skip && !i.extra; }); }
  function isDone(i) {
    if (i.done) return true;
    var d = i.kind === 'level' ? !!(App.S[i.k] || {}).placed || App.baselines(i.k).length > 0
      : i.kind === 'play' ? i.n >= i.target || i.s >= i.mins * 60
      : i.kind === 'step' ? i.s >= i.mins * 60 || i.n >= i.target || !steps(i.k).some(function (s) { return i.step === s.label; })
      : i.n >= i.target;
    if (d) i.done = 1; return d;
  }
  function part(i) { return isDone(i) ? 1 : Math.min(.95, i.kind === 'play' ? Math.max(i.n / i.target, i.s / (i.mins * 60)) : i.n / i.target); } // how far along, 0 to 1
  function next() { return items().filter(function (i) { return !isDone(i); })[0] || null; }
  // an activity ended by itself (a round finished, a lesson was read): that's this item done, if you really worked on it
  function roundOver() { if (cur && (cur.n >= 3 || cur.s >= 60)) cur.done = 1; }
  function curDone() { return !cur || isDone(cur) || (cur.kind === 'round' && cur.n >= 5); }
  function start(i) { cur = i; mark(); if (i.lab) st().lab = Date.now(); }
  function stop() { cur = null; }
  // "Something else": set this one aside for today and bring in the best thing not on the list yet
  function swap() {
    var it = next(); if (!it) return null; it.skip = 1;
    var pl = plan(), used = {}; pl.items.forEach(function (i) { used[i.k + (i.lab ? 'lab' : '')] = 1; });
    var c = candidates(it.mins, { level: 1 }), all = c.games.concat(c.sharp), at = pl.items.indexOf(it);
    for (var j = 0; j < all.length; j++) { var x = all[j].make(); if (x && !used[x.k + (x.lab ? 'lab' : '')]) { pl.items.splice(at + 1, 0, x); break; } }
    if (!items().length) it.skip = 0; // nothing else to offer: keep it
    App.save(); return next();
  }
  // you'd rather do something else for a while: that subject's own item if today has one, else an extra one. The plan keeps its place.
  function jump(k) {
    var all = plan().items.filter(function (i) { return i.k === k && !i.skip && !isDone(i); }), it = all.filter(function (i) { return !i.lab; })[0] || all[0]; if (it) return it;
    var mins = minutes() / 4; it = playItem(k, mins * 2) || (GAMES.indexOf(k) >= 0 ? subject(k, mins, { level: 1 }) || item(k, 'weak', 'Practice ' + NAME[k], '', mins) : warm(k, 3));
    it.extra = 1; plan().items.push(it); App.save(); return it;
  }
  // what to say when an item is finished: [the score, the most telling true thing about it]
  function recap(i) {
    if (!i || !i.n) return i && i.kind === 'play' ? ['Good session', 'Your game is saved where you left it.'] : ['Done', 'That’s one more step on the path.'];
    if (i.kind === 'play') return i.res ? i.res.map(App.esc) : [i.net > 0 ? 'Up $' + i.net : i.net < 0 ? 'Down $' + -i.net : 'Even', i.ok + ' of ' + i.all + ' decisions were good over ' + i.n + ' hand' + (i.n === 1 ? '' : 's') + '. That matters more than the chips.'];
    var x = st().k[i.k] || { t: [], r: [] }, n = Math.min(i.n, 20), acc = i.ok / i.n, was = x.r.slice(0, -n), t = x.t.slice(-n), tw = x.t.slice(0, -n), score = Math.round(i.ok * 10) / 10 + ' of ' + i.n + ' right';
    var a0 = was.length >= 5 ? was.reduce(function (a, b) { return a + b; }, 0) / was.length : null, s1 = t.length >= 4 ? median(t) : 0, s0 = tw.length >= 5 ? median(tw) : 0;
    return [score, acc === 1 && i.n >= 4 ? 'Every one of them.' : a0 !== null && acc >= a0 + .08 ? 'Better than your usual ' + Math.round(a0 * 100) + '%.' : acc >= .7 && s0 && s1 <= s0 * .85 ? 'And quicker: ' + Math.round(s1) + ' seconds an answer, down from ' + Math.round(s0) + '.'
      : acc < .6 ? 'A hard one. This is where the learning happens.' : i.kind === 'review' ? 'What you got right now waits longer before it comes back.' : acc >= .8 ? 'Solid. The next ones get a little harder.' : 'Right in the zone where you learn the most.'];
  }
  // what opens when you tap Start
  function go(i) {
    var k = i.k;
    if (i.kind === 'play') { var g = App.botGame(k); if (g) return g.go(); }
    if (i.kind === 'level') return App.baseline(k);
    if (i.kind === 'review' || i.kind === 'new') return k === 'mkt' ? MK.learn() : LN.learn(k);
    if (i.kind === 'round') { if (k === 'spell') return SP.round(); if (k === 'words') { var d = wordsDue(); if (d[0] || ML.dayNo() % 2) return LN.learn('words'); var ar = ['Trading', 'Everyday', 'Poker', 'Chess', 'Xiangqi'].filter(function (a) { return GL.left(a) > 0; }); return ar.length ? GL.drill(ar[ML.dayNo() % Math.min(2, ar.length)]) : LN.learn('words'); /* trading and everyday words on alternate days */ } return k === 'math' ? (ML.dayNo() % 3 ? LN.learn('math') : MM.drill()) /* every third day against the clock */ : k === 'street' ? ST.quiz() : WZ.sageQuiz(); }
    if (i.kind === 'weak') { var w = weak(k); if (w) return w.r.go(); }
    var all = steps(k), s = all.filter(function (x) { return i.step === x.label; })[0] || all[0];
    if (s) s.go(); else App.playNow(k);
  }
  function summary() {
    var d = day(), m = ML.memory(App.S.mkt);
    return { answers: d[1], right: d[1] ? Math.round(100 * d[2] / d[1]) : null, mins: Math.round(d[0] / 60), tomorrow: m.tomorrow + m.due };
  }

  // ---------- the Progress screen ----------
  function verdict(k) {
    var x = st().k[k], r = right(k); if (r === null) return ['Measuring: ' + (MIN_R - (x ? x.r.length : 0)) + ' more answers', ''];
    return r >= .9 ? ['Ready for harder', 'good'] : r >= .75 ? ['Right level', 'ok'] : ['Weak spots first', 'warn'];
  }
  function week() { var m = App.S.mkt || {}, t = ML.dayNo(), n = 0; Object.keys(m.ideas || {}).forEach(function (id) { var r = m.ideas[id]; if (r && !r.old && r.first > t - 7) n++; }); return n; }
  // the Progress tab: how much you've trained, where you stand, and four doors to the details
  function screen() {
    App.screen('Progress', function (v) {
      var p = st(), min = minutes(), w = App.weakSpots()[0];
      var days = []; for (var i = 13; i >= 0; i--) { var d = App.addDays(new Date(), -i); days.push([d, (p.days[App.dayKey(d)] || [0])[0] / 60]); }
      var top = Math.max(min, Math.max.apply(null, days.map(function (x) { return x[1]; })));
      v.innerHTML = '<h1>Progress</h1>' +
        '<div class="group"><div class="pchart" role="img" aria-label="Minutes trained on each of the last 14 days">' + days.map(function (x, j) { return '<span' + (j === 13 ? ' class="now"' : '') + '><i style="height:' + (x[1] ? Math.max(4, x[1] / top * 100) : 0) + '%"></i><b>' + 'SMTWTFS'.charAt(x[0].getDay()) + '</b></span>'; }).join('') + '<em style="bottom:' + (20 + min / top * 72) + 'px"></em></div><p class="foot in">Minutes trained, last 14 days. The line is your ' + min + '-minute goal.</p></div>' +
        '<div><h3 class="gh">Levels</h3>' + App.levelsHTML() + '</div>' +
        '<div class="group">' + App.cell('id="pweak"', 'think', 'Where you need work', w ? NAME[w.k] ? esc(NAME[w.k] + ': ' + w.r.action) : esc(w.r.action) : 'Nothing stands out yet') + App.cell('id="pdet"', 'pace', 'Speed, accuracy and hours', '') + App.cell('id="path"', 'path', 'Path to an edge', 'Every step in all four subjects') + App.cell('id="edgechip"', 'edge', 'Keep your edge', EG.chipText()) + '</div>';
      $('#pweak', v).onclick = function () { App.screen('Where you need work', function (vv) { vv.innerHTML = App.weakHTML(); App.wireStats(vv); }); };
      $('#pdet', v).onclick = detailScreen; $('#path', v).onclick = RM.home; $('#edgechip', v).onclick = function () { EG.screen(App.edgeCheck); };
    });
  }
  function goalScreen() {
    App.screen('Daily goal', function (v) {
      var p = st(), min = minutes(), u = usual();
      v.innerHTML = '<h1>Daily goal</h1>' +
        '<div><div class="seg" id="gl">' + [[0, 'Auto'], [10, '10'], [15, '15'], [20, '20'], [30, '30']].map(function (o) { return '<button aria-pressed="' + (p.goal === o[0]) + '" data-gl="' + o[0] + '">' + o[1] + (o[0] ? ' min' : '') + '</button>'; }).join('') + '</div><p class="foot">' + (p.goal ? 'Fixed at ' + min + ' minutes. Auto follows what you usually do.' : u == null ? 'Auto: 15 minutes until there are 3 training days to go by.' : 'Auto: you usually train about ' + Math.max(1, Math.round(u)) + ' minutes, so your plan is sized to ' + min + '.') + ' A change applies to your next plan.</p></div>';
      $$('[data-gl]', v).forEach(function (b) { b.onclick = function () { p.goal = +b.dataset.gl; App.save(); $$('[data-gl]', v).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); App.toast('Goal: ' + minutes() + ' minutes a day'); }; });
    });
  }
  function limitScreen() {
    App.screen('Daily limit', function (v) {
      var p = st();
      v.innerHTML = '<h1>Daily limit</h1><div><div class="seg" id="ll">' + LIMITS.map(function (m) { return '<button aria-pressed="' + (p.limit === m) + '" data-ll="' + m + '">' + (m ? m + ' min' : 'Off') + '</button>'; }).join('') + '</div><p class="foot">' + Math.floor(used()) + ' minutes today, side games included. At the limit you get a warning at the next natural pause, then another every 15 minutes. It never locks you out.</p></div>';
      $$('[data-ll]', v).forEach(function (b) { b.onclick = function () { p.limit = +b.dataset.ll; p.nag = { d: '', at: 0 }; App.save(); $$('[data-ll]', v).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); App.toast(p.limit ? 'Limit: ' + p.limit + ' minutes a day' : 'Daily limit off'); }; });
    });
  }
  function detailScreen() {
    App.screen('Speed and hours', function (v) {
      var p = st(), seen = Object.keys(NAME).filter(function (k) { return p.k[k] && p.k[k].n; }), mr = right('mkt'), left = ML.ORDER.length - ML.memory(App.S.mkt).seen, wk = week();
      v.innerHTML =
        '<div><h3 class="gh">Speed and accuracy</h3>' + (seen.length ? '<div class="group">' + seen.map(function (k) { var r = right(k), y = verdict(k), x = p.k[k]; return '<div class="cell">' + App.tile(k) + '<span class="grow"><span class="t">' + NAME[k] + '</span><span class="s">' + (x.t.length >= MIN_T ? 'About ' + Math.round(secs(k)) + ' sec an answer' : 'Timing your answers') + '</span></span><span class="end">' + (r === null ? '' : Math.round(r * 100) + '%') + '<span class="s ' + y[1] + '">' + y[0] + '</span></span></div>'; }).join('') + '</div><p class="foot">From your last 20 answers in each. Below 75% right, the plan goes to weak spots. At 90% or more, it moves you to something harder.</p>' : '<div class="group"><p class="cell mute">Answer a few questions and your speed in each subject shows up here.</p></div>') + '</div>' +
        '<div><h3 class="gh">New Markets ideas</h3><div class="group"><div class="cell"><span class="grow">Up to a day, for now</span><span class="end">' + newPerDay() + '</span></div><div class="cell"><span class="grow">Started in the last 7 days</span><span class="end">' + wk + '</span></div>' + (wk && left ? '<div class="cell"><span class="grow">All ' + ML.ORDER.length + ' started by</span><span class="end">' + App.addDays(new Date(), Math.ceil(left / wk * 7)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + '</span></div>' : '') + '</div><p class="foot">' + (!p.k.mkt || p.k.mkt.n < 30 ? 'It starts at 10 and adjusts after 30 timed Markets answers.' : mr >= .9 ? 'Raised because you’re getting ' + Math.round(mr * 100) + '% right.' : mr < .75 ? 'Cut in half because you’re getting ' + Math.round(mr * 100) + '% right. It goes back up when that settles.' : 'Set by your speed, so reviews don’t pile up.') + '</p></div>' +
        LN.startsHTML() + App.statsHTML();
      LN.wireStarts(v); App.wireStats(v);
    });
  }
  return { NAME: NAME, note: note, played: played, part: part, regrade: regrade, cur: function () { return cur; }, mark: mark, tick: tick, secs: secs, right: right, minutes: minutes, newPerDay: newPerDay, plan: plan, items: items, isDone: isDone, next: next, swap: swap, start: start, stop: stop, go: go, curDone: curDone, roundOver: roundOver, summary: summary, jump: jump, recap: recap, goalScreen: goalScreen, limitScreen: limitScreen, used: used, warnAt: warnAt, over: over, snooze: snooze, screen: screen, st: st };
})();
