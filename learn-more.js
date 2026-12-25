// ===================== WORDS AND QUICK MATH for LEARN =====================
// Quick Math: the questions and mistakes math.js already makes, typed instead of picked. Words: the meaning is shown, you come up with the word.
// Both have a baseline test (LN.baseline runs it). The Quick Math rounds (math.js) use the same questions and the same screen, some with a clock.
(function () {
  var esc = App.esc;
  function shuffle(a) { return a.map(function (x) { return [Math.random(), x]; }).sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; }); }

  // ---------- Quick Math ----------
  // id in math.js | name | level | needs | unit | teach
  var M = [
    ['mul', 'Multiply in parts', 1, '', '', 'Split the bigger number into tens and ones, multiply each, then add. 23 × 7 is 140 + 21.'],
    ['add', 'Add and subtract in chunks', 1, '', '', 'Work left to right: hundreds first, then the rest. No carrying to keep track of.'],
    ['pctof', 'A percent of a number', 1, '', '$', 'Start from 10%: move the decimal one place. Then build what you need. 35% is three times 10% plus half of 10%.'],
    ['div', 'Divide in chunks', 1, 'mul', '', 'Take out 10 × the divisor as often as it fits, then deal with what’s left. Check by multiplying back.'],
    ['tip', 'Tips', 1, 'pctof', '$', 'Find 10%, then double it for 20%, or add half of it for 15%.'],
    ['frac', 'Fractions to percents', 2, 'div', '%', 'Find what one part is worth, then multiply. One eighth is 12.5%, so three eighths is 37.5%.'],
    ['change', 'Percent change', 2, 'pctof', '%', 'The change ÷ where it started. Always the starting price, whichever way it moved.'],
    ['stop', 'Risk to your stop', 2, 'change', '%', 'Entry minus stop, divided by the entry. That’s the share of every dollar you lose if the stop is hit.'],
    ['size', 'How many shares', 2, 'div', 'shares', 'What you’re willing to lose ÷ what each share can lose. The stop sets the size, not how much you like the trade.'],
    ['rr', 'Reward against risk', 2, 'div', ':1', 'Reward is target minus entry. Risk is entry minus stop. Divide reward by risk.'],
    ['pe', 'P/E in your head', 2, 'div', 'x', 'Price ÷ earnings per share. It’s how many years of today’s profit you’re paying for.'],
    ['sq', 'Squares', 3, 'mul', '', 'Ends in 5: tens digit × the next number, then write 25. Otherwise square the nearest round number, adjust by 2 × round × gap, and add the gap squared.'],
    ['rule72', 'How long to double', 3, 'div', 'years', 'Years to double is about 72 ÷ the yearly rate. At 8% that’s 9 years.'],
    ['updown', 'Down then up the same', 3, 'change sq', '%', 'Equal moves down and up don’t cancel, because the second one starts from a different number. You always lose x² ÷ 100 percent.'],
    ['twice', 'Two gains in a row', 3, 'change sq', '%', 'The second gain also grows the first one. Two gains of x% make 2x plus x² ÷ 100.'],
    ['recover', 'Getting back to even', 3, 'change frac', '%', 'After a loss you have less money working. The gain you need is the loss ÷ what’s left: down 20% needs 25%.']
  ];
  var MU = {}, MLV = {}, MNAME = {}; M.forEach(function (x) { MU[x[0]] = x[4]; MLV[x[0]] = x[2]; MNAME[x[0]] = x[1]; });
  function mathQ(id, aim, q) { // q: a question math.js already made (the Quick Math rounds)
    var d = ML.fromMM(id, MU[id], q)(Math.max(1, Math.min(5, Math.round(aim)))), whole = /^(mul|add|div|sq)$/.test(id);
    return Object.assign(d, { id: id, q: esc(d.q), exact: whole, minus: id === 'change' || id === 'updown', full: ML.show(d.a, d.u), steps: d.steps.map(esc), stepsTitle: 'How to work it out' });
  }
  LN.add('math', {
    title: 'Quick Math', perDay: 3, ext: 'math',
    ideas: M.map(function (x) { return { id: x[0], name: x[1], lv: x[2], needs: x[3] ? x[3].split(' ') : [], teach: x[5] }; }),
    aim: function () { return Math.max(1, Math.min(5, MM.st().lv || 1)); },
    make: function (id, qi, aim, m, q) { return mathQ(id, aim, q); },
    record: function (d, credit) { var m = MM.st(); m.n++; if (credit === 1) m.ok++; },
    test: {
      n: 12, mins: 3, intro: ['12 questions. They get harder when you’re right and easier when you miss.', 'Do them in your head and type the answer. No clock.', '“I don’t know” is fine: it places you where you’ll learn it.'],
      ask: function (lv, used) {
        var c = M.map(function (x) { return [Math.abs(x[2] - Math.min(3, lv * .75)) + (used[x[0]] ? 3 * used[x[0]] : 0) + Math.random() * .6, x[0]]; }).sort(function (a, b) { return a[0] - b[0]; })[0][1]; used[c] = (used[c] || 0) + 1; return { id: c, d: mathQ(c, lv) };
      },
      done: function (lv, right, rows) {
        MM.st().lv = Math.max(1, Math.min(5, Math.round(lv))); var ok = [], no = [], O = LN.SETS.math.ORDER; rows.slice().sort(function (a, b) { return O.indexOf(a.id) - O.indexOf(b.id); }).forEach(function (r) { var l = r.ok ? ok : no; if (l.indexOf(MNAME[r.id]) < 0) l.push(MNAME[r.id]); });
        return { headline: 'Level ' + lv + ' of 5 · ' + right + ' of ' + rows.length + ' right', lines: ['<b>You already do:</b> ' + (ok.length ? ok.join(', ') : 'nothing solid yet, so it starts with the basics') + '.'].concat(no.length ? ['<b>To learn:</b> ' + no.join(', ') + '.'] : []), next: no.length ? '<b>' + no[0] + '</b>, in short daily rounds.' : 'harder numbers.' };
      }
    }
  });

  // ---------- Words ----------
  var W = {}, WL = WZ.WORDS; WL.forEach(function (w) { W[w[0]] = w; });
  function key(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, ''); }
  function apart(a, b) { // how many letters differ (added, missing, changed)
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
    return p[b.length];
  }
  function sameRoot(a, b) { var n = 0; while (n < a.length && a[n] === b[n]) n++; return n >= 5 && n >= b.length - 4 && a.length <= b.length + 4; }
  function word(id, hint) {
    var w = W[id], k = key(id), gap = WZ.blank(w), sp = gap.indexOf('_____') >= 0, shape = 'It starts with <b>' + esc(id[0].toUpperCase()) + '</b> and has ' + k.length + ' letters' + (/\s/.test(id) ? ' in ' + id.split(/\s+/).length + ' words' : '') + '.';
    return {
      kind: 'word', id: id, q: 'Which word means “' + esc(w[2]) + '”?', show: '', full: id, hideIdea: true, flip: true, ph: 'Type the word', stepsTitle: 'The word',
      hintHTML: '<p class="small mute">' + (sp ? '“' + esc(gap) + '”<br>' : '') + (hint ? shape : '') + '</p>', steps: ['<b>' + esc(id) + '</b>' + App.sayBtn(id) + ': ' + esc(w[2]) + '.', '“' + esc(w[3]) + '”'],
      check: function (t) {
        var s = key(t); if (s === k) return { ok: true };
        var o = WL.filter(function (x) { return x !== w && key(x[0]) === s; })[0]; if (o) return { ok: false, why: '“' + esc(o[0]) + '” means “' + esc(o[2]) + '”.' };
        if (apart(s, k) <= (k.length >= 8 ? 2 : k.length >= 5 ? 1 : 0)) return { ok: true, note: 'You typed “' + esc(t) + '”. Look at the spelling once more.' };
        if (sameRoot(s, k)) return { ok: true, note: 'Same word, different form. This one is “' + esc(id) + '”.' };
        return { hint: 'Could fit, but it’s not the word I’m after. It starts with ' + id[0].toUpperCase() + ' and has ' + k.length + ' letters. One more try.', ok: false, why: s[0] === k[0] ? 'Right first letter, different word.' : 'If yours means the same thing, tap “My answer was right too”.' };
      },
      opts: function () { return [[id, true]].concat(shuffle(WL.filter(function (x) { return x !== w && Math.abs(x[1] - w[1]) <= 1; })).slice(0, 3).map(function (x) { return [x[0], false, '“' + esc(x[0]) + '” means “' + esc(x[2]) + '”.']; })); }
    };
  }
  LN.add('words', {
    title: 'Words', perDay: 6, ext: 'vocab',
    ideas: WL.map(function (w) { return { id: w[0], name: w[0], lv: Math.max(1, Math.min(4, w[1])), needs: [], teach: esc(w[2][0].toUpperCase() + w[2].slice(1)) + '.' }; }),
    aim: function () { return Math.max(1, Math.min(5, WZ.vst().tier || 1)); },
    seldomTeach: function (id, m) { return W[id][1] < m.aim - .5; }, // below your level: you probably know it, so you're asked first
    make: function (id, qi, aim, m) { var r = m.ideas[id]; return word(id, !r || r.s < 2); }, // first letter shown until the word has survived two reviews
    example: function (i) { return '<p>“' + esc(W[i.id][3]) + '”</p>'; },
    // keep Word Duel's own memory in step, so the same word isn't asked twice
    record: function (d, credit) { var v = WZ.vst(), b = v.box[d.id] || 0; v.box[d.id] = credit === 1 ? Math.min(7, b + 1) : credit ? b : Math.max(0, b - 1); v.seen = v.seen || {}; v.seen[d.id] = Date.now(); v.n = (v.n || 0) + 1; },
    old: function (today) { // words from Word Duel: boxes 1 to 7 there become steps 1 to 4 here, first reviews spread out, 12 a day
      var v = WZ.vst(), n = 0; return Object.keys(v.box).filter(function (id) { return W[id] && v.box[id] >= 1; }).sort(function (a, b) { return v.box[a] - v.box[b]; }).map(function (id) { var t = (v.seen || {})[id], last = t ? Math.min(today, ML.dayNo(new Date(t))) : null, s = Math.max(0, Math.min(3, Math.floor(v.box[id] / 2))); return { id: id, s: s, last: last, due: Math.max(today + Math.min(35, Math.floor(n++ / 12)), last == null ? 0 : last + ML.STEPS[s]) }; });
    },
    test: {
      n: 14, mins: 4, intro: ['14 words. You see the meaning, the first letter and a sentence with a gap. You type the word.', 'They get harder when you’re right and easier when you miss.', 'Small spelling slips still count. “I don’t know” is fine.'],
      ask: function (lv, used) { var c = shuffle(WL.filter(function (w) { return !used[w[0]]; })).sort(function (a, b) { return Math.abs(a[1] - lv) - Math.abs(b[1] - lv); })[0][0]; used[c] = 1; return { id: c, d: word(c, true) }; },
      done: function (lv, right, rows) {
        var v = WZ.vst(); lv = Math.min(4, lv); v.tier = Math.max(v.tier || 1, Math.floor(lv)); var no = rows.filter(function (r) { return !r.ok; }).map(function (r) { return r.id; });
        return { headline: 'Level ' + lv + ' of 4 · ' + right + ' of ' + rows.length + ' right', lines: ['<b>You came up with:</b> ' + (rows.filter(function (r) { return r.ok; }).map(function (r) { return esc(r.id); }).join(', ') || 'none this time') + '.'].concat(no.length ? ['<b>To learn:</b> ' + no.map(esc).join(', ') + '.'] : []), next: no.length ? 'the words you missed, a few a day.' : 'the hardest words on the list.' };
      }
    }
  });
})();
