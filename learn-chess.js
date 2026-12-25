// ===================== CHESS IDEAS for LEARN =====================
// Which tactic each puzzle teaches, what to say about it, and what exactly was wrong with your move. Positions: the app's own puzzles (CZ.ALL)
// plus chesspos.js. Any move as good as the solution counts as right. No move trainer here: finding where pieces go is not the lesson.
(function () {
  var esc = App.esc, N = CZ.N, PV = ENG.PV, MATE = ENG.MATE / 2;
  function up(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  // id | name | level | needs | teach | puzzles from CZ.ALL
  var T = [
    ['free', 'Take what’s free', 1, '', 'Before every move, look at each of their pieces and ask “who protects this?” If the answer is nobody, take it.', 'free1 m2 m6 m9 m11 m16 m18 m19 m20 m24 m25 m27 m28 m32 m34 m51 m53 m54 m66 m70 m71 m74 m80 m82 m85 m89 m92 m96 m101 m104 m105 m107 m112 m114 m117 m123 m134 m140 m151 m153 m156 m157 m166 m167 m171 m172 m177 m179 m184 m187 m194'],
    ['danger', 'See their threat first', 1, '', 'Before you plan anything, ask what they would do if they had two moves in a row. A piece that’s attacked and not protected is about to be lost.', ''],
    ['mateq', 'Queen checkmate', 1, '', 'A checkmate needs three things: check, no safe square for the king, and nobody able to take or block. A queen covers the most squares, but she needs a helper so the king can’t simply take her.', 'qk scholar fool m4 m7 m33 m49 m50 m58 m64 m69 m72 m79 m87 m91 m93 m94 m102 m110 m118 m122 m129 m133 m147 m152 m159 m164 m165 m173 m176 m196 m197'],
    ['back', 'Back-rank mate', 1, '', 'A king tucked behind its own pawns has no way forward. A rook or queen that lands on its row ends the game, unless something can block or take it.', 'br1 br2 m5 m14 m15 m21 m31 m55 m56 m77 m84 m86 m88 m106 m116 m121 m126 m130 m146 m160 m170 m191 m198 m199 m200'],
    ['up', 'Trade up', 1, 'free', 'A protected piece can still be worth taking if yours costs less. Pawn 1, knight 3, bishop 3, rook 5, queen 9: giving 3 to get 5 is a good deal.', 'm3 m13 m26 m29 m30 m52 m63 m99 m100 m119 m124 m135 m138'],
    ['mater', 'Rook checkmate', 2, 'back', 'A rook covers a whole row or column. Find the line the king is stuck on, make sure your other pieces cover the squares beside it, then check along that line.', 'ladder arab m8 m10 m22 m23 m59 m60 m68 m73 m83 m90 m97 m98 m103 m113 m115 m127 m128 m142 m148 m154 m162 m169 m182 m183 m192 m195'],
    ['matem', 'Mate with a small piece', 2, 'mateq', 'Knights, bishops and pawns finish the game when the king’s own pieces take its squares away. A knight’s check can never be blocked.', 'smother m67 m75 m95 m108 m109 m180 m190'],
    ['promo', 'Make a queen', 2, 'free', 'A pawn that reaches the last row becomes a queen. When a pawn is one or two steps away, check whether taking a piece or giving a check lets it through.', 'promo m57'],
    ['forkn', 'Knight fork', 2, 'free', 'A knight can attack two pieces at once, and nothing they hit back with reaches it by the same path. Look at each square your knight can jump to, checks first.', 'nfork qfork'],
    ['fork', 'Double attack', 2, 'free', 'One move that attacks two things wins one of them, because they only get one move back. A check counts as one of the two.', ''],
    ['check', 'Check first, then mate', 3, 'back mateq', 'A check leaves them few replies, so you can see ahead. Try every check, work out each reply, and look for mate on the next move.', 'br3 legal m35 m36 m37 m38 m39 m40 m41 m42 m43 m44 m45 m46 m47 m48 m76 m78 m111 m120 m136 m137 m141 m143 m144 m145 m149 m155 m158 m161 m168 m178 m189 m193'],
    ['line', 'Skewer and pin', 3, 'fork', 'Queens, rooks and bishops attack through a line. If two of their pieces stand on one line, hit the front one: when it moves, you take the one behind.', 'skewer'],
    ['forkp', 'Pawn fork', 3, 'fork', 'A pawn attacks two squares at once and costs almost nothing, so whatever it hits has to run. Two pieces side by side with one square between them is the target.', 'pfork'],
    ['disc', 'Discovered attack', 3, 'fork', 'Move one piece out of the way and the one behind it attacks. That’s two threats for one move, best when the piece that moves gives check or takes something.', 'petrov'],
    ['guard', 'Take away the guard', 3, 'up', 'If a piece is protected only once, go after the protector. Capture it or chase it off and the piece it was guarding is free.', ''],
    ['sac', 'Give to get', 4, 'check', 'You can give up a piece if you win more a move later. Don’t count what you give. Play out the moves they’re forced to make and count at the end.', 'br4 philidor englund m131'],
    ['quiet', 'The quiet killer', 4, 'check', 'Sometimes no check works, but a calm move takes away the king’s last square and mate can’t be stopped. When checks fail, ask which square the king still has.', 'roller blackburne m132 m150 m163 m174 m175 m181 m185 m186 m188']
  ];
  var BY = {}, OF = {}, DANGER = null;
  T.forEach(function (t) { BY[t[0]] = t[5] ? t[5].split(' ').filter(function (id) { return CZ.BYID[id]; }) : []; });
  var EXTRA = {};
  (typeof CHESS_POS !== 'undefined' ? CHESS_POS : []).forEach(function (x, i) { // [idea, position, moves]; new ones go at the end
    var id = 'k' + i, n = x[1].split(' ')[0].replace(/[^a-z]/gi, '').length; if (!BY[x[0]]) return; // rating is an estimate: more pieces on the board, harder to see
    EXTRA[id] = { id: id, r: Math.min(1500, 700 + 22 * n + (x[0] === 'sac' || x[0] === 'guard' || x[0] === 'disc' ? 150 : 0)), th: T.filter(function (t) { return t[0] === x[0]; })[0][1], fen: x[1], sol: x[2].split(' ') }; BY[x[0]].push(id);
  });
  Object.keys(BY).forEach(function (k) { BY[k].forEach(function (id) { OF[id] = k; }); });
  function puz(id) { return CZ.BYID[id] || EXTRA[id]; }
  function lvOf(r) { return Math.max(1, Math.min(5, 1 + (r - 450) / 250)); }

  // the same pattern on a board that looks new: bit 1 swaps left and right, bit 2 swaps the colours
  function canTurn(fen) { var f = fen.split(' '); return f[2] === '-' && f[3] === '-'; }
  function turnFen(fen, v) {
    var f = fen.split(' '), rows = f[0].split('/');
    if (v & 1) rows = rows.map(function (r) { return r.split('').reverse().join(''); });
    if (v & 2) { rows = rows.reverse().map(function (r) { return r.replace(/[a-z]/gi, function (c) { return c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase(); }); }); f[1] = f[1] === 'w' ? 'b' : 'w'; }
    f[0] = rows.join('/'); return f.join(' ');
  }
  function turnSan(s, v) { return s.replace(/[a-h]/g, function (c) { return v & 1 ? 'hgfedcba'['abcdefgh'.indexOf(c)] : c; }).replace(/[1-8]/g, function (c) { return v & 2 ? 9 - c : c; }); }
  function view(qi) { var a = String(qi).split(':'), p = puz(a[0]), v = +a[1] || 0; return v ? { id: p.id, r: p.r, th: p.th, fen: turnFen(p.fen, v), sol: p.sol.map(function (s) { return turnSan(s, v); }) } : p; }

  // the pieces of yours they can win right now, when it's your move
  function hanging(fen) {
    var g = new Chess(); if (!g.load(CZ.flipTurn(fen, fen.split(' ')[1] === 'w' ? 'b' : 'w'))) return [];
    var out = {}; g.moves({ verbose: true }).forEach(function (m) {
      if (!m.captured) return; g.move(m.san); var back = g.moves({ verbose: true }).some(function (x) { return x.to === m.to; }); g.undo();
      var gain = back ? PV[m.captured] - PV[m.piece] : PV[m.captured]; if (gain >= 150 && (!out[m.to] || gain > out[m.to].gain)) out[m.to] = { sq: m.to, t: m.captured, san: m.san, by: m.piece, gain: gain, free: !back };
    });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function dangerPool() {
    if (!DANGER) DANGER = BY.free.concat(BY.up).filter(function (id) { var p = puz(id), f = CZ.flipTurn(p.fen, p.fen.split(' ')[1] === 'w' ? 'b' : 'w'), g = new Chess(); return g.load(f) && !g.in_check() && !new Chess(p.fen).in_check() && hanging(f).length === 1; });
    return DANGER;
  }
  function pool(id) { return id === 'danger' ? dangerPool() : BY[id]; }

  function pick(id, m) {
    var c = CZ.st(), last = String((m.ideas[id] || {}).lq || '').split(':')[0], ps = pool(id); if (ps.length > 1) ps = ps.filter(function (x) { return x !== last; });
    var best = ps.map(function (x) { return [Math.abs(lvOf(puz(x).r) - m.aim) + (c.solved[x] ? .8 : 0) + Math.random() * .7, x]; }).sort(function (a, b) { return a[0] - b[0]; })[0][1];
    return best + ':' + (c.seen[best] && canTurn(puz(best).fen) ? Math.floor(Math.random() * 4) : 0); // seen before: turn the board so you find it again instead of remembering the square
  }

  // ---------- words for moves ----------
  function said(m, quiet) { // a chess move in words: "Knight takes f7, check (Nxf7+)"; quiet: as a choice, where "check" would give the answer away
    if (/^O-O/.test(m.san)) return 'Castle (' + (quiet ? m.san.replace(/[+#]/, '') : m.san) + ')';
    return up(N[m.piece]) + (m.captured ? ' takes ' : ' to ') + m.to + (m.promotion ? ', becomes a ' + N[m.promotion] : '') + (quiet ? '' : /#/.test(m.san) ? ', checkmate' : /\+/.test(m.san) ? ', check' : '') + ' (' + (quiet ? m.san.replace(/[+#]/, '') : m.san) + ')';
  }
  // why it's mate: who protects the piece giving check, and what stops the king on each square around it
  function mateWhy(fen) {
    var g = new Chess(fen), them = g.turn(), us = them === 'w' ? 'b' : 'w', ks, F = 'abcdefgh'; g.board().forEach(function (r, i) { r.forEach(function (x, j) { if (x && x.type === 'k' && x.color === them) ks = F[j] + (8 - i); }); });
    function hits(sq) { var t = new Chess(fen); t.remove(ks); t.remove(sq); t.put({ type: 'n', color: them }, sq); var u = new Chess(); if (!u.load(CZ.flipTurn(t.fen(), us))) return []; return u.moves({ verbose: true }).filter(function (m) { return m.to === sq; }).map(function (m) { return m.from; }); }
    var chk = hits(ks), cover = {}, own = [], out = [], i, j;
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) {
      var f = F[F.indexOf(ks[0]) + i], r = +ks[1] + j, sq = f + r; if (!f || r < 1 || r > 8 || sq === ks) continue; var x = g.get(sq); if (x && x.color === them) { own.push(sq); continue; }
      var by = hits(sq)[0]; if (by) (cover[by] = cover[by] || []).push(sq);
    }
    var near = chk.filter(function (s) { return Math.abs(F.indexOf(s[0]) - F.indexOf(ks[0])) <= 1 && Math.abs(s[1] - ks[1]) <= 1; })[0], guard = near && hits(near)[0]; if (guard) { out.push('The king can’t take your ' + N[g.get(near).type] + ': your ' + N[g.get(guard).type] + ' on ' + guard + ' protects it.'); Object.keys(cover).forEach(function (k) { cover[k] = cover[k].filter(function (s) { return s !== near; }); }); }
    var cv = Object.keys(cover).filter(function (k) { return cover[k].length; }).map(function (k) { return 'your ' + N[g.get(k).type] + ' covers ' + cover[k].join(', '); }); if (cv.length) out.push(up(cv.join('; ')) + '.');
    if (own.length) out.push('Its own pieces block ' + own.join(', ') + '.'); return out.join(' ');
  }
  function line(p) { // the whole solution, a step for each of your moves
    var g = new Chess(p.fen), out = [];
    p.sol.forEach(function (s, i) { if (i % 2) { g.move(s); return; } var why = CZ.idea(g.fen(), s); g.move(s); out.push('<b>' + esc(s) + '</b>: ' + (g.in_checkmate() ? 'checkmate. ' + mateWhy(g.fen()) : why + '.') + (p.sol[i + 1] ? ' They play ' + esc(p.sol[i + 1]) + '.' : '')); });
    return out;
  }
  function escapes(g) { // after your check: how they get out of it
    var ms = g.moves({ verbose: true }), ch = g.history({ verbose: true }).slice(-1)[0].to, take = ms.filter(function (m) { return m.to === ch; })[0], run = ms.filter(function (m) { return m.piece === 'k' && m.to !== ch; })[0], blk = ms.filter(function (m) { return m.piece !== 'k' && m.to !== ch; })[0];
    return take ? 'their ' + N[take.piece] + ' takes the piece that gives it (<b>' + esc(take.san) + '</b>)' : run ? 'the king steps to ' + run.to : blk ? 'they block with <b>' + esc(blk.san) + '</b>' : '';
  }
  // what exactly was wrong with your move. p: the puzzle, step: which move of it, m: what you played, rs: the engine's score for every move
  function whyWrong(p, step, fen, m, rs) {
    var sol = new Chess(fen).move(p.sol[step]), out = [], mate = /#$/.test(p.sol[p.sol.length - 1]), g = new Chess(fen); g.move(m.san);
    var later = p.sol.slice(step + 1).some(function (s, i) { return i % 2 && s.replace(/[+#x]/g, '') === m.san.replace(/[+#x]/g, ''); });
    if (later) out.push('Right idea, wrong order: that move comes next, after <b>' + esc(sol.san) + '</b> has prepared it.');
    else if (sol.from === m.from && sol.to === m.to) out.push('Right move, wrong new piece: take the ' + N[sol.promotion] + '.');
    else if (sol.from === m.from) out.push('Right piece, wrong square.');
    else if (sol.to === m.to) out.push('Right square, wrong piece.');
    var row = rs.filter(function (r) { return r.move.san === m.san; })[0], s = row ? row.score : 0, top = rs[0].score, t = CZ.threat(g.fen()), theirs = g.moves({ verbose: true }).filter(function (x) { return /#/.test(x.san); })[0];
    if (theirs) out.push('It lets them checkmate you with <b>' + esc(theirs.san) + '</b>.');
    else if (mate) {
      if (g.in_stalemate && g.in_stalemate()) out.push('Now they have no legal move and aren’t in check: that’s a draw, not a win.');
      else if (g.in_check()) out.push('It’s check, but ' + escapes(g) + '.');
      else out.push('It isn’t check, so they get a free move' + (t && t.gain >= 150 ? ' and take your ' + N[t.t] + ' with <b>' + esc(t.san) + '</b>' : '') + '.');
      if (s > 300 && s < MATE) out.push('You’re still winning, but there was mate.');
    } else {
      if (t && t.gain >= 150) out.push('They take your ' + N[t.t] + ' with <b>' + esc(t.san) + '</b>' + (t.sq === m.to ? ': the square you moved to isn’t safe' : '') + '.');
      else if (m.captured && PV[m.captured] < PV[m.piece] && g.moves({ verbose: true }).some(function (x) { return x.to === m.to; })) out.push('It takes a ' + N[m.captured] + ', but they take your ' + N[m.piece] + ' back.');
      else out.push('It doesn’t win anything they can’t answer.');
      var d = top - s; if (top < MATE && d >= 150 && d < 1500) out.push('It ends up about ' + (d < 250 ? 'two pawns' : d < 420 ? 'a knight' : d < 700 ? 'a rook' : 'a queen') + ' worse than the best move.');
    }
    return out.join(' ');
  }
  // is a move that isn't the listed solution just as good? The engine decides
  function asGood(p, step, m, rs) {
    var a = rs.filter(function (r) { return r.move.san === m.san; })[0], b = rs.filter(function (r) { return r.move.san === p.sol[step]; })[0]; if (!a || !b) return false;
    return b.score > MATE || /#$/.test(p.sol[p.sol.length - 1]) ? a.score > MATE : a.score >= b.score - 30;
  }

  // ---------- one puzzle as a question ----------
  function puzzle(id, qi, aim) {
    var p = view(qi), g = new Chess(p.fen), step = 0, miss = null, B = null, busy = false, locked = false, white = g.turn() === 'w', n = Math.ceil(p.sol.length / 2), mate = /#$/.test(p.sol[p.sol.length - 1]);
    var d = { kind: 'board', puzzle: p, verb: 'You played', full: p.sol[0], steps: p.why ? [p.why] : line(p), stepsTitle: 'How it works' };
    d.q = (white ? 'White' : 'Black') + ' to move. ' + (mate && aim < 3 ? 'Find checkmate' + (n > 1 ? ' in ' + n + ' moves' : '') + '.' : 'Find the best move.' + (n > 1 && aim < 3 ? ' Think ' + n + ' moves ahead.' : ''));
    d.mount = function (el, answer) {
      B = CZ.mount(el, g, { flip: !white, coords: true, canMove: function () { return !busy && !locked; }, onMove: function (mv) {
        var fen = g.fen(), m = g.move(mv); if (!m) return; B.ui.marks = {}; B.ui.last = { from: m.from, to: m.to }; d.full = p.sol[step];
        if (m.san === p.sol[step] || g.in_checkmate()) {
          B.ui.marks[m.to] = 'right'; B.render(); step++; if (step >= p.sol.length || g.in_checkmate()) { locked = true; d.full = p.sol.filter(function (s, i) { return i % 2 === 0; }).join(', then '); return answer(1, {}); }
          busy = true; return setTimeout(function () { var r = g.move(p.sol[step]); step++; busy = false; B.ui.marks = {}; if (r) B.ui.last = { from: r.from, to: r.to }; B.render(); }, 550);
        }
        busy = true; B.render();
        App.engine({ game: 'chess', op: 'root', fen: fen, depth: 3, ms: 900 }).then(function (rs) {
          var good = asGood(p, step, m, rs); locked = true; B.ui.marks[m.to] = good ? 'right' : 'wrong'; B.render(); if (!good) miss = fen;
          answer(good ? 1 : 0, good ? { note: 'Your move <b>' + esc(m.san) + '</b> works just as well.' } : { said: m.san, why: whyWrong(p, step, fen, m, rs) });
        });
      } });
      return { lock: function () { locked = true; }, reveal: function () { // back to the moment it went wrong, with the right move marked
        if (miss) g.load(miss); var m = new Chess(g.fen()).move(p.sol[step]); B.ui.last = null; B.ui.marks = {}; B.ui.sel = null; B.ui.targets = []; B.ui.hint = m ? { from: m.from, to: m.to } : null; B.render();
      } };
    };
    d.opts = function () { // stuck: the right move and up to three that look tempting but lose out
      var fen = g.fen(), rs = ENG.rootScoresTimed(new Chess(fen), 2, 500), ms = g.moves({ verbose: true }), sol = ms.filter(function (m) { return m.san === p.sol[step]; })[0], sc = {}; rs.forEach(function (r) { sc[r.move.san] = r.score; }); d.full = p.sol[step];
      var bad = ms.filter(function (m) { return m.san !== sol.san && !/#/.test(m.san) && (mate || sc[sol.san] - sc[m.san] >= 150); }).map(function (m) { return [(m.captured ? 2 : 0) + (/\+/.test(m.san) ? mate ? 4 : 2 : 0) + (m.from === sol.from ? 1 : 0) - (/[nbr]/.test(m.promotion) ? 5 : 0) + Math.random(), m]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3);
      return [[said(sol, true), true]].concat(bad.map(function (x) { return [said(x[1], true), false, function () { return whyWrong(p, step, fen, x[1], rs); }]; }));
    };
    return d;
  }
  // it's your move and one of your pieces is about to be lost: which one?
  function danger(qi) {
    var p = view(qi), me = p.fen.split(' ')[1] === 'w' ? 'b' : 'w', fen = CZ.flipTurn(p.fen, me), h = hanging(fen)[0], g = new Chess(fen), B, locked = false, them = me === 'w' ? 'Black' : 'White';
    function name(sq) { return up(N[g.get(sq).type]) + ' on ' + sq; }
    function why(sq) {
      var g2 = new Chess(CZ.flipTurn(fen, me === 'w' ? 'b' : 'w')), hit = g2.moves({ verbose: true }).filter(function (m) { return m.to === sq; })[0];
      return !hit ? 'Nothing of theirs can reach the ' + N[g.get(sq).type] + ' on ' + sq + '.' : 'Their ' + N[hit.piece] + ' can take the ' + N[g.get(sq).type] + ' on ' + sq + ', but you’d take back and not lose by it.';
    }
    var d = { kind: 'board', puzzle: null, verb: 'You tapped', full: name(h.sq), hideIdea: false, stepsTitle: 'What they threaten', q: 'You’re ' + (me === 'w' ? 'White' : 'Black') + '. ' + them + ' is about to win one of your pieces. Tap the piece that’s in danger.',
      steps: ['Their ' + N[h.by] + ' can play <b>' + esc(h.san) + '</b>.', h.free ? 'Nothing of yours can take back, so the ' + N[h.t] + ' is simply gone.' : 'You can take back, but you’d lose a ' + N[h.t] + ' and only get a ' + N[h.by] + '.', 'So move it, protect it, or make a bigger threat of your own.'] };
    d.mount = function (el, answer) {
      B = CZ.mount(el, g, { flip: me === 'b', coords: true, canMove: function () { return false; }, onMove: function () {} });
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-sq]'); if (!b || locked) return; var sq = b.dataset.sq, pc = g.get(sq); if (!pc || pc.color !== me) return;
        locked = true; B.ui.marks[sq] = sq === h.sq ? 'right' : 'wrong'; B.render(); answer(sq === h.sq ? 1 : 0, { said: name(sq), why: why(sq) });
      });
      return { lock: function () { locked = true; }, reveal: function () { B.ui.hint = { from: h.sq, to: h.sq }; B.render(); } };
    };
    d.opts = function () {
      var mine = []; g.board().forEach(function (r, i) { r.forEach(function (x, j) { if (x && x.color === me && x.type !== 'k') mine.push('abcdefgh'[j] + (8 - i)); }); });
      return [[name(h.sq), true]].concat(mine.filter(function (s) { return s !== h.sq; }).map(function (s) { return [g.get(s).type === 'p' ? 0 : 1, Math.random(), s]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).slice(0, 3).map(function (x) { return [name(x[2]), false, why(x[2])]; }));
    };
    return d;
  }
  function make(id, qi, aim, m) { if (!puz(String(qi).split(':')[0])) qi = pick(id, m); var d = id === 'danger' ? danger(qi) : puzzle(id, qi, aim); d.qi = qi; return d; }

  LN.add('chess', {
    title: 'Chess tactics', perDay: 3, ext: 'chess',
    ideas: T.map(function (t) { return { id: t[0], name: t[1], lv: t[2], needs: t[3] ? t[3].split(' ') : [], teach: t[4] }; }).filter(function (i) { return i.id === 'danger' || BY[i.id].length; }),
    aim: function () { return lvOf(CZ.st().rating); }, pick: pick, make: make,
    // the easiest position for the idea, with the move marked
    example: function (i, it) {
      var ps = pool(i.id).filter(function (x) { return x !== String(it.qi).split(':')[0]; }); if (!ps.length) ps = pool(i.id);
      var p = puz(ps.slice().sort(function (a, b) { return puz(a).r - puz(b).r; })[0]), fen = p.fen, g = new Chess(fen), white = g.turn() === 'w', d;
      if (i.id === 'danger') { d = danger(p.id + ':0'); var me = white ? 'b' : 'w'; return '<p><b>Example.</b> You’re ' + (me === 'w' ? 'White' : 'Black') + '. The marked piece is in danger.</p>' + CZ.boardHTML(new Chess(CZ.flipTurn(fen, me)), { flip: me === 'b', hint: { from: hanging(CZ.flipTurn(fen, me))[0].sq } }) + '<p class="small">' + d.steps.join(' ') + '</p>'; }
      var m = new Chess(fen).move(p.sol[0]);
      return '<p><b>Example.</b> ' + (white ? 'White' : 'Black') + ' plays <b>' + esc(said(m)) + '</b>.</p>' + CZ.boardHTML(g, { flip: !white, hint: { from: m.from, to: m.to } }) + '<p class="small">' + (p.why || line(p).join(' ')) + '</p>';
    },
    record: function (d, credit) { var p = d.puzzle, c = CZ.st(); if (!p) return; if (!c.solved[p.id]) CZ.ratePuzzle(p, credit); if (credit === 1) c.solved[p.id] = 1; },
    // puzzles solved before this existed: those ideas start as known, a few to check each day
    old: function (today) { var c = CZ.st(), k = 0; return T.map(function (t) { var n = BY[t[0]].filter(function (id) { return c.solved[id]; }).length; return n >= 2 ? { id: t[0], s: n >= 5 ? 1 : 0, due: today + Math.floor(k++ / 4), last: null } : null; }).filter(Boolean); }
  });
  LN.SETS.chess.check = { puz: puz, pool: pool, view: view, canTurn: canTurn, T: T, whyWrong: whyWrong, asGood: asGood }; // for tests/
})();
