// ===================== XIANGQI IDEAS for LEARN =====================
// Tactics only, on the app's own puzzles (XQ.XP); how the pieces move stays in the lessons. Which puzzle teaches what is worked out from the position.
(function () {
  var E = XQE, NM = XQ.NAME, VAL = E.VAL, MATE = E.MATE / 2, POOL = null;
  function up(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var T = [
    ['free', 'Take what’s free', 1, '', 'Before every move, look at each of their pieces and ask “who protects this?” If the answer is nobody, take it.'],
    ['danger', 'See their threat first', 1, '', 'Before you plan anything, ask what they would do with two moves in a row. A piece that’s attacked and not protected is about to be lost.'],
    ['mateR', 'Chariot checkmate', 1, '', 'The chariot is the strongest piece: it covers a whole row or column. Check along the line the general is on, and make sure the squares beside it are covered too.'],
    ['up', 'Trade up', 1, 'free', 'A protected piece is still worth taking if yours costs less. Soldiers, advisors and elephants are cheap, a horse or cannon is worth about half a chariot.'],
    ['mateC', 'Cannon checkmate', 2, 'mateR', 'A cannon only attacks by jumping over exactly one piece. For checkmate, find the piece it can jump: yours or theirs, and best of all one that can’t get out of the way.'],
    ['mateH', 'Horse checkmate', 2, 'mateR', 'The horse takes the squares a general steps to. Check that its first step is clear: a piece right beside it blocks that direction.'],
    ['mateP', 'Soldier checkmate', 2, 'mateR', 'A soldier across the river moves sideways too, so it can chase the general inside the palace. It’s the cheapest piece that can end the game.'],
    ['fork', 'Double attack', 2, 'free', 'One move that attacks two things wins one of them, because they only get one move back. A check counts as one of the two.'],
    ['two', 'Check first, then mate', 3, 'mateR mateC', 'A check leaves them few replies, so you can see ahead. Try every check, work out each reply, and look for mate on the next move.'],
    ['end', 'Endgame: mate in two', 3, 'two', 'With few pieces left, first take squares away from the general, then check. Remember the generals can’t face each other on an open file: yours guards that whole line.']
  ];
  function state(p) { return { b: p.b.slice(), turn: p.turn, hist: [], ply: 0 }; }
  function hits(s, m) { // the best thing (not the general) the piece attacks from its new point
    var u = after(s, m); u.turn = s.turn; return E.pseudo(u, s.turn).filter(function (x) { return x.f === m.t && x.cap && x.cap[1] !== 'K'; }).sort(function (a, b) { return VAL[b.cap[1]] - VAL[a.cap[1]]; })[0];
  }
  function after(s, m) { var t = E.clone(s); E.make(t, m); return t; }
  function same(a, b) { return a.f === b.f && a.t === b.t; }
  // why it's mate: what stops the general on each point it could step to
  function mateWhy(t) {
    var them = t.turn, us = E.opp(them), k = E.kingSq(t.b, them), cover = {}, own = [], out = [];
    if (!E.inCheck(t, them)) return 'They aren’t in check, but they have no legal move, and in xiangqi that loses.';
    [-1, 1, -9, 9].forEach(function (d) {
      var i = k + d, r = (i / 9) | 0, c = i % 9; if (c < 3 || c > 5 || (them === 'b' ? r < 0 || r > 2 : r < 7 || r > 9)) return; if (t.b[i] && t.b[i][0] === them) { own.push(XQ.sqName(i)); return; }
      var u = E.clone(t); u.b[k] = null; u.b[i] = them + 'K'; var m = E.pseudo(u, us).filter(function (x) { return x.t === i; })[0], by = m ? m.f : E.kingSq(t.b, us); (cover[by] = cover[by] || []).push(XQ.sqName(i));
    });
    var cv = Object.keys(cover).map(function (f) { return 'your ' + NM[t.b[f][1]] + ' covers ' + cover[f].join(', '); }); if (cv.length) out.push(up(cv.join('; ')) + '.'); if (own.length) out.push('Its own pieces block ' + own.join(', ') + '.'); out.push('Nothing can take the piece giving check or get in the way.'); return out.join(' ');
  }
  function kindOf(p) {
    var s = state(p), m = p.sol[0], pc = s.b[m.f][1];
    if (p.kind === 'mate') { var z = after(s, m); return E.inCheck(z, z.turn) ? 'mate' + pc : 'none'; } // out of moves without a check: a fine win, but it teaches another idea
    if (p.kind === 'mate2') return p.end ? 'end' : 'two';
    if (!s.b[m.t]) return hits(s, m) ? 'fork' : 'none';
    return E.legal(after(s, Object.assign({}, m, { cap: s.b[m.t] }))).some(function (x) { return x.t === m.t; }) ? (VAL[s.b[m.t][1]] > VAL[pc] ? 'up' : 'none') : 'free'; // an even trade teaches neither
  }
  function pools() {
    if (POOL) return POOL; POOL = { danger: [] };
    XQ.XP.forEach(function (p, i) {
      var k = kindOf(p); (POOL[k] = POOL[k] || []).push(i);
      if (k === 'free' && !E.inCheck(state(p), p.turn)) { var s = state(p); s.turn = E.opp(p.turn); if (!E.inCheck(s, s.turn) && hanging(s).length === 1) POOL.danger.push(i); }
    });
    return POOL;
  }
  // the pieces of yours they can win right now, when it's your move
  function hanging(s0) {
    var s = E.clone(s0), out = {}; s.turn = E.opp(s0.turn);
    E.legal(s).forEach(function (m) { if (!m.cap) return; var by = s.b[m.f][1], back = E.legal(after(s, m)).some(function (x) { return x.t === m.t; }), gain = back ? VAL[m.cap[1]] - VAL[by] : VAL[m.cap[1]]; if (gain >= 100 && (!out[m.t] || gain > out[m.t].gain)) out[m.t] = { at: m.t, t: m.cap[1], by: by, m: m, gain: gain, free: !back }; });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function lvOf(r) { return Math.max(1, Math.min(5, 1 + (r - 750) / 190)); }
  // the same pattern on a board that looks new: bit 1 swaps left and right, bit 2 swaps the colours
  function spot(i, v) { var r = (i / 9) | 0, c = i % 9; return (v & 2 ? 9 - r : r) * 9 + (v & 1 ? 8 - c : c); }
  function view(qi) {
    var a = String(qi).split(':'), i = +a[0], p = XQ.XP[i], v = +a[1] || 0, b = new Array(90).fill(null), o = { r: 'b', b: 'r' };
    p.b.forEach(function (x, k) { if (x) b[spot(k, v)] = (v & 2 ? o[x[0]] : x[0]) + x[1]; });
    return { i: i, b: b, turn: v & 2 ? o[p.turn] : p.turn, kind: p.kind, rating: p.rating, end: p.end, sol: p.sol.map(function (m) { return Object.assign({}, m, { f: spot(m.f, v), t: spot(m.t, v), cap: b[spot(m.t, v)] || null }); }) };
  }
  function pick(id, m) {
    var x = XQ.st(), done = x.psolved || {}, last = String((m.ideas[id] || {}).lq || '').split(':')[0], ps = pools()[id]; if (ps.length > 1) ps = ps.filter(function (i) { return String(i) !== last; });
    var best = ps.map(function (i) { return [Math.abs(lvOf(XQ.XP[i].rating) - m.aim) + (done[i] ? .8 : 0) + Math.random() * .7, i]; }).sort(function (a, b) { return a[0] - b[0]; })[0][1];
    return best + ':' + (done[best] ? Math.floor(Math.random() * 4) : 0);
  }
  // ---------- words for moves ----------
  function said(s, m, quiet) { // quiet: as a choice, where "check" would give the answer away
    var c = s.b[m.t], t = after(s, m); return up(NM[s.b[m.f][1]]) + ' ' + XQ.sqName(m.f) + (c ? ' takes ' + NM[c[1]] + ' on ' : ' to ') + XQ.sqName(m.t) + (quiet ? '' : !E.legal(t).length ? ', checkmate' : E.inCheck(t, t.turn) ? ', check' : ''); }
  function best1(s, two) { return two ? E.legal(s).filter(function (m) { return XQ.forcesMate2(s, m); })[0] : XQ.mateIn1(s)[0]; }
  function whyWrong(p, stage, s, m, rs) {
    var sol = stage ? best1(s) : p.sol[0], t = after(s, m), out = [], reps = E.legal(t), mate = p.kind !== 'win', h = XQ.threat(t), chk = E.inCheck(t, t.turn), theirs = XQ.mateIn1(t)[0];
    if (sol && sol.f === m.f) out.push('Right piece, wrong point.'); else if (sol && sol.t === m.t) out.push('Right point, wrong piece.');
    if (theirs) out.push('It lets them checkmate you with <b>' + said(t, theirs) + '</b>.');
    else if (mate && chk && reps.length) { var take = reps.filter(function (r) { return r.t === m.t; })[0], run = reps.filter(function (r) { return t.b[r.f][1] === 'K'; })[0], r = take || run || reps[0]; out.push('It’s check, but ' + (take ? 'their ' + NM[t.b[r.f][1]] + ' takes the piece that gives it' : run ? 'the general steps to ' + XQ.sqName(r.t) : 'they answer <b>' + said(t, r) + '</b>') + (p.kind === 'mate2' && !stage ? ', and then you have no checkmate' : '') + '.'); }
    else if (mate) out.push('It isn’t check, and they have time to answer: <b>' + said(t, h ? h.m : reps[0]) + '</b>.');
    else if (h && h.gain >= 100) out.push('They take your ' + NM[h.t] + ' with <b>' + said(t, h.m) + '</b>' + (h.m.t === m.t ? ': the point you moved to isn’t safe' : '') + '.');
    else {
      out.push('It doesn’t win anything they can’t answer.'); var a = rs.filter(function (r) { return same(r.move, m); })[0], d = a ? rs[0].score - a.score : 0;
      if (rs[0].score < MATE && d >= 100) out.push('The best move wins about a ' + (d < 300 ? 'soldier or two' : d < 650 ? 'horse or cannon' : 'chariot') + ' more.');
    }
    return out.join(' ');
  }
  // ---------- one puzzle as a question ----------
  function puzzle(id, qi, aim) {
    var p = view(qi), s = state(p), two = p.kind === 'mate2', stage = 0, B, busy = false, locked = false, miss = null, first = p.sol[0], pos0 = E.clone(s);
    var d = { kind: 'board', puzzle: p, verb: 'You played', full: said(s, first), stepsTitle: 'How it works' };
    var t0 = after(s, first), hit = p.kind === 'win' && !s.b[first.t] ? hits(s, first) : null;
    d.steps = ['<b>' + said(s, first) + '</b>. ' + (p.kind === 'mate' ? mateWhy(t0) : two ? 'They have ' + E.legal(t0).length + ' legal answer' + (E.legal(t0).length === 1 ? '' : 's') + ', and you have a checkmate after every one.' : up(XQ.xIdea(s, first)) + '.' + (hit ? ' It also hits the ' + NM[hit.cap[1]] + ' on ' + XQ.sqName(hit.t) + ', and they can’t save everything.' : ''))];
    if (two) { var t1 = after(pos0, first), r1 = E.legal(t1)[0]; if (r1) { var t2 = after(t1, r1), m2 = XQ.mateIn1(t2)[0]; if (m2) d.steps.push('If they answer ' + said(t1, r1) + ', <b>' + said(t2, m2) + '</b>. ' + mateWhy(after(t2, m2))); } }
    d.q = (p.turn === 'r' ? 'Red' : 'Black') + ' to move. ' + (aim >= 3 ? 'Find the best move.' : p.kind === 'win' ? 'Win material.' : 'Find checkmate' + (two ? ' in two moves' : ' in one move') + '.');
    d.mount = function (el, answer) {
      B = XQ.mount(el, s, { flip: p.turn === 'b', canMove: function () { return !busy && !locked; }, onMove: function (m) {
        var pos = E.clone(s), sol = stage ? best1(s) : first, mates = !E.legal(after(s, m)).length, ok = mates || (two && !stage ? XQ.forcesMate2(s, m) : same(m, sol)); d.full = said(pos, sol);
        function show(good) { E.make(s, m); B.ui.last = m; B.ui.marks = {}; if (good !== null) B.ui.marks[m.t] = good ? 'right' : 'wrong'; B.render(); }
        if (ok && two && !stage && !mates) { // forced: any reply, then you finish it
          show(true); busy = true; return setTimeout(function () { var rs = E.legal(s), r = rs[Math.floor(Math.random() * rs.length)]; E.make(s, r); stage = 1; busy = false; B.ui.last = r; B.ui.marks = {}; B.render(); }, 550);
        }
        if (ok) { locked = true; show(true); return answer(1, stage || same(m, sol) ? {} : { note: 'Your move <b>' + said(pos, m) + '</b> works too.' }); }
        busy = true; show(null);
        App.engine({ game: 'xq', op: 'root', b: pos.b, turn: pos.turn, ply: 0, depth: 3, ms: 800 }).then(function (rs) {
          var a = rs.filter(function (r) { return same(r.move, m); })[0], b = rs.filter(function (r) { return same(r.move, sol); })[0], good = p.kind === 'win' && a && b && a.score >= b.score - 30;
          locked = true; B.ui.marks[m.t] = good ? 'right' : 'wrong'; B.render(); if (!good) miss = pos;
          answer(good ? 1 : 0, good ? { note: 'Your move <b>' + said(pos, m) + '</b> works just as well.' } : { said: said(pos, m), why: whyWrong(p, stage, pos, m, rs) });
        });
      } });
      return { lock: function () { locked = true; }, reveal: function () { if (miss) { s.b = miss.b.slice(); s.turn = miss.turn; } var m = stage ? best1(s) : first; B.ui.last = null; B.ui.marks = {}; B.ui.sel = null; B.ui.targets = []; B.ui.hint = m ? { f: m.f, t: m.t } : null; B.render(); } };
    };
    d.opts = function () { // stuck: the right move and up to three that look tempting
      var sol = stage ? best1(s) : first, pos = E.clone(s), rs = E.rootScoresTimed(E.clone(s), 2, 500), sc = {}, top; rs.forEach(function (r) { sc[r.move.f + '-' + r.move.t] = r.score; }); top = sc[sol.f + '-' + sol.t]; d.full = said(pos, sol);
      var bad = E.legal(s).filter(function (m) { return !same(m, sol) && E.legal(after(s, m)).length && (p.kind === 'win' ? top - sc[m.f + '-' + m.t] >= 100 : p.kind === 'mate' || stage || !XQ.forcesMate2(s, m)); }).map(function (m) { var t = after(s, m); return [(m.cap ? 2 : 0) + (E.inCheck(t, t.turn) ? 2 : 0) + (m.f === sol.f ? 1 : 0) + Math.random(), m]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3);
      return [[said(pos, sol, true), true]].concat(bad.map(function (x) { return [said(pos, x[1], true), false, function () { return whyWrong(p, stage, pos, x[1], rs); }]; }));
    };
    return d;
  }
  function danger(qi) {
    var p = view(qi), me = E.opp(p.turn), s = state(p), B, locked = false; s.turn = me; var h = hanging(s)[0], col = { r: 'Red', b: 'Black' };
    function name(i) { return up(NM[s.b[i][1]]) + ' on ' + XQ.sqName(i); }
    function why(i) { var t = E.clone(s); t.turn = p.turn; var hit = E.legal(t).filter(function (m) { return m.t === i; })[0]; return !hit ? 'Nothing of theirs can reach the ' + NM[s.b[i][1]] + ' on ' + XQ.sqName(i) + '.' : 'Their ' + NM[s.b[hit.f][1]] + ' can take the ' + NM[s.b[i][1]] + ' on ' + XQ.sqName(i) + ', but you’d take back and not lose by it.'; }
    var t0 = E.clone(s); t0.turn = p.turn;
    var d = { kind: 'board', puzzle: null, verb: 'You tapped', full: name(h.at), stepsTitle: 'What they threaten', q: 'You’re ' + col[me] + '. ' + col[p.turn] + ' is about to win one of your pieces. Tap the piece that’s in danger.',
      steps: ['They can play <b>' + said(t0, h.m) + '</b>.', h.free ? 'Nothing of yours can take back, so the ' + NM[h.t] + ' is simply gone.' : 'You can take back, but you’d lose a ' + NM[h.t] + ' and only get a ' + NM[h.by] + '.', 'So move it, protect it, or make a bigger threat of your own.'] };
    d.mount = function (el, answer) {
      B = XQ.mount(el, s, { flip: me === 'b', onTap: function (i) { if (locked || !s.b[i] || s.b[i][0] !== me) return; locked = true; B.ui.marks[i] = i === h.at ? 'right' : 'wrong'; B.render(); answer(i === h.at ? 1 : 0, { said: name(i), why: why(i) }); } });
      return { lock: function () { locked = true; }, reveal: function () { B.ui.hint = { f: h.at, t: h.at }; B.render(); } };
    };
    d.opts = function () { return [[name(h.at), true]].concat(s.b.map(function (x, i) { return x && x[0] === me && x[1] !== 'K' && i !== h.at ? [x[1] === 'P' ? 0 : 1, Math.random(), i] : null; }).filter(Boolean).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).slice(0, 3).map(function (x) { return [name(x[2]), false, why(x[2])]; })); };
    d.demo = function () { return XQ.boardHTML(s, { flip: me === 'b', labels: XQ.st().labels, hint: { f: h.at, t: h.at } }); };
    return d;
  }
  function make(id, qi, aim, m) { if (!XQ.XP[parseInt(qi, 10)]) qi = pick(id, m); var d = id === 'danger' ? danger(qi) : puzzle(id, qi, aim); d.qi = qi; return d; }

  if (!XQ.XP.length) return; // no puzzles, nothing to teach from
  LN.add('xq', {
    title: 'Xiangqi tactics', perDay: 2, ext: 'xq',
    ideas: T.map(function (t) { return { id: t[0], name: t[1], lv: t[2], needs: t[3] ? t[3].split(' ') : [], teach: t[4] }; }),
    aim: function () { return lvOf(XQ.st().prating || 800); }, pick: pick, make: make,
    open: function () { return XQ.LESSONS.slice(0, 6).every(function (l) { return XQ.st().lessons[l.id]; }); }, // the plan waits until you know how the pieces move
    example: function (i, it) {
      var ps = pools()[i.id].filter(function (x) { return String(x) !== String(it.qi).split(':')[0]; }); if (!ps.length) ps = pools()[i.id];
      var k = ps.slice().sort(function (a, b) { return XQ.XP[a].rating - XQ.XP[b].rating; })[0], d;
      if (i.id === 'danger') { d = danger(k + ':0'); return '<p><b>Example.</b> The marked piece is in danger.</p>' + d.demo() + '<p class="small">' + d.steps.join(' ') + '</p>'; }
      d = puzzle(i.id, k + ':0', 1); var p = d.puzzle, m = p.sol[0];
      return '<p><b>Example.</b> ' + (p.turn === 'r' ? 'Red' : 'Black') + ' plays <b>' + d.full + '</b>.</p>' + XQ.boardHTML(state(p), { flip: p.turn === 'b', labels: XQ.st().labels, hint: { f: m.f, t: m.t } }) + '<p class="small">' + d.steps.join(' ') + '</p>';
    },
    record: function (d, credit) { var p = d.puzzle, x = XQ.st(); if (!p) return; x.psolved = x.psolved || {}; if (!x.psolved[p.i]) XQ.ratePuzzle(p, credit); if (credit === 1) x.psolved[p.i] = 1; },
    old: function (today) { var x = XQ.st().psolved || {}, k = 0, n = {}; if (!Object.keys(x).length) return []; var P = pools(); return T.map(function (t) { n = (P[t[0]] || []).filter(function (i) { return x[i]; }).length; return t[0] !== 'danger' && n >= 2 ? { id: t[0], s: n >= 5 ? 1 : 0, due: today + Math.floor(k++ / 4), last: null } : null; }).filter(Boolean); }
  });
  LN.SETS.xq.check = { pools: pools, view: view, same: same }; // for tests/
})();
