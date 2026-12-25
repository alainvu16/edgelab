// How strong is a version of the Catan bot? One seat plays it, the other three play the normal one. 25% wins means no difference.
// node tests/catan-lab.js 800 '{"dev":0.8}'     800 games with other settings (see K in catan.js)
// node tests/catan-lab.js 800 '{"lv":3}'        800 games at another level, against three level 8 bots ("vs" changes their level)
// Prints wins and the margin of error (one standard error).
var CT = require('../catan.js'), n = +process.argv[2] || 200, alt = JSON.parse(process.argv[3] || '{}'), base = JSON.parse(JSON.stringify(CT.K)), mine = Object.assign({}, base, alt), wins = 0, rounds = 0, done = 0, vs = alt.vs || 8;
for (var i = 0; i < n; i++) {
  var s = i % 4, lv = [vs, vs, vs, vs]; lv[s] = alt.lv || 8; var G = CT.create(lv, Math.floor(i / 4) % 4), k = 0;
  while (G.ph !== 'over' && k++ < 4000) { Object.assign(CT.K, G.cur === s ? mine : base); CT.apply(G, alt.random && G.cur === s && G.ph === 'setS' ? randomSpot(G) : CT.think(G)); }
  if (G.win >= 0) { done++; rounds += G.round; if (G.win === s) wins++; }
}
function randomSpot(G) { var a = CT.spots(G, G.cur); return { t: 'S', v: a[Math.floor(Math.random() * a.length)].v }; }
var p = wins / done; console.log(JSON.stringify(alt), (p * 100).toFixed(1) + '% wins, give or take ' + (Math.sqrt(p * (1 - p) / done) * 100).toFixed(1) + ', ' + done + ' games, ' + (rounds / done).toFixed(1) + ' rounds');
