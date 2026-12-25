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
      b.sp = ok; b.win = nums(b.win, 0, 1, 50); if (o.fix) o.fix(b); // win: your last 50 choices
      S[o.key] = checked = b; return b;
    }
    function rate(n) { var w = st().win.slice(-n); return w.length ? w.reduce(function (a, x) { return a + x; }, 0) / w.length : null; }
    function aim() { var r = rate(20); return r === null || (r >= .75 && r <= .88) ? 1 : r > .88 ? 2 : 0; } // 0 clearer questions, 1 mixed, 2 close calls: settles where you get 80 to 85% right
    // only a right answer on a due day moves an idea up; a miss brings it back tomorrow; a second try the same day changes nothing
    function grade(id, credit) {
      var b = st(), t = ML.dayNo(), r = b.sp[id], fresh = !r; b.win.push(credit); if (b.win.length > 50) b.win.shift(); if (!id) return;
      if (fresh) r = b.sp[id] = { s: 0, due: t, last: t, miss: 0 };
      if (!credit) { r.s = 0; r.due = t + 1; r.miss = t; }
      else if (r.miss !== t && (fresh || r.due <= t)) { if (!fresh && credit === 1) r.s = Math.min(4, r.s + 1); r.due = t + ML.STEPS[r.s]; }
      r.last = t;
    }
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
          $('#gpplay', v).onclick = function () { o.play(true); }; $('#gpmore', v).onclick = function () { practice(true); }; if (got >= 8) App.celebrate('win'); return;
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
    function when(r) { var d = r.due - ML.dayNo(); return d <= 0 ? 'Due' : d === 1 ? 'Tomorrow' : 'In ' + d + ' days'; }
    function row(k, v) { return '<div class="cell"><span class="grow">' + k + '</span><span class="end">' + v + '</span></div>'; }
    function screen() { // the game's front page: one thing to do first, how you're doing, and what it teaches
      App.screen(o.name, function (v) {
        var b = st(), r = rate(50), n = due().length, open = o.open && o.open(), first = !b.win.length && !open, prac = 'Practice' + (n ? ': ' + n + ' to review' : ' 10 spots'), lead = open || (!first && !n);
        v.innerHTML = (first ? '<p class="mute">' + o.intro + '</p>' : '<div class="group">' + row('Right choices, last ' + b.win.length, r === null ? 'None yet' : pc(r)) + o.rows(b, row) + '</div>') +
          '<button class="btn primary big" id="' + (lead ? 'gpplay' : 'gpprac') + '">' + (open ? o.openText : lead ? o.playText : prac) + '</button><button class="btn big" id="' + (lead ? 'gpprac' : 'gpplay') + '">' + (lead ? prac : open ? o.openText : o.playText) + '</button>' +
          '<div><h3 class="gh">What it teaches</h3><div class="group">' + ORDER.map(function (k) { var x = b.sp[k]; return x ? '<button class="cell" data-idea="' + k + '"><span class="grow"><span class="t">' + IDEAS[k][0] + '</span></span><span class="end">' + when(x) + '</span></button>' : '<div class="cell"><span class="grow mute">' + IDEAS[k][0] + '</span><span class="end">New</span></div>'; }).join('') + '</div><p class="foot">Reviews come back after 1, 3, 7, 16 and 35 days. Tap one you’ve met for the rule.</p></div>' +
          '<div class="group"><button class="cell" id="gprules"><span class="grow">How it’s played</span></button></div>' + (o.foot ? '<p class="foot">' + o.foot + '</p>' : '');
        $('#gpprac', v).onclick = function () { practice(); }; $('#gpplay', v).onclick = function () { o.play(); };
        $('#gprules', v).onclick = function () { sheet('How it’s played', '<ul class="steps">' + o.rules.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'); };
        $$('[data-idea]', v).forEach(function (e) { e.onclick = function () { var I = IDEAS[e.dataset.idea]; sheet(I[0], '<p>' + I[1] + '</p>' + life(e.dataset.idea)); }; });
      });
    }
    function sub() { var n = due().length; return o.open && o.open() ? o.waiting : n ? n + (n === 1 ? ' idea' : ' ideas') + ' to review' : o.tag; }
    App.game({ k: o.icon, group: o.group, name: o.name, text: sub, go: screen });
    return { st: st, rate: rate, aim: aim, grade: grade, due: due, queue: queue, practice: practice, screen: screen, sub: sub, rule: rule, life: life, ORDER: ORDER };
  }
  function sheet(title, html) { var s = App.modal('<div class="grab"></div><h2>' + title + '</h2>' + html + '<button class="btn primary big" id="gpok">Got it</button>', true); $('#gpok', s).onclick = App.closeModal; return s; }
  // what the coach says after an answer. kind: 'ok', 'half' or 'no'
  function verdict(kind, title, body) { return '<div class="panel"><h3 class="' + (kind === 'no' ? 'bjno' : 'bjok') + '">' + title + '</h3>' + body + '</div>'; }
  return { make: make, isObj: isObj, int: int, nums: nums, pc: pc, cap: cap, sheet: sheet, verdict: verdict };
})();
