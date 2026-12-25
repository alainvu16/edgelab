// ===================== SUDOKU ON THE SCREEN (v91) =====================
// The solving is in sudoku.js, the grids in sudokubank.js. The hint button never just fills a cell: it names what to look for, then shows the proof.
// Progress: S.su { sp, win, lv, games, wins, best, game: { q the puzzle, g now, n your notes, hist, t seconds, bad mistakes, help { technique: 1 or 2 } } }
var SD = (function () {
  var $ = App.$, $$ = App.$$, int = GP.int, NEED = [null, 'only', 'only', 'only', 'line', 'pair', 'trip', 'xw', 'yw'], EXTRA = [0, 16, 9, 0, 0, 0, 0, 0, 0];
  function s(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function pickOf(a) { return a[Math.floor(Math.random() * a.length)]; }
  function where(c) { return 'row ' + (Math.floor(c / 9) + 1) + ', column ' + (c % 9 + 1); }
  function clock(t) { return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  var IDEAS = {
    one: ['One number left', 'Pick a cell and strike out everything in its row, column and box. If one number survives, write it in.', 'You don’t need to find the answer directly. Rule out what it can’t be until one thing is left.'], only: ['One place left', 'Pick a number and a box. Strike out the cells that already see that number. If one cell survives, it goes there.', 'Turn the question around. Not “what goes here?” but “where can this go?”'],
    line: ['Boxed in', 'When a number’s last cells in a box all sit in one row, it’s used up there. Remove it from the rest of that row. The same works for columns, and from a row into a box.', 'You can use a fact before you know the whole answer.'], pair: ['Two cells, two numbers', 'Two cells in the same row, column or box that hold the same two notes will take both numbers. Remove them everywhere else there.', 'Two people and two jobs: you may not know who does which, but nobody else gets them.'],
    hid: ['Two numbers, two cells', 'If two numbers fit only in the same two cells of a row, column or box, those cells are taken. Remove every other note from them.', 'Look for what has only one home, even when the home looks crowded.'], trip: ['Three cells, three numbers', 'Three cells that hold only three numbers between them use all three. No cell needs to show every one.', 'A small group with exactly enough between them can be treated as settled.'],
    xw: ['The rectangle', 'When a number fits only in the same two columns of two rows, it takes both columns there. Remove it from the rest of those columns.', 'Two loose facts can lock together into one firm one.'], yw: ['Either way', 'A cell has two options, and each one forces a different cell to the same number. Anything that sees both cells can’t be that number.', 'If both futures lead to the same result, you can act on the result today.']
  };

  // ---------- the grid ----------
  // o: sel cell, q (given numbers), N notes, on cells to mark, unit cells to shade, cut { 'cell,n': 1 }, good, bad cells, tap
  function gridHTML(g, o) {
    o = o || {}; var sel = o.sel, same = sel >= 0 && g[sel]; return '<div class="sdg">' + g.map(function (v, c) {
      var k = (c % 9 === 2 || c % 9 === 5 ? ' r' : '') + (Math.floor(c / 9) === 2 || Math.floor(c / 9) === 5 ? ' b' : '') + (o.q && o.q[c] ? ' giv' : '') + (o.bad === c ? ' bad' : o.good && o.good.indexOf(c) >= 0 ? ' good' : o.on && o.on.indexOf(c) >= 0 ? ' on' : c === sel ? ' sel' : o.unit && o.unit.indexOf(c) >= 0 || (sel >= 0 && SU.sees(sel, c)) ? ' see' : same && v === same ? ' same' : '');
      return '<button class="' + k.trim() + '" ' + (o.tap ? 'data-x="' + c + '"' : 'disabled') + ' aria-label="' + where(c) + (v ? ', ' + v : '') + '">' + (v || (o.N && o.N[c] ? '<i>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<u' + (o.cut && o.cut[c + ',' + n] ? ' class="x"' : '') + '>' + (o.N[c] >> n & 1 ? n : '') + '</u>'; }).join('') + '</i>' : '')) + '</button>';
    }).join('') + '</div>';
  }
  function pad(can, left) { return '<div class="sdp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button class="btn" data-k="' + n + '"' + (can(n) ? '' : ' disabled') + '><b>' + n + '</b>' + (left ? '<small>' + left(n) + '</small>' : '') + '</button>'; }).join('') + '</div>'; }

  // ---------- practice: a real grid, stopped where this technique is the next step ----------
  function setting(id) {
    for (var t = 0; t < 200; t++) { var g = SU.dress(pickOf(SUB[id === 'one' ? 'only' : id])), N = SU.notes(g), x, n = 0, stop = 2 + Math.floor(Math.random() * 14); while ((x = SU.next(g, N))) { if (x.id === id && (n++ >= stop || (id !== 'one' && id !== 'only'))) return { g: g, N: N, x: x }; SU.apply(g, N, x); if (g.filter(function (v) { return !v; }).length < 14) break; } } return null;
  }
  function allCuts(g, N, id) { var M = N.slice(), out = {}, x, k = 0; while ((x = SU.next(g, M, id)) && k++ < 40) { x.cut.forEach(function (y) { out[y] = 1; }); SU.apply(g, M, x); } return out; }
  function spot(id, aim) {
    var S0 = setting(id), g = S0.g, N = S0.N, x = S0.x, end = SU.solve(g, 1)[0], put = !!x.put, sel = -1, n = 0, half = false, res = null, all = put ? null : allCuts(g, N, id), near = x.put && x.put[0], mark = put && aim < 2;
    var q = id === 'one' ? (mark ? 'Which number goes in the marked cell?' : 'One cell can take only one number. Find it.') : id === 'only' ? (aim === 2 ? 'Place a ' + x.put[1] + ' somewhere you can prove.' : 'Where does the ' + x.put[1] + ' go in ' + SU.unitName(x.unit) + '?') : aim === 2 ? 'Find a note you can remove, and prove it.' : IDEAS[id][0] + ': find a note it removes.';
    if (id === 'one' && mark) sel = near; if (id === 'only') n = x.put[1];
    function shade() { return id === 'only' && aim < 2 ? SU.UNITS[x.unit] : !put && aim === 0 && x.unit !== undefined ? SU.UNITS[x.unit] : null; }
    function done(v, fin) {
      var ok, why = x.why, c, t; if (put) { var other = !mark && end[sel] === n && (function () { var m = SU.notes(g)[sel]; return SU.bits(m).length === 1 || SU.UNITS.some(function (u) { return u.indexOf(sel) >= 0 && u.filter(function (c) { return N[c] >> n & 1; }).length === 1; }); })(); ok = (sel === near && n === x.put[1]) || other; c = ok ? 1 : 0; if (other && sel !== near) why = 'It’s the only choice there.'; else if (!ok) { var clash = SU.PEERS[sel].filter(function (p) { return g[p] === n; })[0]; why = (clash !== undefined ? 'There’s already a ' + n + ' in ' + where(clash) + ', and that cell sees it. ' : id === 'only' ? '' : g[sel] ? '' : 'Other numbers still fit in ' + where(sel) + '. ') + (id === 'one' && !mark ? 'Look at ' + where(near) + '. ' : '') + x.why; } t = ok ? 'Right' : id === 'only' ? 'It goes in ' + where(near) : 'It’s ' + x.put[1] + (mark ? ', not ' + n : ' in ' + where(near)); }
      else { var hit = all[sel + ',' + n], can = end[sel] !== n; ok = !!hit; c = hit ? 1 : can ? .5 : 0; if (hit && !x.cut.some(function (y) { return y[0] === sel && y[1] === n; })) why = 'Another ' + IDEAS[id][0].toLowerCase() + ' proves it. There was also this one: ' + x.why; t = hit ? 'Right: ' + n + ' can go from ' + where(sel) : can ? 'True, but this doesn’t prove it yet' : n + ' is the answer in ' + where(sel) + ', so it has to stay'; }
      if (half) { c = Math.min(c, .5); if (ok) t = 'Right, for half credit'; } res = { ok: ok }; fin(c, L.verdict(id, c, t, why, true));
    }
    return { id: id, show: function () { var cut = {}; if (res && !put) x.cut.forEach(function (y) { cut[y] = 1; }); return '<h2 class="ctq">' + q + '</h2>' + (res ? gridHTML(g, put ? { q: g, good: [near], bad: res.ok ? -1 : sel, unit: x.unit !== undefined ? SU.UNITS[x.unit] : x.on } : { q: g, N: N, on: x.on, cut: cut }) : ''); }, ask: function (v, fin) {
      var d = $$('.gpq', v)[1]; (function draw() {
        var ready = sel >= 0 && n && !g[sel]; d.innerHTML = gridHTML(g, { q: g, tap: true, sel: id === 'one' && mark ? -1 : sel, N: put ? null : N, unit: shade(), on: half && !put ? x.on : id === 'one' && mark ? [near] : null }) + (id === 'only' ? '' : pad(function (k) { return put || (sel >= 0 && N[sel] >> k & 1); })) + '<div class="ctend"><button class="btn" id="sdstuck"' + (half ? ' disabled' : '') + '>I’m stuck</button><button class="btn primary" id="cggo"' + (ready ? '' : ' disabled') + '>' + (ready ? (put ? (id === 'only' ? 'Place the ' + n + ' here' : 'It’s a ' + n) : 'Remove the ' + n) : sel < 0 ? 'Tap a cell' : g[sel] ? 'That cell is filled' : 'Pick a number') + '</button></div>' + (half ? '<p class="mute">' + (put ? (id === 'one' ? 'Strike out what its row, column and box already have. For half credit: it’s one of ' + tease() + '.' : 'Half credit: strike out the cells whose row, column or box already has a ' + n + '.') : 'Half credit: the marked cells are the proof. What do they use up?') + '</p>' : '');
        $$('[data-k]', d).forEach(function (b) { if (+b.dataset.k === n) b.classList.add('primary'); b.onclick = function () { n = +b.dataset.k; draw(); }; }); $$('[data-x]', d).forEach(function (b) { b.onclick = function () { if (id === 'one' && mark) return; sel = +b.dataset.x; if (!put && !(N[sel] >> n & 1)) n = 0; draw(); }; }); $('#cggo', d).onclick = function () { if (ready) done(v, fin); }; $('#sdstuck', d).onclick = function () { half = true; draw(); };
      })();
    } };
    var teased; function tease() { if (!teased) { var o = SU.mix([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (k) { return k !== x.put[1]; })).slice(0, 3).concat(x.put[1]).sort(); teased = o.slice(0, 3).join(', ') + ' or ' + o[3]; } return teased; }
  }

  // ---------- a whole puzzle ----------
  function make(lv) { var k = NEED[lv], q = SU.dress(pickOf(SUB[k === 'pair' && Math.random() < .5 ? 'hid' : k])), end = SU.solve(q, 1)[0]; SU.mix(end.map(function (x, i) { return i; })).filter(function (i) { return !q[i]; }).slice(0, EXTRA[lv]).forEach(function (i) { q[i] = end[i]; }); return { q: q, g: q.slice(), n: new Array(81).fill(0), hist: [], t: 0, bad: 0, help: {}, lv: lv }; }
  function gameOK(G) { function nine(a, hi) { return Array.isArray(a) && a.length === 81 && a.every(function (x) { return int(x, 0, hi); }); } if (!GP.isObj(G) || !nine(G.q, 9) || !nine(G.g, 9) || !nine(G.n, 1022) || !Array.isArray(G.hist) || !int(G.t, 0, 1e7) || !int(G.bad, 0, 1e4) || !GP.isObj(G.help) || !int(G.lv, 1, 8)) return false; var e = SU.solve(G.q, 2); return e.length === 1 && G.g.every(function (x, i) { return x ? x === e[0][i] : !G.q[i]; }) && G.g.indexOf(0) >= 0 && G.hist.every(function (h) { return Array.isArray(h) && int(h[0], 0, 80) && int(h[1], 0, 9) && nine(h[2], 1022); }); }
  function play(replace) {
    var b = L.st(), G = b.game, sel = -1, pen = false, hint = null, say = '', tick = 0, over = null; if (!G) { G = b.game = make(Math.floor(b.lv)); App.save(); } var end = SU.solve(G.q, 1)[0], need = SU.rate(G.q).used, last = Date.now();
    App.screen('Sudoku', function (v) { paint(v); clearInterval(tick); tick = setInterval(function () { if (!document.contains(v)) return clearInterval(tick); if (over || document.hidden) { last = Date.now(); return; } G.t += Math.min(5, Math.round((Date.now() - last) / 1000)); last = Date.now(); var e = $('#sdt', v); if (e) e.textContent = clock(G.t); }, 1000); }, { replace: replace, full: true });
    function noted() { return G.g.every(function (x, c) { return x || G.n[c]; }); }
    function push(c) { G.hist.push([c, G.g[c], G.n.slice()]); if (G.hist.length > 60) G.hist.shift(); }
    function put(v, c, n) {
      if (end[c] !== n) { G.bad++; var clash = SU.PEERS[c].filter(function (p) { return G.g[p] === n; })[0], box = SU.UNITS[18 + Math.floor(c / 27) * 3 + Math.floor(c % 9 / 3)], M = SU.notes(G.g), k = box.filter(function (x) { return x !== c && M[x] >> n & 1; }).length; say = '<b class="bjno">Not ' + n + '.</b> ' + (clash !== undefined ? 'There’s one in ' + where(clash) + ' already.' : k ? 'A ' + n + ' also fits in ' + s(k, 'other cell') + ' of this box, so nothing proves it here.' : 'It breaks something further on.'); if (clash === undefined) L.grade('one', 0); else L.grade(null, 0); App.save(); return paint(v); }
      push(c); SU.place(G.g, G.n, c, n); hint = null; say = ''; if (G.g.indexOf(0) < 0) finish(); App.save(); paint(v);
    }
    function finish() {
      var used = Object.keys(need), h = Object.keys(G.help).length, was = Math.floor(b.lv), up = !h && G.bad < 2 ? .6 : h < 2 && G.bad < 3 ? .3 : h > 3 || G.bad > 4 ? -.4 : 0; used.forEach(function (k) { if (!G.help[k]) L.grade(k, 1); }); b.games++; if (h < 3 && G.bad < 4) b.wins++; b.lv = Math.max(1, Math.min(8, b.lv + up)); if (!b.best[G.lv] || G.t < b.best[G.lv]) b.best[G.lv] = G.t; b.game = null; over = { used: used, h: h, d: Math.floor(b.lv) - was }; App.celebrate('win');
    }
    function ask(v) { // first what to look for, then the proof
      var wrongNote = noted() && G.g.findIndex(function (x, c) { return !x && !(G.n[c] >> end[c] & 1); }); if (wrongNote !== false && wrongNote >= 0) { say = '<b class="bjno">One note is missing.</b> ' + GP.cap(where(wrongNote)) + ' lost a number it still needs. Undo, or fill the notes again.'; return paint(v); }
      var N = noted() ? G.n.slice() : SU.notes(G.g); if (!hint) { var x = SU.next(G.g, N); if (!x) { N = SU.notes(G.g); x = SU.next(G.g, N); } hint = { x: x, k: 1 }; G.help[x.id] = Math.max(1, G.help[x.id] || 0); L.grade(x.id, .5); } else if (hint.k === 1) { hint.k = 2; if (G.help[hint.x.id] < 2) { G.help[hint.x.id] = 2; } } else { x = hint.x; if (x.put) return put(v, x.put[0], x.put[1]); push(x.cut[0][0]); if (!noted()) G.n = SU.notes(G.g); SU.apply(G.g, G.n, x); hint = null; } say = ''; App.save(); paint(v);
    }
    function paint(v) {
      if (over) return done(v); var h = hint && hint.x, cut = {}; if (h && h.cut && hint.k > 1) h.cut.forEach(function (y) { cut[y] = 1; }); var N = h && h.cut && hint.k > 1 && !noted() ? SU.notes(G.g) : G.n;
      v.innerHTML = '<div class="hcap" style="padding:0"><span>Level ' + G.lv + '</span><span id="sdt">' + clock(G.t) + '</span></div>' + gridHTML(G.g, { q: G.q, sel: hint && hint.k > 1 ? -1 : sel, N: N, tap: true, cut: cut, on: h && hint.k > 1 ? (h.put ? [h.put[0]] : h.on) : null, unit: h && h.unit !== undefined ? SU.UNITS[h.unit] : null }) + pad(function (n) { return left(n) > 0; }, left) +
        '<div class="sda"><button class="btn' + (pen ? ' primary' : '') + '" id="sdn">Notes</button><button class="btn" id="sdf">Fill notes</button><button class="btn" id="sdu"' + (G.hist.length ? '' : ' disabled') + '>Undo</button><button class="btn" id="sdh">' + (!hint ? 'Hint' : hint.k === 1 ? 'Show me' : 'Do it') + '</button></div>' +
        (h ? '<div class="panel"><p><b>' + IDEAS[h.id][0] + '.</b> ' + (hint.k > 1 ? h.why : h.put ? (h.id === 'one' ? 'Some cell has one number left. ' : 'Look in ' + SU.unitName(h.unit) + ' for a home for the ' + h.put[1] + '. ') + 'Can you find it?' : (h.unit !== undefined ? 'Look in ' + SU.unitName(h.unit) + '. ' : 'Follow the ' + h.nums[0] + 's. ') + 'Which notes does it remove?' + (noted() ? '' : ' Fill the notes first.')) + '</p></div>' : say ? '<div class="panel"><p>' + say + '</p></div>' : '');
      $$('[data-x]', v).forEach(function (e) { e.onclick = function () { sel = sel === +e.dataset.x ? -1 : +e.dataset.x; say = ''; paint(v); }; });
      $$('[data-k]', v).forEach(function (e) { e.onclick = function () { var n = +e.dataset.k; if (sel < 0) { say = 'Tap a cell first.'; return paint(v); } if (G.g[sel]) return; if (pen) { push(sel); G.n[sel] ^= 1 << n; App.save(); return paint(v); } put(v, sel, n); }; });
      $('#sdn', v).onclick = function () { pen = !pen; paint(v); }; $('#sdf', v).onclick = function () { push(0); G.n = SU.notes(G.g); hint = null; say = ''; App.save(); paint(v); }; $('#sdh', v).onclick = function () { ask(v); };
      $('#sdu', v).onclick = function () { var x = G.hist.pop(); if (!x) return; if (!G.q[x[0]]) G.g[x[0]] = x[1]; G.n = x[2]; hint = null; say = ''; App.save(); paint(v); };
    }
    function left(n) { return 9 - G.g.filter(function (x) { return x === n; }).length; }
    function done(v) {
      clearInterval(tick); var l = Math.floor(b.lv), hard = SU.ORDER.filter(function (k) { return need[k]; }).pop(), helped = Object.keys(G.help);
      v.innerHTML = '<div class="hsline"><span class="v">Solved</span><span class="k">Level ' + G.lv + ' in ' + clock(G.t) + (b.best[G.lv] === G.t ? ', your best' : '') + '.' + (over.d > 0 ? ' You move up to level ' + l + '.' : over.d < 0 ? ' The next one is easier.' : '') + '</span></div><div class="group"><div class="cell"><span class="grow">Hardest step</span><span class="end">' + IDEAS[hard][0] + '</span></div><div class="cell"><span class="grow">Mistakes</span><span class="end">' + G.bad + '</span></div><div class="cell"><span class="grow">Techniques you needed help with</span><span class="end">' + helped.length + '</span></div></div>' + (helped.length ? '<div><h3 class="gh">What to practice</h3><div class="group">' + helped.map(function (k) { return '<p class="cell"><span><b>' + IDEAS[k][0] + '.</b> ' + IDEAS[k][1] + '</span></p>'; }).join('') + '</div></div>' : '') + '<button class="btn primary big" id="cgnext">New puzzle</button><button class="btn big" id="cgprac">Practice 10 spots</button>';
      $('#cgnext', v).onclick = function () { App.checkpoint(function () { play(true); }); }; $('#cgprac', v).onclick = function () { L.practice(true); };
    }
  }

  var L = GP.make({ key: 'su', name: 'Sudoku', icon: 'sudoku', group: 'Quick', ideas: IDEAS, play: play, playText: 'Play sudoku', openText: 'Finish your puzzle', waiting: 'A puzzle is waiting for you', tag: 'Pure logic, no guessing', open: function () { return !!L.st().game; },
    intro: 'Every puzzle can be solved by proof alone. When you’re stuck, the hint names the next technique to look for before it shows you anything.',
    rules: ['Fill the grid so every row, column and box has the numbers 1 to 9 once each.', 'Tap a cell, then a number. Turn Notes on to pencil in what’s possible.', 'Hint names a technique and where to look. Tap again to see the proof.', 'Harder puzzles need more techniques. Solve them without help and the next one is harder.'], foot: 'Every puzzle has one solution, and none needs a guess.',
    fix: function (b) { b.lv = typeof b.lv === 'number' && b.lv >= 1 && b.lv <= 8 ? b.lv : 1; b.games = int(b.games, 0, 1e6) ? b.games : 0; b.wins = int(b.wins, 0, b.games) ? b.wins : 0; var o = GP.isObj(b.best) ? b.best : {}; b.best = {}; for (var i = 1; i < 9; i++) if (int(o[i], 1, 1e7)) b.best[i] = o[i]; var ok = false; try { ok = b.game && gameOK(b.game); } catch (e) {} if (!ok) b.game = null; },
    rows: function (b, row) { return row('Puzzles solved', b.games) + row('Your level', Math.floor(b.lv) + ' of 8'); }, spot: spot });
  return { L: L, play: play, spot: spot, setting: setting, make: make, gameOK: gameOK, IDEAS: IDEAS };
})();
