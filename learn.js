// ===================== LEARN: the Markets way of teaching, for every subject =====================
// You answer first (type it, or make the move). Choices only when you're stuck, and they count half. A miss gets your exact mistake explained,
// comes back in a few questions as a new version, and again on real days: 1, 3, 7, 16, 35. The schedule itself is ML.deck in mktlearn.js.
// Each subject adds itself with LN.add(key, set): learn-chess.js, learn-xq.js, learn-poker.js, learn-more.js (words and math).
// Progress lives in App.S.learn[key]; the old fields each subject keeps are still updated by set.record.
//
// set = { title, ideas: [{ id, name, lv, needs, teach }], aim(): your level now, 1 to 5,
//         make(id, qi, aim, m): the question, pick(id, m, same): which version to ask (left out when every question is generated),
//         record(d, credit), old(): [{ id, s, due, last }] from progress made before this existed, test: the baseline, seldomTeach(id, m): true = you probably know this one, so ask first, open(): false = keep it out of the daily plan for now }
// question d = { q, kind, full: the answer in words, steps, show: html above it } plus one of
//   kind 'num'   a, u, tol, bad (graded by ML.gradeNum)
//   kind 'word'  check(text) -> { ok, why, note } or { hint } to let you try again;  opts: [[choice, ok, why]]
//   kind 'board' mount(el, answer) draws it and calls answer(credit, { said, why });  opts;  reveal() shows the right move
var LN = (function () {
  var $ = App.$, $$ = App.$$, esc = App.esc, SETS = {};
  var NAME = { chess: 'Chess', poker: 'Poker', xq: 'Xiangqi', math: 'Quick Math', words: 'Words' };
  var WHY = { review: 'Review', again: 'Second try', basic: 'The basic first', 'new': 'New idea', extra: 'Extra practice' };
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x, d) { return typeof x === 'number' && isFinite(x) ? x : d; }

  function add(k, s) {
    s.IDEAS = {}; s.ORDER = [];
    s.ideas.forEach(function (i) { i.needs = i.needs || []; i.topic = k; s.IDEAS[i.id] = i; s.ORDER.push(i.id); });
    s.deck = ML.deck(s.IDEAS, s.ORDER, function (m, Q, id, same) { return s.pick ? s.pick(id, m, same) : 'g'; }, function () { return perDay(k); }, function (m, today) {
      (s.old ? s.old(today) : []).forEach(function (x) { if (s.IDEAS[x.id] && !m.ideas[x.id]) m.ideas[x.id] = { s: x.s, due: x.due, last: x.last, first: x.last == null ? today : x.last, n: 1, bad: 0, old: 1 }; });
    });
    SETS[k] = s;
  }
  // new ideas a day: few at first, more while you're getting them right
  function perDay(k) { var r = PC.right(k), base = SETS[k].perDay || 3; return Math.round(r === null ? base : r >= .9 ? base * 1.5 : r < .75 ? base * .5 : base); }
  // the saved progress for a subject, repaired if damaged
  function st(k) {
    var S = App.S, s = SETS[k]; if (!isObj(S.learn)) S.learn = {}; var m = S.learn[k]; if (!isObj(m)) m = S.learn[k] = {};
    if (!isObj(m.topic)) m.topic = {}; m.answered = num(m.answered, 0); m.correct = num(m.correct, 0);
    var b = App.baselines(k).length; if (num(m.aim, null) === null || m.bl !== b) { var z = App.baselines(k)[b - 1]; m.aim = z && num(z.aim, null) !== null ? z.aim : s.aim(); } m.bl = b; // a new baseline test sets the level again
    s.deck.init(m); return m;
  }
  function memory(k) { return SETS[k].deck.memory(st(k)); }
  function due(k) { return memory(k).due; }
  function fresh(k) { var s = SETS[k], m = st(k), f = s.deck.freshIdeas(m, ML.recentRate(m), true)[0]; return f && m.newN < perDay(k) ? s.IDEAS[f] : null; } // the next new idea, or null when today has had enough

  function open(k) { var s = SETS[k]; return !!s && (!s.open || s.open()); }
  // the entry for "Play now" in a game's own section
  function quick(k) { if (!open(k)) return []; var n = due(k), f = n ? null : fresh(k); return [{ label: SETS[k].title, why: n ? n + ' to review before they fade.' : f ? 'New: ' + f.name + '.' : 'Find it yourself, then see exactly why.', go: function () { learn(k); }, quota: 6, w: n ? 4 : 3 }]; }

  // ---------- asking ----------
  function learn(k) { App.screen(SETS[k].title, function (v) { App.setSubj(k); run(v, k); }); }
  function run(v, k) {
    var s = SETS[k], n = 0, combo = 0, tapped = false;
    function ask() { var it = s.deck.choose(st(k), null); $('#main').scrollTop = 0; if (it.teach || (it.why === 'new' && !(s.seldomTeach && s.seldomTeach(it.id, st(k))))) card(it); else show(it); }
    // a new idea, or one you missed twice: the rule and a worked example, then your turn
    function card(it) {
      var i = s.IDEAS[it.id], miss = it.teach, ex = s.example ? s.example(i, it) : '';
      if (!ex) { var d = s.make(it.id, 'g', 1, st(k)); ex = '<p><b>Worked example.</b> ' + d.q + '</p>' + (d.show || '') + (d.steps ? '<ol class="small steps">' + d.steps.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' : '') + '<p class="small">The answer: <b>' + esc(d.full) + '</b>.</p>'; }
      var from = !miss ? '' : '<p class="small">' + (it.forId !== it.id ? 'You missed “' + esc(s.IDEAS[it.forId].name) + '” twice. It rests on this, so learn this first.' : 'You missed this twice, so here it is again from the start.') + '</p>';
      v.innerHTML = '<div class="panel" style="border-color:var(--accent);gap:10px"><span class="eyebrow">' + (miss ? 'The basic first' : 'New idea · learn it first') + '</span><h2>' + esc(i.name) + '</h2>' + from + '<p>' + i.teach + '</p>' + ex + '</div><button class="btn primary" id="gotb" style="width:100%">Got it: ask me</button>';
      $('#gotb', v).onclick = function () { tapped = true; show(it); };
    }
    function show(it) {
      var m = st(k), d = s.make(it.id, it.qi, m.aim, m); if (d.qi) it.qi = d.qi;
      question(v, k, d, { eyebrow: NAME[k] + ' · ' + WHY[it.why], end: combo >= 2 ? combo + ' in a row' : '', focus: tapped }, function (credit, x) { return save(it, d, credit); }, function () { n++; tapped = true; if (n % 10 === 0 || App.planReady()) App.checkpoint(ask); else ask(); });
    }
    function save(it, d, credit) {
      var m = st(k), ext = s.ext, before = [JSON.stringify(m), ext ? JSON.stringify(App.S[ext] || {}) : '', combo];
      function put(cr) { m.answered++; m.correct += cr; combo = cr === 1 ? combo + 1 : cr ? combo : 0; if (s.record) s.record(d, cr); var r = s.deck.grade(m, it, cr); App.save(); return r; }
      var r = put(credit), i = s.IDEAS[it.id];
      return { next: r.next, idea: d.hideIdea ? i : null,
        flip: function () { // you overruled the phone: put the save back as it was and grade it the other way
          Object.keys(m).forEach(function (x) { delete m[x]; }); Object.assign(m, JSON.parse(before[0])); if (ext) App.S[ext] = JSON.parse(before[1]); combo = before[2];
          credit = credit ? 0 : 1; m.flips = (m.flips || 0) + 1; var z = put(credit); PC.regrade(credit); return { credit: credit, next: z.next };
        } };
    }
    ask();
  }
  // One question from start to finish. saved(credit) stores it and says what happens next; next() moves on. opt.test: a baseline question, no choices; opt.clock: seconds to answer in
  function question(v, k, d, opt, saved, next) {
    var over = false, hinted = false, t = null;
    v.innerHTML = '<div class="flow" style="display:grid;gap:14px"><div class="row"><span class="eyebrow grow">' + opt.eyebrow + '</span><span class="small mute mono">' + opt.end + '</span></div>' + (d.show || '') + '<h2 class="noterm" style="line-height:1.35">' + d.q + '</h2>' + (d.hintHTML || '') + (opt.clock ? '<div><div style="height:4px;border-radius:2px;background:var(--line);overflow:hidden"><div id="bar" style="height:100%;width:100%;background:var(--accent);transition:width .25s linear"></div></div><p class="small mute mono" id="clk">' + opt.clock + ' s</p></div>' : '') + '<div id="bd"></div><div id="aw" style="display:grid;gap:10px"></div></div><div id="fb" style="display:grid;gap:12px"></div>';
    var aw = $('#aw', v), stuck = opt.test ? 'I don’t know' : 'I’m stuck: show choices (half credit)';
    function giveUp() { if (over) return; if (opt.test) return finish(0, { text: 'Not knowing is fine: that’s what this test is for.' }); choices(); }
    if (d.kind === 'board') {
      t = d.mount($('#bd', v), function (credit, x) { finish(credit, x); });
      aw.innerHTML = '<button class="btn ghost" id="stuck">' + stuck + '</button>';
    } else {
      var minus = d.kind === 'num' && d.minus; aw.innerHTML = MK.typeHTML(d, minus, stuck);
      var inp = $('#ans', aw); inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } }; $('#chk', aw).onclick = check;
      if (minus) $('#pm', aw).onclick = function () { var x = inp.value.trim(); inp.value = /^[-−]/.test(x) ? x.slice(1) : '-' + x; inp.focus(); };
      if (opt.focus) try { inp.focus({ preventScroll: true }); } catch (e) {} // only right after a tap: a phone won't open the keyboard otherwise
    }
    $('#stuck', aw).onclick = giveUp;
    if (opt.clock) { var t0 = Date.now(), clk = setInterval(function () {
      var c = $('#clk', v), left = opt.clock - (Date.now() - t0) / 1000; if (!c || over) return clearInterval(clk);
      c.textContent = Math.max(0, Math.ceil(left)) + ' s'; $('#bar', v).style.width = Math.max(0, left / opt.clock * 100) + '%';
      if (left <= 0) { $$('button,input', aw).forEach(function (b) { b.disabled = true; }); finish(0, { text: 'Time’s up.' }); }
    }, 250); }
    function hint(x) { var h = $('#hint', aw); h.hidden = false; h.textContent = x; }
    function check() {
      if (over) return; var said = $('#ans', aw).value.trim(); if (!said) return hint('Type something first. A rough try beats a blank.');
      var g = d.kind === 'num' ? ML.gradeNum(d, said) : d.check(said);
      if (g.bad) return hint('Type one number, like 12.5.');
      if (g.hint && !hinted) { hinted = true; return hint(g.hint); }
      try { $('#ans', aw).blur(); } catch (e) {}
      finish(g.ok ? 1 : 0, { said: said, why: g.why, note: g.note, typed: true });
    }
    function choices() {
      var ch = d.opts ? (typeof d.opts === 'function' ? d.opts() : d.opts).map(function (o) { return { t: o[0], ok: o[1], why: o[2] }; }).sort(function () { return Math.random() - .5; }) : MK.choicesFor(d);
      if (t && t.lock) t.lock();
      aw.innerHTML = '<p class="small mute">Right from here counts half. Try to rule out the wrong ones instead of guessing.</p><div class="list">' + ch.map(function (c, i) { return '<button class="btn opt" data-k="' + i + '">' + esc(c.t) + '</button>'; }).join('') + App.idkBtn('k') + '</div>';
      $$('[data-k]', aw).forEach(function (b) {
        b.onclick = function () {
          if (over) return; var c = ch[+b.dataset.k];
          $$('[data-k]', aw).forEach(function (x) { var y = ch[+x.dataset.k]; if (y && y.ok) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
          finish(c && c.ok ? .5 : 0, c ? { said: c.t, why: typeof c.why === 'function' ? c.why() : c.why, choice: true } : { text: 'Not knowing is fine: read how it works and you’ll get another go.', choice: true });
        };
      });
    }
    function finish(credit, x) {
      if (over) return; over = true; $('h2', v).classList.remove('noterm'); if (t && t.reveal && (credit < 1 || x.choice)) t.reveal();
      var r = saved(credit, x) || {}, full = '<b>' + esc(d.full) + '</b>', head;
      if (credit === 1) head = full + (x.note ? '. ' + x.note : '');
      else if (credit) head = 'Right: ' + full + '. It comes back after the same wait, so next time you can get it on your own.';
      else if (x.text) head = esc(x.text) + ' The answer: ' + full + '.';
      else head = (d.verb || 'You said') + ' <b>' + esc(x.said) + '</b>; it’s ' + full + '. ' + (x.why || '');
      if (r.idea) head += '<br><b>The idea: ' + esc(r.idea.name) + '.</b> ' + r.idea.teach;
      var say = d.kind === 'board' ? App.coachMove : App.coachHTML; // board games: only a right move counts toward the day
      if (!x.choice) aw.innerHTML = x.typed ? '<p class="small mute">Your answer: ' + esc(x.said) + '</p>' : '';
      var fb = $('#fb', v); fb.className = 'flow';
      fb.innerHTML = say(credit === 1 ? 'right' : credit ? 'half' : 'wrong', head) + (d.steps ? MK.stepsHTML(d.stepsTitle || (credit ? 'How it works out' : 'Step by step'), d.steps) : '') +
        (r.more ? '<p class="small">' + r.more + '</p>' : '') + (r.next == null ? '' : '<p class="small mute" id="bk2">' + (credit ? 'Next review: ' + MK.whenText(r.next) + '.' : 'It comes back in a few questions, then again tomorrow.') + '</p>') +
        (d.flip && x.typed && r.flip ? '<button class="linkb small mute" id="flip">' + (credit ? 'I actually had it wrong' : 'My answer was right too') + '</button>' : '') + '<button class="btn primary" id="nq" style="width:100%">Next</button>';
      $('#flip', fb).onclick = function () { var z = r.flip(); $('#bk2', fb).textContent = z.credit ? 'Counted as right. Next review: ' + MK.whenText(z.next) + '.' : 'Counted as a miss. It comes back in a few questions, then again tomorrow.'; this.remove(); };
      $('#nq', fb).onclick = next; $('#nq', fb).scrollIntoView({ block: 'nearest' });
    }
  }

  // ---------- baseline test for subjects without one of their own (words, math): questions get harder when you're right, easier when you miss ----------
  // set.test = { n, mins, intro: [lines], ask(level 1 to 5, used) -> { id, d }, done(level, right, rows) -> { headline, lines, next } and stores the level }
  function baseline(k) {
    var s = SETS[k], T = s.test, stair = App.staircase(250, 100, 40, 100, 500), n = 0, right = 0, rows = [], used = {};
    App.screen(NAME[k] + ' baseline', function (v) {
      App.setSubj(k);
      v.innerHTML = '<div><span class="eyebrow">Baseline · about ' + T.mins + ' minutes</span><h1>Find your ' + NAME[k].toLowerCase() + ' level</h1></div><div class="prose"><ul>' + T.intro.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div><button class="btn primary" id="blgo" style="width:100%">Start</button>';
      $('#blgo', v).onclick = ask;
      function ask() {
        if (n >= T.n) return done();
        var lv = Math.max(1, Math.min(5, Math.round(stair.at / 100))), x = T.ask(lv, used); $('#main').scrollTop = 0;
        question(v, k, x.d, { eyebrow: NAME[k] + ' baseline', end: (n + 1) + '/' + T.n, focus: true, test: true }, function (credit) { n++; right += credit; rows.push({ id: x.id, lv: lv, ok: credit }); stair.answer(credit); }, ask);
      }
      function done() {
        var lv = Math.round(stair.result() / 10) / 10, m = st(k), today = ML.dayNo(), rec = T.done(lv, right, rows); rec.aim = lv;
        rows.forEach(function (r) { if (r.ok && !m.ideas[r.id]) m.ideas[r.id] = { s: 1, due: today + ML.STEPS[1], last: today, first: today, n: 1, bad: 0, old: 1 }; }); // known already: starts further along
        App.baselineSave(k, rec); st(k); App.save(); App.back(); App.baselineReport(k);
      }
    });
  }

  // ---------- what you remember, and where you started ----------
  function began(k) {
    var h = App.baselines(k), a = h[0], z = h[h.length - 1], row = function (t, x) { return '<div class="row" style="align-items:baseline"><span class="small mute" style="width:92px">' + t + '</span><span class="small grow">' + esc(x.headline || '') + '<br><span class="mute">' + esc(x.d || '') + '</span></span></div>'; };
    return '<div class="panel" style="gap:8px"><h3>Then and now</h3>' + (a ? row(h.length > 1 ? 'First test' : 'Your test', a) + (h.length > 1 ? row('Latest test', z) : '<p class="small mute">Take it again in a month or so and both results show here.</p>') : '<p class="small mute">A short test finds your level now, so later you can see how far you’ve come.</p>') + '<button class="btn" id="lnbl">' + (a ? 'Take the test again' : 'Take the baseline test') + '</button></div>';
  }
  function wireBegan(k) { return function (v) { $('#lnbl', v).onclick = function () { App.baseline(k); }; }; }
  function screen(k) {
    var s = SETS[k];
    MK.memScreen({ title: NAME[k], memory: function () { return memory(k); }, ideas: s.IDEAS, go: function () { learn(k); }, extra: function () { return began(k); }, wire: wireBegan(k) });
  }
  function line(k) { var r = memory(k); return (r.seen ? r.seen + ' of ' + r.total + ' ' + (k === 'words' ? 'words' : 'ideas') + ' started' : 'Not started yet') + (r.due ? ' · ' + r.due + ' to review' : ''); }
  // the row inside "Everything in ..." on a subject's first page
  function link(k) { return SETS[k] ? '<button class="item" id="lnmem"><span class="grow"><span class="t">What you remember</span><br><span class="s">' + line(k) + '</span></span><span class="end">›</span></button>' : ''; }
  function wireLink(v, k) { var b = v.querySelector('#lnmem'); if (b) b.onclick = function () { screen(k); }; }
  // the group on the Speed and hours screen, behind Progress
  function startsHTML() { return '<div><h3 class="gh">What you remember</h3><div class="group">' + Object.keys(SETS).map(function (k) { return '<button class="cell" data-ln="' + k + '">' + App.tile(k) + '<span class="grow"><span class="t">' + NAME[k] + '</span><span class="s">' + line(k) + '</span></span><span class="end">›</span></button>'; }).join('') + '</div></div>'; }
  function wireStarts(v) { $$('[data-ln]', v).forEach(function (b) { b.onclick = function () { screen(b.dataset.ln); }; }); }
  return { add: add, SETS: SETS, st: st, due: due, fresh: fresh, memory: memory, learn: learn, baseline: baseline, question: question, screen: screen, began: began, wireBegan: wireBegan, open: open, quick: quick, link: link, wireLink: wireLink, startsHTML: startsHTML, wireStarts: wireStarts, has: function (k) { return !!SETS[k]; } };
})();
