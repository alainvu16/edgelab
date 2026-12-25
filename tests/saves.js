// Made-up saves for the checks. Nothing here is real progress.
function ago(n) { var d = new Date(); d.setDate(d.getDate() - n); return d; }
function key(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
// what a phone that has been used for weeks on v76/v77 holds: no "pace" yet, Mission console look, quick play left on
exports.old = function () {
  var q = {}, i, days = {}; for (i = 0; i < 82; i++) q[i] = { box: i % 5, at: i };
  for (i = 1; i < 12; i++) days[key(ago(i))] = 1;
  return { v: 1, simple: 'wrong', skin: 'future', session: { limit: 30, active: false, used: 0, sinceBreak: 0, extended: false }, breakEvery: 12, streakDays: 4, lastDay: ago(1).toDateString(), qpOn: 1,
    dayLog: days, hours: { mkt: 7.2e6, chess: 9e6, poker: 3e6, xq: 2e6 },
    chess: { rating: 640, placed: 1, solved: { a: 1, b: 1, c: 1 }, games: { w: 3, l: 5, d: 0 }, lessons: { 0: 1, 1: 1 }, open: {}, endg: {}, theme: {}, botLevel: 1 },
    xq: { level: 1, placed: 1, lessons: {}, games: { w: 0, l: 2, d: 0 } },
    poker: { level: 3, placed: 1, right: 40, total: 60, streak: 1, hands: 9, kinds: {}, dec: { good: 5, all: 9 }, course: {} },
    mkt: { level: 4, xp: 600, placed: 1, answered: 82, correct: 60, day: ago(1).toDateString(), today: 5, goal: 15, topic: { Basics: 2.4, Risk: 1.8, Charts: 1.2 }, q: q, tp: {}, mc: {}, mo: {} } };
};
exports.empty = null;
exports.cut = JSON.stringify(exports.old()).slice(0, 900);            // cut off half way
exports.parts = (function () { var s = exports.old(); s.chess = null; s.mkt.q = 'x'; delete s.poker.dec; delete s.xq.games; s.poker.seen = 4; s.mkt.ideas = [1]; s.mkt.redo = 7; s.pace = { k: { mkt: { t: ['a', null, 9e9], r: 'no' }, junk: 1, poker: 3 }, days: { bad: 1, '2026-01-01': ['x'] }, goal: 'lots', plan: { d: 5, items: [null] } }; return s; })();
exports.today = key(new Date());
