Edge Lab: an offline training app for markets, chess, poker and xiangqi. Plain JavaScript, no build step.
Live at https://alainvu16.github.io/edgelab. On iPhone: open it in Safari, then Share > Add to Home Screen.

THE MAP
index.html     page, look (all shared styles), icons, start-up
core.js        saves, backups, navigation, the bottom bar and slide/swipe, sheets, Home (Today), running the plan and quick play, settings
pace.js        your speed and accuracy, today's plan, how many new ideas a day, the Progress screen
house.js       The House: play-money bets against your own average, last call
gamelearn.js   Shared by the games: opening straight into play, weak moves that come back after 1, 3 and 7 days, practice, the info page
blackjack.js   Games page: blackjack against a dealer, with a coach that prices each mistake. Off the daily plan
catan.js       Catan: rules, board, bots and what a position is worth (K holds the bots' settings; tests/catan-lab.js measures a change)
catan-app.js   Catan on the screen: the game, the coach, 10 practice ideas. Off the daily plan
gametable.js   One table for the other games against bots: the saved match, bot turns, coach note, take back, end screen
guide.js       Learn a game by playing it: the notes for each rule and when they show, and the single moves before Go and bridge. Progress in S[game].g
cardsim.js     Looking ahead in card games: deal the unseen cards many times, play them out, average. Bots and coach use the same
tricks.js, daihin.js, tienlen.js, cards-app.js   spades and hearts, Daihinmin (house rules on or off), Tien Len, and their table
bridge.js, bridge-app.js   Bridge: bidding rules (one list for bots, coach and explanations), play, duplicate scoring
gin.js, gin-app.js   Gin rummy.  liar.js, liar-app.js: liar's dice.  go.js, go-app.js: Go on 9 by 9
bgammon.js, bgnet.js, bgammon-app.js   Backgammon. bgnet.js is a small network that taught itself over 400,000 games: don't edit it by hand
sudoku.js, sudokubank.js, sudoku-app.js, solit.js, solit-app.js   Sudoku and solitaire
markets.js     question bank, question screen, memory screen
mktideas.js    ideas, the basics they need, wording, answer key, quote matches
mktlearn.js    number drills, situations, offline grader, the review schedule every subject uses (1, 3, 7, 16, 35 days)
mktcards.js    first-time topic cards.  mktdata.js, tapedata.js: market data, refreshed weekly by .github/workflows
learn.js       the same teaching for every other subject: lesson, question, choices when stuck, review days, first test, then and now (App.S.learn)
learn-chess.js, learn-xq.js, learn-poker.js, learn-more.js   each subject's ideas and answer keys (learn-more: math and words)
chesspos.js    chess positions for learn-chess.js. Add new ones at the end, never reorder
momentum.js, macro.js, tape.js, tonebot.js   Momentum Lab, Macro Desk, Tape School, ToneBot School
chess*.js, engine.js, puzzles.js, worker.js  chess.  xq*.js: xiangqi.  poker.js: poker
edge.js        sharpness per subject, monthly test.  roadmap.js: path to an edge
spelling.js    Words tab: hear a word, type it, see the letters you missed. The word list, its traps and its review days (App.S.spell)
glossary.js, glossmore.js, respell.js, wisdom.js, sages.js   words and sourced quotes
math.js, think.js, street.js, streetdata.js, popmix.js        quick games and pop-ups
  MM.choices (math.js) builds every set of number choices so none stands out; distract.js holds the rewritten wrong answers for the word questions. tests/run.js learn fails if choices give themselves away
future.css     the optional Mission console look
sw.js          the offline copy

RULES FOR CHANGES
- Never reorder or delete bank questions: saved progress uses their positions. Add new ones at the end.
- When an app file changes, raise ?v= in index.html and V in sw.js to the same number.
- Run the checks first: node tests/run.js (needs Node and Playwright; add app, games, catan, learn, cards, table or guide for one part). They use made-up saves in tests/saves.js.
- This repo is public: no tokens, no real progress.
