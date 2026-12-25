// How strong are the card bots? Seat 0 (and its partner in spades) plays one way, the others another.
// node tests/cards-lab.js hearts 40 8 1    40 hands of hearts, level 8 against level 1. Also spades and daihinmin. Level 0 plays without looking ahead
var game = process.argv[2] || 'hearts', n = +process.argv[3] || 20, a = +process.argv[4], b = +process.argv[5], s = [0, 0], q = 0, t0 = Date.now(), sq = 0;
var M = game === 'daihinmin' ? require('../daihin.js') : require('../tricks.js');
for (var i = 0; i < n; i++) {
  var G = M.create(game, { lv: game === 'spades' ? [a, b, a, b] : [a, b, b, b], dealer: i % 4 }), k = 0; while (G.ph !== 'done' && k++ < 900) { var L = G.lv[G.cur]; if (!L && G.ph === 'play') M.apply(G, M.natural(G)); else M.step(G); }
  if (game === 'spades') { s[0] += G.gain[0].pts; s[1] += G.gain[1].pts; var d = G.gain[0].pts - G.gain[1].pts; q += d; sq += d * d; } else { var e = game === 'hearts' ? G.gain[0] : G.rank.indexOf(0) + 1; q += e; sq += e * e; }
}
var m = q / n; console.log(game, 'level', a, 'against', b + ':', game === 'spades' ? 'lead per hand ' + m.toFixed(1) : (game === 'hearts' ? 'points per hand (6.5 is even) ' : 'average finish (2.5 is even) ') + m.toFixed(2), 'give or take', Math.sqrt((sq / n - m * m) / n).toFixed(2), 'in', ((Date.now() - t0) / n).toFixed(0), 'ms a hand');
