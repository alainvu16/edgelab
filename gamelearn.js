// ===================== HOW THE GAMES TEACH (v84) =====================
// One place for what every game on the Games page shares: a list of ideas, when each comes back (1, 3, 7, 16, 35 real days, like Markets),
// a 10-question practice round chosen for you, how hard it should be, and the game's front page. Chess, poker and Markets have their own.
// A game calls GP.make({ key, ideas, spot, ... }) and keeps its progress in App.S[key]:
//   ideas: { id: [name, rule, where else it holds] }.   spot(id, aim): one question { show(), ask(v, done), id }; ask calls done(credit, what the coach says).
var GP = (function () {
  var $ = App.$, $$ = App.$$;
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function int(x, lo, hi) { return typeof x === 'number' && x === Math.floor(x) && x >= lo && x <= hi; }
  function nums(a, lo, hi, n) { return (Array.isArray(a) ? a : []).filter(function (x) { return typeof x === 'number' && x >= lo && x <= hi; }).slice(-n); }
  function pc(x) { return Math.round(x * 100) + '%'; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function make(o) {
    var IDEAS = o.ideas, ORDER = Object.keys(IDEAS), checked = null;
    function st() { // the saved progress, with anything damaged repaired. Checked once per loaded save, then trusted
      var S = App.S; if (checked && checked === S[o.key]) return checked;
      var b = isObj(S[o.key]) ? S[o.key] : {}, sp = isObj(b.sp) ? b.sp : {}, ok = {};
      ORDER.forEach(function (k) { var r = sp[k]; if (isObj(r) && int(r.s, 0, 4) && int(r.due, 0, 1e6) && int(r.last, 0, 1e6)) ok[k] = { s: r.s, due: r.due, last: r.last, miss: int(r.miss, 0, 1e6) ? r.miss : 0 }; });
      b.sp = ok; b.win = nums(b.win, 0, 1, 50); GD.fix(o.key, b); if (!o.aside) delete b.old; if (o.fix) o.fix(b); // win: your last 50 choices
      b.box = (Array.isArray(b.box) ? b.box : []).filter(function (x) { return isObj(x) && IDEAS[x.id] && int(x.s, 0, 4) && int(x.due, 0, 1e6) && int(x.day, 0, 1e6) && isObj(x.g) && o.sane && o.sane(x.g, x.id); }).slice(-8); // your own weak moves, waiting to be played again
      S[o.key] = checked = b; return b;
    }
    function rate(n) { var w = st().win.slice(-n); return w.length ? w.reduce(function (a, x) { return a + x; }, 0) / w.length : null; }
    function aim() { var r = rate(20); return r === null || (r >= .75 && r <= .88) ? 1 : r > .88 ? 2 : 0; } // 0 clearer questions, 1 mixed, 2 close calls: settles where you get 80 to 85% right
    // only a right answer on a due day moves an idea up; a miss brings it back tomorrow; a second try the same day changes nothing
    function grade(id, credit) {
      if (quiet()) return; var b = st(), t = ML.dayNo(), r = b.sp[id], fresh = !r; b.win.push(credit); if (b.win.length > 50) b.win.shift(); if (!id) return;
      if (fresh) r = b.sp[id] = { s: 0, due: t, last: t, miss: 0 };
      if (!credit) { r.s = 0; r.due = t + 1; r.miss = t; }
      else if (r.miss !== t && (fresh || r.due <= t)) { if (!fresh && credit === 1) r.s = Math.min(4, r.s + 1); r.due = t + ML.STEPS[r.s]; }
      r.last = t;
    }
    // ---- your own weak moves come back as positions to play: tomorrow, then after 3 and 7 days, then they're gone
    function keep(id, g) { var t = ML.dayNo(), x = { id: id, s: 0, due: t + 1, day: t, g: g }, b = st(); if (quiet()) return x; b.box.push(x); if (b.box.length > 8) b.box.shift(); return x; }
    function waiting() { var t = ML.dayNo(); return st().box.filter(function (x) { return x.due <= t; }); }
    function met(x, credit) { var t = ML.dayNo(), b = st(), i = b.box.indexOf(x); if (i < 0) return; if (!credit) { x.s = 0; x.due = t + 1; } else if (x.due <= t) { if (credit === 1) x.s++; x.due = t + ML.STEPS[x.s]; if (x.s > 2) b.box.splice(i, 1); } }
    function ago(x) { var d = ML.dayNo() - x.day; return d <= 0 ? 'From the game you just played' : d === 1 ? 'From yesterday' : 'From ' + d + ' days ago'; }
    function replay(list, then, replace) { // same table, same position, your move
      var n = 0, said = null, x = null, first = true; App.screen(o.name, function draw(v) {
        x = x || o.again(JSON.parse(JSON.stringify(list[n].g)), list[n].id); var more = n < list.length - 1;
        v.innerHTML = '<div class="hcap" style="padding:0"><span>' + ago(list[n]) + '. Play it again</span><span>' + (list.length > 1 ? (n + 1) + ' of ' + list.length : '') + '</span></div><div class="gpq' + (said ? ' done' : '') + '">' + x.show() + '</div>' + (said ? said.html + '<button class="btn primary big" id="gpnext">' + (more ? 'Next one' : 'Play on') + '</button>' + (said.c ? '' : '<button class="btn big" id="gpagain">Try it again</button>') : '<div class="gpq"></div>');
        if (said) { $('#gpnext', v).onclick = function () { said = x = null; first = true; if (!more) return then(); n++; draw(v); $('#main').scrollTop = 0; }; if (!said.c) $('#gpagain', v).onclick = function () { said = x = null; first = false; draw(v); $('#main').scrollTop = 0; }; if (x.after) x.after(v); return; }
        x.ask(v, function (credit, html) { if (first) { met(list[n], credit); grade(list[n].id, credit); App.save(); } said = { c: credit, html: html }; draw(v); });
      }, { replace: replace, full: true, info: screen });
    }
    // opening a game puts you at the table. Only a weak move that is due comes first, and that is played too
    function enter() {
      var b = st(); if (b.g) return start(); if (!b.known) return welcome(); var d = waiting().slice(0, 3); if (!(o.open && o.open()) && d.length) return replay(d, function () { o.play(true); }); o.play();
    }
    // ---- learning a game by playing it (the notes are in guide.js). While you learn, nothing is graded and the bots stay easy
    function quiet() { var g = st().g; return !!g && !(o.tips && GD.enough(o.key, g)); }
    function welcome() { // the first time only
      App.screen(o.name, function (v) {
        v.innerHTML = '<p>' + o.intro + '</p><button class="btn primary big" id="gdteach">Teach me while I play</button><button class="btn big" id="gdknow">I know the rules</button><p class="foot">You learn each rule when it comes up' + (o.tips ? '' : ', against easy bots') + '. No reading first, and nothing counts until you’re ready.</p>';
        $('#gdteach', v).onclick = function () { teach(true); }; $('#gdknow', v).onclick = function () { known(); var d = waiting().slice(0, 3); if (d.length && !(o.open && o.open())) return replay(d, function () { o.play(true); }, true); o.play(true); };
      });
    }
    function teach(replace) { var b = st(); b.g = { n: 0, w: 0, seen: {} }; b.known = 0; if (!b.win.length && b.lv) b.lv = 1; if (o.aside && b.game) { b.old = b.game; b.game = null; } App.save(); start(replace); } // a game you left open waits until you're done
    function known() { var b = st(); b.known = 1; if (!b.g) return App.save(); delete b.g; if (o.aside) { b.game = b.old || null; delete b.old; } App.save(); }
    function start(replace) { var g = st().g; if (g && o.warm && g.w < GD.warm(o.key).length) return o.warm(replace); o.play(replace); }
    // for the games with a table of their own: this turn's note as a card with a button. redraw is called when it's read
    function tip(G) { var g = st().g; return g ? GD.note(o.key, g, G) : null; }
    function tipHTML(G) { return GD.html(tip(G), '<button class="btn sm" id="gdok">Got it</button>'); }
    function tipWire(v, G, redraw) { if (!$$('#gdok', v).length) return; $('#gdok', v).onclick = function () { var b = st(), n = tip(G); if (n) b.g.seen[n.id] = 1; if (GD.all(o.key, b.g)) known(); App.save(); redraw(); }; }
    function rulesHTML() { return '<ul class="steps">' + o.rules.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
    function due() { var t = ML.dayNo(), s = st().sp; return ORDER.filter(function (k) { return s[k] && s[k].due <= t; }); }
    function queue() { // due first, then new ideas (fewer when you're missing a lot), then your weakest
      var s = st().sp, r = rate(20), q = due(), news = ORDER.filter(function (k) { return !s[k]; }).slice(0, r === null ? 4 : r >= .75 ? 3 : 1), t = ML.dayNo();
      q = q.concat(news); var rest = ORDER.filter(function (k) { return s[k] && q.indexOf(k) < 0; }).sort(function (a, b) { return (s[b].miss === t) - (s[a].miss === t) || s[a].s - s[b].s || s[a].last - s[b].last; });
      q = q.concat(rest).slice(0, 10); for (var i = 0, n = q.length; q.length < 10; i++) q.push(q[i % n]); return q;
    }
    function life(id) { return '<p class="bjlife"><span>Away from the table</span>' + IDEAS[id][2] + '</p>'; }
    function rule(id) { return '<p><b>' + IDEAS[id][0] + '.</b> ' + IDEAS[id][1] + '</p>'; }
    function practice(replace) {
      var q = queue(), n = 0, got = 0, said = null, x = null, missed = [];
      App.screen(o.name + ' practice', function draw(v) {
        if (!x && n < 10) x = o.spot(q[n], aim());
        if (!x) {
          v.innerHTML = '<div class="hsline"><span class="v">' + String(got) + ' of 10</span><span class="k">' + (missed.length ? 'Back tomorrow: ' + missed.map(function (k) { return IDEAS[k][0].toLowerCase(); }).join('; ') + '.' : 'Nothing missed. The next review is spaced further out.') + '</span></div><button class="btn primary big" id="gpplay">' + o.playText + '</button><button class="btn big" id="gpmore">10 more</button>';
          $('#gpplay', v).onclick = function () { o.play(true); }; $('#gpmore', v).onclick = function () { App.checkpoint(function () { practice(true); }); }; if (got >= 8) App.celebrate('win'); return;
        }
        v.innerHTML = '<div class="hcap" style="padding:0"><span>' + (n + 1) + ' of 10</span><span>' + String(got) + ' right</span></div><div class="gpq' + (said ? ' done' : '') + '">' + x.show() + '</div>' + (said ? said + '<button class="btn primary big" id="gpnext">Next</button>' : '<div class="gpq"></div>');
        if (said) { $('#gpnext', v).onclick = function () { said = null; x = null; n++; draw(v); $('#main').scrollTop = 0; }; if (x.after) x.after(v); return; }
        x.ask(v, function (credit, html) {
          grade(x.id, credit); got += credit; said = html;
          if (!credit) { if (missed.indexOf(x.id) < 0) missed.push(x.id); if (n < 9) q[Math.min(9, n + 2)] = x.id; } // comes back two questions later with other numbers
          App.save(); draw(v);
        });
      }, { replace: replace, full: true });
    }
    // fold: under a board or a table of cards the reason comes first and the rule folds away, so it all fits
    function explain(id, credit, title, body, fold) { return verdict(credit === 1 ? 'ok' : credit ? 'half' : 'no', title, '<p>' + body + '</p>' + (fold ? '<details class="ctmore"><summary>The rule behind it</summary>' + rule(id) + life(id) + '</details>' : rule(id) + life(id))); }
    function when(r) { var d = r.due - ML.dayNo(); return d <= 0 ? 'Due' : d === 1 ? 'Tomorrow' : 'In ' + d + ' days'; }
    function row(k, v) { return '<div class="cell"><span class="grow">' + k + '</span><span class="end">' + v + '</span></div>'; }
    function screen() { // the game's front page: one thing to do first, how you're doing, and what it teaches
      App.screen(o.name, function screenAgain(v) {
        var b = st(), r = rate(50), n = due().length, open = o.open && o.open(), first = !b.win.length && !open, prac = 'Practice single moves' + (n ? ': ' + n + ' to review' : ''), lead = true;
        v.innerHTML = (first ? '<p class="mute">' + o.intro + '</p>' : '<div class="group">' + row('Right choices, last ' + b.win.length, r === null ? 'None yet' : pc(r)) + o.rows(b, row) + '</div>') + (b.g ? '<div class="group">' + row('Learning: rules met', GD.count(o.key, b.g)) + '</div>' : '') +
          '<button class="btn primary big" id="' + (lead ? 'gpplay' : 'gpprac') + '">' + (open ? o.openText : lead ? o.playText : prac) + '</button><button class="btn big" id="' + (lead ? 'gpprac' : 'gpplay') + '">' + (lead ? prac : open ? o.openText : o.playText) + '</button>' +
          '<div><h3 class="gh">What it teaches</h3><div class="group">' + ORDER.map(function (k) { var x = b.sp[k]; return x ? '<button class="cell" data-idea="' + k + '"><span class="grow"><span class="t">' + IDEAS[k][0] + '</span></span><span class="end">' + when(x) + '</span></button>' : '<div class="cell"><span class="grow mute">' + IDEAS[k][0] + '</span><span class="end">New</span></div>'; }).join('') + '</div><p class="foot">Reviews come back after 1, 3, 7, 16 and 35 days. Tap one you’ve met for the rule.</p></div>' +
          (o.extra ? o.extra.html() : '') + '<div class="group"><button class="cell" id="gprules"><span class="grow">How it’s played</span></button><button class="cell" id="gdrow"><span class="grow">' + (b.g ? 'I know this game now' : 'Learn it step by step') + '</span></button></div>' + (o.foot ? '<p class="foot">' + o.foot + '</p>' : '');
        if (o.extra) o.extra.wire(v); $('#gpprac', v).onclick = function () { practice(); }; $('#gpplay', v).onclick = function () { start(); };
        $('#gdrow', v).onclick = function () { if (!b.g) return teach(true); known(); screenAgain(v); };
        $('#gprules', v).onclick = function () { sheet('How it’s played', rulesHTML()); };
        $$('[data-idea]', v).forEach(function (e) { e.onclick = function () { var I = IDEAS[e.dataset.idea]; sheet(I[0], '<p>' + I[1] + '</p>' + life(e.dataset.idea)); }; });
      });
    }
    function sub() { var n = waiting().length; return o.open && o.open() ? o.waiting : n ? n + (n === 1 ? ' move' : ' moves') + ' to play again' : o.tag; }
    function state() { return o.open && o.open() ? 'open' : waiting().length ? 'again' : ''; }
    App.game({ k: o.icon, group: o.group, name: o.name, state: state, go: enter });
    return { st: st, rate: rate, aim: aim, grade: grade, due: due, queue: queue, practice: practice, keep: keep, waiting: waiting, met: met, replay: replay, enter: enter, teach: teach, known: known, learning: function () { return st().g || null; }, quiet: quiet, tipHTML: tipHTML, tipWire: tipWire, screen: screen, sub: sub, rule: rule, life: life, verdict: explain, ORDER: ORDER };
  }
  function sheet(title, html) { var s = App.modal('<div class="grab"></div><h2>' + title + '</h2>' + html + '<button class="btn primary big" id="gpok">Got it</button>', true); $('#gpok', s).onclick = App.closeModal; return s; }
  // four numbers that all look right: real slips first, then close ones, with the answer as often lowest or highest as in the middle
  function near(a, wrong, tol, unit) {
    var dec = Math.round(a) !== a, gap = Math.max(tol + (dec ? .1 : 1), dec ? .2 : 1, Math.abs(a) * .11), top = unit === '%' ? 100 : 1e9, k = Math.floor(Math.random() * 4), o = [a], side = [0, 0], want = [k, 3 - k];
    function tidy(x) { return dec ? Math.round(x * 10) / 10 : Math.round(x); }
    function add(x) { var h = x > a ? 1 : 0; if (o.length > 3 || x < 0 || x > top || side[h] >= want[h] || !o.every(function (y) { return Math.abs(x - y) > (y === a ? tol : tol / 2) + 1e-6; })) return; o.push(x); side[h]++; }
    wrong.forEach(function (w) { var x = tidy(w[0]); if (x > a / 2.3 && x < a * 2.3 + 2) add(x); }); // a slip that is miles off would give itself away
    for (var turn = 0; turn < 2 && o.length < 4; turn++) { for (var i = 1; i < 14 && o.length < 4; i++) { add(tidy(a - gap * (i + Math.random() * .6))); add(tidy(a + gap * (i + Math.random() * .6))); } want = [3, 3]; } // no room below: go above
    return o;
  }
  // two ways to ask that any game can use. verdict(id, credit, title, body) turns an answer into what the coach says
  function asks(verdict) {
    // type a number. wrong: [[answer, what you did]] for the usual slips
    function num(id, q, a, unit, tol, steps, wrong, top) {
      return { id: id, show: function () { return (top || '') + '<h2 class="ctq">' + q + '</h2>'; }, ask: function (v, done) {
        var d = $$('.gpq', v)[1]; d.innerHTML = '<div class="ctnum"><input id="ctn" data-ans type="text" inputmode="decimal" autocomplete="off" placeholder="Your number"><button class="btn primary big" id="cto">Check</button></div><button class="btn ghost sm" id="ctstuck">I’m stuck: show choices (half credit)</button>'; var half = false;
        function check(x) { var n = parseFloat(String(x).replace(/[^\d.]/g, '')); if (!isFinite(n)) return App.toast('Type a number'); if ($('#ctn', v)) $('#ctn', v).blur(); /* close the keyboard before the box goes away */ if (unit === '%' && n > 0 && n < 1 && a > 1) n *= 100; var ok = Math.abs(n - a) <= tol, slip = wrong.filter(function (w) { return Math.abs(w[0] - n) <= Math.max(.01, tol / 2); })[0], c = ok ? (half ? .5 : 1) : 0; done(c, verdict(id, c, ok ? (half ? 'Right, for half credit' : 'Right') + ': ' + a + unit : 'It’s ' + a + unit + ', not ' + n + unit, (ok ? '' : slip ? slip[1] + ' ' : '') + steps)); }
        $('#cto', v).onclick = function () { check($('#ctn', v).value); }; $('#ctn', v).onkeydown = function (e) { if (e.key === 'Enter') check(this.value); };
        $('#ctstuck', v).onclick = function () { half = true; var o = near(a, wrong, tol, unit); d.innerHTML = '<div class="bjbtns">' + o.sort(function (x, y) { return x - y; }).map(function (x) { return '<button class="btn" data-n="' + x + '">' + x + unit + '</button>'; }).join('') + '</div>'; $$('[data-n]', d).forEach(function (b) { b.onclick = function () { check(b.dataset.n); }; }); };
      } };
    }
    function pick(id, q, body, opts, judge) { return { id: id, show: function () { return '<h2 class="ctq">' + q + '</h2>' + body; }, ask: function (v, done) { var d = $$('.gpq', v)[1]; d.innerHTML = '<div class="ctopts">' + opts.map(function (o, i) { return '<button class="btn" data-n="' + i + '">' + cap(o) + '</button>'; }).join('') + '</div>'; $$('[data-n]', d).forEach(function (b) { b.onclick = function () { var r = judge(+b.dataset.n); done(r[0], verdict(id, r[0], r[1], r[2])); }; }); } }; }
    return { num: num, pick: pick };
  }
  // what the coach says after an answer. kind: 'ok', 'half' or 'no'
  function verdict(kind, title, body) { return '<div class="panel"><h3 class="' + (kind === 'no' ? 'bjno' : 'bjok') + '">' + title + '</h3>' + body + '</div>'; }
  return { make: make, isObj: isObj, int: int, nums: nums, pc: pc, cap: cap, sheet: sheet, verdict: verdict, asks: asks, near: near };
})();
