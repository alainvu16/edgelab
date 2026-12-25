// The checks. From the repo folder: node tests/run.js   (needs Node and Playwright; add a folder name to also save screenshots)
// Quicker: run its parts at the same time: node tests/run.js app, then the same with games, catan, learn, cards and table
// Serves this folder locally, opens it at iPhone size with an old, an empty and two damaged saves, plays through a daily plan, then goes offline.
// Never touches the live site, GitHub or real progress.
var http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), pw = require('playwright'), saves = require('./saves.js');
var ROOT = path.join(__dirname, '..'), PART = (process.argv[2] || '').match(/^(app|games|catan|learn|cards|table)$/) ? process.argv.splice(2, 1)[0] : '', SHOTS = process.argv[2], pass = 0, fails = [], extra = {};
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
  async function answer(right) { await p.waitForTimeout(410); /* the app ignores two answers within 0.4 s */ return p.evaluate(function (right) { ['#gotc', '#gotb'].forEach(function (s) { var g = document.querySelector('#main ' + s); if (g) g.click(); }); var st = document.querySelector('#stuck'); if (st) st.click(); var o = document.querySelectorAll('#aw [data-k]'); if (!o.length) return 'none'; o[0].click(); var f = document.querySelector('#flip'); document.querySelector('#nq').click(); return 'ok'; }, right); }

  if (!PART || PART === 'app') { // the app itself
  // ---- question bank: progress uses positions, so the order must never change
  var p = await open(null), bank = await p.evaluate(function () { return MK.Q.map(function (q) { return q[2]; }); }), bf = __dirname + '/bank-order.json';
  if (!fs.existsSync(bf)) fs.writeFileSync(bf, JSON.stringify(bank, null, 0));
  var was = JSON.parse(fs.readFileSync(bf, 'utf8')); ok('bank questions kept in order (' + was.length + ')', was.every(function (t, i) { return bank[i] === t; }));

  // ---- every kind of save opens
  ok('empty save: plan starts by finding your level', (await plan(p))[0].kind === 'level', await plan(p)); await shot(p, 'empty-home');
  ok('empty save: no errors', !p.errs.length, p.errs); await p.context().close();
  p = await open(saves.cut); ok('cut-off save: opens and is set aside', await p.evaluate(function () { return !!localStorage.getItem('edgelab.damaged') && !!document.querySelector('#go'); })); ok('cut-off save: no errors', !p.errs.length, p.errs); await p.context().close();
  p = await open(saves.parts); var pl = await plan(p);
  ok('damaged parts: repaired, undamaged parts kept', await p.evaluate(function () { return App.S.poker.total === 60 && App.S.mkt.answered === 82 && !App.S.pace.k.junk && App.S.pace.k.mkt.t.length === 0 && App.S.pace.goal === 0; })); ok('damaged parts: a plan is built', pl.length >= 3, pl); for (var tb of ['chess', 'xq', 'poker', 'mkt', 'games', 'words', 'progress', 'home']) await p.evaluate(function (t) { App.tab(t); }, tb); ok('damaged parts: no errors in any section', !p.errs.length, p.errs); await p.context().close();

  p = await open(saves.old()); pl = await plan(p);
  ok('old save: all progress kept', await p.evaluate(function () { var S = App.S; return S.mkt.answered === 82 && S.mkt.xp === 600 && Object.keys(S.mkt.q).length === 82 && S.chess.games.l === 5 && S.poker.right === 40 && Object.keys(S.dayLog).length === 11; }));
  ok('old save: reviews come first', pl[0].kind === 'review', pl); ok('old save: no subject twice', new Set(pl.map(function (i) { return i.k + (i.k === 'mkt' ? i.kind : ''); })).size === pl.length, pl);
  ok('the quote is at the top, above the first item', await p.evaluate(function () { return document.querySelector('#qod').getBoundingClientRect().bottom <= document.querySelector('.hero').getBoundingClientRect().top; }));
  ok('old save: gets the new look, once', await p.evaluate(function () { return App.S.skin === 'app' && !document.documentElement.dataset.skin; })); await shot(p, 'home');
  var tabs = ['games', 'mkt', 'words', 'progress']; for (var t of tabs) { await p.click('#tabs [data-tab=' + t + ']'); await p.waitForTimeout(120); await shot(p, t); }
  for (t of ['chess', 'xq', 'poker']) { await p.evaluate(function (t) { App.tab('games'); App.tab(t); }, t); await p.waitForTimeout(500); await shot(p, t); var lit = await p.evaluate(function () { return document.querySelector('#tabs [aria-current=true]').dataset.tab + ' ' + document.querySelectorAll('#bk').length; }); await p.click('#bk'); await p.waitForTimeout(450); ok(t + ' sits under Games, and back goes there', lit === 'games 1' && await p.evaluate(function () { return !!document.querySelector('#gchess') && !document.querySelector('#bk') && !document.querySelector('.shot'); }), lit); }
  await p.click('#gchess'); await p.waitForTimeout(450); ok('Open chess works, and finished screens keep their words', await p.evaluate(function () { return document.body.dataset.area === 'chess'; }));
  await p.click('#tabs [data-tab=home]'); 
  await p.click('#gear'); await p.waitForTimeout(450); await shot(p, 'settings'); await p.click('#ss1'); await p.waitForTimeout(500); await shot(p, 'sheet'); await p.click('#cls'); await p.waitForTimeout(350); await p.click('#bk'); await p.waitForTimeout(450);
  ok('nothing wider than the screen', await p.evaluate(function () { return document.querySelector('#main').scrollWidth <= innerWidth; }));
  ok('no leftover slides or sheets', await p.evaluate(function () { return !document.querySelector('.shot,.sheetout') && !document.querySelector('#modal').innerHTML; }));

  // ---- run today's plan
  ok('Today fits one screen, with one big button', await p.evaluate(function () { var m = document.querySelector('#main'); return m.scrollHeight <= m.clientHeight + 1 && document.querySelectorAll('#view .btn.primary').length === 1; }));
  await p.click('#plan'); await p.waitForTimeout(400); ok('the whole plan is one tap away', await p.evaluate(function () { return document.querySelectorAll('#modal [data-it]').length === PC.items().length; })); await shot(p, 'plan'); await p.evaluate(function () { App.closeModal(); }); await p.waitForTimeout(350);
  await p.click('#bet'); await p.waitForTimeout(500); ok('The House offers a line and three bets', await p.evaluate(function () { return document.querySelectorAll('[data-bet]').length === 3 && /of \d+/.test(document.querySelector('.hsline .v').textContent); })); await shot(p, 'house-offer'); await p.click('#hsno'); await p.waitForTimeout(400);
  ok('Start opens the first item with a progress bar', await p.evaluate(function () { return !!document.querySelector('.planbar') && !!document.querySelector('#ans,.opt,#gotc'); })); await shot(p, 'question');
  await answer(); var n1 = (await plan(p))[0].n; ok('answers count toward the plan', n1 === 1, n1);
  await p.click('#bk'); await p.waitForTimeout(450); ok('back returns to Today and keeps your place', await p.evaluate(function () { return !!document.querySelector('.large') && document.querySelector('#go').textContent === 'Continue' && !App.qpActive(); })); await shot(p, 'home-part');
  await p.click('#go'); for (var i = 0; i < 40 && !(await plan(p))[0].done; i++) { await answer(); } await p.waitForTimeout(500);
  ok('finishing an item offers the next one', /right[\s\S]*Next[\s\S]*Continue/.test(await p.innerText('#modal')), await p.innerText('#modal')); await shot(p, 'next-sheet');
  await p.click('#qstay'); await p.waitForTimeout(400); ok('Finish later goes home', await p.evaluate(function () { return /^1 of/.test(document.querySelector('#plan').innerText.trim()); }));
  // every kind of item opens without an error
  var kinds = await p.evaluate(async function () { var out = []; for (var it of PC.plan().items) { try { PC.go(it); out.push(it.kind + ':' + document.querySelector('#view').children.length); } catch (e) { out.push('ERR ' + it.label + ' ' + e.message); } App.tab('home'); } return out; }); ok('every plan item opens', kinds.every(function (k) { return !/ERR|:0$/.test(k); }), kinds);
  // finish: mark the rest done the way play does
  await p.evaluate(function () { PC.plan().items.forEach(function (x, i, a) { if (i < a.length - 1) x.done = 1; }); App.tab('home'); }); await p.click('#go'); await p.waitForTimeout(400); await pass_(p);
  await p.evaluate(function () { PC.items().slice(-1)[0].done = 1; App.checkpoint(function () {}); }); await p.waitForTimeout(500);
  ok('end of plan: summary, then stops', /days in a row/.test(await p.innerText('#modal')) && await p.evaluate(function () { return document.querySelectorAll('.dots .on').length === 7 && !!document.querySelector('.knight.full'); }) && await p.evaluate(function () { return !App.qpActive(); })); await shot(p, 'plan-done'); await p.click('#pdd'); await p.waitForTimeout(400);
  ok('Today shows the plan as done', /Done for today/.test(await p.innerText('#view'))); 
  await p.evaluate(function () { var P = PC.plan(); P.items.forEach(function (x) { x.done = 0; x.n = 0; x.s = 0; }); App.S.pace.plan = null; App.tab('home'); });
  var a0 = await p.evaluate(function () { return PC.next().label; }); await p.click('#swap'); await p.waitForTimeout(400); await p.click('#swskip'); await p.waitForTimeout(400); ok('Skip it for today swaps the first item', a0 !== await p.evaluate(function () { return PC.next().label; }), a0);
  // bored: jump to something else half way, come back, nothing lost
  await p.click('#go'); await p.waitForTimeout(500); var from = await p.evaluate(function () { PC.note(PC.cur().k, 1); PC.note(PC.cur().k, 1); return PC.cur().label; }), left = await p.evaluate(function () { return PC.items().length; });
  await p.click('#qpn'); await p.waitForTimeout(400); await shot(p, 'switch'); await p.click('[data-sw=street]'); await p.waitForTimeout(500); ok('Switch opens another subject mid-session', await p.evaluate(function () { return App.qpActive() && PC.cur().k === 'street' && document.querySelector('#view').children.length > 0; }));
  ok('switching keeps your place and doesn’t lengthen the plan', await p.evaluate(function (x) { var i = PC.items().filter(function (i) { return i.label === x[0]; })[0]; return i && i.n === 2 && PC.items().length === x[1] && PC.next() === i; }, [from, left]), from);
  var sw = await p.evaluate(async function () { var bad = []; for (var k of ['mkt', 'chess', 'poker', 'xq', 'words', 'math', 'street', 'quotes', 'games']) { App.tab('home'); document.querySelector('#swap').click(); document.querySelector('[data-sw=' + k + ']').click(); if (!document.querySelector('#view').children.length || document.querySelector('#modal').innerHTML) bad.push(k); } App.tab('home'); return bad; }); ok('Switch reaches every subject', !sw.length, sw);
  ok('no leftover run after going to Games', await p.evaluate(function () { return !App.qpActive(); }));
  for (var pg of ['mkt', 'chess', 'xq', 'poker', 'progress']) { await p.evaluate(function (t) { App.tab(t); }, pg); await p.waitForTimeout(80); ok(pg + ' fits one screen', await p.evaluate(function () { var m = document.querySelector('#main'); return m.scrollHeight <= m.clientHeight + 1; })); } await p.evaluate(function () { App.tab('mkt'); }); await p.click('.pickself summary'); ok('everything else is one tap away', await p.evaluate(function () { return !!document.querySelector('.pickself[open] #tbs') && !!document.querySelector('.pickself[open] #sl'); }));
  await p.evaluate(function () { App.tab('home'); });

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
  await p.evaluate(function () { App.S.pace.plan = null; App.tab('home'); }); await p.click('#bet'); await p.waitForTimeout(400); await p.click('[data-bet="1"]'); await p.waitForTimeout(500); await answer(); await p.waitForTimeout(100); await shot(p, 'house-bar');
  ok('the bet shows above the question', await p.evaluate(function () { return !!document.querySelector('.hsbar'); })); for (i = 0; i < 40 && !(await plan(p))[0].done; i++) await answer(); await p.waitForTimeout(500);
  ok('the result opens the next sheet', await p.evaluate(function () { return !!document.querySelector('#modal .hsres') && HS.st().w + HS.st().l === 1; })); await shot(p, 'house-result');
  await p.evaluate(function () { App.closeModal(); PC.plan().items.forEach(function (x) { x.done = 1; }); App.checkpoint(function () {}); }); await p.waitForTimeout(400); await p.click('#pdl'); await p.waitForTimeout(400); await shot(p, 'last-call'); var lb = await p.evaluate(function () { return HS.st().bank; }); await answer(); await p.waitForTimeout(400);
  ok('last call: one question, then it settles', await p.evaluate(function (lb) { var h = HS.st(); return !!document.querySelector('#hsd') && !HS.canLast() && (h.bank !== lb || /Push/.test(document.querySelector('#modal').textContent)); }, lb)); await shot(p, 'last-call-result'); await p.click('#hsd'); await p.waitForTimeout(400);
  await p.evaluate(function () { var h = HS.st(), b = 1000; h.log = [35, -100, 85, 40, -50, 110, -25, 95, 60, -115, 90, 120].map(function (n, i) { b += n; return { d: App.dayKey(App.addDays(new Date(), Math.floor(i / 2) - 5)), t: ['Review 8 ideas in Markets', 'Quick Math round', 'Poker: Outs', 'Last call'][i % 4], net: n, bank: b }; }); h.bank = h.peak = b; h.w = 8; h.l = 4; App.save(); App.tab('home'); }); await shot(p, 'house-home'); await p.evaluate(function () { HS.screen(); }); await p.waitForTimeout(450); await shot(p, 'house-screen');
  await p.click('#hstog'); await p.click('#bk'); await p.waitForTimeout(400); ok('switched off: gone from Home', await p.evaluate(function () { return !document.querySelector('#bet') && !HS.canBet(PC.next()); }));
  ok('The House: no errors', !p.errs.length, p.errs); await p.context().close();

  }
  if (!PART || PART === 'app') {
  // ---- spelling
  p = await open(saves.old());
  var sp = await p.evaluate(function () {
    var out = { bad: [] }, words = {}, say = function (a, b) { return SP.explain(a, b).replace(/<[^>]+>/g, ''); };
    SP.W.forEach(function (x) {
      var w = x.w.toLowerCase().replace(/’/g, "'"), no = function (why) { out.bad.push(x.w + ': ' + why); };
      if (words[w]) no('listed twice'); words[w] = 1; if (!/^[a-z']+$/.test(w)) no('odd letters'); if (!SP.TRAPS[x.trap]) no('no trap'); if (!(x.lv >= 1 && x.lv <= 5)) no('level');
      if (!x.mean || !/[.]$/.test(x.tip) || x.sent.split('_').length !== 2) no('meaning, tip or sentence'); if (new RegExp("(^|[^a-z'])" + w + "([^a-z']|$)", 'i').test(x.sent + ' ' + x.mean)) no('the clue shows the word');
      if (!x.wrong.length) no('no choices'); x.wrong.forEach(function (m) { if (SP.judge(x, m) !== 'wrong') no(m + ' is not marked wrong'); });
      if (SP.judge(x, ' ' + x.w.toUpperCase() + ' ') !== 'right') no('right spelling refused');
    });
    out.n = SP.W.length; out.say = [say('seperate', 'separate'), say('recieve', 'receive'), say('accomodate', 'accommodate'), say('untill', 'until'), say('goverment', 'government'), say('its', 'it’s')];
    out.judge = [SP.judge(SP.BY.judgment, 'judgement'), SP.judge(SP.BY.separate, 'different'), SP.judge(SP.BY.their, 'there')].join();
    var t = ML.dayNo(), w = SP.st().w, d = function (k) { return w[k].due - t; }, A = SP.BY.separate, B = SP.BY.receive;
    SP.grade(B, 1); var b1 = d('receive'); SP.grade(A, 0); var a = [d('separate')]; for (var i = 0; i < 5; i++) { w.separate.miss = 0; w.separate.due = t; SP.grade(A, 1); a.push(d('separate')); } w.separate.due = t; w.separate.miss = 0; SP.grade(A, 0); a.push(d('separate')); SP.grade(A, 1); a.push(d('separate'));
    out.days = b1 + ': ' + a.join();
    // a made-up speller whose skill is 3: does the level settle near where they get 80 to 85% right?
    var hit = 0, tot = 0; for (var g = 0; g < 40; g++) { App.S.spell = null; for (var r = 0; r < 8; r++) SP.queue().forEach(function (x) { var isNew = !SP.st().w[x.w], ok = Math.random() < 1 / (1 + Math.exp((x.lv - 4.2) * 1.1)); if (isNew && r > 1) { tot++; hit += ok; } SP.grade(x, ok ? 1 : 0); }); }
    out.rate = hit / tot; App.S.spell = null; return out;
  });
  ok('spelling: all ' + sp.n + ' words are sound (one clue, real misspellings, none given away)', sp.n >= 200 && !sp.bad.length, sp.bad);
  ok('spelling: names the exact mistake', sp.say.join(' | ') === 'You wrote e where a goes. | You wrote ie, and it’s ei. | It takes two m’s together, and you wrote one. | You doubled the l, and it takes one. | You left out n after r. | You left out the apostrophe after t.', sp.say);
  ok('spelling: other accepted spellings pass, a different word isn’t graded', sp.judge === 'right,other,wrong', sp.judge);
  ok('spelling: comes back after 1, 3, 7, 16, 35 days; a miss means tomorrow', sp.days === '16: 1,3,7,16,35,35,1,1', sp.days);
  ok('spelling: new words settle near 80 to 85% right (' + Math.round(sp.rate * 100) + '%)', sp.rate > .74 && sp.rate < .9, sp.rate);
  await p.click('#tabs [data-tab=words]'); await p.waitForTimeout(450); await shot(p, 'spell-words-tab'); await p.click('.group [data-game=spell]'); await p.waitForTimeout(450); await shot(p, 'spell-home'); await p.click('#spgo'); await p.waitForTimeout(450);
  var word = function () { return p.evaluate(function () { var t = document.querySelector('.spq b').textContent, s = document.querySelector('.spq p').textContent; return SP.W.filter(function (x) { return x.mean === t && x.sent.split('_')[0] === s.slice(0, x.sent.indexOf('_')); }).map(function (x) { return [x.w, x.wrong[0]]; })[0]; }); };
  ok('spelling: the box is ready to type in and the word isn’t on screen', await p.evaluate(function (w) { return document.activeElement.id === 'spin' && document.querySelector('#view').textContent.toLowerCase().indexOf(w.toLowerCase()) < 0; }, (await word())[0]));
  var first = await word(); await p.keyboard.insertText(first[0]); ok('spelling: the keyboard can’t fill in the whole word', await p.evaluate(function () { return document.querySelector('#spin').value === '' && !document.querySelector('#sphint').hidden; }));
  await shot(p, 'spell-type'); await p.keyboard.type(first[1]); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await shot(p, 'spell-miss');
  ok('spelling: a miss shows the letters, and counts once', await p.evaluate(function (w) { return document.querySelector('.spw').textContent === w && !!document.querySelector('.spw b, .spt s') && App.S.spell.w[w].x === 1 && App.S.pace.k.spell.n === 1; }, first[0]));
  var turns2 = 0, stuckOK = false; for (; turns2 < 30 && !(await p.$('#spdone')); turns2++) {
    await p.click('#spnext'); if (await p.$('#spdone')) break; await p.waitForTimeout(420); var wd = await word();
    if (turns2 === 0) { await p.click('#spstuck'); await p.waitForTimeout(100); await shot(p, 'spell-stuck'); await p.evaluate(function (w) { Array.from(document.querySelectorAll('[data-sp]')).filter(function (b) { return b.textContent === w; })[0].click(); }, wd[0]); stuckOK = await p.evaluate(function (w) { return App.S.spell.win.slice(-1)[0] === .5 && App.S.spell.w[w].due === ML.dayNo() + 1; }, wd[0]); }
    else { await p.keyboard.type(wd[0]); await p.click('#spchk'); } await p.waitForTimeout(60); if (turns2 === 1) { await shot(p, 'spell-right'); ok('spelling: a right word isn’t marked up', await p.evaluate(function () { return !document.querySelector('.spw b') && !document.querySelector('.spt'); })); }
  }
  ok('spelling: choices give half credit and come back tomorrow', stuckOK); ok('spelling: the end lists both words that come back tomorrow', await p.evaluate(function () { return document.querySelectorAll('#view .group .cell').length === 2; })); ok('spelling: the missed word came back once, the score counts first tries only', await p.evaluate(function () { return document.querySelector('.hsline .v').textContent === '8.5 of 10' && App.S.spell.win.length === 10; }), await p.evaluate(function () { return document.querySelector('#view').textContent.slice(0, 60); })); await shot(p, 'spell-done');
  await p.click('#spdone'); await p.waitForTimeout(450); await shot(p, 'spell-home-after'); await p.click('[data-tr=dbl]'); await p.waitForTimeout(450); await shot(p, 'spell-rule'); await p.click('#sptr'); await p.waitForTimeout(450); ok('spelling: a rule opens its own practice', await p.evaluate(function () { return !!document.querySelector('#spin') && SP.queue('dbl').every(function (x) { return x.trap === 'dbl'; }); }));
  ok('spelling: due words join the daily plan and open from it', await p.evaluate(function () { var w = SP.st().w; Object.keys(w).forEach(function (k) { w[k].due = ML.dayNo(); }); App.S.pace.plan = null; var i = PC.items().filter(function (i) { return i.k === 'spell'; })[0]; App.tab('home'); if (i) PC.go(i); return !!i && !!document.querySelector('#spin'); }));
  ok('spelling: no errors', !p.errs.length, p.errs); await p.context().close();
  for (var hurt of [null, 'x', { w: 5, win: 'a', lv: 'high' }, { w: { separate: { s: 1, due: 20000, last: 19990 }, nope: { s: 1, due: 1, last: 1 }, receive: null, believe: { s: 99 } }, win: [1, 'x', 9], lv: 77, tr: { dbl: [1, null, 4] }, n: -2 }]) {
    p = await open((function () { var s = saves.old(); s.spell = hurt; return s; })()); ok('spelling: opens with a ' + (hurt === null ? 'missing' : 'damaged') + ' record', await p.evaluate(function (keep) { SP.screen(); SP.round(); var b = SP.st(); return !!document.querySelector('#spin') && b.lv === 1.5 && Object.keys(b.w).join() === keep && b.win.every(function (x) { return x === 1; }); }, hurt && hurt.lv === 77 ? 'separate' : '') && !p.errs.length, p.errs); await p.context().close();
  }
  }

  if (!PART || PART === 'games') { // the games
  // ---- Games page and blackjack
  p = await open(saves.old());
  // the published chart for 4 to 8 decks (Wikipedia, "Blackjack", with its changes for a dealer who stands on soft 17). Dealer 2 to 10, then ace
  var CHART = { 17: 'SSSSSSSSSS', 16: 'SSSSSHHHHH', 15: 'SSSSSHHHHH', 14: 'SSSSSHHHHH', 13: 'SSSSSHHHHH', 12: 'HHSSSHHHHH', 11: 'DDDDDDDDDH', 10: 'DDDDDDDDHH', 9: 'HDDDDHHHHH', 8: 'HHHHHHHHHH', 7: 'HHHHHHHHHH', 6: 'HHHHHHHHHH', 5: 'HHHHHHHHHH',
    A9: 'SSSSSSSSSS', A8: 'SSSSSSSSSS', A7: 'SDDDDSSHHH', A6: 'HDDDDHHHHH', A5: 'HHDDDHHHHH', A4: 'HHDDDHHHHH', A3: 'HHHDDHHHHH', A2: 'HHHDDHHHHH',
    PA: 'PPPPPPPPPP', P10: 'SSSSSSSSSS', P9: 'PPPPPSPPSS', P8: 'PPPPPPPPPP', P7: 'PPPPPPHHHH', P6: 'PPPPPHHHHH', P5: 'DDDDDDDDHH', P4: 'HHHPPHHHHH', P3: 'PPPPPPHHHH', P2: 'PPPPPPHHHH' };
  var bj = await p.evaluate(function (CHART) {
    var out = { off: [], cells: 0 }, card = function (v) { return (v === 11 ? 12 : v - 2) * 4; }, two = function (t) { var a = Math.min(10, t - 2); if (t - a === a) a--; return [a, t - a]; };
    Object.keys(CHART).forEach(function (k) { var pair = k[0] === 'P', n = k.replace(/[PA]/g, ''), a = pair ? (n === '' ? 11 : +n) : 0, cs = pair ? [a, a] : k[0] === 'A' ? [11, +n] : two(+k);
      for (var u = 2; u <= 11; u++) { var j = BJ.worth(cs.map(card), u, { D: 1, P: pair ? 1 : 0 }); out.cells++; if (j[BJ.best(j)] - j[CHART[k][u - 2]] >= .01) out.off.push(k + ' v ' + u); } });
    // every spot belongs to an idea or is a small hand; every idea can be dealt; every wrong choice gets a reason
    out.ideas = BJ.ORDER.every(function (id) { for (var i = 0; i < 25; i++) { var x = BJ.spot(id), o = BJ.worth(x.cs, BJ.val(x.up), x.can), b = BJ.best(o); if (BJ.idea(x.cs, BJ.val(x.up), x.can) !== id) return false; for (var d in o) if (d !== b && !/[.]$/.test(BJ.why(x.cs, BJ.val(x.up), d, b, x.can).trim()) || /NaN|undefined/.test(BJ.why(x.cs, BJ.val(x.up), d, b, x.can))) return false; } return true; });
    // perfect play over 60,000 hands: close to the known small loss, and never an impossible hand
    var s = 0, N = 60000, bad = 0; for (var i = 0; i < N; i++) { var h = { bet: 0, d: [], p: [{ c: [], x: 1 }], i: 0, bad: [], n: 0 }, real = App.save; App.save = function () {}; h = BJ.deal(0); App.save = real; while (!(BJ.natural(h) || BJ.isBJ(h.d) || BJ.advance(h))) { var c = BJ.canDo(h); BJ.act(h, BJ.best(BJ.worth(h.p[h.i].c, BJ.val(h.d[0]), c))); } var r = BJ.settle(h); s += r.reduce(function (a, b) { return a + b; }, 0); if (h.p.length > 4 || r.some(isNaN) || (BJ.total(h.d).t < 17 && h.p.some(function (x) { return BJ.total(x.c).t <= 21; }) && !BJ.natural(h))) bad++; }
    BJ.st().hand = null; out.edge = s / N * 100; out.bad = bad;
    // pays: blackjack 3 to 2, double 2, push 0
    var C = function (v) { return (v === 11 ? 12 : v - 2) * 4; }, S = function (d, ps) { return BJ.settle({ bet: 10, d: d.map(C), p: ps.map(function (x) { return { c: x[0].map(C), x: x[1] || 1 }; }), i: 0, bad: [], n: 0 }).join(); };
    out.pays = [S([10, 9], [[[11, 10]]]), S([10, 11], [[[11, 10]]]), S([10, 7], [[[5, 6, 9], 2]]), S([10, 8], [[[10, 8]]]), S([10, 7], [[[10, 6, 9]]]), S([10, 9], [[[11, 10]], [[8, 10]]])];
    // reviews: right on the due day moves on, a miss comes back tomorrow, twice in a day doesn't count twice
    var t = ML.dayNo(), sp = BJ.st().sp; BJ.grade('pat', 1); var a1 = sp.pat.due - t; BJ.grade('pat', 1); var a2 = sp.pat.due - t; sp.pat.due = t; BJ.grade('pat', 1); var a3 = sp.pat.due - t; BJ.grade('pat', 0); BJ.grade('pat', 1); out.days = [a1, a2, a3, sp.pat.due - t].join();
    // money: one line a day, never stuck at zero, today's plan bet stays set aside
    var H = HS.st(), b0 = H.bank; HS.table('Blackjack', 50); HS.table('Blackjack', -20); out.money = H.bank === b0 + 30 && H.log.length === 1 && H.log[0].net === 30 && H.w === 0; H.bank = 100; H.bet = { stake: 80 }; out.free = HS.free() === 20 && HS.stakes().every(function (z) { return z.stake <= 20; }); H.bet = null; out.broke = HS.table('Blackjack', -90) && H.bank === 500; return out;
  }, CHART);
  ok('best play matches the published chart (' + bj.cells + ' spots)', !bj.off.length, bj.off); ok('every idea can be dealt, every mistake gets a reason', bj.ideas); ok('60,000 hands of perfect play: ' + bj.edge.toFixed(2) + '% (expected about -0.4), no broken hands', bj.edge > -2.4 && bj.edge < 1.6 && !bj.bad, bj);
  ok('pays: blackjack 3 to 2, double, push, bust, 21 after a split pays even', bj.pays.join('|') === '1.5|0|2|0|-1|1,-1', bj.pays); ok('reviews after 1 then 3 days, a miss comes back tomorrow', bj.days === '1,1,3,1', bj.days); ok('play money: one line a day, plan bets set aside, never stuck at zero', bj.money && bj.free && bj.broke, bj);
  await p.evaluate(function () { App.S.house = null; App.S.bj = { sp: { pat: 'x', bust: { s: 9 }, stiff: { s: 1, due: 5, last: 4 } }, win: 'no', cost: [null, 0.1], hands: -3, bet: 'big', hand: { bet: 5, d: [99], p: [] } }; App.tab('home'); });
  ok('damaged blackjack progress: repaired, good parts kept', await p.evaluate(function () { var b = BJ.st(); return !b.hand && b.hands === 0 && b.bet === 1 && Object.keys(b.sp).join() === 'stiff' && b.win.length === 0 && b.cost.length === 1; }));
  await p.evaluate(function () { App.S.bj = null; App.S.house = null; App.tab('home'); }); await shot(p, 'home-games'); await p.click('#tabs [data-tab=games]'); await p.waitForTimeout(450); await shot(p, 'games');
  ok('Games page lists chess first, and every quick game', await p.evaluate(function () { return document.querySelector('#gchess').getBoundingClientRect().bottom < document.querySelector('[data-g]').getBoundingClientRect().top && document.querySelectorAll('[data-g]').length === 20; }));
  await p.click('[data-g]:has-text("The House")'); await p.waitForTimeout(450); ok('The House opens from Games', !!(await p.$('.hsbank'))); await p.click('#bk'); await p.waitForTimeout(450);
  for (var wg of ['vocab', 'words', 'wisdom', 'library', 'books']) { await p.evaluate(function () { App.tab('words'); }); await p.click('.group [data-game=' + wg + ']'); await p.waitForTimeout(450); ok('Words tab opens ' + wg, await p.evaluate(function () { return !!document.querySelector('#bk') && document.querySelector('#view').children.length > 0 && !document.querySelector('#view h1.wt'); })); }
  await p.evaluate(function () { App.tab('games'); }); await p.waitForTimeout(100);
  await p.click('[data-g]:has-text("Blackjack")'); await p.waitForTimeout(450); await shot(p, 'bj-new'); ok('a game opens at the table, with the rules one tap away the first time', await p.evaluate(function () { return !!document.querySelector('[data-stake]') && !!document.querySelector('#modal details'); })); await p.click('#gpok'); await p.waitForTimeout(400); await p.click('#ginfo'); await p.waitForTimeout(400); await p.click('#gprules'); await p.waitForTimeout(400); await shot(p, 'bj-rules'); await p.click('#gpok'); await p.waitForTimeout(400); await p.click('#gpprac'); await p.waitForTimeout(450); await shot(p, 'bj-spot');
  async function pickMove(right) { await p.evaluate(function (right) { var bs = Array.from(document.querySelectorAll('[data-do]')), st = document.querySelector('#bjstuck'); st.click(); var x = BJ.dealt(), best = BJ.best(BJ.worth(x.cs, BJ.val(x.up), x.can)); (bs.filter(function (b) { return (b.dataset.do === best) === right; })[0] || bs[0]).click(); }, right); }
  await p.click('#bjstuck'); await shot(p, 'bj-stuck'); ok('stuck in blackjack: facts to decide with, not the answer', await p.evaluate(function () { var t = document.querySelector('.panel').innerText; return !document.querySelector('.bjodds') && /goes over 21 \d+%/.test(t) && !/Hit|Stand|Double|Split/.test(t); })); await p.evaluate(function () { App.back(); }); await p.waitForTimeout(400); await p.click('#gpprac'); await p.waitForTimeout(400);
  await pickMove(false); await shot(p, 'bj-wrong'); ok('a wrong choice is priced and explained', /was better, by about \$\d+ per \$100/.test(await p.innerText('.bjno')) && await p.evaluate(function () { return document.querySelectorAll('.bjlife').length === 1; }));
  await p.click('#gpnext'); for (i = 0; i < 9; i++) { await pickMove(true); if (i === 1) await shot(p, 'bj-right'); await p.click('#gpnext'); } await shot(p, 'bj-round'); ok('10 spots, then a result with what comes back', /4[.]5 of 10/.test(await p.innerText('#view')) && /Back tomorrow/.test(await p.innerText('#view')), await p.innerText('#view'));
  await p.click('#gpplay'); await p.waitForTimeout(400); await shot(p, 'bj-bet'); await p.click('[data-stake="1"]');
  var turns = 0, seen = {}; for (i = 0; i < 400 && Object.keys(seen).length < 25; i++) { var r0 = await p.evaluate(function (i) { var b = document.querySelector('#bjagain'); if (b) { b.click(); return 'end' + BJ.st().hands; } var a = document.querySelectorAll('[data-do]'); a[i % a.length].click(); return 'x'; }, i); if (/end/.test(r0)) seen[r0] = 1; if (i === 9) await shot(p, 'bj-play'); }
  ok('25 hands by tapping, money and hands add up', await p.evaluate(function () { var h = HS.st(), l = h.log.filter(function (x) { return x.t === 'Blackjack'; }); return BJ.st().hands >= 25 && l.length === 1 && (h.busts > 0 || h.bank === 1000 + l[0].net) && document.querySelector('#main').scrollWidth <= innerWidth; }), Object.keys(seen).length);
  for (i = 0; i < 60 && !(await p.$('[data-do]')); i++) { await p.evaluate(function () { App.S.session.sinceBreak = 0; App.closeModal(); }); await p.waitForTimeout(350); await p.click('#bjagain'); } /* no quick question in between */ await shot(p, 'bj-hand'); var held = await p.evaluate(function () { return JSON.stringify(BJ.st().hand.p); }); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(900); await p.evaluate(function () { App.S.bj.box = []; App.tab('games'); BJ.L.enter(); }); await p.waitForTimeout(400);
  ok('closing the app mid-hand: the same hand is waiting', held === await p.evaluate(function () { return JSON.stringify(BJ.st().hand.p); }));
  for (i = 0; i < 300; i++) { var c0 = await p.evaluate(function () { var a = document.querySelector('[data-do=H]'), n = document.querySelector('.bjno'), e = document.querySelector('#bjagain'); if (e && n) return 1; (e || a).click(); }); if (c0) break; } await shot(p, 'bj-lost'); await p.evaluate(function () { App.back(); }); await p.waitForTimeout(400); await shot(p, 'bj-home');
  ok('blackjack stays off the daily plan', !(await plan(p)).some(function (i) { return i.k === 'cards'; })); ok('Games: no errors', !p.errs.length, p.errs); await p.context().close();

  }
  if (!PART || PART === 'catan') { // Catan
  var CT = require('../catan.js'), bad = [], wins = 0, gn = 0, i;
  // the bots play whole games: every move legal, no card appears or vanishes, somebody reaches 10
  for (i = 0; i < 40; i++) { var G = CT.create([8, 1, 1, 1], i % 4), n = 0;
    while (G.ph !== 'over' && n++ < 4000) { var a = CT.think(G); if (!CT.legal(G, a)) { bad.push(a); break; } CT.apply(G, a); for (var r = 0; r < 5; r++) if (G.bank[r] + G.p.reduce(function (t, P) { return t + P.r[r]; }, 0) !== 19 || G.bank[r] < 0) bad.push('cards ' + r); if (bad.length) break; }
    if (G.ph !== 'over' || CT.points(G, G.win) < 10) bad.push('unfinished'); else { gn++; if (G.win === 0) wins++; } }
  ok('Catan: 40 whole games, every move legal, no card lost', !bad.length && gn === 40, bad.slice(0, 3)); ok('the strongest bot beats three beginners: ' + wins + ' of 40 (10 would be even)', wins >= 15, wins);
  // rules worth checking one by one, on an empty board with cards in hand
  var T = function () { var G = CT.create([8, 8, 8, 8], 0); G.ph = 'main'; G.cur = 0; G.step = 8; return G; }, give = function (G, p, c) { c.forEach(function (x, r) { G.p[p].r[r] += x; G.bank[r] -= x; }); }, out = {};
  G = T(); var path_ = [], at = CT.VX.findIndex(function (x) { return x.h.length === 3; }), vs = [at]; // a road of 5 through different corners
  while (path_.length < 5) { var nx = CT.VX[at].e.filter(function (e) { var o = CT.ED[e].a === at ? CT.ED[e].b : CT.ED[e].a; return vs.indexOf(o) < 0; })[0]; path_.push(nx); at = CT.ED[nx].a === at ? CT.ED[nx].b : CT.ED[nx].a; vs.push(at); }
  path_.forEach(function (e) { G.eo[e] = 0; }); out.five = CT.longest(G, 0); G.vo[vs[2]] = 1; G.vl[vs[2]] = 1; out.cut = CT.longest(G, 0);
  G = T(); give(G, 0, [1, 1, 1, 1, 0]); G.vo[vs[0]] = 1; G.vl[vs[0]] = 1; G.eo[path_[0]] = 0; out.near = CT.legal(G, { t: 'S', v: vs[1] }); G.eo[path_[1]] = 0; out.far = CT.legal(G, { t: 'S', v: vs[2] });
  G = T(); give(G, 0, [0, 0, 1, 1, 1]); G.deck.push(0); CT.apply(G, { t: 'D' }); out.newcard = CT.legal(G, { t: 'kn' });
  G = T(); give(G, 0, [4, 0, 0, 0, 0]); G.vo = G.vo.map(function () { return -1; }); out.four = CT.legal(G, { t: 'bank', g: 0, r: 1 }); G.p[0].r[0]--; G.bank[0]++; out.three = CT.legal(G, { t: 'bank', g: 0, r: 1 });
  ok('Catan rules: a settlement cuts a road, two edges apart, no card the turn it’s bought, 4 for 1', out.five === 5 && out.cut === 3 && !out.near && out.far && !out.newcard && out.four && !out.three, out);

  p = await open(saves.old()); await p.evaluate(function () { App.tab('games'); }); await p.waitForTimeout(100); await shot(p, 'games-catan'); await p.click('[data-g]:has-text("Catan")'); await p.waitForTimeout(450); await shot(p, 'ct-new'); await p.evaluate(function () { App.closeModal(); App.S.ct = null; App.tab('games'); CA.screen(); });
  // every idea can be asked at every difficulty, with whole sentences
  var ask = await p.evaluate(function () { var out = []; Object.keys(CA.IDEAS).forEach(function (id) { for (var i = 0; i < 24; i++) { var x = CA.ASK[id](i % 3), h = x.show(); if (/NaN|undefined|null|Infinity/.test(h)) out.push(id + ': ' + h.replace(/<svg.*?<\/svg>/g, '').slice(0, 200)); } }); return out; });
  ok('all 10 Catan ideas can be asked, at every difficulty', !ask.length, ask.slice(0, 2));
  // the choices give nothing away: always four, close together, the answer in any place, and no question with only a handful of answers
  var gs = await p.evaluate(function () {
    var place = [0, 0, 0, 0], bad = [], far = 0, n = 0, kinds = {}; for (var i = 0; i < 4000; i++) { var pct = i % 2, a = 1 + Math.floor(Math.random() * (pct ? 97 : 20)), tol = pct ? 4 : 0, o = GP.near(a, [[a * 3], [a + 1], [pct ? 100 - a : a - 2]], tol, pct ? '%' : '').sort(function (x, y) { return x - y; }); if (o.length !== 4 || o.indexOf(a) < 0 || new Set(o).size !== 4 || o[0] < 0 || (pct && o[3] > 100) || o.some(function (x) { return x !== a && Math.abs(x - a) <= tol; })) bad.push([a, o]); if (a > 6 && a < 85) { place[o.indexOf(a)]++; n++; } if (a > 10 && o[3] > a * 3) far++; }
    ['dots', 'sevens', 'dev'].forEach(function (id) { [0, 1, 2].forEach(function (aim) { var s = {}; for (var i = 0; i < 300; i++) s[CA.ASK[id](aim).show()] = 1; kinds[id + aim] = Object.keys(s).length; }); }); return { place: place.map(function (x) { return x / n; }), bad: bad.slice(0, 3), far: far, kinds: kinds };
  });
  ok('number choices: four close ones, the answer first to last equally often', !gs.bad.length && !gs.far && gs.place.every(function (x) { return x > .19 && x < .31; }), gs); ok('dots, dice and card odds: at least 20 different questions at every difficulty', Object.keys(gs.kinds).every(function (k) { return gs.kinds[k] >= 20; }), gs.kinds);
  // answer each one through the screen, badly and well, and read what the coach says
  var say = [], tall = 0, asked = {};
  for (var id of await p.evaluate(function () { return Object.keys(CA.IDEAS); })) for (var k = 0; k < 3; k++) {
    var res = await p.evaluate(function (a) {
      App.S.ct = { sp: {} }; Object.keys(CA.IDEAS).forEach(function (k) { App.S.ct.sp[k] = { s: 1, due: k === a.id ? 1 : 99999, last: 1, miss: 0 }; }); App.tab('games'); CA.screen(); document.querySelector('#gpprac').click();
      var q = document.querySelectorAll('.gpq')[1], inp = q.querySelector('input'), o; if (inp) { if (a.k) { q.querySelector('#ctstuck').click(); q = document.querySelectorAll('.gpq')[1]; o = q.querySelectorAll('[data-n],button'); } else { inp.value = '997'; q.querySelector('#cto').click(); return 1; } }
      o = o || q.querySelectorAll('[data-n]'); if (o.length) { o[a.k % o.length].click(); return 2; }
      if (q.querySelector('[data-r]')) { for (var i = 0; i < 60 && q.querySelector('#ctd').disabled; i++) { var c = q.querySelectorAll('[data-r]:not(.none)'); c[(a.k + i) % c.length].click(); } q.querySelector('#ctd').click(); return 3; }
      var b = document.querySelector('.ctb'), R = b.getBoundingClientRect(); for (i = 0; i < 40 && q.querySelector('#cto').disabled; i++) { b = document.querySelector('.ctb'); b.dispatchEvent(new MouseEvent('click', { clientX: R.left + R.width * (.2 + (i * .37 + a.k * .19) % .6), clientY: R.top + R.height * (.2 + (i * .23) % .6), bubbles: true })); } q.querySelector('#cto').click(); return 4; }, { id: id, k: k });
    await p.waitForTimeout(30); var got = await p.evaluate(function () { var n = document.querySelector('#gpnext'), t = document.querySelector('.panel'); return { t: t ? t.innerText : '', b: n ? n.getBoundingClientRect().bottom : 0, h: innerHeight, w: document.querySelector('#main').scrollWidth <= innerWidth }; });
    if (!got.b || got.t.length < 40 || /NaN|undefined|null|Infinity/.test(got.t) || !got.w) say.push(id + ' ' + res + ': ' + got.t); if (got.b > got.h) tall++; asked[id] = 1; if (k === 1) await shot(p, 'ct-' + id);
  }
  ok('every Catan answer gets a reason (30 answers through the screen)', !say.length, say.slice(0, 3)); ok('the reason and Next fit the screen (' + tall + ' of 30 need a scroll)', tall <= 3, tall);

  // an iPhone can carry the last answer into the next box. Played back here the way it happens: the text is put in without a key press
  var box = await p.evaluate(async function () {
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, out = [], put = function (b, t) { b.value = t; b.dispatchEvent(new InputEvent('input', { bubbles: true, data: t, inputType: 'insertText' })); }, key = function (b, k) { b.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); };
    App.S.ct = { sp: {} }; Object.keys(CA.IDEAS).forEach(function (k) { App.S.ct.sp[k] = { s: 1, due: k === 'dots' || k === 'dev' ? 1 : 99999, last: 1, miss: 0 }; }); App.tab('games'); CA.screen(); document.querySelector('#gpprac').click();
    var next = async function () { var a = document.querySelector('#ctn'); a.focus(); key(a, '9'); put(a, '99'); document.querySelector('#cto').click(); out.push(document.activeElement === document.body); document.querySelector('#gpnext').click(); var b = document.querySelector('#ctn'); out.push(b !== a && b.value === ''); return b; };
    var b = await next(); b.value = '99'; b.focus(); await wait(120); out.push(b.value === ''); b.value = '99'; key(b, '6'); out.push(b.value === ''); put(b, '6'); await wait(320); out.push(b.value === '6'); // put there silently, then again just before the first key; what you type stays
    b = await next(); b.focus(); put(b, '99'); out.push(b.value === ''); key(b, '9'); put(b, '99'); await wait(320); out.push(b.value === '99'); // put there with an event; typing the same answer yourself is fine
    return out; });
  ok('the last answer never stays in the next answer box', box.length === 9 && box.every(Boolean), box);

  // damaged Catan progress, field by field
  var dam = await p.evaluate(function () { var out = [], g = Object.assign(CT.create([2, 2, 2, 2], 0), { miss: [], dec: [0, 0] }), cut = function (f) { var x = JSON.parse(JSON.stringify(g)); f(x); return x; };
    [null, 5, 'x', [], { lv: 'high', games: -1, wins: 9, sp: 3, win: 'no', game: 'gone' }, { game: { hx: [] } }, { game: cut(function (x) { x.p.pop(); }) }, { game: cut(function (x) { x.bank[0] = 3; }) }, { game: cut(function (x) { delete x.eo; }) }, { game: cut(function (x) { x.cur = 7; }) }].forEach(function (s, i) { App.S.ct = s; try { App.tab('games'); CA.screen(); var b = CA.st(); if (b.game || !(b.lv >= 1 && b.lv <= 8) || b.wins > b.games) out.push(i); } catch (e) { out.push(i + ' ' + e.message); } });
    App.S.ct = { game: g, lv: 3, games: 4, wins: 2 }; var b = CA.st(); if (!b.game || b.lv !== 3 || b.wins !== 2) out.push('good one lost'); return out; });
  ok('damaged Catan progress: repaired, a good game kept', !dam.length, dam);

  // a whole game by tapping, closed and reopened on the way
  var step = function () { // one tap, the way a person would make it
    var q = function (s) { return document.querySelector(s); }, G = App.S.ct.game; if (q('#ctagain')) return 'end';
    var m = q('#modal [data-q],#modal [data-c]') || q('#modal #gpok') || q('#modal [data-r]'); if (m) { m.click(); return 'sheet'; } if (q('#cttr')) { App.closeModal(); return 'sheet'; }
    if (q('#ctyes')) { (Math.random() < .5 ? q('#ctyes') : q('#ctno')).click(); return 'offer'; } if (q('#ctd')) { var c = CT.discard(G, 0, G.owe[0]); for (var r = 0; r < 5; r++) while (c[r]--) q('[data-r="' + r + '"]').click(); q('#ctd').click(); return 'disc'; }
    if (G.cur !== 0 || G.ph === 'disc') return 'wait'; if (q('#ctr')) { q('#ctr').click(); return 'roll'; } var a = CT.think(G); if (a.t === 'swap') a = { t: 'end' };
    if (q('#ctgo')) { var x, y, R = q('.ctb').getBoundingClientRect(), k = R.width / 10.5; if (a.h !== undefined) { x = CT.HX[a.h].x; y = CT.HX[a.h].y; } else if (a.v !== undefined) { x = CT.VX[a.v].x; y = CT.VX[a.v].y; } else if (a.e !== undefined) { var e = CT.ED[a.e]; x = (CT.VX[e.a].x + CT.VX[e.b].x) / 2; y = (CT.VX[e.a].y + CT.VX[e.b].y) / 2; } else { q('#ctx').click(); return 'cancel'; }
      q('.ctb').dispatchEvent(new MouseEvent('click', { clientX: R.left + (x + 5.25) * k, clientY: R.top + (y + 4.75) * k, bubbles: true })); if (q('#ctgo').disabled) return 'MISSED ' + JSON.stringify(a); q('#ctgo').click(); return 'place'; }
    if (a.t === 'bank') { CT.apply(G, a); App.back(); CA.play(); return 'bank'; } if ('RSCD'.indexOf(a.t) >= 0) { q('[data-a=' + a.t + ']').click(); return 'pick'; } if (a.t === 'end') { q('#cte').click(); return 'pass'; } q('[data-a=card]').click(); return 'card'; };
  var fastOn = function () { var st = window.setTimeout; window.setTimeout = function (f, t) { return st(f, t >= 500 && t <= 750 ? 15 : t === 60 ? 5 : t); }; App.tab('games'); CA.screen(); }; // the bots’ pauses, shortened
  await p.evaluate(function () { App.S.ct = null; }); await p.evaluate(fastOn); await p.click('#gpplay'); await p.waitForTimeout(500); await shot(p, 'ct-start');
  var did = {}, reopened = null, t1 = Date.now(), last = '', high = 0; while (Date.now() - t1 < 60000) { last = await p.evaluate(step); did[last] = (did[last] || 0) + 1; if (/end|MISSED/.test(last)) break; if (last === 'wait') await p.waitForTimeout(10);
    if (did[last] === 1 && /offer|disc|pick|roll/.test(last)) await shot(p, 'ct-play-' + last); if (last === 'pass') { high = Math.max(high, await p.evaluate(function () { var l = document.querySelector('#cth,#ctr,#ctgo,#ctyes'); return l ? l.getBoundingClientRect().bottom - innerHeight : 0; })); }
    if (did.pass === 4 && reopened === null) { var gone = await p.evaluate(function () { App.save(); return JSON.stringify([App.S.ct.game.vo, App.S.ct.game.eo, App.S.ct.game.round]); }); await p.evaluate(function () { App.back(); }); await p.waitForTimeout(100); await p.reload(); await p.waitForTimeout(900); reopened = gone === await p.evaluate(function () { return JSON.stringify([App.S.ct.game.vo, App.S.ct.game.eo, App.S.ct.game.round]); }); await p.evaluate(fastOn); ok('the game is waiting after closing the app', reopened && /Finish your game/.test(await p.innerText('#gpplay')), reopened); await p.click('#gpplay'); await p.waitForTimeout(500); } }
  await shot(p, 'ct-over'); ok('a whole Catan game by tapping', last === 'end' && await p.evaluate(function () { var b = CA.st(); return b.games === 1 && !b.game && /right/.test(document.querySelector('#view').innerText); }), did); ok('the buttons stay on the screen', high <= 0, high);
  await p.evaluate(function () { App.back(); }); await p.waitForTimeout(400); await shot(p, 'ct-home'); ok('the bottom bar is back after the game', await p.evaluate(function () { return !document.body.classList.contains('full') && document.querySelector('#tabs').getBoundingClientRect().height > 0; }));
  ok('Catan stays off the daily plan', !(await plan(p)).some(function (i) { return i.k === 'catan'; })); ok('Catan: no errors', !p.errs.length, p.errs); await p.context().close();
  }
  if (!PART || PART === 'cards') { // spades, hearts and Daihinmin
  var TK = require('../tricks.js'), DH = require('../daihin.js'), wrong = [], q, X, uniq = function (G, n) { var a = G.h[0].concat(G.h[1], G.h[2], G.h[3], G.out); return a.length === n && a.every(function (c, i) { return a.indexOf(c) === i; }); };
  // whole hands: every card there once, every imagined deal fits, points always add up
  for (i = 0; i < 80; i++) { G = TK.create(i % 2 ? 'hearts' : 'spades', { lv: [1, 1, 1, 1] }); while (G.ph !== 'done') { q = G.ph === 'pass' ? G.sent.indexOf(null) : G.cur; if (G.ph !== 'bid') { X = TK.E.hide(G, q); if (!uniq(X, 52)) wrong.push('deal'); TK.E.run(X); if (X.ph !== 'done') wrong.push('run'); } TK.apply(G, G.ph === 'bid' ? { bid: TK.count(G.h[q]) } : G.ph === 'pass' ? { p: q, pass: TK.passes(G.h[q])[0] } : TK.natural(G)); if (!uniq(G, 52)) wrong.push('cards'); }
    var tot = G.gain.reduce(function (a, b) { return a + b; }, 0); if (G.g === 'hearts' ? tot !== 26 && tot !== 78 : TK.nTricks(G) !== 13) wrong.push('points ' + tot); }
  for (i = 0; i < 25; i++) { G = DH.create(); for (k = 0; k < 3; k++) { while (G.ph !== 'done') { q = G.ph === 'swap' ? G.sent.indexOf(null) : G.cur; X = DH.E.hide(G, q); DH.E.run(X); if (X.ph !== 'done' || !uniq(X, 53)) wrong.push('DH deal'); var L = G.ph === 'play' ? DH.moves(G, q) : []; if (L.some(function (a) { return !DH.legal(G, a); })) wrong.push('DH legal'); DH.apply(G, G.ph === 'swap' ? { p: q, cs: DH.gifts(G, q)[0] } : L[Math.floor(Math.random() * L.length)]); if (!uniq(G, 53)) wrong.push('DH cards'); } if (G.rank.slice().sort().join() !== '0,1,2,3') wrong.push('DH rank'); if (k < 2) DH.start(G); } }
  ok('spades, hearts, Daihinmin: whole hands, no card lost, points add up', !wrong.length, wrong.slice(0, 4));
  // scoring and the rules people argue about
  var sc = function (bid, won) { return TK.handScore({ g: 'spades', bid: bid, won: won }).map(function (x) { return x.pts + '/' + x.bags; }).join(' '); }, hs2 = TK.handScore({ g: 'hearts', pts: [0, 26, 0, 0] }).join();
  ok('spades scoring: made, extra tricks, missed, nil; hearts: taking all 26', sc([4, 3, 3, 3], [5, 2, 3, 3]) === '71/1 -60/0' && sc([0, 3, 4, 4], [0, 4, 5, 4]) === '141/1 71/1' && sc([0, 3, 4, 4], [1, 4, 3, 5]) === '-60/0 72/2' && hs2 === '26,0,26,26', [sc([4, 3, 3, 3], [5, 2, 3, 3]), sc([0, 3, 4, 4], [0, 4, 5, 4]), sc([0, 3, 4, 4], [1, 4, 3, 5]), hs2]);
  var D = function (hand, on) { var G = DH.create('d', { dealer: 0, on: Object.assign({ eight: 1, three: 1, jack: 1, rev: 1 }, on || {}) }), rest = []; for (var c = 0; c < 53; c++) if (hand.indexOf(c) < 0) rest.push(c); G.h = [DH.sorted(hand.concat(rest.slice(0, 3))), rest.slice(3, 18), rest.slice(18, 33), rest.slice(33)]; G.cur = 0; return G; }, can = function (G, cs) { return DH.beats(G, DH.kind(cs), cs); }, C = function (r, s) { return (r - 2) * 4 + s; }, o = {};
  G = D([C(8, 1)]); DH.apply(G, { cs: [C(8, 1)] }); o.eight = G.pile === null && G.cur === 0; G = D([C(8, 1)], { eight: 0 }); DH.apply(G, { cs: [C(8, 1)] }); o.eightOff = !!G.pile && G.cur === 1;
  G = D([52]); DH.apply(G, { cs: [52] }); o.three = can(G, [C(3, 0)]) && !can(G, [C(3, 1)]) && !can(G, [C(2, 1)]); G.on.three = 0; o.threeOff = !can(G, [C(3, 0)]);
  G = D([C(11, 1)]); DH.apply(G, { cs: [C(11, 1)] }); o.jack = can(G, [C(5, 1)]) && !can(G, [C(13, 1)]); while (G.pile) DH.apply(G, { pass: 1 }); o.jackEnds = !DH.flip(G); G = D([C(11, 1)], { jack: 0 }); DH.apply(G, { cs: [C(11, 1)] }); o.jackOff = can(G, [C(13, 1)]);
  G = D([C(9, 0), C(9, 1), C(9, 2), C(9, 3)]); DH.apply(G, { cs: [C(9, 0), C(9, 1), C(9, 2), C(9, 3)] }); o.revWaits = !DH.flip(G) && G.turn; while (G.pile) DH.apply(G, { pass: 1 }); o.rev = DH.flip(G); G = D([C(9, 0), C(9, 1), C(9, 2), 52]); DH.apply(G, { cs: [C(9, 0), C(9, 1), C(9, 2), 52] }); o.joker4 = G.turn; G.on.rev = 0;
  o.run = DH.kind([C(4, 1), C(5, 1), C(6, 1)]).t === 'seq' && !DH.kind([C(4, 1), C(5, 1), C(6, 2)]) && !DH.kind([C(4, 1), C(5, 1)]) && !DH.kind([C(13, 1), C(14, 1), C(2, 1), C(3, 1)]) && !!DH.kind([C(13, 1), C(14, 1), C(2, 1)]) && DH.kind([C(4, 1), 52, C(6, 1)]).t === 'seq';
  ok('Daihinmin house rules, on and off: 8, 3 of spades, jack, four of a kind, runs', Object.keys(o).every(function (k) { return o[k]; }), o);

  p = await open(saves.old()); await p.evaluate(function () { App.tab('games'); }); await p.waitForTimeout(100);
  ok('the Games page lists all the card games and poker', await p.evaluate(function () { var t = document.querySelector('#view').innerText; return ['Poker', 'Blackjack', 'Spades', 'Hearts', 'Daihinmin', 'Tien Len'].every(function (x) { return t.indexOf(x) >= 0; }); }));
  // every idea of every game, answered through the screen: well, badly, and stuck
  var talk = [], below = 0, asked = 0, slow = 0; for (var g of ['spades', 'hearts', 'daihinmin', 'tienlen']) for (id of await p.evaluate(function (g) { return Object.keys(CG.T[g].ideas); }, g)) for (k = 0; k < 3; k++) {
    var ms2 = await p.evaluate(function (a) { var T = CG.T[a.g], b = { sp: {} }; Object.keys(T.ideas).forEach(function (k) { b.sp[k] = { s: 1, due: k === a.id ? 1 : 99999, last: 1, miss: 0 }; }); App.S[T.key] = b; App.tab('games'); T.L.screen(); var t = performance.now(); document.querySelector('#gpprac').click(); return performance.now() - t; }, { g: g, id: id }); slow = Math.max(slow, ms2); if (k === 0) await shot(p, g + '-' + id);
    await p.evaluate(function (k) { var q = function (s) { return document.querySelector(s); }, c, i; if (q('#ctn')) { if (k) { q('#ctstuck').click(); q('[data-n]').click(); } else { q('#ctn').value = '3'; q('#cto').click(); } return; } if (q('[data-b]')) { document.querySelectorAll('[data-b]')[[0, 2, 5][k]].click(); return; } if (k === 2) { q('#gtstuck').click(); q('[data-n]').click(); return; }
      for (i = 0; i < 40 && q('#cggo').disabled; i++) { c = document.querySelectorAll('.cgh [data-c]:not(:disabled):not(.up)'); if (/beat|together/.test(q('#cggo').textContent)) { q('.cgh .up').click(); c = document.querySelectorAll('.cgh [data-c]:not(:disabled)'); c[(i * 5) % c.length].click(); } else c[k ? 0 : c.length - 1].click(); } if (q('#cggo').disabled) q('#cgpass').click(); else q('#cggo').click(); }, k);
    var a1 = await p.evaluate(function () { var n = document.querySelector('#gpnext'), t = document.querySelector('.panel'); return { t: t ? t.innerText : '', b: n ? n.getBoundingClientRect().bottom - innerHeight : 999, w: document.querySelector('#main').scrollWidth <= innerWidth }; }); asked++; if (a1.t.length < 45 || a1.b === 999 || !a1.w || /NaN|undefined|null|Infinity/.test(a1.t)) talk.push(g + ' ' + id + ' ' + k + ': ' + a1.t); if (a1.b > 0) below++; if (k === 0) await shot(p, g + '-' + id + '-told');
  }
  ok('every card game answer gets a reason (' + asked + ' answers through the screen)', !talk.length, talk.slice(0, 3)); ok('every reason and Next button fits the screen', !below, below); ok('a practice question is ready within 3 seconds (slowest ' + Math.round(slow) + ' ms)', slow < 3000, slow);

  // damaged saves
  var hurt3 = await p.evaluate(function () { var out = []; ['spades', 'hearts', 'daihinmin', 'tienlen'].forEach(function (g) { var T = CG.T[g], mk = function (f) { var x = JSON.parse(JSON.stringify(Object.assign(T.M.create(g, { lv: [8, 2, 2, 2] }), { miss: [], dec: [0, 0] }))); f(x); return x; };
    [null, 7, 'x', { lv: 99, games: 'a', wins: 5, sp: [], off: 4, game: 3 }, { game: mk(function (x) { x.h[0].pop(); }) }, { game: mk(function (x) { x.h[1][0] = x.h[2][0]; }) }, { game: mk(function (x) { x.cur = 9; }) }, { game: mk(function (x) { delete x.score; }) }, { game: mk(function (x) { x.ph = 'lunch'; }) }].forEach(function (s, i) { App.S[T.key] = s; try { App.tab('games'); T.L.screen(); var b = CG.st(T); if (b.game || !(b.lv >= 1 && b.lv <= 8) || b.wins > b.games) out.push(g + i); } catch (e) { out.push(g + i + e.message); } });
    App.S[T.key] = { game: mk(function () {}), lv: 4 }; if (!CG.st(T).game || CG.st(T).lv !== 4) out.push(g + ' good one lost'); App.S[T.key] = null; }); return out; });
  ok('damaged card game progress: repaired, a good game kept', !hurt3.length, hurt3);

  // house rules: switched off on the front page, and the next match obeys
  await p.evaluate(function () { App.tab('games'); CG.T.daihinmin.L.screen(); document.querySelector('[data-sw=jack]').click(); }); await shot(p, 'dh-rules'); ok('a house rule can be switched off, and the next match uses it', await p.evaluate(function () { CG.play(CG.T.daihinmin); var g = App.S.dh.game; App.back(); return g.on.jack === 0 && g.on.eight === 1 && App.S.dh.off.jack === 1; }));

  // a whole match of each by tapping, closed and reopened in the middle of a hand
  var quick = function () { if (!window._st) { window._st = window.setTimeout; window.setTimeout = function (f, t) { return window._st(f, t === 600 || t === 1100 || t === 60 ? 1 : t); }; } App.tab('games'); }, tap = function (g) {
    var q = function (s) { return document.querySelector(s); }, T = CG.T[g], G = App.S[T.key].game; if (q('#cgnext')) { if (!G) return 'end'; q('#cgnext').click(); return 'next'; } if (!G) return 'wait'; if (!T.mine(G) || (!q('[data-c]') && !q('[data-b]'))) return 'wait'; if (q('[data-b]')) { q('[data-b="' + Math.min(9, TK.count(G.h[0])) + '"]').click(); return 'bid'; }
    var a = G.ph === 'pass' ? { pass3: TK.passes(G.h[0])[0] } : G.ph === 'swap' ? { pass3: DH.gifts(G, 0)[0] } : T.M.natural(G); if (a.pass) { q('#cgpass').click(); return 'pass'; } (a.pass3 || a.cs || [a]).forEach(function (c) { var b = q('[data-c="' + c + '"]'); if (!b.classList.contains('up')) b.click(); }); if (q('#cggo').disabled) return 'STUCK ' + JSON.stringify(a) + q('#cggo').textContent; q('#cggo').click(); return G.ph === 'done' ? 'over' : 'play'; };
  for (g of ['spades', 'hearts', 'daihinmin', 'tienlen']) { await p.evaluate(function (g) { App.S[CG.T[g].key] = null; }, g); await p.evaluate(quick); await p.evaluate(function (g) { CG.play(CG.T[g]); }, g); await p.waitForTimeout(400); await shot(p, g + '-start');
    var cnt = {}, t2 = Date.now(), r1 = '', kept = null; while (Date.now() - t2 < 40000) { r1 = await p.evaluate(tap, g); cnt[r1] = (cnt[r1] || 0) + 1; if (/end|lost|STUCK/.test(r1)) break; if (r1 === 'wait') await p.waitForTimeout(4); if (r1 === 'play' && cnt.play === 5) { await shot(p, g + '-play');
      var b4 = await p.evaluate(function (g) { App.save(); return JSON.stringify(App.S[CG.T[g].key].game.h); }, g); await p.evaluate(function () { App.back(); }); b4 = await p.evaluate(function (g) { App.save(); return JSON.stringify(App.S[CG.T[g].key].game.h); }, g); await p.waitForTimeout(350); await p.reload(); await p.waitForTimeout(800); kept = b4 === await p.evaluate(function (g) { return JSON.stringify(App.S[CG.T[g].key].game.h); }, g); await p.evaluate(quick); await p.evaluate(function (g) { CG.play(CG.T[g]); }, g); await p.waitForTimeout(400); } if (r1 === 'next' && cnt.next === 1) await shot(p, g + '-next'); if (r1 === 'play' && cnt.play === 13) await shot(p, g + '-later'); }
    await shot(p, g + '-over'); ok(g + ': a whole match by tapping, the same hand waiting after closing the app', r1 === 'end' && kept === true && await p.evaluate(function (g) { var b = CG.st(CG.T[g]); return b.games === 1 && !b.game && b.rounds > 0; }, g), [r1, kept, cnt]); }
  ok('card games stay off the daily plan', !(await plan(p)).some(function (i) { return /spade|heart|crown/.test(i.k); })); ok('card games: no errors', !p.errs.length, p.errs); await p.context().close();
  }
  if (!PART || PART === 'table') { // Go, bridge, gin rummy, backgammon, liar's dice, solitaire and sudoku
  var GTS = ['GB.T', 'BB.T', 'GN.T', 'BM.T', 'LG.T', 'SG.T'], BR = require('../bridge.js'), GR = require('../gin.js'), GO = require('../go.js'), off = []; X = null;
  // bridge: legal bidding, 13 tricks, every imagined deal has the right cards, and the scores from the rule book
  for (i = 0; i < 300; i++) { G = BR.create(); while (G.ph !== 'done') { if (G.ph === 'play' && i < 60) { X = BR.E.hide(G, G.cur); q = X.h[0].concat(X.h[1], X.h[2], X.h[3], X.out).sort(function (a, b) { return a - b; }); if (q.length !== 52 || q.some(function (c, j) { return c !== j; }) || X.h[G.cur].join() !== G.h[G.cur].join()) off.push('bridge deal'); } var a2 = BR.natural(G); if (G.ph === 'bid' ? !BR.legalCall(G, a2.call) : BR.legal(G).indexOf(a2) < 0) off.push('bridge illegal'); BR.apply(G, a2); if (G.calls.length > 60) { off.push('bridge endless'); break; } } if (!G.res.none && G.won[0] + G.won[1] !== 13) off.push('bridge tricks'); }
  ok('bridge: 300 deals bid and played by the rules', !off.length, off.slice(0, 4));
  var pt = function (lv, st, x, k, v) { return BR.points({ lv: lv, st: st, x: x }, k, v); }, bs = [pt(3, 4, 0, 9, 0), pt(4, 3, 0, 10, 1), pt(2, 2, 0, 9, 0), pt(6, 4, 0, 12, 1), pt(7, 0, 0, 13, 0), pt(3, 4, 0, 7, 1), pt(4, 2, 1, 10, 0), pt(4, 2, 1, 7, 0), pt(4, 2, 1, 7, 1), pt(1, 4, 0, 7, 0), pt(2, 3, 1, 9, 1)].join();
  ok('bridge scoring matches the rule book', bs === '400,620,140,1440,1440,-200,590,-500,-800,90,870', bs);
  // gin: no card lost, no illegal end. Go: taking stones, no taking straight back
  off = []; for (i = 0; i < 150; i++) { G = GR.create(4); for (k = 0; k < 400 && G.ph !== 'done'; k++) { GR.apply(G, GR.natural(G)); q = G.h[0].concat(G.h[1], G.S, G.P); if (q.length !== 52 || q.some(function (c, j) { return q.indexOf(c) !== j; })) off.push('gin cards'); } if (G.ph !== 'done') off.push('gin endless'); }
  ok('gin rummy: 150 hands, no card lost, every hand ends', !off.length, off.slice(0, 4));

  p = await open(saves.old()); await p.evaluate(function () { App.tab('games'); }); await p.waitForTimeout(100);
  ok('the Games page lists every game, in four groups', await p.evaluate(function () { var t = Array.from(document.querySelectorAll('[data-g] .gn')).map(function (x) { return x.textContent; }); return document.querySelectorAll('.gicons').length === 4 && t.length === 20 && ['Catan', 'Go', 'Backgammon', 'Xiangqi', 'Blackjack', 'Poker', 'Spades', 'Hearts', 'Bridge', 'Gin rummy', 'Daihinmin', 'Tien Len', 'Liar’s dice', 'Sudoku', 'Solitaire', 'The House', 'Quick Math', 'Street Smarts', 'Outside the Box', 'Endless mix'].every(function (n, i) { return t[i] === n; }); }));
  var dead = await p.evaluate(async function () { var bad = []; for (var i = 0; i < 20; i++) { App.tab('games'); var b = document.querySelector('[data-g="' + i + '"]'), n = b.innerText; b.click(); await new Promise(function (r) { setTimeout(r, 120); }); if (document.querySelector('#view .gicons') || !document.querySelector('#view').children.length) bad.push(n); App.closeModal(); } return bad; }); ok('every icon on the Games page opens its game', !dead.length && !p.errs.length, [dead, p.errs]);

  // every idea, answered through the screen: with the choices, then by tapping about
  var arm = function () { window._hit = function (e) { var b = e.getBoundingClientRect(); e.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: b.left + Math.random() * b.width, clientY: b.top + Math.random() * b.height })); }; }; await p.evaluate(arm);
  var tell = [], low = 0, many = 0, wait = 0; for (g of GTS) for (id of await p.evaluate(function (g) { return Object.keys(eval(g).ideas); }, g)) for (k = 0; k < 2; k++) {
    wait = Math.max(wait, await p.evaluate(function (a) { var T = eval(a.g), b = { sp: {} }; Object.keys(T.ideas).forEach(function (k) { b.sp[k] = { s: 1, due: k === a.id ? 1 : 99999, last: 1, miss: 0 }; }); App.S[T.key] = b; App.tab('games'); T.L.screen(); var t = performance.now(); document.querySelector('#gpprac').click(); return performance.now() - t; }, { g: g, id: id }));
    if (!k) await shot(p, g.replace('.T', '-') + id); a1 = await p.evaluate(async function (k) { var hit = window._hit, q = function (s) { return document.querySelector('#main ' + s); }, i, w = function () { return new Promise(function (r) { setTimeout(r, 4); }); }; if (!k) { (q('#ctstuck') || q('#gtstuck') || { click: function () {} }).click(); if (q('[data-n]')) q('[data-n]').click(); } else if (q('#ctn')) { q('#ctn').value = '3'; q('#cto').click(); }
      for (i = 0; i < 8000 && !q('#gpnext'); i++) { var go = q('.gpq #cggo:not([disabled])'), c = document.querySelectorAll('#main .gpq button:not([disabled]):not(#gtstuck):not(#bgu),#main .gpq [data-p],#main .gpq [data-i],#main .gpq [data-t],#main .gpq [data-f],#main .gpq [data-s],#main .gpq [data-w],#main .gob'), e = go && i % 2 ? go : c[Math.floor(Math.random() * c.length)]; if (e) hit(e); if (i % 50 === 49) await w(); }
      await w(); var n = q('#gpnext'), t = q('.panel'); return { t: t ? t.innerText : '', b: n ? n.getBoundingClientRect().bottom - innerHeight : 999, w: document.querySelector('#main').scrollWidth <= innerWidth }; }, k);
    many++; if (a1.t.length < 45 || a1.b === 999 || !a1.w || /NaN|undefined|null|Infinity/.test(a1.t)) tell.push(g + ' ' + id + ' ' + k + ' ' + a1.b + ': ' + a1.t); if (a1.b > 0) { low++; tell.low = (tell.low || '') + ' ' + g + ' ' + id + ' ' + Math.round(a1.b); } if (!k) await shot(p, g.replace('.T', '-') + id + '-told'); }
  ok('every answer gets a reason (' + many + ' answers through the screen)', !tell.length, tell.slice(0, 4)); ok('every reason and Next button fits the screen', !low, tell.low); ok('a practice question is ready within 3.5 seconds (slowest ' + Math.round(wait) + ' ms)', wait < 3500, wait);

  // damaged saves: nothing half-broken is ever opened, and a good match is kept
  hurt3 = await p.evaluate(function (GTS) { var out = []; GTS.concat('SUB').forEach(function (g) { var su = g === 'SUB', T = eval(su ? 'SD' : g), key = su ? 'su' : T.key, L = T.L, mk = function (f) { var x = su ? T.make(1) : T.create(function () { return 2; }, L.st()); if (!su) { x.miss = []; x.dec = [0, 0]; } x = JSON.parse(JSON.stringify(x)); f(x); return x; }, keys = Object.keys(mk(function () {}));
    var bad = [null, 7, 'x', { lv: 99, games: 'a', wins: 5, sp: [], box: 4, game: 3 }, { box: [null, 3, { id: 'zz' }, { id: Object.keys(L.ideas || T.ideas || T.IDEAS)[0], s: 1, due: 1, day: 1, g: { h: 4 } }] }]; keys.forEach(function (k) { [undefined, null, 'x', -7, [], {}].forEach(function (v) { bad.push({ game: mk(function (x) { if (v === undefined) delete x[k]; else x[k] = v; }) }); }); });
    bad.forEach(function (s, i) { App.S[key] = s; try { App.tab('games'); var b = L.st(); L.screen(); if (!(b.lv >= 0 && b.lv <= 8) || b.wins > b.games) out.push(g + i); if (b.game) { L.enter(); if (!document.querySelector('#view').children.length) out.push(g + i + ' blank'); } } catch (e) { out.push(g + ' ' + (i < 5 ? i : keys[Math.floor((i - 5) / 6)] + (i - 5) % 6) + ' ' + e.message); } App.closeModal(); });
    App.S[key] = { game: mk(function () {}), lv: 3 }; if (!L.st().game || L.st().lv !== 3) out.push(g + ' good one lost'); App.S[key] = null; }); return out; }, GTS);
  await p.waitForTimeout(400); ok('damaged progress in every game: repaired, a good game kept', !hurt3.length && !p.errs.length, [hurt3.slice(0, 6), p.errs.slice(0, 2)]);

  // whole matches by tapping, with the app closed and reopened in the middle. The bots think less here, or it would take an hour
  var fast = function () { if (window._st) return; window._st = window.setTimeout; window.setTimeout = function (f, t) { return window._st(f, t >= 40 && t <= 1500 ? 1 : t); }; var pr = CS.price; CS.price = function (E, G, q, a, n, ms) { return pr(E, G, q, a, Math.min(n, 8), 5); }; };
  var match = async function (a) { var T = eval(a.g), b = T.L.st(), w = function (ms) { return new Promise(function (r) { window._st(r, ms); }); }, n = 0, wide = 0, t0 = performance.now(), $q = function (s) { return document.querySelector('#main ' + s); };
    while (performance.now() - t0 < 40000) { if (document.querySelector('#modal').children.length) App.closeModal(); if (document.querySelector('#main').scrollWidth > innerWidth) wide++;
      if ($q('#cgnext')) { if (!b.game) return { end: 1, n: n, wide: wide, games: b.games }; App.S.session.sinceBreak = 0; $q('#cgnext').click(); await w(5); continue; } var d = $q('.ctact'); if (!d || !d.children.length || !b.game || !T.mine(b.game)) { await w(3); continue; } if (a.stop && n >= a.stop) { App.save(); return { half: 1, n: n, g: JSON.stringify(b.game) }; }
      var c = Array.from(document.querySelectorAll('#main .ctact button:not([disabled]),#main svg [data-p],#main svg [data-i],#main .gob,#main [data-t]')).filter(function (e) { return n > a.quit || ['goq', 'soq'].indexOf(e.id) < 0; }), go = d.querySelector('#cggo:not([disabled]),.primary:not([disabled])') || (n > a.quit && $q('#goq,#soq')); if (!c.length) { await w(3); continue; } n++; if (a.g === 'BM.T' && b.game.ph === 'move' && !go) { BG.choose(b.game.b, b.game.dice[0], b.game.dice[1], 4).m.forEach(function (m) { m.slice(0, 2).forEach(function (x) { var y = document.querySelector('#main svg [data-p="' + x + '"]'); if (y) window._hit(y); }); }); await w(1); continue; } var e = go && Math.random() < .5 ? go : c[Math.floor(Math.random() * c.length)]; window._hit(e); await w(1); }
    return { n: n, wide: wide, left: $q('').innerText.slice(0, 200) }; };
  for (g of GTS) { await p.evaluate(arm); await p.evaluate(fast); await p.evaluate(function (g) { var T = eval(g); App.S[T.key] = null; App.tab('games'); GT.play(T); }, g); var m1 = await p.evaluate(match, { g: g, stop: 6, quit: 60 }), same = false; if (m1.half) { await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(800); var g2 = await p.evaluate(function (g) { var x = eval(g).L.st().game; return x ? JSON.stringify(x) : ''; }, g), eq = function (x, y) { return JSON.stringify(Object.keys(x).sort().map(function (k) { return k === 'shown' ? 0 : [k, x[k]]; }).filter(Boolean)) === JSON.stringify(Object.keys(y).sort().map(function (k) { return k === 'shown' ? 0 : [k, y[k]]; }).filter(Boolean)); }; same = !!g2 && eq(JSON.parse(m1.g), JSON.parse(g2)); }
    await p.evaluate(arm); await p.evaluate(fast); await p.evaluate(function (g) { App.tab('games'); GT.play(eval(g)); }, g); await shot(p, g.replace('.T', '') + '-play'); var m2 = await p.evaluate(match, { g: g, quit: 60 }); await shot(p, g.replace('.T', '') + '-over'); ok(g.replace('.T', '') + ': a whole match by tapping, the same game waiting after closing the app', m2.end && m2.games === 1 && !m2.wide && same, [m1.n, m2, same, same ? '' : String(m1.g).slice(0, 150)]); }

  await p.evaluate(function () { App.S.so = null; App.tab('games'); GT.play(SG.T); }); await p.waitForTimeout(500); await p.click('#soh'); await p.waitForTimeout(600); await shot(p, 'SG-hint'); var hinted = await p.evaluate(function () { return /[a-z]/.test(document.querySelector('#main .ldn').innerText); }); await p.click('#main [data-s]'); await p.waitForTimeout(500); await p.click('#sou'); await p.waitForTimeout(500); ok('solitaire: hint and undo buttons work', hinted && await p.evaluate(function () { var G = App.S.so.game; return G.S.length === 24 && G.W.length === 0 && G.hist.length === 0; }));
  var sud = []; for (var lvl of [1, 4, 8]) { sud.push(await p.evaluate(async function (lvl) { App.S.su = { lv: lvl }; App.tab('games'); SD.play(); var w = function () { return new Promise(function (r) { setTimeout(r, 0); }); }, n = 0, G = SD.L.st().game, end = SU.solve(G.q, 1)[0]; if (lvl === 1) { for (var c = 0; c < 81; c++) if (!G.g[c]) { document.querySelector('#main [data-x="' + c + '"]').click(); document.querySelector('#main [data-k="' + end[c] + '"]').click(); } } else while (SD.L.st().game && n++ < 900) { document.querySelector('#main #sdh').click(); if (n % 30 === 0) await w(); } return !SD.L.st().game && !!document.querySelector('#main #cgnext') && SD.L.st().games === 1 ? '' : 'level ' + lvl + ' after ' + n; }, lvl)); await shot(p, 'SD-' + lvl); }
  ok('sudoku: a puzzle solved by tapping, and hints alone prove the way through levels 4 and 8', !sud.join(''), sud);
  // a weak move: take it back, the second try doesn't count, and it comes back tomorrow to play again
  off = []; for (g of ['CG.T.spades', 'CG.T.hearts', 'CG.T.daihinmin', 'CG.T.tienlen'].concat(GTS)) { r1 = await p.evaluate(async function (g) { var T = eval(g), b, w = function (ms) { return new Promise(function (r) { window._st(r, ms); }); }, real = T.coach, n = 0, dec; App.S[T.key] = null; App.tab('games'); b = T.L.st(); T.coach = function () { var j = real.apply(T, arguments); if (j) { j.credit = 0; j.trivial = false; } return j; }; GT.play(T);
      while (n++ < 12000 && !document.querySelector("#cgback")) { if (document.querySelector('#cgnext')) document.querySelector('#cgnext').click(); var c = document.querySelectorAll('#main .ctact button:not([disabled]):not(#goq):not(#soq):not(#soh):not(#sou):not(#sow),#main svg [data-p],#main .gob,#main [data-t]'), go = document.querySelector('#main #cggo:not([disabled])'); if (c.length) window._hit(go && n % 2 ? go : c[Math.floor(Math.random() * c.length)]); if (n % 4 === 0) await w(1); } T.coach = real; if (T.noback) return b.box.length ? '' : 'nothing kept'; if (!document.querySelector('#cgback')) return 'no take back'; dec = b.game.dec[1]; document.querySelector('#cgback').click(); if (!b.game.redo || b.game.dec[1] !== dec || !T.mine(b.game)) return 'take back'; if (b.box.length < 1) return 'not kept';
      b.game = null; b.box.forEach(function (x) { x.due = 1; x.day -= 1; }); App.S[T.key] = JSON.parse(JSON.stringify(b)); App.tab('games'); if (!Array.from(document.querySelectorAll('.gicon')).some(function (e) { return e.innerText.indexOf(T.name) === 0 && /replay/.test(e.innerText); })) return 'no mark on the Games page'; T.L.enter(); return /yesterday|days ago/i.test(document.querySelector('#view').innerText) ? '' : 'no replay ' + document.querySelector('#view').innerText.slice(0, 80); }, g); if (r1) off.push(g + ': ' + r1); }
  ok('a weak move can be taken back, isn’t counted twice, and comes back the next day', !off.length, off); ok('these games: no errors', !p.errs.length, p.errs); await p.context().close();
  }
  if (!PART || PART === 'learn') { // the Markets way of teaching, in chess, xiangqi, poker, math and words
  p = await open(saves.old());
  // every idea: asks, grades its own answer right, offers one right choice, gives a reason for each wrong one, and says nothing broken
  for (var sk of ['chess', 'xq', 'poker', 'math', 'words']) {
    var ideas = await p.evaluate(function (k) {
      var s = LN.SETS[k], m = LN.st(k), bad = [], asked = 0;
      s.ideas.forEach(function (i) { for (var j = 0; j < { words: 1, chess: 2, xq: 2 }[k] || j < 8 && !/words|chess|xq/.test(k); j++) {
        try {
          var qi = s.pick ? s.pick(i.id, m, false) : 'g', d = s.make(i.id, qi, 1 + j % 5, m), ch = null, t; asked++;
          if (d.kind === 'board') d.mount(document.createElement('div'), function () {});
          if (d.kind === 'num') { ch = MK.choicesFor(d); if (!ML.gradeNum(d, String(d.a)).ok) bad.push([i.id, 'own answer marked wrong', d.a]); }
          else { if (d.kind === 'word' && !d.check(d.full.split(' or ')[0]).ok) bad.push([i.id, 'own answer marked wrong', d.full]); if (k !== 'words' || j === 0) ch = (typeof d.opts === 'function' ? d.opts() : d.opts).map(function (o) { return { t: o[0], ok: o[1], why: typeof o[2] === 'function' ? o[2]() : o[2] }; }); }
          if (ch.filter(function (c) { return c.ok; }).length !== 1 || ch.length < 2 || new Set(ch.map(function (c) { return c.t; })).size !== ch.length) bad.push([i.id, 'choices', ch.map(function (c) { return c.t; })]);
          if (ch.some(function (c) { return !c.ok && !c.why; })) bad.push([i.id, 'a wrong choice without a reason']);
          t = [d.q, d.full, (d.steps || []).join('|'), d.show || '', JSON.stringify(ch), s.example && j === 0 ? s.example(i, { qi: qi }) : '', i.teach].join(' ## '); if (/NaN|undefined|Infinity|\[object/.test(t)) bad.push([i.id, 'broken text', t.slice(0, 200)]);
        } catch (e) { bad.push([i.id, 'crash', e.message]); }
      } });
      return { bad: bad, n: s.ideas.length, asked: asked };
    }, sk);
    ok(sk + ': all ' + ideas.n + ' ideas ask, grade and explain (' + ideas.asked + ' questions)', !ideas.bad.length && ideas.n >= 10, ideas.bad.slice(0, 5));
  }
  var boards = await p.evaluate(function () { // every position, turned every way: the answer is still a legal move, and a mate is still a mate
    var c = LN.SETS.chess.check, bad = [], n = 0; c.T.forEach(function (t) { if (t[0] !== 'danger') c.pool(t[0]).forEach(function (id) { for (var v = 0; v < (c.canTurn(c.puz(id).fen) ? 4 : 1); v++) { try { var x = c.view(id + ':' + v), g = new Chess(x.fen); n++; x.sol.forEach(function (s) { if (!g.move(s)) throw new Error('illegal ' + s); }); if (/#$/.test(x.sol[x.sol.length - 1]) && !g.in_checkmate()) throw new Error('not mate'); } catch (e) { bad.push([id, v, e.message]); } } }); });
    var x = LN.SETS.xq.check, P = x.pools(), nx = 0; Object.keys(P).forEach(function (k) { if (k !== 'danger' && k !== 'none') P[k].forEach(function (id) { for (var v = 0; v < 4; v++) { var z = x.view(id + ':' + v); nx++; var s = z.s || { b: z.b, turn: z.turn }; if (z.sol && !XQE.legal(XQE.clone(s.b ? s : z)).some(function (m) { return m.f === z.sol[0].f && m.t === z.sol[0].t; })) bad.push(['xq', id, v]); } }); });
    return { bad: bad, n: n, nx: nx, mined: CHESS_POS.length }; });
  ok('every position is legal turned all ways (' + boards.n + ' chess, ' + boards.nx + ' xiangqi)', !boards.bad.length && boards.n > 400, boards.bad.slice(0, 5));
  ok('the new chess positions are all there: ' + boards.mined, boards.mined >= 80, boards.mined);

  // through the screen: miss it, read why, see it again in a few questions, and tomorrow
  await p.evaluate(function () { Object.keys(LN.SETS).forEach(function (k) { var s = LN.SETS[k], mk = s.make; s.make = function () { return window.__d = mk.apply(s, arguments); }; }); }); // keep the question on screen in reach
  var only = function (a) { var k = a[0], m = LN.st(k), t = ML.dayNo(); m.ideas = {}; m.ideas[a[1]] = { s: 1, due: t, last: t - 3, first: t - 9, n: 2, bad: 0 }; m.redo = []; m.newN = 99; App.tab('home'); LN.learn(k); };
  var read = function (k) { var q = function (s) { return document.querySelector('#main ' + s); }, m = App.S.learn[k]; return { fb: (q('#fb') || {}).textContent || '', cls: (q('#fb') || {}).innerHTML || '', ideas: m.ideas, redo: m.redo.length, t: ML.dayNo(), correct: m.correct, answered: m.answered, ch: document.querySelectorAll('#main #aw [data-k]').length }; };
  await p.evaluate(only, ['poker', 'price']); await shot(p, 'ln-poker-q'); ok('the answer box is covered by the leftover-text fix', await p.evaluate(function () { return document.querySelector('#main #ans').hasAttribute('data-ans'); })); await p.fill('#ans', '77'); await p.click('#chk'); await shot(p, 'ln-poker-miss');
  var r1 = await p.evaluate(read, 'poker'); ok('a typed miss names the mistake, comes back this session and tomorrow', /You said 77/.test(r1.fb) && /pot/.test(r1.fb) && r1.ideas.price.due === r1.t + 1 && r1.redo === 1, r1);
  await p.waitForTimeout(420); await p.click('#nq'); var again = false; for (i = 0; i < 6 && !again; i++) { await p.evaluate(function () { var g = document.querySelector('#main #gotb'); if (g) g.click(); }); again = await p.evaluate(function () { return /Second try/i.test(document.querySelector('#main .eyebrow').textContent); }); if (!again) { await p.waitForTimeout(420); await p.click('#stuck'); if (i === 0) await shot(p, 'ln-poker-stuck'); await p.click('#aw [data-k="0"]'); await p.waitForTimeout(420); await p.click('#nq'); } }
  ok('the missed idea is asked again within a few questions', again);
  await p.evaluate(only, ['math', 'tip']); await p.click('#stuck');
  r1 = await p.evaluate(function () { var m = App.S.learn.math, c0 = m.correct, t = ML.dayNo(), d = window.__d; document.querySelectorAll('#main #aw [data-k]').forEach(function (b) { if (ML.gradeNum(d, b.textContent.replace(/[^0-9.]/g, '')).ok && m.correct === c0) b.click(); }); return { c: m.correct - c0, r: m.ideas.tip, t: t }; });
  ok('right from the choices counts half and repeats the same wait', r1 && r1.c === .5 && r1.r.s === 1 && r1.r.due === r1.t + 3, r1);

  // chess on the board: a wrong move is explained, the right one counts
  var chessMove = async function (right) { var mv = await p.evaluate(function (right) {
      var m = LN.st('chess'), t = ML.dayNo(); m.ideas = {}; m.ideas[right ? 'up' : 'free'] = { s: 1, due: t, last: t - 3, first: t - 9, n: 2, bad: 0 }; m.redo = []; m.newN = 99; App.tab('home'); LN.learn('chess'); var z = window.__d.puzzle, g = new Chess(z.fen), sol = g.move(z.sol[0]); g.undo();
      if (right) return [sol.from, sol.to]; var rs = ENG.rootScoresTimed(new Chess(z.fen), 2, 500).sort(function (a, b) { return a.score - b.score; }).filter(function (r) { return !/[+=]/.test(r.move.san); })[0].move; return [rs.from, rs.to];
    }, right); if (!right) await shot(p, 'ln-chess-q'); await p.click('#main [data-sq="' + mv[0] + '"]'); await p.click('#main [data-sq="' + mv[1] + '"]'); await p.waitForSelector('#nq'); return p.evaluate(read, 'chess'); };
  r1 = await chessMove(false); await shot(p, 'ln-chess-miss'); ok('a wrong chess move says what it lets them do, then the right move', /You played .+; it’s /.test(r1.fb) && /How it works/i.test(r1.fb) && r1.ideas.free.due === r1.t + 1 && r1.ideas.free.s === 0, r1);
  r1 = await chessMove(true); await shot(p, 'ln-chess-right'); ok('the right chess move moves the idea on to 7 days', r1.ideas.up.s === 2 && r1.ideas.up.due === r1.t + 7, r1.ideas);
  await p.evaluate(only, ['chess', 'forkn']); await p.click('#stuck'); await shot(p, 'ln-chess-stuck'); await p.evaluate(only, ['xq', 'mateR']); await p.click('#stuck'); ok('xiangqi gives choices when stuck', (await p.evaluate(read, 'xq')).ch >= 2); await p.click('#aw [data-k="1"]'); await shot(p, 'ln-xq');
  await p.evaluate(function () { var w = LN.SETS.words.ORDER[5]; return w; }).then(function (w) { return p.evaluate(only, ['words', w]); }); await shot(p, 'ln-words-q'); await p.fill('#ans', 'a kind of soup'); await p.click('#chk'); if (!await p.evaluate(function () { return !!document.querySelector('#nq'); })) await p.click('#chk'); await shot(p, 'ln-words-miss'); ok('a wrong word gets the meaning back', (await p.evaluate(read, 'words')).fb.length > 40);

  // the first tests for words and math, on the screen
  for (var bk of ['math', 'words']) {
    await p.evaluate(function (k) { App.tab('home'); App.baseline(k); }, bk); await shot(p, 'ln-' + bk + '-test'); await p.click('#blgo'); var bn = 0; while (bn < 30 && await p.evaluate(function () { return !!document.querySelector('#main #stuck'); })) { bn++; await p.waitForTimeout(60); await p.click('#main #stuck'); await p.waitForTimeout(420); await p.click('#main #nq'); }
    await shot(p, 'ln-' + bk + '-report'); var bl = await p.evaluate(function (k) { return { n: App.baselines(k).length, aim: LN.st(k).aim, txt: document.querySelector('#main').textContent }; }, bk); ok(bk + ' first test: ' + bn + ' questions, saved, sets the level', bl.n === 1 && bl.aim >= 1 && bl.aim <= 2 && bn >= 10 && !/NaN|undefined/.test(bl.txt), [bl.n, bl.aim, bn]);
  }
  await p.evaluate(function () { App.tab('home'); LN.screen('chess'); }); await shot(p, 'ln-remember'); ok('What you remember opens, with the first test on it', await p.evaluate(function () { return /Then and now/.test(document.querySelector('#main').textContent); }));

  // no choice may give itself away: the answer is as often the lowest as the highest, written like the others, and board choices never say check
  var g = await p.evaluate(function () {
    var out = { bad: [], rank: {}, board: [], word: {} }, r, plain = function (h) { return String(h).replace(/<[^>]+>/g, ''); };
    function numbers(name, texts) { // texts: the right one first
      var v = texts.map(function (t) { return parseFloat(plain(t).replace(/[^0-9.\-]/g, '')); }), dp = texts.map(function (t) { return (plain(t).match(/\.\d+/) || [''])[0].length; }), k = out.rank[name] = out.rank[name] || [0, 0, 0, 0];
      if (texts.length !== 4 || new Set(texts.map(plain)).size !== 4 || new Set(dp).size > 1) out.bad.push([name, texts.map(plain)]);
      k[v.filter(function (x) { return x < v[0]; }).length]++;
    }
    var first = function (o) { return o.filter(function (x) { return x.ok; }).concat(o.filter(function (x) { return !x.ok; })).map(function (x) { return x.t; }); };
    for (r = 0; r < 30; r++) {
      Object.keys(ML.D).forEach(function (k) { var d = ML.D[k](1 + r % 5); if (d.kind === 'num') numbers('Markets', first(MK.choicesFor(d))); });
      [MM.GEN, MM.STOCK].forEach(function (G) { Object.keys(G).forEach(function (k) { numbers('Quick Math', first(G[k](1 + r % 5).o)); }); });
      for (var j = 0; j < 5; j++) ['betmath', 'implied'].forEach(function (k) { var q = PK.GEN[k](1 + r % 8); if (q.num) numbers('poker', [q.ans].concat(q.opts.filter(function (o) { return o !== q.ans; }))); });
    }
    ['chess', 'xq'].forEach(function (k) { var s = LN.SETS[k]; s.ideas.forEach(function (i) { var d = s.make(i.id, s.pick ? s.pick(i.id, LN.st(k), false) : 'g', 2, LN.st(k)); if (d.kind !== 'board') return; d.mount(document.createElement('div'), function () {}); d.opts().forEach(function (o) { if (/check|[+#]/i.test(o[0])) out.board.push([i.id, o[0]]); }); }); });
    [['Markets', MK.Q, 3], ['Think', TH.Q, 2]].forEach(function (b) { var n = 0; b[1].forEach(function (q) { var l = q[b[2]].map(function (t) { return t.length; }); if (l[0] > Math.max.apply(0, l.slice(1))) n++; }); out.word[b[0]] = Math.round(100 * n / b[1].length); });
    out.word.Street = Math.round(100 * STREET.filter(function (x) { return x[4].length > Math.max(x[5].length, x[6].length); }).length / STREET.length); return out; });
  ok('number choices: four different ones, all written alike', !g.bad.length, g.bad.slice(0, 5));
  Object.keys(g.rank).forEach(function (k) { var t = g.rank[k].reduce(function (a, b) { return a + b; }), sh = g.rank[k].map(function (n) { return Math.round(100 * n / t); }); ok(k + ' numbers: the answer is lowest to highest ' + sh.join(', ') + '% of the time', t < 60 || sh.every(function (x) { return x >= 12 && x <= 38; }), sh); });
  ok('chess and xiangqi choices never say check or checkmate', !g.board.length, g.board.slice(0, 5));
  ok('word choices: the right one is the longest no more than 4 times in 10', Object.keys(g.word).every(function (k) { return g.word[k] <= 40; }), g.word);

  // Quick Math: typed first, choices count half, the clock ends a question
  await p.evaluate(function () { App.S.math = null; App.tab('home'); MM.st().lv = 3; MM.drill({ allTimed: true }); }); await shot(p, 'ln-quickmath-q');
  ok('Quick Math asks you to type first, no choices showing', await p.evaluate(function () { return !!document.querySelector('#main #ans') && !document.querySelector('#main #aw [data-k]'); }));
  await p.click('#stuck'); await shot(p, 'ln-quickmath-stuck'); await p.evaluate(function () { var d = window.__d; [].some.call(document.querySelectorAll('#main #aw [data-k]'), function (b) { if (ML.gradeNum(d, b.textContent.replace(/[^0-9.]/g, '')).ok) { b.click(); return true; } }); });
  await p.waitForSelector('#nq'); ok('Quick Math: right from the choices is not a full point, and the shortcut shows', await p.evaluate(function () { return MM.st().n === 1 && MM.st().ok === 0 && /Shortcut:/.test(document.querySelector('#fb').textContent); }));
  await p.waitForTimeout(420); await p.click('#nq'); ok('Quick Math: the timed question shows its clock', await p.evaluate(function () { return /\d+ s/.test((document.querySelector('#main #clk') || {}).textContent || ''); })); await shot(p, 'ln-quickmath-clock');
  await p.evaluate(function () { App.tab('home'); App.screen('t', function (v) { v.innerHTML = '<div id="q"></div>'; LN.question(v.firstChild, 'math', LN.SETS.math.make('tip', 'g', 1), { eyebrow: '', end: '', clock: 1 }, function (c) { window.__c = c; return {}; }, function () {}); }); });
  await p.waitForSelector('#nq'); ok('Quick Math: out of time counts as a miss and shows the answer', await p.evaluate(function () { return window.__c === 0 && /Time’s up/.test(document.querySelector('#fb').textContent); }));

  // poker drills: a number is typed, choices only when stuck
  var pk = async function (how) { await p.evaluate(function () { App.tab('home'); App.S.poker.level = 8; PK.drills(); }); var n = 0; while (n++ < 40 && !await p.evaluate(function () { return !!document.querySelector('#main #ob #ans'); })) { await p.evaluate(function () { App.back(); PK.drills(); }); }
    var t = await p.evaluate(function () { return App.S.poker.total; }); if (how === 'type') { await shot(p, 'ln-pokerdrill-q'); await p.fill('#ans', '987'); await p.click('#chk'); } else { await p.click('#stuck'); await shot(p, 'ln-pokerdrill-stuck'); await p.click('#ob [data-i="0"]'); }
    await p.waitForTimeout(100); return p.evaluate(function (t) { return { n: App.S.poker.total - t, fb: document.querySelector('#main #fb').textContent, k: document.querySelectorAll('#main #ob [data-i]').length }; }, t); };
  r1 = await pk('type'); ok('poker drill: a typed miss is counted once and says your number and the right one', r1.n === 1 && /You said 987; it’s/.test(r1.fb), r1);
  r1 = await pk('stuck'); ok('poker drill: stuck gives choices, and picking one ends the question', r1.n === 1 && r1.k >= 4 && r1.fb.length > 20, r1);

  // more playing than answering: half the day or more is real games, they keep their place, and the coach is short unless you slip
  await p.context().close(); p = await open(saves.old());
  var pd = await p.evaluate(function () { return [10, 15, 20, 30].map(function (g) { App.S.pace.goal = g; App.S.pace.plan = null; var t = 0, y = 0; PC.plan().items.forEach(function (i) { if (i.kind === 'level') return; t += i.mins; if (i.kind === 'play') y += i.mins; }); return Math.round(100 * y / t); }); });
  ok('half of the day or more is real games, at 10, 15, 20 and 30 minutes: ' + pd.join(', ') + '%', pd.every(function (x) { return x >= 50; }), pd);
  await p.evaluate(function () { App.S.pace.goal = 15; App.S.pace.plan = null; App.S.chess.ind = false; App.S.chess.live = null; App.S.chess.lastMy = 'b'; PC.plan().items.forEach(function (i) { if (i.kind !== 'play') i.done = 1; }); App.S.pace.plan.items = App.S.pace.plan.items.filter(function (i) { return i.kind !== 'play'; }).concat([{ k: 'chess', kind: 'play', label: 'Play chess: Rookie bot', why: 'A real game. The coach speaks up when a move costs you.', target: 1, mins: 8, n: 0, ok: 0, s: 0 }]); App.tab('home'); });
  await shot(p, 'play-today'); await p.click('#go'); await p.click('[data-sq=e2]'); await p.click('[data-sq=e4]');
  var turn = function (n) { return p.waitForFunction(function (n) { var L = App.S.chess.live; return L && L.h.length === n; }, n, { timeout: 15000 }); }; await turn(2); await p.waitForTimeout(100); await shot(p, 'play-chess');
  r1 = await p.evaluate(function () { return { co: document.querySelector('#co').textContent, open: !!document.querySelector('#co .why[open]'), done: PC.isDone(PC.cur()) }; }); ok('a good move gets one word, the reason folds away, and the game isn’t over after a good move', /Why/.test(r1.co) && !r1.open && !r1.done, r1);
  var h0 = await p.evaluate(function () { return App.S.chess.live.h.join(); }); await p.click('#qpn'); await p.waitForTimeout(400); await p.click('[data-sw=math]'); await p.waitForTimeout(500);
  await p.click('#qpn'); await p.waitForTimeout(400); await p.click('[data-sw=chess]'); await p.waitForTimeout(500); var same = function () { return p.evaluate(function (h) { var m = document.querySelector('#mv'); return App.S.chess.live.h.join() === h && !!m && h.split(',').every(function (x) { return m.textContent.indexOf(x) >= 0; }); }, h0); };
  ok('Switch and back: the same chess position', await same()); await p.click('#bk'); await p.waitForTimeout(500); await p.click('#go'); await p.waitForTimeout(500); ok('leaving and Continue: the same chess position', await same());
  await p.click('[data-sq=d1]'); await p.click('[data-sq=h5]'); await p.waitForTimeout(100); var hd = await p.evaluate(function () { return App.S.chess.live.h.length; }); await p.evaluate(function () { App.tab('home'); App.botGame('chess').go(); }); await turn(4); ok('leaving while the bot thinks: your move is kept and the bot answers when you’re back', hd === 3);
  await p.evaluate(function () { App.S.chess.live = { lv: 1, my: 'w', casual: false, help: 0, h: ['f3', 'e5'], log: [] }; App.tab('home'); PC.items().slice(-1)[0].n = 0; }); await p.click('#go'); await p.waitForTimeout(400); await p.click('[data-sq=g2]'); await p.click('[data-sq=g4]'); await p.waitForFunction(function () { return /mistake|blunder|\?|checkmate/i.test(document.querySelector('#co').textContent); }, null, { timeout: 15000 }); await shot(p, 'play-mistake');
  ok('a bad move gets the full reason', await p.evaluate(function () { return document.querySelector('#co').textContent.length > 60; }));
  await p.waitForTimeout(1500); await p.evaluate(function () { if (!document.querySelector('#dn')) document.querySelector('#rs').click(); }); await p.waitForSelector('#dn'); ok('the game ending finishes the Play item', await p.evaluate(function () { return PC.isDone(PC.items().slice(-1)[0]) && !App.S.chess.live; })); await p.click('#dn'); await p.waitForTimeout(500);
  // poker: the same cards and chips after leaving, and a set number of hands
  await p.evaluate(function () { App.closeModal(); App.S.poker.live = null; App.S.pace.plan.items.push({ k: 'poker', kind: 'play', label: 'Play 8 poker hands', why: 'x', target: 8, mins: 60, n: 0, ok: 0, s: 0 }); App.tab('home'); }); await p.click('#go'); await p.waitForTimeout(1200); await p.waitForSelector('#act [data-a]'); await shot(p, 'play-poker');
  var t1 = await p.evaluate(function () { return document.querySelector('#tbl').textContent; }); await p.click('#qpn'); await p.waitForTimeout(400); await p.click('[data-sw=math]'); await p.waitForTimeout(400); await p.click('#qpn'); await p.waitForTimeout(400); await p.click('[data-sw=poker]'); await p.waitForTimeout(400);
  ok('Switch and back: the same poker hand and chips', t1 === await p.evaluate(function () { return document.querySelector('#tbl').textContent; }), t1);
  for (i = 0; i < 60 && await p.evaluate(function () { return PC.items().slice(-1)[0].n < 8; }); i++) { await p.evaluate(function () { var b = document.querySelector('#nh,#rm,[data-a=fold],[data-a=check]'); if (b) b.click(); }); await p.waitForTimeout(250); }
  await p.waitForSelector('#nh'); await p.click('#nh'); await p.waitForTimeout(500); await shot(p, 'play-poker-done'); r1 = await p.evaluate(function () { var i = PC.items().slice(-1)[0]; return [i.n, PC.isDone(i), document.querySelector('#modal').textContent, i.all]; }); ok('8 hands finish the poker item', r1[0] === 8 && r1[1] && r1[3] >= 4, r1);
  // xiangqi, and damaged half-played games
  r1 = await p.evaluate(async function () { App.closeModal(); var m = XQE.legal(XQE.start())[5]; App.S.xq.live = { lv: 1, guided: true, h: [[m.f, m.t]], log: [] }; App.tab('home'); App.botGame('xq').go(); for (var i = 0; i < 60 && App.S.xq.live.h.length < 2; i++) await new Promise(function (r) { setTimeout(r, 100); }); return [App.S.xq.live.h.length, App.S.xq.live.h[0].join() === m.f + ',' + m.t]; }); ok('xiangqi goes on from the move you left', r1[0] === 2 && r1[1], r1); await shot(p, 'play-xq');
  r1 = await p.evaluate(function () { var bad = [], junk = [5, 'x', [], {}, { lv: 99, my: 'w', h: ['e4'], M: {} }, { lv: 1, my: 'w', h: ['e9', 4], M: { stacks: [999, 1], button: 0 } }, { lv: 1, my: 'w', h: [[0, 0]], M: { stacks: [200, 197], button: 0, hand: { deck: [1, 1] } } }]; junk.forEach(function (j, i) { [['chess', CZ], ['xq', XQ], ['poker', PK]].forEach(function (k) { App.S[k[0]].live = JSON.parse(JSON.stringify(j)); try { if (k[1].live() || App.S[k[0]].live) bad.push([i, k[0]]); App.tab('home'); var g = App.botGame(k[0]); if (g) g.go(); if (!document.querySelector('#bd,#tbl') && g) bad.push([i, k[0], 'blank']); } catch (e) { bad.push([i, k[0], e.message]); } }); }); App.tab('home'); return bad; });
  ok('a damaged half-played game is dropped and a new one starts', !r1.length, r1); ok('real games: no errors', !p.errs.length, p.errs);

  // the plan uses it, bets stay off chess
  var pl = await p.evaluate(function () { var kinds = {}; for (var d = 0; d < 10; d++) { App.S.pace.plan = null; ['chess', 'poker', 'xq'].forEach(function (k) { var m = LN.st(k); m.newN = 0; }); App.S.lastPlan = 0; PC.plan().items.forEach(function (i) { kinds[i.k + '/' + i.kind] = 1; }); } return Object.keys(kinds); });
  ok('the daily plan holds reviews or new ideas outside Markets, or a path step', pl.some(function (x) { return !/^mkt/.test(x); }), pl); ok('Learn: no errors', !p.errs.length, p.errs); await p.context().close();

  for (var nm of ['old', 'empty', 'cut', 'parts']) { // saves from before this existed, and broken ones
    p = await open(saves[nm]); var o1 = await p.evaluate(function () { var out = [], was = JSON.stringify([App.S.chess.solved, App.S.poker.right]);
      [undefined, null, 5, 'x', [], { chess: 7 }, { chess: { ideas: 'x', redo: 4, topic: 3, answered: 'a', aim: 'z' }, words: { ideas: { nope: { s: 9 } } }, math: { ideas: { tip: null, mul: { s: 'q', due: 'x' } }, redo: [null, 3] } }].forEach(function (l, i) { App.S.learn = l; Object.keys(LN.SETS).forEach(function (k) { try { App.tab('home'); LN.learn(k); if (!document.querySelector('#main #gotb,#main #stuck')) out.push([i, k, 'blank']); LN.screen(k); if (/NaN|undefined/.test(document.querySelector('#main').textContent)) out.push([i, k, 'junk']); } catch (e) { out.push([i, k, e.message]); } }); });
      if (JSON.stringify([App.S.chess.solved, App.S.poker.right]) !== was) out.push('old progress changed'); return out; });
    ok('a ' + { old: 'weeks-old', empty: 'brand-new', cut: 'cut-off', parts: 'half-broken' }[nm] + ' save: every subject opens, damaged reviews repaired', !o1.length && !p.errs.length, [o1.slice(0, 6), p.errs]); await p.context().close(); }
  }
  if (!PART || PART === 'app') {
  // ---- next day: a fresh plan, and the promised new idea is the one asked
  // the daily limit: warns, never locks
  var DAY = "[PC.st().days[App.dayKey(new Date())] || (PC.st().days[App.dayKey(new Date())] = [0, 0, 0])][0][0] = ";
  p = await open(saves.old()); ok('daily limit starts at 60 minutes, quiet below it', await p.evaluate(function () { return PC.st().limit === 60 && !PC.over() && !document.querySelector('#modal').innerHTML; }));
  await p.click('#go'); await p.waitForTimeout(500); await p.evaluate(DAY + '61 * 60'); await p.waitForTimeout(300); ok('no warning in the middle of a question', await p.evaluate(function () { return !document.querySelector('#lmstop'); }));
  await p.evaluate(function () { window.went = 0; App.checkpoint(function () { went++; }); }); await p.waitForTimeout(500); await shot(p, 'limit'); ok('past the limit: a warning at the next pause', /61 minutes today/.test(await p.innerText('#modal')));
  await p.click('#lmmore'); await p.waitForTimeout(400); ok('15 more minutes carries on where you were', await p.evaluate(function () { return went === 1 && App.qpActive() && !document.querySelector('#modal').innerHTML; }));
  await p.evaluate(function () { App.checkpoint(function () { went++; }); }); ok('and stays quiet until then', await p.evaluate(function () { return went === 2; }));
  await p.evaluate(DAY + '77 * 60'); await p.evaluate(function () { App.checkpoint(function () {}); }); await p.waitForTimeout(400); await p.click('#lmstop'); await p.waitForTimeout(900); await shot(p, 'limit-home');
  ok('Stop for today: back on Today, no second warning, still one screen', await p.evaluate(function () { var m = document.querySelector('#main'); return !App.qpActive() && !document.querySelector('#modal').innerHTML && /Your limit is 60/.test(m.innerText) && m.scrollHeight <= m.clientHeight + 1; }));
  await p.evaluate(DAY + '95 * 60'); await p.evaluate(function () { App.tab('games'); BJ.screen(); }); await p.waitForTimeout(600); await shot(p, 'limit-game'); ok('side game: minutes shown in the bar, not blocked', await p.evaluate(function () { return !!document.querySelector('#lim') && !document.querySelector('#lmstop'); }));
  await p.click('#bk'); await p.waitForTimeout(900); ok('leaving a side game past the limit warns', !!(await p.$('#lmstop'))); await p.click('#lmmore'); await p.waitForTimeout(400);
  await p.evaluate(function () { App.tab('home'); }); await p.click('#gear'); await p.waitForTimeout(400); await p.click('#ss5'); await p.waitForTimeout(400); await shot(p, 'limit-settings'); await p.click('[data-ll="0"]'); ok('the limit can be switched off', await p.evaluate(function () { return PC.st().limit === 0 && !PC.over() && PC.warnAt() === Infinity; }));
  await p.click('[data-ll="30"]'); await p.evaluate(DAY + '(30 * 60 - .5)'); await p.evaluate(function () { App.tab('games'); BJ.screen(); }); await p.mouse.click(5, 400); await p.waitForFunction(function () { return /Finish this one/.test((document.querySelector('#qtoast') || {}).textContent); }); ok('playing time counts up to the limit by itself', await p.evaluate(function () { return PC.over() && !!document.querySelector('#lim'); }));
  ok('Limit: no errors', !p.errs.length, p.errs); await p.context().close();
  p = await open((function () { var s = saves.old(); s.pace = { limit: 'x', nag: 7, days: [], k: 3 }; return s; })()); ok('damaged limit: repaired', await p.evaluate(function () { return PC.st().limit === 60 && PC.warnAt() === 60; }) && !p.errs.length, p.errs); await p.context().close();

  p = await open((function () { var s = saves.old(); s.pace = { k: {}, days: {}, goal: 0, plan: { d: '2020-01-01', items: [{ k: 'mkt', kind: 'new', label: 'x', why: 'y', n: 3 }] } }; return s; })());
  ok('a new day builds a new plan', await p.evaluate(function () { return PC.plan().d === App.dayKey(new Date()) && PC.plan().items[0].label !== 'x'; }));
  ok('the idea Home names is the next new one', await p.evaluate(function () { var m = App.S.mkt, t = ML.dayNo(); Object.keys(m.ideas).forEach(function (i) { m.ideas[i].due = t + 9; }); m.redo = []; m.newN = 0; m.win = Array(10).fill(1); var name = MK.nextIdea(), it = ML.choose(m, MK.Q); return it.why === 'new' && ML.IDEAS[it.id].name === name; }));
  ok('backup code keeps the pace and the plan', await p.evaluate(function () { var b = App.readCode(App.makeCode(App.S)); return b.state && !!b.state.pace.plan; })); await p.context().close();

  // ---- offline, and updating
  p = await open(saves.old(), { serviceWorkers: 'allow' }); await p.waitForFunction(function () { return navigator.serviceWorker.controller; }); await p.context().setOffline(true); await new Promise(function (r) { server.close(r); server.closeAllConnections(); });
  var t0 = Date.now(); await p.reload(); await p.waitForSelector('#go'); var ms = Date.now() - t0; await p.waitForTimeout(250); ok('the logo leaves as soon as Home is ready', await p.evaluate(function () { return !document.getElementById('splash'); })); ok('opens with no internet (' + ms + ' ms)', ms < 3000, ms);
  await p.click('#go'); await p.waitForTimeout(500); await pass_(p); await answer(); ok('works with no internet, no errors', !p.errs.length && (await plan(p))[0].n === 1, p.errs);
  ok('spelling opens with no internet', await p.evaluate(function () { SP.round(); return !!document.querySelector('#spin'); }) && !p.errs.length, p.errs);
  ok('games open with no internet', await p.evaluate(async function () { App.tab('games'); BJ.screen(); document.querySelector('#gpprac').click(); var bj = !!document.querySelector('[data-do=H]'); CA.play(); var ct = !!document.querySelector('.ctb'); App.back(); CG.play(CG.T.hearts); var all = !!document.querySelector('.cgh'); [GB, BB, GN, BM, LG, SG].forEach(function (x) { App.tab('games'); App.S[x.T.key] = null; GT.play(x.T); all = all && !!document.querySelector('.ctact'); }); return bj && ct && all; }) && !p.errs.length, p.errs);
  ok('every subject teaches with no internet', await p.evaluate(function () { return Object.keys(LN.SETS).every(function (k) { App.tab('home'); LN.learn(k); return !!document.querySelector('#main #gotb,#main #stuck'); }); }) && !p.errs.length, p.errs);
  }
  await browser.close(); server.close();
  console.log('\n' + pass + ' passed, ' + fails.length + ' failed' + (fails.length ? ': ' + fails.join('; ') : '')); process.exit(fails.length ? 1 : 0);
})().catch(function (e) { console.log('CRASHED', e); process.exit(2); });
