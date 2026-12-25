// ===================== LEARN A GAME BY PLAYING IT (v94) =====================
// For every game: short notes that show up on your turn, the first time each rule matters, and for Go and bridge a few single moves first.
// Notes: [id, title, when(G), text or text(G)], most useful first; one note a turn. Warm-ups: { t title, q what to do, G() a position, ok(a, G), yes, no }.
// Progress sits in App.S[key].g while you learn: { n rounds played, w warm-ups done, seen: { id: 1 } }. b.known means you know the game.
var GD = (function () {
  function yes() { return true; } function nm(c) { return CG.nm(c); } function s(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  var SN = ['spades', 'hearts', 'diamonds', 'clubs'];
  function led(G) { return G.t.length ? G.t[0][1] & 3 : -1; }
  function can(G, h) { return h.some(function (c) { return (c & 3) === led(G); }); }

  // ---------- trick games ----------
  var FOLLOW = 'The first card sets the suit. Play the same suit if you have it; cards you can’t play are dimmed.';
  var spades = [
    ['bid', 'How many tricks?', function (G) { return G.ph === 'bid'; }, 'A trick is one card from each player, and the best card takes it. Say how many you’ll win: one for each ace, most kings, and one for each spade past three.'],
    ['follow', 'Follow the suit', function (G) { return G.ph === 'play' && G.t.length && can(G, G.h[0]); }, function (G) { return FOLLOW + ' The highest ' + SN[led(G)].slice(0, -1) + ' wins, unless somebody plays a spade.'; }],
    ['cut', 'You can trump', function (G) { return G.ph === 'play' && G.t.length && !can(G, G.h[0]) && G.h[0].some(function (c) { return !(c & 3); }); }, function (G) { return 'You have no ' + SN[led(G)] + ', so you may play any card. A spade beats every other suit.'; }],
    ['lead', 'You lead', function (G) { return G.ph === 'play' && !G.t.length; }, function (G) { return 'You start this trick, so you pick the suit. Aces usually win.' + (G.open ? '' : ' Spades have to wait until somebody has used one.'); }],
    ['pal', 'You have a partner', function (G) { return G.ph === 'play' && G.t.length > 1 && TK.winner(G)[0] === 2; }, 'The player across is on your side, and their card is winning. Don’t beat it: play something low.'],
    ['goal', 'Reach your bid', function (G) { return G.ph === 'play' && G.out.length > 12; }, function (G) { return 'You and your partner promised ' + (Math.max(0, G.bid[0]) + Math.max(0, G.bid[2])) + ' tricks together. You have ' + (G.won[0] + G.won[2]) + '. Reach it for 10 points a trick; miss it and you lose them.'; }],
    ['bags', 'Enough is enough', function (G) { return G.ph === 'play' && G.won[0] + G.won[2] >= G.bid[0] + G.bid[2]; }, 'Your side has its tricks. Extra ones pay only 1 point, and ten of them cost 100. Now try to lose.']];
  var hearts = [
    ['pass', 'Give three away', function (G) { return G.ph === 'pass'; }, 'Here you want as few points as you can. Hearts cost 1 each and the queen of spades costs 13. Pass three cards you don’t want: high hearts, high spades, aces.'],
    ['follow', 'Follow the suit', function (G) { return G.ph === 'play' && G.t.length && can(G, G.h[0]); }, function (G) { return FOLLOW + ' The highest ' + SN[led(G)].slice(0, -1) + ' takes all four cards, points included.'; }],
    ['dump', 'Throw your worst card', function (G) { return G.ph === 'play' && G.t.length && !can(G, G.h[0]); }, function (G) { return 'You have no ' + SN[led(G)] + ', so you can’t win this trick. Give them something bad: the queen of spades, a heart, or a high card.'; }],
    ['lead', 'You lead', function (G) { return G.ph === 'play' && !G.t.length; }, function (G) { return 'You start this trick. A low card is safe, because somebody will probably play higher.' + (G.open ? '' : ' Hearts can’t be led until one has been thrown.'); }],
    ['pts', 'Points on the table', function (G) { return G.ph === 'play' && G.t.some(function (x) { return TK.pv(x[1]); }); }, 'There are points in this trick. Stay under the highest card if you can.']];
  spades.need = 5; hearts.need = 4;

  // ---------- get rid of your cards ----------
  function kindName(cs) { return cs.length === 1 ? 'one card' : (cs[0] >> 2) === (cs[1] >> 2) ? ['', '', 'a pair', 'three alike', 'four alike'][cs.length] : 'a run of ' + cs.length; }
  function onlyPass(M, G) { var a = M.moves(G, 0); return !a.some(function (x) { return x.cs; }); }
  function mine(G) { return G.ph === 'play'; }
  var daihinmin = [
    ['lead', 'You lead', function (G) { return mine(G) && !G.pile; }, 'First to get rid of all cards wins. Play one card, two to four alike, or three or more in a row in one suit. 3 is the lowest, then up to K, A, and 2 on top. Start low.'],
    ['beat', 'Beat it or pass', function (G) { return mine(G) && G.pile && !onlyPass(DH, G); }, function (G) { return 'On the pile: ' + kindName(G.pile.cs) + '. Play ' + kindName(G.pile.cs) + ' too, but higher. Or pass; you can still come back in later.'; }],
    ['pass', 'Nothing beats it', function (G) { return mine(G) && G.pile && onlyPass(DH, G); }, 'None of your cards can beat this, so pass. When everyone passes, the pile clears and the last to play leads.'],
    ['turn', 'The order is upside down', function (G) { return mine(G) && DH.flip(G); }, 'Now low beats high: 3 is the best and 2 the worst. ' + 'It started with a jack or four of a kind.'],
    ['eight', 'Your 8 is special', function (G) { return mine(G) && G.on.eight && G.h[0].some(function (c) { return DH.pw(c) === 5; }); }, 'An 8 clears the pile at once, and you play again. Good for getting the lead when you need it.'],
    ['joker', 'You have the joker', function (G) { return mine(G) && G.h[0].indexOf(52) >= 0; }, 'Alone it beats everything, except the 3 of spades. With other cards it stands in for any card you’re missing.'],
    ['two', 'Save your 2s', function (G) { return mine(G) && G.h[0].length > 5 && G.h[0].some(function (c) { return c < 4; }); }, 'A 2 is the highest normal card. Keep it for when you want the lead back.'],
    ['swap', 'After the first hand', function (G) { return G.ph === 'swap'; }, 'The winner gets the best cards of the player who came last, and gives back any cards. Give back low ones that don’t match anything.']];
  var tienlen = [
    ['must', 'You start', function (G) { return mine(G) && !G.pile && G.must; }, 'First to get rid of all 13 cards wins. You hold the 3 of spades, the lowest card, so your first play has to include it: alone, in a pair, or in a run like 3 4 5.'],
    ['lead', 'You lead', function (G) { return mine(G) && !G.pile; }, 'Play one card, a pair, three alike, or a run of three or more like 4 5 6 in any suits. Everyone else must beat it with the same kind. Start low.'],
    ['beat', 'Beat it or pass', function (G) { return mine(G) && G.pile && !onlyPass(TL, G); }, function (G) { return 'On the pile: ' + kindName(G.pile.cs) + '. Play ' + kindName(G.pile.cs) + ' too, but higher. 3 is the lowest, 2 the highest. If you pass, you’re out until the pile clears.'; }],
    ['pass', 'Nothing beats it', function (G) { return mine(G) && G.pile && onlyPass(TL, G); }, 'None of your cards can beat this, so pass. When everyone else has passed, the last to play leads anything.'],
    ['suit', 'Same number? The suit decides', function (G) { return mine(G) && G.pile && G.h[0].some(function (c) { return (c >> 2) === (G.pile.cs[0] >> 2); }); }, 'From low to high: spades, clubs, diamonds, hearts. So a 7 of hearts beats a 7 of clubs.'],
    ['two', 'Save your 2s', function (G) { return mine(G) && G.h[0].length > 5 && G.h[0].some(function (c) { return c < 4; }); }, 'A 2 beats every single card. Keep it for when you want the lead back, but don’t get caught holding it at the end.'],
    ['bomb', 'A 2 can be bombed', function (G) { return mine(G) && G.pile && G.pile.t === 'set' && G.pile.v >= 48; }, 'Somebody played a 2. Only a higher 2 beats it, or a bomb: four alike, or three pairs in a row like 5 5 6 6 7 7.']];
  daihinmin.need = 5; tienlen.need = 4;

  // ---------- gin rummy ----------
  function low(G) { var m = 99; G.h[0].forEach(function (c) { if (c !== G.took) m = Math.min(m, GR.dead(G.h[0].filter(function (x) { return x !== c; }))); }); return m; }
  var gin = [
    ['first', 'One open card', function (G) { return G.ph === 'first'; }, 'You collect groups: three or four of the same number, or three or more in a row in one suit, like 5 6 7 of hearts. Take this card only if it helps you make one. Otherwise pass.'],
    ['draw', 'Take one card', function (G) { return G.ph === 'draw'; }, 'Every turn you take one: the open card if it helps you finish a group, otherwise an unseen one from the deck.'],
    ['drop', 'Throw one card', function (G) { return G.ph === 'drop' && low(G) > 10; }, 'Now throw one, so you hold 10 again. Tap a card that doesn’t fit with anything. Cards with a colored edge are already a finished group.'],
    ['loose', 'Loose cards cost points', function (G) { return G.ph === 'drop' && low(G) > 10; }, function (G) { return 'Cards outside a group are loose. The numbers add up, and J, Q and K count 10. Your best throw leaves ' + low(G) + ' points loose. Get that low, so drop high cards first.'; }],
    ['knock', 'You can end it', function (G) { return G.ph === 'drop' && low(G) <= 10; }, 'With 10 loose points or less you may knock: both hands are shown, and whoever has fewer loose points wins the difference. Pick a card to throw, then tap Knock.'],
    ['watch', 'Watch what the bot takes', function (G) { return G.ph === 'draw' && G.seen[1].length; }, function (G) { return 'The bot picked up ' + G.seen[1].slice(-2).map(nm).join(' and ') + ', so it’s collecting around there. Don’t throw it the neighbors.'; }]];
  gin.need = 4;

  // ---------- liar's dice ----------
  function hid(G) { return LD.total(G) - G.d[0].length; }
  var liar = [
    ['open', 'You start', function (G) { return !G.bid; }, function (G) { return 'All ' + LD.total(G) + ' dice are hidden except yours. Say how many of one number you think there are in total. Start low: 3 or 4 of a number you hold.'; }],
    ['raise', 'Raise it or call it', function (G) { return !!G.bid; }, function (G) { return 'The bid says: at least ' + G.bid[0] + ' of the ' + LD.total(G) + ' dice show ' + G.bid[1] + '. Believe it? Bid more dice, or the same count of a higher number. Don’t believe it? Call it.'; }],
    ['wild', 'Ones are wild', function (G) { return !!G.bid; }, function (G) { var f = G.bid[1], n = LD.hits(G.d[0], f); return 'A one counts as any number. So for the bid on ' + f + 's, count your ' + f + 's and your ones: you have ' + n + '.'; }],
    ['norm', 'What’s normal?', function (G) { return !!G.bid; }, function (G) { var f = G.bid[1], n = LD.hits(G.d[0], f), h = Math.round(hid(G) / 3); return 'About a third of the hidden dice match any number. That’s ' + h + ' of ' + hid(G) + ', plus your ' + n + ', makes ' + (h + n) + '. The bid says ' + G.bid[0] + '.'; }],
    ['call', 'That’s a lot', function (G) { return G.bid && LD.chance(G, 0, G.bid[0], G.bid[1]) < .4; }, function (G) { return G.bid[0] + ' is more than you’d expect. If you call, everyone shows. If there are fewer, the bidder loses a die. If not, you do. Last player with dice wins.'; }],
    ['bluff', 'You can bluff', function (G) { return G.n > 1 && !!G.bid; }, 'Nobody sees your dice, so you can bid a number you don’t hold. It works when the bid could easily be true.']];
  liar.need = 4;

  // ---------- backgammon ----------
  function moving(G) { return G.ph === 'move'; }
  function plays(G) { return moving(G) ? BG.plays(G.b, G.dice[0], G.dice[1]) : []; }
  function allHome(a) { for (var i = 7; i < 26; i++) if (a[i]) return false; return true; }
  var bgam = [
    ['bar', 'You were hit', function (G) { return moving(G) && G.b.me[25]; }, 'They landed on a checker of yours that stood alone, so it starts over from the bar in the middle. It has to come back in, top right, before you move anything else. Tap a lit spot.'],
    ['dir', 'Your checkers are the light ones', moving, 'They go left along the top, then right along the bottom, into your home at the bottom right. For each die, tap a checker, then a lit spot.'],
    ['dice', 'Two dice, two moves', moving, function (G) { return G.dice[0] === G.dice[1] ? 'A double: you play the ' + G.dice[0] + ' four times. One checker can take several of them.' : 'You move one checker ' + G.dice[0] + ' and one ' + G.dice[1] + ', or the same checker both.'; }],
    ['hit', 'You can hit one', function (G) { return plays(G).some(function (p) { return p.x.op[25] > G.b.op[25]; }); }, 'One of their checkers stands alone and you can reach it. Land on it and it has to start over from the bar.'],
    ['block', 'Two together are safe', moving, 'Where they have two or more, you can’t land. The same goes for yours: put two together and they can’t be hit.'],
    ['alone', 'Don’t leave one alone', function (G) { return moving(G) && BG.touch(G.b); }, 'A checker on its own can be hit. Try to end your move with your checkers in twos.'],
    ['pips', 'Who’s ahead?', function (G) { return moving(G) && G.last; }, function (G) { var a = BG.pips(G.b.me), b = BG.pips(G.b.op); return 'Pips are the steps your checkers still have to go: ' + a + ' for you, ' + b + ' for them. ' + (a < b ? 'You’re ahead, so stay safe.' : a > b ? 'You’re behind, so try to hit or block.' : 'It’s even.') + ' The cube is for later.'; }],
    ['off', 'All home', function (G) { return moving(G) && allHome(G.b.me); }, 'All 15 are home, so now your dice take them off the board: a 6 takes one from the sixth point, and so on. First to clear all 15 wins.'],
    ['take', 'They double', function (G) { return G.ph === 'take'; }, 'They want to play for twice the points. If you still have about one chance in four, take it. If it looks lost, quit and pay the old price.'],
    ['cube', 'You may double', function (G) { return G.ph === 'roll'; }, 'Before a roll you can offer to play for twice the points. Do it when you’re clearly ahead. While you’re learning, just roll.']];
  bgam.need = 5;

  // ---------- bridge: single tricks first, then a deal without bidding, then with ----------
  function ours(G) { return !!G.con && G.con.by % 2 === 0; }
  function hand(G) { return G.h[G.cur]; } function above(G, c) { return BR.beats(G, c, BR.best(G)[1]); }
  function bridgeAt(want) { for (var k = 0, G; k < 60000; k++) { if (!G || G.ph === 'done') G = BR.create([8, 8, 8, 8]); if (want(G)) { delete G.shown; return G; } BR.apply(G, BR.natural(G)); } return G; }
  function trick(G, more) { return G.ph === 'play' && ours(G) && G.t.length === 3 && BR.best(G)[0] % 2 === 1 && more(G); }
  function wins(a, G) { return typeof a === 'number' && above(G, a); }
  function major(c) { return c > 0 && c < 6 && BR.st(c) > 1 && BR.st(c) < 4; }
  function bidName(c) { return BR.lvl(c) + ['♣', '♦', '♥', '♠', 'NT'][BR.st(c)]; }
  var bridge = [
    ['goal', 'Your goal is set', function (G) { return G.ph === 'play' && ours(G); }, function (G) { var t = BR.tr(G); return 'There are 13 tricks, and you need ' + (6 + G.con.lv) + '. ' + (t < 0 ? 'NT means no trumps: the highest card of the suit led wins.' : GP.cap(SN[t]) + ' are trumps: they beat the other suits.') + ' You play your partner’s cards too.'; }],
    ['def', 'They play this one', function (G) { return G.ph === 'play' && !ours(G); }, function (G) { return 'They need ' + (6 + G.con.lv) + ' of the 13 tricks. You and your partner try to take ' + (8 - G.con.lv) + ' and stop them. One of their hands lies open, so everyone can see it.'; }],
    ['dummy', 'Now from your partner’s hand', function (G) { return G.ph === 'play' && G.cur === 2 && G.t.length; }, 'Pick a card from the hand on top. If one of your two hands wins the trick, the other can throw its lowest card.'],
    ['follow', 'Follow the suit', function (G) { return G.ph === 'play' && G.t.length && can(G, hand(G)); }, FOLLOW],
    ['draw', 'Take their trumps first', function (G) { var t = G.ph === 'play' ? BR.tr(G) : -1; return t >= 0 && ours(G) && !G.t.length && hand(G).some(function (c) { return (c & 3) === t; }); }, 'You start this trick. Lead trumps until they have none, so they can’t trump your aces and kings later.'],
    ['lead', 'You start this trick', function (G) { return G.ph === 'play' && ours(G) && !G.t.length; }, 'Start where your two hands together are long and strong. A card that nothing can beat is a sure trick.'],
    ['cut', 'You’re out of that suit', function (G) { return G.ph === 'play' && G.t.length && !can(G, hand(G)); }, function (G) { var t = BR.tr(G); return t >= 0 && hand(G).some(function (c) { return (c & 3) === t; }) ? 'So you can win with a trump, or throw away a card you don’t need.' : 'So you can’t win this trick. Throw a card you don’t need.'; }],
    ['reply', 'Your partner bid', function (G) { return G.ph === 'bid' && G.calls.some(function (k) { return k[0] === 2 && k[1] && k[1] < 36; }); }, function (G) { var f = BR.look(G.h[0]).h; return 'Each bid tells you something. You have ' + s(f, 'point') + '. With 6 or more, answer: raise their suit if you have 3 or more of it, or name your own. With less, pass.'; }],
    ['open', 'Count, then speak', function (G) { return G.ph === 'bid'; }, function (G) { var f = BR.look(G.h[0]).h; return 'Ace 4, king 3, queen 2, jack 1: you have ' + s(f, 'point') + '. With 13 or more, bid 1 of your longest suit. With less, pass. Tap a bid to see what it says.'; }],
    ['over', 'They bid too', function (G) { var t = G.ph === 'bid' && BR.top(G); return t && t.by % 2 === 1; }, 'Your bid has to be higher than theirs. Only go on with a good long suit. Passing is normal, about half the time.']];
  bridge.need = 7;
  bridge.warm = [
    { t: 'Win this trick', q: 'Three players have put down a card, and you’re last. The first card set the suit, and the highest card of that suit wins. Take it.', G: function () { return bridgeAt(function (G) { return trick(G, function (G) { return G.cur === 0 && BR.tr(G) < 0 && can(G, hand(G)) && hand(G).some(function (c) { return above(G, c); }) && hand(G).some(function (c) { return (c & 3) === led(G) && !above(G, c); }); }); }); }, ok: wins, yes: 'One trick for you. There are 13 in every deal.', no: 'That card is lower than the best one on the table. Find a higher one in the same suit.' },
    { t: 'Win it with a trump', q: function (G) { return 'This time ' + SN[BR.tr(G)] + ' are trumps. You have no ' + SN[led(G)] + ', so you may play a trump, and any trump beats the other suits.'; }, G: function () { return bridgeAt(function (G) { return trick(G, function (G) { return G.cur === 0 && BR.tr(G) >= 0 && !can(G, hand(G)) && hand(G).some(function (c) { return above(G, c); }) && hand(G).some(function (c) { return !above(G, c); }); }); }); }, ok: wins, yes: 'Any trump beats every card of the other suits.', no: function (a, G) { return 'That isn’t a winning trump. Play one of your ' + SN[BR.tr(G)] + ' that is higher than any on the table.'; } },
    { t: 'You play two hands', q: 'When your side sets the goal, your partner’s cards lie open and you play them too. It’s that hand’s turn. Win the trick from there.', G: function () { return bridgeAt(function (G) { return trick(G, function (G) { return G.cur === 2 && can(G, hand(G)) && hand(G).some(function (c) { return (c & 3) === led(G) && above(G, c); }) && hand(G).some(function (c) { return (c & 3) === led(G) && !above(G, c); }); }); }); }, ok: wins, yes: 'Two hands, one plan. That’s most of bridge.', no: 'That card doesn’t beat the best one on the table. Look for a higher one in your partner’s hand.' },
    { t: 'Make the first bid', q: function (G) { var f = BR.look(G.h[0]); return 'Before the play, each side says how much it can win. You have ' + f.h + ' points: ace 4, king 3, queen 2, jack 1. That’s enough to start. Bid 1 of your longest suit.'; }, G: function () { return bridgeAt(function (G) { return G.ph === 'bid' && G.cur === 0 && !BR.top(G) && major(BR.system(G, 0).c); }); }, ok: function (a, G) { return a.call === BR.system(G, 0).c; }, yes: function (a) { return bidName(a.call) + ' tells your partner: I have 13 or more, and at least five of these. One bid, a lot said.'; }, no: 'Count which suit you have the most of, and bid 1 of it.' },
    { t: 'Answer your partner', q: function (G) { var c = BR.top(G).c, f = BR.look(G.h[0]); return 'Your partner bid ' + bidName(c) + ': 13 or more points and five ' + SN[BR.SU[BR.st(c)]] + '. You have ' + f.h + ' points and ' + f.n[BR.SU[BR.st(c)]] + ' of that suit. That fits, but it isn’t much, so raise it by one.'; }, G: function () { return bridgeAt(function (G) { if (G.ph !== 'bid' || G.cur !== 0) return false; var t = BR.top(G), y; if (!t || t.by !== 2 || !major(t.c) || G.calls.some(function (k) { return k[0] === 0 && k[1]; })) return false; y = BR.system(G, 0).c; return y === t.c + 5; }); }, ok: function (a, G) { return a.call === BR.top(G).c + 5; }, yes: 'Now you both know you belong in that suit. If your partner has more than they said, they’ll go on.', no: function (a, G) { return 'Say the same suit, one level higher: ' + bidName(BR.top(G).c + 5) + '.'; } }];
  bridge.deal = function (G, n) { // the first two deals skip the bidding: the goal is there, you only play
    if (n > 1) return; for (var k = 0, X; k < 20000; k++) { X = BR.create(G.lv); while (X.ph === 'bid') BR.apply(X, BR.natural(X)); if (X.ph === 'play' && X.con.by === 0 && !X.con.x && (n ? BR.tr(X) >= 0 && X.con.lv < 5 && BR.hcp(X.h[0]) + BR.hcp(X.h[2]) > 22 : BR.tr(X) < 0 && X.con.lv < 4 && BR.hcp(X.h[0]) + BR.hcp(X.h[2]) > 24)) break; } X.hand = G.hand; X.imps = G.imps; delete X.shown; Object.assign(G, X);
  };

  // ---------- Go: single moves, then first to capture, then the whole game ----------
  function pts(a) { return a ? a.split(' ').map(function (p) { return (9 - +p[1]) * 9 + 'ABCDEFGHJ'.indexOf(p[0]); }) : []; }
  function board(black, white) { return function () { var b = new Array(81).fill('0'); pts(black).forEach(function (p) { b[p] = '1'; }); pts(white).forEach(function (p) { b[p] = '2'; }); return { b: b.join(''), cur: 1, me: 1, hist: [], cap: [0, 0], n: 9, last: -1, pass: 0, ph: 'play', lv: 1 }; }; }
  function at(p) { return function (a) { return a.p === pts(p)[0]; }; }
  function edge(G, c, n) { return GO.chains(G.b, c).filter(function (x) { return x.lib.length === (n || 1); })[0]; }
  function pn(p) { return 'ABCDEFGHJ'[p % 9] + (9 - Math.floor(p / 9)); }
  var go = [
    ['cap', 'You can capture', function (G) { return !!edge(G, 3 - G.me); }, function (G) { var x = edge(G, 3 - G.me); return 'Their ' + (x.cs.length > 1 ? 'group' : 'stone') + ' at ' + pn(x.cs[0]) + ' has one free point left, ' + pn(x.lib[0]) + '. Play there and it comes off the board.'; }],
    ['atari', 'Careful', function (G) { return !!edge(G, G.me); }, function (G) { var x = edge(G, G.me); return 'Your ' + (x.cs.length > 1 ? 'group' : 'stone') + ' at ' + pn(x.cs[0]) + ' has one free point left, ' + pn(x.lib[0]) + '. If they play there, it’s gone. Play there yourself to give it more room.'; }],
    ['first', 'First to capture wins', function (G) { return !!G.mini; }, 'A small game to warm up: whoever captures first wins. Put a stone anywhere, close to the middle is good. Then try to surround one of theirs.'],
    ['near', 'Surround it', function (G) { return !!G.mini && G.n > 1; }, 'A stone in the open has four free points, one on each side. Fill the last one and it’s captured. Diagonals don’t count.'],
    ['goal', 'Now the real game', function (G) { return !G.mini; }, 'You win with land: empty points only your stones surround, plus your stones. Corners are the easiest to surround. Start near one, two or three lines from the edge.'],
    ['wide', 'Leave some room', function (G) { return !G.mini && G.n > 3; }, 'Stones one or two points apart still work together and surround more than stones that touch. Look for the biggest open area.'],
    ['line', 'Stones that touch are one group', function (G) { return !G.mini && G.n > 9; }, 'They share their free points and live or die together. If they push between your stones, connect them.'],
    ['pass', 'When to stop', function (G) { return !G.mini && G.n > 28; }, 'When every border is closed and no open land is left, tap Pass. When both sides pass, the land is counted. White gets 7.5 extra for going second.']];
  go.need = 5;
  go.warm = [
    { t: 'Capture a stone', q: 'You’re black. A stone needs free points next to it, along the lines. The white one has a single free point left. Fill it.', G: board('E6 D5 F5 C3', 'E5 G7'), ok: at('E4'), yes: 'No free points left, so it’s off the board.', no: 'Look at the white stone in the middle. Three sides are black. Which side is still open?' },
    { t: 'Capture two at once', q: 'Stones of one color that touch share their free points. These two white stones have one left.', G: board('D6 E6 C5 F5 D4 G3', 'D5 E5 C7'), ok: at('E4'), yes: 'Both are gone together.', no: 'Follow the edge around the two white stones that touch. Only one point next to them is empty.' },
    { t: 'Save your stone', q: 'Now yours is in trouble: one free point left. Add a stone there, so the two together have more room.', G: board('E5 C3', 'E6 D5 E4 G7'), ok: at('F5'), yes: 'Together they have three free points. That’s an escape.', no: 'Your stone at E5 is surrounded on three sides. Play on the open side.' },
    { t: 'Make it safe for good', q: 'Your group at the top is surrounded from outside, but it has three empty points inside. Split them into two, and it can never be captured.', G: board('A8 B8 C8 D8 D9', 'A7 B7 C7 D7 E8 E9 G4'), ok: at('B9'), yes: 'Two separate holes, called eyes. White would have to fill both at once, and nobody can play two stones in one turn.', no: 'Play inside, at the middle of the three empty points, so one is left on each side.' }];
  go.deal = function (G, n) { G.me = 1; if (!n) G.mini = 1; };

  // ---------- the rest ----------
  var solit = [
    ['goal', 'Uncover the cards', yes, 'All 52 cards have to go to the four piles on top, each suit from ace to king. Most are face down, so turn those over first.'],
    ['build', 'Move a card', yes, 'In the columns you go down and switch color: a red 7 goes on a black 8. Tap a card and it moves by itself if there’s one place for it.'],
    ['up', 'Send it up', function (G) { return SO.acts(G).some(function (a) { return a.t === 'F'; }); }, 'A card can go to the piles on top. An ace goes first, then the 2 of that suit, and so on. Tap it.'],
    ['king', 'An empty column', function (G) { return G.T.some(function (c) { return !c.length; }); }, 'Only a king can go there. Think about which king helps you most.'],
    ['stock', 'The deck, top right', function (G) { return G.moves > 2; }, 'Tap it for a new card when nothing on the table moves. Stuck? Hint shows a move and says why. Undo takes one back.']];
  var sudoku = [
    ['goal', 'The one rule', yes, 'Every row, every column and every box of nine gets the numbers 1 to 9, once each. No math, no guessing.'],
    ['how', 'Find your first number', yes, 'Pick a box that’s almost full. See which number is missing, and check the rows and columns that cross it. Tap the cell, then the number.'],
    ['hint', 'Stuck?', yes, 'Hint tells you where to look first. Tap it again and it shows the proof, a third time and it fills it in.'],
    ['notes', 'Keep notes', yes, 'Turn on Notes to write small numbers in a cell: the ones that are still possible there. When only one is left, that’s it.']];
  var black = [
    ['goal', 'Get close to 21', yes, 'Your cards add up. J, Q and K count 10, an ace 1 or 11. Get closer to 21 than the dealer without going over. Hit takes a card, Stand stops.'],
    ['dealer', 'Look at the dealer', yes, 'You see one dealer card. The dealer has to keep taking cards until 17. With a 4, 5 or 6 showing they often go over, so you can stop early.'],
    ['double', 'Double', function (h) { return BJ.total(h.p[h.i].c).t >= 9 && BJ.total(h.p[h.i].c).t <= 11 && h.p[h.i].c.length === 2; }, 'Doubles your bet for exactly one more card. Good with 10 or 11, because so many cards count 10.'],
    ['split', 'A pair', function (h) { return BJ.pairOf(h.p[h.i].c); }, 'Two cards alike can be split into two hands, each with its own bet. Nearly always right with aces and 8s.']];
  var catan = [
    ['spot', 'Your first settlement', function (G) { return G.ph === 'setS' && G.step < 4; }, 'Each land pays cards when its number is rolled. Pick a corner that touches three lands with many dots under the number: 6 and 8 come up most.'],
    ['road', 'And a road', function (G) { return G.ph === 'setR'; }, 'Roads lead to your next settlement. Point it at another good corner.'],
    ['spot2', 'Your second settlement', function (G) { return G.ph === 'setS'; }, 'This one gives you a card from each land it touches right away. Try to get lands you don’t have yet.'],
    ['roll', 'Roll first', function (G) { return G.ph === 'roll'; }, 'Every turn starts with the dice. Any land with that number pays a card to everyone who built on it, also on other players’ turns.'],
    ['rob', 'You rolled a 7', function (G) { return G.ph === 'rob'; }, 'Move the robber. The land it stands on stops paying, and you take a card from someone next to it. Pick the leader’s best land.'],
    ['build', 'Build or trade', function (G) { return G.ph === 'main'; }, 'Road: wood, brick. Settlement: wood, brick, sheep, wheat. City: 2 wheat, 3 ore. The buttons only show what you can pay for. Hint tells you what to aim for.'],
    ['win', 'First to 10 points', function (G) { return G.ph === 'main'; }, 'A settlement is 1 point and a city 2. The longest road and the most knights are worth 2 each. First to 10 on their own turn wins.'],
    ['trade', 'Trade what you have too much of', function (G) { return G.ph === 'main' && CT.sum(G.p[0].r) > 3; }, 'The bank gives 1 card for 4 alike, less if you’re on a port. You can ask the others too. Over 7 cards you risk losing half on a 7.']];
  [solit, sudoku, black, catan].forEach(function (x) { x.need = x.length - 1; });

  var ALL = { sp: spades, ht: hearts, dh: daihinmin, tl: tienlen, gr: gin, ld: liar, bg: bgam, br: bridge, go: go, so: solit, su: sudoku, bj: black, ct: catan };
  // said once, when somebody else goes first in your very first game
  var SHED = 'Get rid of all your cards before the others do. Somebody else starts. Watch what they play: you’ll have to beat it.';
  var GOAL = { sp: 'You and the player across are partners. First everyone says how many tricks they’ll win, then you play and try to win exactly that. Somebody else says it first.', ht: 'Every heart costs a point, and the queen of spades 13. Fewest points wins. Somebody else plays the first card.', dh: SHED, tl: SHED, gr: 'Collect cards that belong together: three of a number, or three in a row in one suit. The bot goes first.',
    ld: 'Everyone hides five dice. You take turns guessing how many of one number there are in total, always a bit higher, until somebody says it can’t be true. Somebody else guesses first.', bg: 'Bring your 15 light checkers home, bottom right, and then off the board, before the bot does. The bot rolled higher, so it starts.', br: 'You and the player across are partners. The goal is already set for this deal, so you only play. Left puts down the first card.' };
  function goal(key, g) { return !g.n && !met(g) && GOAL[key] ? { t: 'What it’s about', x: GOAL[key] } : null; }
  // the note for this turn, or null. g: what you've seen so far
  function note(key, g, G) { var l = ALL[key]; for (var i = 0; i < l.length; i++) { try { if (!g.seen[l[i][0]] && l[i][2](G)) return { id: l[i][0], t: l[i][1], x: typeof l[i][3] === 'function' ? l[i][3](G) : l[i][3] }; } catch (e) {} } return null; }
  function html(n, more) { return n ? '<div class="gdn"><b>' + n.t + '</b><p>' + n.x + '</p>' + (more || '') + '</div>' : ''; }
  function met(g) { return Object.keys(g.seen).length; }
  function all(key, g) { return met(g) >= ALL[key].length; }
  function enough(key, g) { return met(g) >= ALL[key].need; }
  function count(key, g) { return met(g) + ' of ' + ALL[key].length; }
  function answer(W, G) { // the action a warm-up is after
    var i, A = []; if (typeof G.b === 'string') for (i = 0; i < 81; i++) A.push({ p: i }); else if (G.ph === 'bid') for (i = 0; i < 36; i++) A.push({ call: i }); else A = BR.legal(G); return A.filter(function (a) { return W.ok(a, G); })[0];
  }
  function best(M, G) { return M.passFor && G.ph === 'pass' ? M.passFor(G, 0, 20)[0].a : M.swapFor && G.ph === 'swap' ? M.swapFor(G, 0, 20)[0].a : M.think ? M.think(G, 250) : M.natural(G); }
  // a good move to show when you ask for one
  var PICK = { sp: function (G) { return best(TK, G); }, ht: function (G) { return best(TK, G); }, dh: function (G) { return best(DH, G); }, tl: function (G) { return best(TL, G); }, gr: function (G) { return GR.natural(G); }, ld: function (G) { return LD.natural(G); }, br: function (G) { return BR.natural(G); },
    go: function (G) { var m = GO.search(G, 1500, 600).mv[0]; return m ? { p: m.p } : { pass: 1 }; }, bg: function (G) { if (G.ph === 'roll') return { dbl: false }; if (G.ph === 'take') return { take: true }; var r = BG.rank(G.b, G.dice[0], G.dice[1])[0]; return { x: r.x, m: r.m }; } };
  function pick(key, G) { return PICK[key] ? PICK[key](JSON.parse(JSON.stringify(G))) : null; }
  function warm(key) { return ALL[key].warm || []; }
  function ready(key, g) { return enough(key, g) && g.n >= (ALL[key].deal ? 2 : 1) || g.n > 4; } // you've met the rules that matter, and finished a round
  function fix(key, b) { // called with a repaired save: anything odd starts the lessons over, which costs nothing
    if (!ALL[key]) return; b.known = b.known || (b.win.length > 11 && b.known !== 0) ? 1 : 0; var g = b.g; if (g === undefined || b.known) { delete b.g; return; } if (!GP.isObj(g) || !GP.int(g.n, 0, 99) || !GP.int(g.w, 0, 9) || !GP.isObj(g.seen)) { delete b.g; return; } var s = {}; ALL[key].forEach(function (x) { if (g.seen[x[0]]) s[x[0]] = 1; }); b.g = { n: g.n, w: g.w, seen: s };
  }
  return { ALL: ALL, goal: goal, note: note, html: html, warm: warm, ready: ready, enough: enough, all: all, count: count, answer: answer, pick: pick, fix: fix };
})();
