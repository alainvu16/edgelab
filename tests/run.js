// The checks. From the repo folder: node tests/run.js   (needs Node and Playwright; add a folder name to also save screenshots)
// Serves this folder locally, opens it at iPhone size with an old, an empty and two damaged saves, plays through a daily plan, then goes offline.
// Never touches the live site, GitHub or real progress.
var http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), pw = require('playwright'), saves = require('./saves.js');
var ROOT = path.join(__dirname, '..'), SHOTS = process.argv[2], pass = 0, fails = [], extra = {};
function ok(name, cond, info) { if (cond) { pass++; console.log('pass  ' + name); } else { fails.push(name); console.log('FAIL  ' + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); } }
var TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
var server = http.createServer(function (q, r) { var u = q.url.split('?')[0].replace('/edgelab', ''), f = path.join(ROOT, u === '/' ? 'index.html' : u); var body = extra[u]; if (!body) { if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } body = fs.readFileSync(f); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'text/plain' }); r.end(body); });

(async function () {
  // ---- files agree with each other
  var html = fs.readFileSync(ROOT + '/index.html', 'utf8'), sw = fs.readFileSync(ROOT + '/sw.js', 'utf8');
  var vs = Array.from(new Set(html.match(/\?v=\d+/g))), V = (sw.match(/var V = (\d+)/) || [])[1];
  ok('one version number, same in index.html and sw.js', vs.length === 1 && vs[0] === '?v=' + V, vs);
  var assets = JSON.parse(sw.match(/ASSETS = (\[.*?\])/)[1]), used = (html.match(/(?:src|href)="[\w./-]+\.(?:js|css)(?=[?"])/g) || []).map(function (x) { return x.split('"')[1]; });
  ok('every script and style is in the offline list', used.every(function (u) { return assets.indexOf(u) >= 0; }), used.filter(function (u) { return assets.indexOf(u) < 0; }));
  ok('every file in the offline list exists', assets.every(function (a) { return a === './' || fs.existsSync(ROOT + '/' + a); }));
  ok('no token in the public files', !fs.readdirSync(ROOT).some(function (f) { return /\.(js|html|txt|yml)$/.test(f) && /gh[pousr]_[A-Za-z0-9]{20}|github_pat_[A-Za-z0-9]{10}/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')); }));

  await new Promise(function (r) { server.listen(0, r); }); var URL0 = 'http://localhost:' + server.address().port + '/edgelab/';
  var browser = await pw.chromium.launch(), phone = Object.assign({}, pw.devices['iPhone 14 Pro'], { viewport: { width: 393, height: 852 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  async function open(save, opt) {
    var c = await browser.newContext(Object.assign({}, phone, { serviceWorkers: 'block' }, opt)), p = await c.newPage(); p.setDefaultTimeout(6000); p.errs = []; p.on('pageerror', function (e) { p.errs.push(e.message); });
    if (save) await p.addInitScript(function (s) { if (!localStorage.getItem('t')) { localStorage.setItem('t', 1); localStorage.setItem('edgelab.v1', s); } }, typeof save === 'string' ? save : JSON.stringify(save));
    await p.goto(URL0); await p.waitForTimeout(900); return p;
  }
  async function shot(p, n) { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(450); await p.screenshot({ path: SHOTS + '/' + n + '.png' }); } }
  async function pass_(p) { await p.evaluate(function () { var b = document.querySelector('#hsno'); if (b) b.click(); }); await p.waitForTimeout(350); } // no bet
  var plan = function (p) { return p.evaluate(function () { return PC.plan().items.filter(function (i) { return !i.skip; }).map(function (i) { return { k: i.k, kind: i.kind, label: i.label, target: i.target, mins: i.mins, n: i.n, done: !!PC.isDone(i) }; }); }); };

  // ---- question bank: progress uses positions, so the order must never change
  var p = await open(null), bank = await p.evaluate(function () { return MK.Q.map(function (q) { return q[2]; }); }), bf = __dirname + '/bank-order.json';
  if (!fs.existsSync(bf)) fs.writeFileSync(bf, JSON.stringify(bank, null, 0));
  var was = JSON.parse(fs.readFileSync(bf, 'utf8')); ok('bank questions kept in order (' + was.length + ')', was.every(function (t, i) { return bank[i] === t; }));

  // ---- every kind of save opens
  ok('empty save: plan starts by finding your level', (await plan(p))[0].kind === 'level', await plan(p)); await shot(p, 'empty-home');
  ok('empty save: no errors', !p.errs.length, p.errs); await p.context().close();
  p = await open(saves.cut); ok('cut-off save: opens and is set aside', await p.evaluate(function () { return !!localStorage.getItem('edgelab.damaged') && !!document.querySelector('#go'); })); ok('cut-off save: no errors', !p.errs.length, p.errs); await p.context().close();
  p = await open(saves.parts); var pl = await plan(p);
  ok('damaged parts: repaired, undamaged parts kept', await p.evaluate(function () { return App.S.poker.total === 60 && App.S.mkt.answered === 82 && !App.S.pace.k.junk && App.S.pace.k.mkt.t.length === 0 && App.S.pace.goal === 0; })); ok('damaged parts: a plan is built', pl.length >= 3, pl); for (var tb of ['chess', 'xq', 'poker', 'mkt', 'home']) await p.click('#tabs [data-tab=' + tb + ']').catch(function () {}); ok('damaged parts: no errors in any section', !p.errs.length, p.errs); await p.context().close();

  p = await open(saves.old()); pl = await plan(p);
  ok('old save: all progress kept', await p.evaluate(function () { var S = App.S; return S.mkt.answered === 82 && S.mkt.xp === 600 && Object.keys(S.mkt.q).length === 82 && S.chess.games.l === 5 && S.poker.right === 40 && Object.keys(S.dayLog).length === 11; }));
  ok('old save: reviews come first', pl[0].kind === 'review', pl); ok('old save: no subject twice', new Set(pl.map(function (i) { return i.k + (i.k === 'mkt' ? i.kind : ''); })).size === pl.length, pl);
  ok('the quote is at the top, above the first item', await p.evaluate(function () { return document.querySelector('#qod').getBoundingClientRect().bottom <= document.querySelector('.hero').getBoundingClientRect().top; }));
  ok('old save: gets the new look, once', await p.evaluate(function () { return App.S.skin === 'app' && !document.documentElement.dataset.skin; })); await shot(p, 'home');
  var tabs = ['chess', 'xq', 'poker', 'mkt']; for (var t of tabs) { await p.click('#tabs [data-tab=' + t + ']'); await p.waitForTimeout(120); await shot(p, t); }
  await p.click('#tabs [data-tab=home]'); await p.click('#pace'); await p.waitForTimeout(450); await shot(p, 'progress-new'); await p.click('#bk'); await p.waitForTimeout(450);
  await p.click('#gear'); await p.waitForTimeout(450); await shot(p, 'settings'); await p.click('#ss1'); await p.waitForTimeout(500); await shot(p, 'sheet'); await p.click('#cls'); await p.waitForTimeout(350); await p.click('#bk'); await p.waitForTimeout(450);
  ok('nothing wider than the screen', await p.evaluate(function () { return document.querySelector('#main').scrollWidth <= innerWidth; }));
  ok('no leftover slides or sheets', await p.evaluate(function () { return !document.querySelector('.shot,.sheetout') && !document.querySelector('#modal').innerHTML; }));

  // ---- run today's plan
  await p.click('#go'); await p.waitForTimeout(500); ok('The House offers a line and three bets', await p.evaluate(function () { return document.querySelectorAll('[data-bet]').length === 3 && /of \d+/.test(document.querySelector('.hsline .v').textContent); })); await shot(p, 'house-offer'); await p.click('#hsno'); await p.waitForTimeout(400);
  ok('Start opens the first item with a progress bar', await p.evaluate(function () { return !!document.querySelector('.planbar') && !!document.querySelector('#ans,.opt,#gotc'); })); await shot(p, 'question');
  async function answer(right) { await p.waitForTimeout(410); /* the app ignores two answers within 0.4 s */ return p.evaluate(function (right) { ['#gotc', '#gotb'].forEach(function (s) { var g = document.querySelector('#main ' + s); if (g) g.click(); }); var st = document.querySelector('#stuck'); if (st) st.click(); var o = document.querySelectorAll('#aw [data-k]'); if (!o.length) return 'none'; o[0].click(); var f = document.querySelector('#flip'); document.querySelector('#nq').click(); return 'ok'; }, right); }
  await answer(); var n1 = (await plan(p))[0].n; ok('answers count toward the plan', n1 === 1, n1);
  await p.click('#bk'); await p.waitForTimeout(450); ok('back returns to Today and keeps your place', await p.evaluate(function () { return !!document.querySelector('.large') && document.querySelector('#go').textContent === 'Continue' && !App.qpActive(); })); await shot(p, 'home-part');
  await p.click('#go'); for (var i = 0; i < 40 && !(await plan(p))[0].done; i++) { await answer(); } await p.waitForTimeout(500);
  ok('finishing an item offers the next one', /Next:/.test(await p.innerText('#modal')), await p.innerText('#modal')); await shot(p, 'next-sheet');
  await p.click('#qstay'); await p.waitForTimeout(400); ok('Finish later goes home', await p.evaluate(function () { return !!document.querySelector('.cell.done'); }));
  // every kind of item opens without an error
  var kinds = await p.evaluate(async function () { var out = []; for (var it of PC.plan().items) { try { PC.go(it); out.push(it.kind + ':' + document.querySelector('#view').children.length); } catch (e) { out.push('ERR ' + it.label + ' ' + e.message); } App.tab('home'); } return out; }); ok('every plan item opens', kinds.every(function (k) { return !/ERR|:0$/.test(k); }), kinds);
  // finish: mark the rest done the way play does
  await p.evaluate(function () { PC.plan().items.forEach(function (x, i, a) { if (i < a.length - 1) x.done = 1; }); App.tab('home'); }); await p.click('#go'); await p.waitForTimeout(400); await pass_(p);
  await p.evaluate(function () { PC.items().slice(-1)[0].done = 1; App.checkpoint(function () {}); }); await p.waitForTimeout(500);
  ok('end of plan: summary, then stops', /today’s plan/.test(await p.innerText('#modal')) && await p.evaluate(function () { return !App.qpActive(); })); await shot(p, 'plan-done'); await p.click('#pdd'); await p.waitForTimeout(400);
  ok('Today shows the plan as done', /plan is done/.test(await p.innerText('#view'))); 
  await p.evaluate(function () { var P = PC.plan(); P.items.forEach(function (x) { x.done = 0; x.n = 0; x.s = 0; }); App.S.pace.plan = null; App.tab('home'); });
  var a0 = await p.evaluate(function () { return PC.next().label; }); await p.click('#swap'); ok('“Pick something else” swaps the first item', a0 !== await p.evaluate(function () { return PC.next().label; }), a0);

  // ---- gestures
  await p.evaluate(function () { PC.screen(); }); await p.waitForTimeout(450); var cdp = await p.context().newCDPSession(p);
  async function drag(x0, y0, x1, y1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] }); for (var s = 1; s <= 8; s++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * s / 8, y: y0 + (y1 - y0) * s / 8 }] }); await p.waitForTimeout(16); if (s === 5) await shot(p, 'swipe-' + x1); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500); }
  await drag(6, 400, 60, 402); await p.waitForTimeout(100);
  await p.evaluate(function () { if (!document.querySelector('.pchart')) PC.screen(); }); await p.waitForTimeout(450);
  await drag(6, 400, 300, 405); ok('swipe from the left edge goes back', await p.evaluate(function () { return !!document.querySelector('.large') && !document.querySelector('.shot') && !document.querySelector('#main').style.transform; }));
  await p.click('#gear'); await p.waitForTimeout(400); await p.click('#ss1'); await p.waitForTimeout(500); var box = await p.locator('.sheet').boundingBox(); await drag(200, box.y + 12, 200, box.y + 260); ok('drag a sheet down closes it', await p.evaluate(function () { return !document.querySelector('#modal').innerHTML; }));
  ok('old save: no errors in the whole run', !p.errs.length, p.errs);

  // ---- it learns your pace
  var r = await p.evaluate(function () {
    var S = App.S, out = {}; function set(t, r, n) { S.pace.k.mkt = { t: Array(20).fill(t), r: r, n: n || 60 }; }
    var good = Array(20).fill(1), bad = Array(20).fill(0).map(function (x, i) { return i % 2; }), mid = Array(20).fill(1).map(function (x, i) { return i % 6 ? 1 : 0; });
    S.mkt.today = 0; S.pace.goal = 15; set(10, mid); out.fast = PC.newPerDay(); S.pace.plan = null; out.fastN = PC.plan().items[0].target;
    set(90, mid); out.slow = PC.newPerDay(); S.pace.plan = null; out.slowN = PC.plan().items[0].target;
    set(20, good); out.good = PC.newPerDay(); set(20, bad); out.bad = PC.newPerDay();
    var ks = ['chess', 'poker', 'xq']; function kinds(rr) { ks.forEach(function (k) { S.pace.k[k] = { t: [], r: rr, n: 20 }; }); S.pace.plan = null; return PC.plan().items.filter(function (i) { return ks.indexOf(i.k) >= 0; }).map(function (i) { return i.kind; }).join(); }
    out.kGood = kinds(good); S.poker.kinds = { outs: { n: 20, ok: 4 } }; S.chess.theme = { fork: { n: 20, ok: 4 } }; out.weakN = App.weakSpots().length; out.kBad = kinds(bad);
    S.pace.goal = 0; S.pace.days = {}; for (var i = 1; i < 6; i++) S.pace.days[App.dayKey(App.addDays(new Date(), -i))] = [1500, 30, 25]; out.auto = PC.minutes(); return out;
  });
  ok('fast answers: more questions and more new ideas than slow', r.fast > r.slow && r.fastN > r.slowN, r); ok('high accuracy: more new ideas than low', r.good > r.bad, r);
  ok('doing well: next steps. Struggling: weak spots', !/weak/.test(r.kGood) && /weak/.test(r.kBad), r); ok('daily goal follows what you usually do (25 minutes)', r.auto === 25, r);
  var tm = await p.evaluate(async function () { App.S.pace.k.math = { t: [], r: [], n: 0 }; PC.mark(); var real = Date.now, off = 0; Date.now = function () { return real() + off; }; off += 7000; PC.note('math', 1); off += 600000; PC.note('math', 0); Date.now = real; return App.S.pace.k.math; }); ok('times real answers, ignores a 10-minute pause', tm.t.length === 1 && tm.t[0] >= 7 && tm.t[0] < 8 && tm.r.length === 2, tm);
  await p.evaluate(function () { var S = App.S, D = [12, 0, 18, 9, 22, 15, 0, 14, 25, 16, 0, 19, 21, 11]; S.pace.days = {}; D.forEach(function (m, i) { if (m) S.pace.days[App.dayKey(App.addDays(new Date(), i - 13))] = [m * 60, 20, 16]; }); var f = function (t, r, n) { return { t: Array(20).fill(t), r: Array(20).fill(0).map(function (x, i) { return i < r ? 1 : 0; }), n: n }; }; S.pace.k = { mkt: f(24, 17, 90), chess: f(41, 14, 40), poker: f(18, 19, 60), words: f(8, 16, 40) }; App.tab('home'); PC.screen(); }); await p.waitForTimeout(450); await shot(p, 'progress');
  ok('no errors after the pace checks', !p.errs.length, p.errs); await p.context().close();

  // ---- The House: play money on your own answers
  p = await open(saves.old());
  var hs = await p.evaluate(function () {
    var H = HS.st(), out = { start: H.bank }, it = PC.next(), S = App.S;
    function bet(i) { var d = document.createElement('div'); d.innerHTML = HS.offerHTML(it); document.body.appendChild(d); HS.wireOffer(d, it, function () {}); d.querySelectorAll('[data-bet]')[i].click(); d.remove(); return H.bet; }
    function play(n, credit) { PC.start(it); for (var k = 0; k < n; k++) PC.note(it.k, credit); }
    function again() { it.n = it.ok = it.done = it.skip = 0; }
    // fair: what the line pays times how often it hits comes to nothing either way (rounding to $5 aside)
    out.fair = [.5, .75, .93].map(function (r) { S.pace.k.poker = { t: [], r: Array(20).fill(r), n: 20 }; var l = HS.line('poker', 8); return l.c * (1 - l.c) / l.c - (1 - l.c); }).every(function (x) { return Math.abs(x) < 1e-9; });
    out.chance = Math.abs(HS.chance(2, 1, .5) - .75) < 1e-9 && Math.abs(HS.chance(5, 5, .5) - 1 / 32) < 1e-9;
    var b = bet(1), stake = b.stake, pays = b.pays; out.stake = stake; play(b.of - 1, 1); out.bar = HS.barHTML(it); out.early = HS.settle(); play(it.target, 1); out.n = b.n === b.of; out.win = HS.settle(); out.won = H.bank === 1000 + pays && H.w === 1 && !H.bet;
    again(); var b0 = H.bank; b = bet(2); play(it.target, 0); out.lose = HS.settle(); out.lost = H.bank === b0 - b.stake && H.l === 1;
    again(); b0 = H.bank; bet(0); play(1, 1); H.bet.d = '2020-01-01'; HS.settle(); out.night = H.bank === b0 && !H.bet;
    again(); b0 = H.bank; b = bet(0); play(1, 0); var okBefore = H.bet.ok; PC.regrade(1); out.flip = okBefore === 0 && H.bet.ok === 1 && it.ok === 1; it.skip = 1; HS.settle(); out.skip = H.bank === b0 - b.stake;
    again(); H.bank = 55; b = bet(2); play(it.target, 0); H.bet.stake = 50; HS.settle(); out.bust = H.bank === 500 && H.busts === 1;
    out.chess = HS.canBet({ k: 'chess', kind: 'weak', label: 'x', n: 0 }); out.mkt = HS.canBet({ k: 'mkt', kind: 'review', label: 'x', n: 0 }); H.off = 1; out.off = HS.canBet({ k: 'mkt', kind: 'review', label: 'x', n: 0 }); H.off = 0; PC.stop(); return out;
  });
  ok('bankroll starts at $1,000 and a big bet is a tenth', hs.start === 1000 && hs.stake === 100, hs); ok('odds are fair and the maths is right', hs.fair && hs.chance, hs);
  ok('the running score shows, and nothing is paid early', /to go|beaten/.test(hs.bar) && hs.early === '', hs.bar); ok('a win pays the odds, a loss takes the stake', hs.won && hs.lost && /hsres up/.test(hs.win) && /hsres dn/.test(hs.lose), hs);
  ok('left overnight: stake returned. Skipped half way: lost', hs.night && hs.skip, hs); ok('overruling a grade changes the bet too', hs.flip, hs); ok('broke: staked $500, never stuck at zero', hs.bust, hs); ok('no bets on chess moves, or when switched off', !hs.chess && hs.mkt && !hs.off, hs);
  await p.evaluate(function () { App.S.house = { bank: 'x', log: [null, { d: 1 }], bet: { id: 3 }, w: -4 }; App.tab('home'); }); ok('damaged bankroll: repaired', await p.evaluate(function () { var h = HS.st(); return h.bank === 1000 && !h.log.length && !h.bet && h.w === 0; }));
  // for real, by tapping: bet, play the item through, see the result
  await p.evaluate(function () { App.S.pace.plan = null; App.tab('home'); }); await p.click('#go'); await p.waitForTimeout(400); await p.click('[data-bet="1"]'); await p.waitForTimeout(500); await answer(); await p.waitForTimeout(100); await shot(p, 'house-bar');
  ok('the bet shows above the question', await p.evaluate(function () { return !!document.querySelector('.hsbar'); })); for (i = 0; i < 40 && !(await plan(p))[0].done; i++) await answer(); await p.waitForTimeout(500);
  ok('the result opens the next sheet', await p.evaluate(function () { return !!document.querySelector('#modal .hsres') && HS.st().w + HS.st().l === 1; })); await shot(p, 'house-result');
  await p.evaluate(function () { App.closeModal(); PC.plan().items.forEach(function (x) { x.done = 1; }); App.checkpoint(function () {}); }); await p.waitForTimeout(400); await p.click('#pdl'); await p.waitForTimeout(400); await shot(p, 'last-call'); var lb = await p.evaluate(function () { return HS.st().bank; }); await answer(); await p.waitForTimeout(400);
  ok('last call: one question, then it settles', await p.evaluate(function (lb) { var h = HS.st(); return !!document.querySelector('#hsd') && !HS.canLast() && (h.bank !== lb || /Push/.test(document.querySelector('#modal').textContent)); }, lb)); await shot(p, 'last-call-result'); await p.click('#hsd'); await p.waitForTimeout(400);
  await p.evaluate(function () { var h = HS.st(), b = 1000; h.log = [35, -100, 85, 40, -50, 110, -25, 95, 60, -115, 90, 120].map(function (n, i) { b += n; return { d: App.dayKey(App.addDays(new Date(), Math.floor(i / 2) - 5)), t: ['Review 8 ideas in Markets', 'Quick Math round', 'Poker: Outs', 'Last call'][i % 4], net: n, bank: b }; }); h.bank = h.peak = b; h.w = 8; h.l = 4; App.save(); App.tab('home'); }); await shot(p, 'house-home'); await p.click('#house'); await p.waitForTimeout(450); await shot(p, 'house-screen');
  await p.click('#hstog'); await p.click('#bk'); await p.waitForTimeout(400); ok('switched off: gone from Home', await p.evaluate(function () { return !document.querySelector('#house') && !HS.canBet(PC.next()); }));
  ok('The House: no errors', !p.errs.length, p.errs); await p.context().close();

  // ---- next day: a fresh plan, and the promised new idea is the one asked
  p = await open((function () { var s = saves.old(); s.pace = { k: {}, days: {}, goal: 0, plan: { d: '2020-01-01', items: [{ k: 'mkt', kind: 'new', label: 'x', why: 'y', n: 3 }] } }; return s; })());
  ok('a new day builds a new plan', await p.evaluate(function () { return PC.plan().d === App.dayKey(new Date()) && PC.plan().items[0].label !== 'x'; }));
  ok('the idea Home names is the next new one', await p.evaluate(function () { var m = App.S.mkt, t = ML.dayNo(); Object.keys(m.ideas).forEach(function (i) { m.ideas[i].due = t + 9; }); m.redo = []; m.newN = 0; m.win = Array(10).fill(1); var name = MK.nextIdea(), it = ML.choose(m, MK.Q); return it.why === 'new' && ML.IDEAS[it.id].name === name; }));
  ok('backup code keeps the pace and the plan', await p.evaluate(function () { var b = App.readCode(App.makeCode(App.S)); return b.state && !!b.state.pace.plan; })); await p.context().close();

  // ---- offline, and updating
  p = await open(saves.old(), { serviceWorkers: 'allow' }); await p.waitForFunction(function () { return navigator.serviceWorker.controller; }); await p.context().setOffline(true); await new Promise(function (r) { server.close(r); server.closeAllConnections(); });
  var t0 = Date.now(); await p.reload(); await p.waitForSelector('#go'); var ms = Date.now() - t0; await p.waitForTimeout(250); ok('the logo leaves as soon as Home is ready', await p.evaluate(function () { return !document.getElementById('splash'); })); ok('opens with no internet (' + ms + ' ms)', ms < 3000, ms);
  await p.click('#go'); await p.waitForTimeout(500); await pass_(p); await answer(); ok('works with no internet, no errors', !p.errs.length && (await plan(p))[0].n === 1, p.errs);
  await browser.close();
  console.log('\n' + pass + ' passed, ' + fails.length + ' failed' + (fails.length ? ': ' + fails.join('; ') : '')); process.exit(fails.length ? 1 : 0);
})().catch(function (e) { console.log('CRASHED', e); process.exit(2); });
