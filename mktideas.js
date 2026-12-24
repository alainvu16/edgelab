// ===================== MARKETS IDEAS (Dec 23): what each question teaches, and how a typed answer is graded offline =====================
// The question bank itself stays in markets.js + content.js; this file only refers to questions by their position in that list,
// so NEVER reorder or delete bank questions (saved progress uses the same positions). Add new ones at the end.
//   @id|Name|basics it needs (idea ids)|number drills (names in mktlearn.js)
//   12 key point & key point            <- typed answer must contain each key point; a|b = any of these words, ~up = a word family below
//   ! a|b                             <- saying any of these makes it wrong;  a..b = both words, in that order, close together
//   12 =drill                           <- ask the number drill instead of the fixed question
//   12 ? New wording :: key & key       <- same question, reworded so it can be answered without seeing choices
// Words of 4+ letters match any ending (volatil = volatile, volatility).
var MKT_WORDS = {
  up: 'rise|rising|rose|up|higher|high|increas|gain|grow|climb|jump|more|rall|goes up|strong|bigger|soar',
  down: 'fall|fell|down|drop|declin|lower|decreas|lose|losing|shrink|less|sink|cheaper|cut|smaller|hurt|weak|reduc|slow',
  buy: 'buy|bought|purchas|bid', sell: 'sell|sold|dump|exit|get out|unload', big: 'big|large|huge|mega|giant|heav|major|massive',
  loss: 'loss|lose|losing|lost|drawdown|losers', profit: 'profit|earn|income|money|gain|winner', vol: 'volatil|swing|jumpy|choppy|move|wild|risk',
  fast: 'fast|quick|sooner|speed|instant|right away|immediate|now', cost: 'cost|fee|commission|expens|charge|slippage',
  time: 'time|expir|day|decay|date', company: 'company|companies|firm|business|corporat|stock', all: 'all|every|whole|entire|total|together'
};
var MKT_IDEAS = `
@spread|Bid-ask spread||spread
0 bid|buy|buyer|willing to pay & ask|sell|seller|offer price
121 ? What does a market maker do, and how does it get paid? :: bid|buy|both|quote & spread|ask|sell|difference & ! holds|long run
131 uncertain|unclear|unknown|volatil|risk|news|chaos|confus|unsure|dont know & ! require|law|protect retail
@liquid|Liquidity|spread
1 ? What makes a stock “liquid”? :: lots|many|high|volume|easy|easily|in and out|quick|quickly|heav|plenty|fast|quick & trade|volume|buy|sell|spread|shares|convert
7 ? How is trading before or after market hours different from the regular day? :: low|lower|less|thin|few|fewer|little|wide|wider & volume|liquid|spread|trader|participant|trading & ! tighter|tight|more volume|higher volume
67 ? Why do many traders avoid market orders right at the open? :: spread|volatil|chaos|chaotic|wild|jumpy|wide|slippage|swing
117 ? Why do many systematic traders rebalance at the close instead of the open? :: liquid|volume|official|clean|deep|auction|activity|more orders & ! widest|lower fee|cheaper commission|law
135 hedge|hedging|basket|offset
@mcap|Market cap||mcap
2 =mcap
@share|What a share is
85 own|slice|part|piece|stake|equity|fraction & company|business|firm|it|profit & ! fixed|loan|guarantee
100 ? What kind of company is a blue chip? :: ~big|establish|well known|well-known|solid|stable|proven|reliable|top
@etf|ETFs, funds and indexes|share|expense
3 basket|many|group|bundle|collection|several|multiple|stocks|companies & tech|one sector & ! bond|every sector|all sectors|one company|single company
87 ? What is an index like the S&P 500? :: basket|group|list|collection|bundle|set|track & stock|companies|number|500|together & ! average share price|average price|one company
88 ? How does trading an ETF differ from trading a mutual fund? :: etf..all day|etf..intraday|etf..like|etf..stock|fund..once|fund..end|like a stock|like stocks|all day|intraday|live|throughout & ! funds trade all|funds trade intraday|etfs price once|etf..once|only hold
89 =expense
6 =split
@indexfund|Why index funds win|etf
5 cost|fee|cheap|expens
@weighting|Index weighting|mcap,etf
90 ? The S&P 500 is market-cap weighted. What does that mean for which companies move it most? :: ~big|largest|biggest|higher market cap|top & company|companies|stock|weight|move|cap|influence|impact
93 ? The Dow is price-weighted. Which stocks move it most? :: high|higher|highest|expensive|high-priced|price|priced|400|bigger price & ! equal|equally|largest company|market cap|no matter
245 ? XLK is concentrated in a few mega-caps. What does that mean for its return? :: few|top|handful|those|concentrat|largest|apple|nvidia|microsoft|biggest|mega|big & driven|depend|move|drive|return|follow|swing|influence|control|impact|risk & ! moves less|less volatile|equal
246 ? Equal-weight and cap-weight sector ETFs hold the same stocks. What is the difference? :: ~big|mega|small|smaller|equal & influence|say|more|less|impact|weight|matter|count & ! expense|dividend|covers more|which sector
@nav|ETF price vs its holdings|etf|premium
94 =premium
95 ? What do authorized participants do that keeps a large ETF's price near the value of its holdings? :: creat|redeem|arbitrag|swap|buy|sell|exchange shares & ! halt|fund manager|law
@totalreturn|Total return and dividends|share|divyield
96 ? What two parts make up a stock's total return? :: price|appreciat|capital gain|change|growth & dividend & ! since|original purchase|minus|dividend date
86 =divyield
312 dividend|income|payout & understat|miss|missing|distort|lower|leave|exclud|count|ignore|include|part of return|part of the return & ! overstate|at taxes
@tax|US trading taxes
91 ? In the US you hold a stock 8 months and sell for a gain. Is it short-term or long-term, and how is it taxed? :: short|short-term|under a year|less than & ordinary|income|wage|regular|normal|higher
92 ? You sell a stock at a loss and buy it back 10 days later. What is this rule and what happens to your loss? :: wash|disallow|defer|denied|not allowed|cant|cannot|delay|added|postpon|not count|dont get & ! zero|allowed but|double|penalty
102 ? For a US taxable investor, how is a qualified dividend taxed compared with a bond coupon? :: ~down|long-term|capital gain|15 & ! bond..lower|coupon..lower|same|both
@high52|52-week high
97 ? What is a stock's 52-week high useful for, and what does it not promise? :: reference|benchmark|level|watch|breakout|compare|attention|resistance & ! required|will|must|always|fair value
@short|Short selling|share|c_short
4 borrow|sell first|don't own|not own|sell & lower|buy back|fall|drop|down|cheaper|profit|decline
125 ? What must your broker do before you can short a stock? :: borrow|locate|find|lend
115 ? Where does a stop-loss go on a short position, and why? :: above|higher|over & entry|price|rise|rising|loss|lose|up|sold
@squeeze|Float and short squeezes|short|daystocover
65 available|public|tradable|trade|tradeable|open market|free & share|stock & ! short|range|ever issued|volume
66 ? Lots of people are short a stock and the price keeps rising. What can that set off? :: squeeze
133 ? 30% of a stock's float is sold short. What does that tell you? :: crowd|bet against|short|squeeze|bearish|30|third & sold|bet|cover|squeeze|against|crowded|down|fall & ! have lost|insider|company sold
127 =daystocover
126 ? A short is hard to borrow. What does that do to you as the short seller? :: ~cost|interest|eat|squeeze|daily & ! once|only when|receive
@margin|Margin and leverage|short|marginequity,levloss
98 margin
99 =marginequity
21 =levloss
185 ? What does leverage do to your gains and your losses? :: both|gain|win|profit|returns & loss|losses|both|magnif|amplif|bigger|multipl & ! more than gain|only|reduce|less
187 ? When do you get a margin call? :: equity|value|account|cushion|margin|collateral|money|balance & maintenance|minimum|requirement|required|enough|too low|below|fall|drop & ! stop-loss|stop loss|calendar|month
@levetf|Why leveraged ETFs decay|margin,etf
101 ? A 2x daily fund can lose money over a month even if the index ends flat. Why? :: compound|decay|daily|every day|volatility drag|rebalanc|loses..more & ! monthly|only monthly|fee
@market|Market orders and slippage|spread
8 ? You send a market order. What happens? :: fast|now|immediate|instantly|right away|instant|quick|current|best available|any price|market price|asap
13 ? What is slippage? :: difference|gap|between|vs|versus|worse|different|away & expect|actual|fill|filled|got|wanted|thought|quoted & ! entry price|stop-loss|stop loss|commission
120 ? What is “price improvement” on a market order? :: better|inside|improv|beat|cheaper|lower|saved|above the bid & quote|spread|price|displayed|quoted|bid|expected & ! commission|last trade|fee
@limit|Limit orders|market|c_order
9 ? You put in a limit order to buy at $50. At what prices can it fill? :: 50|limit & lower|below|under|less|better|or down|cheaper
103 ? A limit sell order at $55 on a stock trading at $52: what happens? :: wait|sit|rest|not fill|nothing|until|only|wont|stay|hold & 55|better|higher|reach|until & ! exactly|right away|at 52|immediately
111 limit
108 ? A limit buy for 1,000 shares at $50.00; only 100 are offered at $50.00. What happens to your order? :: 100|partial|part|some & rest|900|wait|remain|stay|open|left & ! next ask|cancel|full fill|higher price
114 ? Entering with a limit at the bid instead of paying the ask: what do you save, and what do you risk? :: spread|money|cents|cheaper|better price|price & miss|no fill|not fill|unfilled|not get|never|run|not be filled|left behind
@stop|Stop-loss orders|market|gapstop
10 ? You own a $50 stock with a stop-loss at $45. What happens if price hits $45? :: ~sell|market order|market sell|trigger & market|45|hit|trigger|reach|touch|falls & ! guarantee|exactly|only fill|limit sell
107 =gapstop
116 ? What is a “stop hunt”? :: trigger|run|hit|push|poke|dip|spike|knock|flush|sweep & stop & revers|back|bounce|then|up|recover|on purpose|out & ! broker|old
119 ? Why is a stop at a round number like $50.00 often worse than $49.73? :: cluster|everyone|crowd|obvious|many|target|other|lots|people|pile|hunt|same
153 noise|normal|ordinary|daily|range|usual|typical|regular|random
@stoplimit|Stop-limit orders|stop,limit
11 ? What can go wrong with a stop-limit order? :: gap|past|skip|jump|through|not fill|never fill|unfilled|no fill|won't fill|not get filled|not execute
@trailing|Trailing stops|stop|trailstop
12 ? How does a 10% trailing stop work? :: follow|trail|moves up|high|peak|up & sell|exit|out|stop|get out & ! buys more|never moves|gain of
118 =trailstop
@buystop|Buy stops and breakouts|stop
106 ? A stock is at $58 and you place a buy stop at $62. What are you trying to do? :: breakout|break out|above|breaks|strength|momentum|confirm|passes|goes over & buy|enter|entry|get in|above|breakout|break
@duration|How long orders live|limit
104 ? You place a day order and it isn’t filled by the close. What happens to it? :: cancel|expire|gone|dies|disappear|killed|ends
105 ? What does GTC mean on an order? :: cancel|good til|good until & open|stay|cancel|until..cancel & ! end of|close|today
112 ? What does fill-or-kill (FOK) mean? :: ~all|full|complete|entire & immediate|nothing|now|right away|instant|at once|cancel|kill & ! by the close|end of|partial
109 ? When does a market-on-close (MOC) order fill? :: close|closing|end of day & ! before the clos|just before|next open|any time
110 ? What does an OCO (one-cancels-other) order do for you? :: target|profit|both|two|exit & stop|loss & other|cancel|one & ! two different|stay live|different stock
@bigorders|Trading size without moving the price|liquid
68 ? A big fund uses a VWAP order. What price is it aiming for? :: average|avg|vwap|mean & volume|price|weighted
113 ? You want 50,000 shares of a stock that trades 200,000 a day. How do you buy them? :: slice|split|small|smaller|pieces|over time|spread|gradual|break|vwap|twap|chunks|batches|slowly|parts
130 ? What is a dark pool? :: private|hidden|off exchange|off-exchange|secret|not public|without showing|anonymous|dont display|not display & ! penny|illegal|overnight
@settle|Settlement
122 ? What does T+1 settlement mean? :: one|1|next|day after & day|business & ! wait|cannot|cant|before you can sell|to cancel
@halts|Halts and circuit breakers
123 ? At what S&P 500 daily drops do market-wide circuit breakers kick in? Name the first one at least. :: 7 & ! from the open|5
124 ? What usually causes a halt in a single stock? :: news|sharp|volatil|big move|pending|fast|limit up|luld|announce|sudden|spike|price move
@indexflow|Index changes and closing auctions|etf,liquid
128 ? A stock is joining the S&P 500. What often happens to it, and why? :: ~up|~buy|demand|surge|inflow & fund|passive|index|must|have to|track|demand|price|stock & ! pause|halt|falls
134 ? Near the close there’s an imbalance of 2 million shares to buy. What does that tell you? :: ~buy|more|demand & more|up|higher|than|push|rise|pressure|demand
@pfof|Payment for order flow|spread
129 ? What is payment for order flow? :: pay|paid|payment|money & broker & market maker|route|send|orders|citadel|wholesal|retail|robinhood & ! brokers pay|exchanges pay|investors pay
@level2|Order book depth|spread
132 ? What does Level 2 data show you? :: order book|book|depth|bids|levels|orders|each price|asks|different price & ! short interest|borrow|news
@onepct|The 1% rule||riskdollars,atr
14 ? What is the 1% rule? :: 1|one & risk|dont risk|lose|loss|max|no more than
156 =riskdollars
171 ? Why do pros measure risk as a % of the account instead of dollars? :: scale|consistent|grow|size|same|proportion|adjust|relative & ! easier|tax|broker|s&p
@sizing|Position sizing|onepct|sharesize,sizepct
15 =sharesize
158 =sizepct
161 =sharesize
157 ? What does position sizing decide? :: how many share|number of share|size|how much|amount|how big|shares & ! where|when|how many trades|which
166 one|single|bad|blow|sink|limit|concentrat|surviv|protect|wipe|big loss|lose too much|diversif|all your
360 emotion|excite|bias|hype|feeling|objective|greed|temptation|influence|discipline|impuls & ! broker|chart software|tax
@recover|Losses need bigger gains|onepct|recover
16 =recover
160 =recover
@rmultiple|R and reward-to-risk|onepct|rr
17 ? What does a risk/reward of 1:3 mean? :: risk..1|risk..one|lose..1|1..to..3|1..for..3|one..three & 3|three & ! 3..to..1|three..one
182 risk|loss|lose & initial|per trade|trade|unit|1r|amount|multiple|planned|original|you
183 =rr
@breakeven|Break-even win rate|rmultiple|bewr
163 =bewr
164 =bewr
@expectancy|Expectancy|breakeven|expect,expectyear
18 =expect
165 =expect
162 =expectyear
308 ? Say the formula for expectancy per trade in words. :: win & loss..x|loss..times|lose..times|losing..times|loss rate|loss..by|loss..* & minus|subtract|less|-
@diversify|Correlation and diversification|sizing|twovol,c_corr
19 ? Why is holding 10 tech stocks weak diversification? :: together|correlat|same|similar|one sector|alike|all fall & ! dividend|fee
179 ? Two holdings have a correlation of +0.9. What does that mean? :: together|same direction|same way|same time|in sync|tandem|similar|along|both & ! opposite|same return|never
70 ? What happens to correlations in a crash, and why is that dangerous? :: together|1|one|~up|spike|converge|everything|all fall|all drop|same|sell everything
178 =twovol
256 correlat|commodit|oil|together|driver|one bet|similar & ! same stocks|double counting|fee
@drawdown|Drawdown|recover|maxdd
20 ? What is a max drawdown? :: peak|top|high|highest & trough|bottom|low|lowest|drop|fall|decline|loss|down
173 =maxdd
181 ? You’re down 30% and your rules say cut size in half. What’s the point of that rule? :: preserv|protect|surviv|save|limit|less|capital|slow|reduce|cut|lose less|time|buy time|stop
188 ? Why is a backtest's max drawdown usually an underestimate of your future worst drawdown? :: past|history|one|sample|worse|future|only|never|luck|happened|different
371 real|emotion|uncertain|feel|fear|pain|scar|stress|dont know & ! taxed|always deeper|hide losses
@streaks|Losing streaks are normal|expectancy|streak
159 =streak
63 ? Your system wins 55% of the time. You just lost five in a row. What do you make of that? :: normal|expect|random|chance|happen|variance|common|luck|not a sign|fine|probab
372 ? What is the gambler’s fallacy in trading? :: due|owed|next|must win|bound to|coming|has to|win soon
184 ? Why is it risky to size up right after a hot streak? :: overconfiden|biggest..loss|end|luck|random|most..risk|before..los|biggest right|confiden|lose more|revert|next..los & ! edge has|fill|broker|tax
@kelly|Kelly bet sizing|expectancy|kelly
22 ? What does the Kelly criterion tell you? :: size|how much|bet|fraction|percent|amount|how big & grow|optimal|maxim|edge|best|long|bankroll|risk & ! which stock|leverage|broker
175 ? Full Kelly says bet 20%. Why do most people bet half that or less? :: volatil|drawdown|noisy|wrong|error|estimate|risk|swing|uncertain|overestimat|safe|big loss|ruin|losses
176 =kelly
177 =kelly
@ruin|Risk of ruin|kelly
180 ? What mix of bet size and edge makes risk of ruin rise fastest? :: ~big|large|too much|oversiz|high & edge|thin|small|modest|weak|low|little & ! small fixed|strong edge|small bet|small size
186 ? What is tail risk? :: rare|extreme|unlikely|big|crash|black swan|outlier|unexpected|huge|worst & move|event|loss|risk|normal|swan|crash|happen|rare|extreme
@voltarget|Volatility targeting|sizing|voltarget,invvol
167 ? What does volatility targeting do to your position sizes? :: size|sizing|position|adjust|weight|bigger|smaller|reduce|scale|less|exposure & volatil|vol|risk|steady|constant|target
168 =voltarget
169 =voltarget
315 ? What does sizing by inverse volatility do? :: low|lower|calm|less volatil|stable|inverse|high..small|high..less & ~up|larger|bigger|weight|size|more|small|less & ! dropped|equal-weighted|equal weighted
316 =invvol
@sharpe|Sharpe and Sortino|voltarget|sharpe
69 ? Two strategies earn the same, but A swings half as much as B. Which score does A win on? :: sharpe
172 =sharpe
170 ? What does the Sortino ratio count that the Sharpe ratio lumps together? :: downside|down|negative|bad|loss|below
@beta|Beta|diversify|beta
71 =beta
@cagr|Compound growth||cagr
174 =cagr
@trend|Trend structure
24 ? What does an uptrend look like in its highs and lows? :: higher high|higher..high|highs..higher|higher & higher low|higher..low|higher..lows|lows..higher & ! lower
137 ? What does a downtrend look like in its highs and lows? :: lower high|lower..high|highs..lower|lower & lower low|lower..low|lower..lows|lows..lower & ! higher
149 ? Your system trades monthly. Why look at a weekly chart instead of a daily one? :: noise|longer|big picture|trend|filter|smooth|match|zoom|fits & ! dividend|law|more signals
@support|Support and resistance|trend|c_flip
25 ? What tends to happen at a support level? :: ~buy|buyers|demand|bounce|floor|bounces|stops falling|holds
138 ? What tends to happen at a resistance level? :: ~sell|sellers|ceiling|supply|reject|struggle|cant break|stop..rising|stop..up|stops going up|blocks & ! buying has|falling|floor|buyers step
31 ? Support broke, and now price is climbing back up to it. What will that level probably act as? :: resistance|ceiling
154 people|traders|everyone|watch|believe|same place|expect|crowd|others|many & ! exchange|law|market makers must
73 ? Price gaps up above resistance and holds all day. What does that tell you? :: demand|strong|support|buyers|bullish|strength|continu|interest & ! weak|revers|lack
@volume|Volume confirms moves|trend|c_vol
26 ? A breakout comes on high volume. What does that tell you? :: reliable|better|stronger|trust|conviction|real|likely|strong|confirm|valid|good|work & ! less|fail|reverse|worse
144 ? Price is rising but volume is falling. What does that suggest? :: weak|weaker|conviction|fragile|not strong|less|fewer|fade|unsustain|suspicious|not reliable|lack|running out|few buyers|revers
152 ? On-balance volume is rising while price goes nowhere. What does that suggest? :: accumul|~buy|buyers|buying|demand & ! distribution|selling into|sellers
@ma|Moving averages|trend|smacalc
146 =smacalc
147 ? How does an EMA behave differently from an SMA of the same length, and why? :: ~fast|react|closer|respons|sensitiv & recent|latest|weight|newer|new|last & ! slow|volume|same
27 ? What do people use the 200-day moving average for? :: long|long-term|overall|big picture|major & trend|direction|term|bull
28 ? What is a “golden cross”? :: 50|fifty|shorter|short term & 200|above|over|long|longer & ! below|under|death
139 ? Price crosses above its 50-day average on strong volume. How do people read that? :: ~up|bull|positive|momentum|strength|good|buy & ! down|sell|long-term|bear
148 ? Price is 15% above its 200-day average, far more than usual. What does mean-reversion logic expect? :: extend|stretch|pull|back|revert|fall|drop|return|overbought|down|come down|lower|correct
@oscill|RSI, MACD, ADX and Bollinger Bands|ma,volume|c_div
29 ? RSI is above 70. What does that suggest? :: overbought|over bought|stretched|hot|too high|extended|bought
140 ? What two things does RSI compare? :: gain|up|ups|rises|wins|positive & loss|losses|down|downs|falls & ! volume|dividend
33 ? What is bearish divergence between price and RSI? :: price|higher high|new high & rsi|momentum|indicator & lower|weak|fall|down|not confirm|doesnt|fad & ! lower low|both
141 ? MACD crosses above its signal line. How do people read that? :: ~up|bull|positive|momentum|buy|improv
142 ? The Bollinger Bands squeeze tightly together. What often comes next? :: ~vol|expan|big|explos|breakout|break out|large & ! quiet|stay low|calm|guarantee
155 ? ADX is above 25. What does that tell you? :: strength|strong|trending|trend & ! uptrend|up trend|downtrend|overbought|with price|volume
@candle|Reading candles|trend
136 ? Which two prices make up a candle’s body? :: open & close & ! gap|prior|high and low|high to low
143 ? A doji candle opens and closes at about the same price. What does it say? :: indecis|undecided|unsure|uncertain|neither|balance|tie|no direction|even|stalemate|equal|no winner|hesitat
30 ? A daily candle has a long lower wick. What happened that day? :: ~buy|buyers|reject|pushed..up|bought|recover|bounc & ! sellers..back down|sellers..drove|sellers won|heavy selling
@patterns|Chart patterns|support,volume
145 ? When is a head-and-shoulders top confirmed? :: neckline|neck
150 ? Describe a bull flag from start to finish. :: ~up|sharp|spike|run|pole|surge|rally & pull|consolid|pause|drift|tight|flag|rest|dip|sideways & ! long sideways|volume spike|fall..then rise|sharp drop
72 crowd|everyone|regime|change|exploit|others|environment|too many|market|condition|discover|decay|arbitrag|overfit|different|known
@logscale|Log charts
151 ? Why use a log scale for a chart covering decades? :: percent|%|percentage|relative|proportion|same distance|ratio
@atr|ATR|candle|atr
32 =atr
@momidea|What momentum is|trend|momret
34 ? What is the idea behind momentum investing? :: winner|win|strong|up|gone up|rising|perform|trend|leaders|past|recent & keep|continu|stay|persist|more|still|tend
221 past|previous|recent|history|prior|return|performance & return|price|perform|window|period|gain
192 =momret
211 ? What did Jegadeesh and Titman find in 1993? :: winner|best|top|strong & keep|outperform|continu|beat|persist|still & ! losers..beat|dividend|3 5
204 ? Momentum shows up in stocks, bonds, commodities and currencies. What does that suggest about its cause? :: human|behavio|psycholog|people|underreact|herd|emotion|investors|crowd|slow|universal
@mom121|The 12-1 signal|momidea|mom121
35 ? What is the classic momentum lookback window, and which part does it skip? :: 12|twelve|year & skip|exclud|ignor|leave out|except|minus|without|12 1|last month|recent month|most recent|one month|1 month & ! including|5 years
191 =mom121
76 revers|mean|snap|bounce|noise|short-term|flip|pull back|revert|opposite
205 ? Why blend 6-month and 12-month lookbacks instead of picking one? :: one|single|luck|robust|average|smooth|depend|diversif|overfit|combine|balanc|reliab & ! avoid..rebalanc|double|leverage
206 ? How do 3-month momentum signals behave compared with 12-month ones? :: ~fast|react|more|whipsaw|noise|respons|sensitiv|turnover|flip|false & ! less often|fewer|stable|slower|same
@relstr|Relative strength|momidea|rscall
39 ? What does relative strength compare? :: benchmark|index|spy|market|other|another|peer|sector|compare|s&p
190 ? What question does relative momentum ask about an asset? :: peer|other|another|better|relative|compare|versus|against|rank|beat|outperform & ! cheap|p e|lower|value
198 =rscall
199 =rscall
193 ? XLF is up 15% and XLV is up 8%. Which does relative momentum rank first? :: xlf..first|xlf..ahead|xlf..xlv|xlf|financ & ! xlv ahead|xlv..first|xlv..xlf|need
212 ? In sector rotation, what is a laggard? :: weak|worst|behind|slow|bottom|underperform|lag|poor|low|worse & sector|perform|return|rank|one & ! volume|price of
@rotation|Sector rotation|relstr,etf
36 ? What is sector rotation? :: ~buy|mov|shift|rotat|money|switch|chang|invest & lead|strong|winner|best|sector|outperform|hot
255 ? Sector rotation only works if one thing is true about leaders. What? :: persist|last|continu|trend|keep|long enough|stay & ! mean-revert|mean revert|laggard|random
209 ? Why hold the top 3 sectors instead of only the top 1? :: diversif|smooth|spread|less risk|volatil|safer|steadier|reduc|not all in & ! removes|no longer|raises return
222 ? What changes if you weight your top sectors by momentum score instead of equally? :: concentrat|top|winner|strong|risk|more|heav|upside|leader|exposure
@absmom|Absolute momentum and trend filters|momidea,ma|trendcall
189 ? What question does absolute momentum ask about an asset? :: ~up|positive|own|itself|cash|above zero|gone up|trend|risen & ! cheap|value|p/e
218 ? “Time-series momentum” goes by a simpler name. What is it? :: absolute|trend follow|trend-follow|own
194 =trendcall
208 =trendcall
40 bear|crash|down|avoid|protect|cash|drawdown|step|safe|fall|loss|losses
207 ? What does absolute momentum add to a rotation system? :: drawdown|protect|bear|cash|loss|losses|crash|down|risk|step
215 ? A 200-day filter kept you out for much of 2008. What does that protection cost you in other years? :: whipsaw|late|miss..rebound|miss..rally|miss..recover|re-entry|reentry|choppy|false|v-shaped|slow|rebound|recover & ! dividend|tax|nothing
216 bill|tbill|treasur|cash|short-term|money market|bil|t-bill & ! high-yield|corporate|junk|gold|stock
213 ? One system always buys the top-ranked asset. Another only buys if its return is above zero. How will they behave differently? :: rank..always|rank..pick|rank..something|always|leader|best & cash|threshold..nothing|threshold..zero|zero|none|out & ! volume|every month|single stock
@dualmom|Dual momentum|relstr,absmom|dualcall
74 ? Dual momentum uses two tests. What are they? :: relative|strongest|rank|peers|best|cross|other & absolute|cash|own|time|t-bill|bills|trend filter|positive & ! earnings|broker
195 =dualcall
@whipsaw|Whipsaw, turnover and costs|absmom|costdrag
197 ? What is a whipsaw in a system with a trend filter? :: back and forth|in and out|out and in|flip|chop|repeated|again|back in|false|sideways|buy..sell|sell..buy|over and over & ! trend resumes|gives back|winning trend
202 ? What does turnover measure in a rotation system? :: bought|buy|sold|sell|replac|swap|traded|changes hands|trade|trading & ! commission|spread|ranking|how many holdings
203 =costdrag
41 ? You could rebalance a rotation strategy daily or monthly. What are you trading off? :: ~cost|trades|churn|turnover|whipsaw|slippage|tax|commission & react|respons|fast|slow|speed|~cost|quick|late
319 ? Why only rebalance when a weight drifts past a set band? :: ~cost|less trad|fewer trad|turnover|unnecessary|churn|fees|overtrad & ! raise|every small|leverage
298 ? You add realistic costs to a backtest. What usually happens to returns? :: ~down|worse|smaller & ! slow|raises|sharpe|no effect
@momcrash|Momentum crashes|momidea
38 ? What is the biggest known danger of momentum strategies? :: crash|revers|flip|turn|sudden|snap|shift|change
196 ? Why did momentum crash in 2009? :: winner|old|past|held|hold|loser|losers|junk|beaten|short & loser|losers|rall|rip|bounce|surge|rebound|up|snap|recover|jump|soar
210 late|slow|old|time|lag|still|yet|delay|catch|behind|past|leaders
217 ? When does momentum do worst? :: revers|flip|leader..change|leadership|shift|sudden|turn|crash|abrupt|regime|rebound & ! rarely|persist
214 volatil|vol|spike & less|small|smaller|reduc|cut|down|lower|limit|scaling down & ! raises|vol is low|calm
@volmom|Volatility-adjusted momentum|momidea,voltarget|retvol
42 =retvol
219 ? Trend following loses often but can still make money. What do its wins and losses look like? :: few..big|few..large|few..win|occasional|rare..big|some..big|big win|large win|huge & small|loss|losses|many & ! most trades win|losing trades are
@breadth|Market breadth|weighting|c_breadth
200 ? What is market breadth? :: how many|number|percent|%|participat|most|many|share of & stock|stocks|companies|200|rising
201 ? SPY hits a new high, but only 40% of its stocks are above their 200-day. What’s going on? :: few|narrow|handful|mega|large|top|big|concentrat|weak
@defensive|Defensive sectors|etf
225 utilit|xlu|staple|xlp|health|xlv
224 ? What kinds of things do the companies in XLP sell? :: staple|food|grocer|household|beverage|essentials|necess|soap
238 ? Why is health care called defensive? :: need|always|demand|sick|recession|regardless|still|necess|people|steady
227 ? A recession hits. Name a sector that usually holds up best. :: utilit|xlu|staple|xlp|health|xlv|defensive
243 utilit|xlu
220 ? The XLU/SPY ratio is rising fast. What are investors doing? :: defens|safe|fear|risk-off|risk off|cautio|nervous|worried|protect|scared
247 ? The index is rising, but staples are leading. How do you read that? :: cautio|defens|late|nervous|worry|worried|hedg|warning|safe|fear
@cyclical|Cyclical sectors|defensive
235 ? What do a cyclical sector’s earnings depend on? :: economy|cycle|economic|growth|gdp|boom|business & ! stable|steady|whether
236 discretion|xly
228 ? XLY is beating XLP. What does that say about investors? :: risk|confiden|optimis|appetite|bull|spend|greed|risk-on
252 ? The market is “risk-on”. Which groups are leading? :: tech|xlk|discretion|xly|small|growth|cyclical & ! staples|utilit|bond
240 ? Why watch industrials (XLI) to judge the economy? :: economy|capital spend|transport|shipping|goods|orders|manufactur|cycle|business..invest|build & ! steady|defense|government
253 ? Why do people watch semiconductors as an early signal? :: before|early|first|lead|ahead|orders|chips|everything|advance
@energy|Energy, materials and inflation|cyclical
223 xle
232 ? Oil jumps 40%. Which sector gains most directly? :: energy|xle|oil
233 ? When do materials (XLB) usually do well? :: growth|commodit|inflation|demand|global|construction|economy|metal
75 ? It’s late in the cycle and inflation is high. Name a sector that often leads. :: energy|xle|oil|material|xlb|commodit
239 ? Money moves from XLK into XLE and XLB. What is the market pricing in? :: inflation|late|commodit
242 demand|inflation|hot|price|capacity & ! defensive|rate-sensitive|growth stalls
254 ? Rates and inflation shot up in 2022. Which sector led by a mile? :: energy|xle|oil
@cycle|Which sectors lead when|cyclical,energy
37 ? An economy is just starting to recover. Name a sector that often leads. :: financ|bank|xlf|industr|xli|discretion|xly|cyclical & ! utilit|staple
226 ? The economy is in steady mid-cycle growth. Name a sector that has often led. :: tech|xlk|industr|xli
248 early|ahead|differ|vary|before|forward|price in|priced|every cycle|timing|expect|not the same|length & ! bonds|fee
249 ? The Fed cuts rates and there’s no recession. Name a group that has often done well. :: real estate|xlre|small|financ|bank|cyclical|homebuild|rate-sensitive|rate sensitive
@sectorweights|How the sectors fit together|weighting
234 ? Name a company, or kind of company, inside XLC. :: google|alphabet|meta|facebook|netflix|media|telecom|internet|communication & ! only|no internet|semiconductor
244 ? You buy all 11 S&P sectors. What do you own? :: ~all|spy|s&p|500|index|make up|add up|cover & ! top 100|us stock|u.s|not just|overlap
250 ? Energy fell below 3% of the S&P in 2020, then came back to about 5%. What does that show about sector weights? :: change|shift|perform|not fixed|over time|dynamic|fluctuat|move & ! back toward|earnings not|equal weight|committee
@fedbasics|The Fed and its rate||bps
257 ? What is the Fed’s main policy rate called? :: fed fund|federal fund|fund rate|funds rate|overnight
259 ? The Fed has two jobs. What are they? :: price|inflation|stable & employ|job|unemploy|labor
288 fed|fomc|federal reserve
264 =bps
276 ? What does the Fed’s dot plot show? :: rate|rates & official|forecast|project|member|fed..think|fed..expect|policymaker|each & ! market|futures|past
277 ? The ISM Manufacturing PMI is above 50. What does that mean? :: expand|grow|growth|expansion|good|strong
@inflation|Inflation||inflprice
258 ? What is inflation? :: price|prices|cost|dollar..less|purchasing|money..less|worth less & ~up|less|over time|general|lose & ! money supply|stock|home price|wages only
44 ? What does CPI measure? :: consumer|price|prices|inflation|cost of living & ! producer|wholesale|stock price
260 ? Why does PCE inflation get special attention? :: fed|prefer|target
261 ? What does “core” inflation leave out? :: food & energy|gas|oil & ! medical|housing|rent
281 ? What is deflation? :: price|prices|cost|inflation & ~down|negative & ! slow|stock|house|wage|slower
282 ? What is disinflation? :: inflation|price|prices & slow|slowing|cool|lower|less|fall|falling|decreas & ! wage|negative|prices fall|below zero
@growth|Growth, jobs and recessions
268 ? What does GDP add up? :: value|total|output|everything|sum|size|goods & produc|econom|goods|services|makes & ! abroad|citizen|stock market|exports only
269 ? GDP falls two quarters in a row. What do people usually call that? :: recession
270 ? What is stagflation? :: inflation|prices..rise|rising prices|high prices & weak|slow|stagnant|no growth|unemploy|recession|stagnat|low growth & ! strong growth|falling price|low inflation|deflation
262 ? Why does the monthly jobs report move markets? :: econom|strength|health|rates|employ|growth|labor|fed..next|expect & ! formula|only data|directly sets
278 ? Jobless claims keep climbing from low levels. What does that often warn of? :: recession|weak|slow|downturn|layoff|trouble|unemploy & ! lags|already|strong
285 ? What sets off the Sahm rule? :: unemploy & ~up|0.5|half|point|above|low
@ratesstocks|How rates reach stocks|fedbasics,inflation
45 ? What kind of stocks get hurt most when rates go up? :: growth|tech|long-duration|long duration|future|unprofitable|nasdaq
237 ? Why do rising real yields hurt tech? :: future|far|discount|cash flow|later|duration|long
271 discount|valuation|cheap|liquid|lower rate|borrow|stimul|easier|future|worth|money
263 ? In a hiking cycle a jobs report comes in hot. What usually happens to yields and to rate-sensitive stocks? :: yield..up|yield..rise|yield..higher|rates..up|rates..higher|rates..rise|up|rise & stock|down|fall|drop|sell|hurt|lower & ! yields down|growth stocks up|stocks up|across the board
279 ? How do Fed rate hikes slow the economy? :: borrow|loan|expens|mortgage|cost|credit|debt|financ & less|spend|invest|slow|cost|expens|borrow|home|business|high
280 ? People say Fed policy works with “long and variable lags”. What does that mean? :: effect|econom|impact|hit|work|felt|show|take & time|month|delay|slow|lag|later|year|not right away|while & ! markets take|fed waits|cuts reach|fixed
287 ? What does “higher for longer” mean? :: rate|rates & stay|high|elevated|remain|long|pressure & ! reit|keep rising|growth stays|inflation stays|tech names
@liquidity|QT, stimulus and the Fed put|ratesstocks
77 ? What is the central bank doing during quantitative tightening (QT)? :: shrink|drain|sell|reduc|less|roll off|remov|pull|tighten & balance sheet|liquid|bond|money|cash|asset & ! print|adding|adds|buys
274 ? What is the “Fed put”? :: fed & rescue|save|cut|eas|help|support|step|bail|stop|protect|fall|drop
289 ? The government spends big while everyone already has a job. What’s the likely side effect? :: inflation|overheat|prices..up|yields..up|yields..higher & ! lower yield|no real|no effect
@credit|Credit spreads|bondbasics
266 ? Credit spreads are widening. What are bond investors telling you? :: extra|demand|more|compens|gap|premium|riskier|higher & corporate|scared|risk|default|fear|junk|credit|safe & ! short and long|less yield|faster|accept
267 widen|blow|bigger|wider|out|larger|increase|rising
387 ? Why do junk bonds pay more? :: default|risk|not pay|not get paid|bankrupt|fail|riskier & ! rate risk|tax|longer
388 ? A company’s credit rating is cut. What happens to its bonds? :: yield..up|yield..higher|yield..rise|price..down|price..fall|price..drop|price..lower|raises..yield & ! price up|coupon|yield down|bonds price up|no effect
@oildollar|Oil, the dollar and commodities|inflation
265 ? Why does an oil shock hurt most of the economy? :: cost|tax|expens|spend less|less..spend|input|inflation|gas|higher price & ! wages|strengthens
48 ? Who gets hurt by a strong US dollar? :: multinational|exporter|export|companies..overseas|companies..abroad|overseas|earnings..abroad|sell..abroad|foreign sales|foreign revenue|international & ! importers|tourist|foreign companies
251 ? Which sectors get hurt most by a strong dollar? :: tech|xlk|material|xlb|multinational|industr
275 priced in dollar|priced..dollar|foreign|expens|cost..more|buyers..more|other currenc & ! euro|output|flood
@vix|VIX and fear||vixday,vixmonth
47 ? What does the VIX measure? :: volatil|swing|fear|move & expect|next|future|option|month|fear|s&p|impl & ! past|actual|bond|interest rate|volume
272 =vixday
273 =vixmonth
286 stock|stocks|equit & ! foreign stocks|treasuries together|stocks and treasuries|only the dollar
@bondbasics|Bond prices and yields|fedbasics
378 ? What is a bond’s coupon? :: interest|payment|income & bond|pay|fixed|regular|coupon|interest|rate
43 ? When the Fed raises rates, what usually happens to existing bond prices, and why? :: ~down & new|better|yield|pay|attractive|old|opposite|invers|coupon|compete
379 ? How do a bond’s price and its yield move against each other? :: opposite|invers|different direction|other way|up when|one goes up|against
380 new & ~up|better|old|lower|cheap|attractive|compet|pay|coupon & ! cut the coupon|issuers cut|default
392 ? What do money market funds mostly earn? :: short|treasur bill|fed|t-bill|bills|overnight|policy rate & ! long-term|10-year|stock|corporate
395 ? What do people use as the “risk-free rate”? :: bill|tbill|t-bill|3-month|short|treasury & ! 30-year|corporate|stock|10-year
230 dividend|debt|bond-like|like bond|like a bond|borrow|yield|loan & ! bond portfolio|hold large
231 ? When does real estate (XLRE) tend to suffer? :: rate|rates|yield|yields|borrow|interest & ~up|high|spike
@duration2|Duration and convexity|bondbasics|durmove
381 =durmove
391 =durmove
382 ? Which has more interest-rate risk, a 2-year or a 30-year Treasury, and why? :: 30|thirty|longer & long|longer|duration|time|year|years|more|lock
393 ? What does convexity do for a bondholder? :: gain|gains|~up & loss|losses|than|fall|curve|down|less & ! losses..exceed|losses from rising yields exceed|coupons compound|linear
394 ? Real yields went from about −1% to +2% in 2022. What lost the most? :: long|growth|duration|tech|tlt & ! short-duration|short duration|t-bills|cash|energy
283 inflation|rate hike|rates..up|rates..rose|hike|rais|higher rate & ! cut|collapsed|war
284 ? Stocks and bonds are falling together. What are investors usually worried about? :: inflation
@curve|The yield curve|bondbasics|curve
383 =curve
46 ? The 2-year yield is above the 10-year. What has that often come before? :: recession|slowdown|downturn
384 ? What is a bear steepener? :: long|10|longer|30 & long..fast|long..more|~fast|rise|rising|up & ! short..faster than long|short yields rise|fall|long yields fall
390 ? Short rates fall ahead of a recession and the curve un-inverts. What is that move called? :: bull..steep|bull & steep & ! bear|flatten
241 ? The yield curve steepens. Which business usually benefits? :: bank|financ|xlf
229 curve|steep|margin|credit loss|loan loss|borrow..short|rates|spread|lend & ! falling long|regulator|flat
389 ? What is the term premium? :: extra|more|additional|compens|higher|premium|bonus & long|longer|hold|matur|time|duration|years
@realyield|Real yields and TIPS|bondbasics,inflation|realyield
78 =realyield
386 =realyield
385 ? What do TIPS protect you from? :: inflation|cpi
@backtest|Backtests and their traps||
290 ? What is a backtest? :: past|histor|old|previous & test|rule|strateg|simulat|try|run|data
23 overfit|cost|surviv|slippage|fee|bias|curve|tuned|fit|look ahead|dead|delisted
291 ? What is overfitting? :: past|noise|too well|too close|curve|tun|specific|memor & new|future|fail|noise|live|history|data|past & ! too little|misses
309 ? What is paper trading good for? :: without|no risk|practice|real money|bug|execution|test|no money|risk free|risk-free|mistake|errors
@leaks|Look-ahead and survivorship bias|backtest
292 ? What is look-ahead bias? :: future|not available|wasnt available|didnt have|ahead|unknown|later|tomorrow|not known|wouldnt|couldnt
296 ? Your backtest decides with today’s closing price and buys at that same close. What’s wrong? :: look-ahead|look ahead|lookahead|know|future|not yet|before|same time|cheat|already
322 ? You compute the signal on the close and trade at the next open. What is that gap called, and what does it avoid? :: lag|delay|execution|realistic|avoid..look & ! since the signal|slippage|error
293 ? A backtest uses only today’s list of companies. What bias is that, and what does it miss? :: surviv|still|exist|fail|dead|bankrupt|delist|only|ignor|gone
301 ? You backtest sector rotation from 1999 using today’s 11 sector ETFs. What’s the problem? :: didnt exist|not exist|exist|hindsight|surviv..bias|not around|werent|newer|not yet|knew & ! next-day|dropped many|xlf
@robust|Is the result real or lucky?|backtest,leaks|tstat,c_fit
295 unseen|new data|not used|never seen|different data|fresh|overfit|hasnt seen|wasnt tuned|hasnt|not tuned|not trained & ! code|speed
294 ? How does walk-forward testing work? :: next|unseen|new|forward|repeat|roll|out of sample|then test & ! all the data|at once
297 ? You test 200 settings and keep the best one. How much should you trust its result, and why? :: luck|chance|overfit|bias|inflat|random|too good|curve|fluke|unreliable
300 ? A 10-month filter works, but 9 and 11 months fail badly. What does that tell you? :: overfit|fragile|luck|curve|not robust|fluke|chance|unreliable|coincidence|specific
311 ? How does data-snooping bias creep in? :: same|reuse|many|again|until|repeated|torture|over and over|multiple
317 ? How do you tell that a system is robust? :: different|across|nearby|many|various|other|multiple|range|similar & ! one parameter|high win|wide margin|best
310 different|condition|all|crash|environment|how|every|handle|various|regime|surviv
@samplesize|Sample size|robust|months,stderr,tstat
313 =months
314 small sample|few|sample|luck|not enough|little data|random|chance|limited & ! cost|fee|broker
299 =stderr
320 =tstat
321 ? What do you learn by reshuffling a trade list thousands of times (Monte Carlo)? :: luck|range|possib|random|worst|scenario|drawdown|differ|how bad & ! best parameter|raise|luckiest|predict
@sysstats|System scorecard|drawdown,expectancy|mar,pf
302 =pf
303 =mar
304 ? A strategy climbed steadily, then went flat for two years. What might be happening? :: fad|edge|decay|regime|stop..working|change|not working|die|died|weaker|crowd|investigat & ! cost|broker|fine|double
305 ? A strategy rises smoothly except for one sudden 40% drop. Why is it riskier than its average looks? :: tail|average..hide|average..mask|crash|ruin|hide|extreme|wipe|rare|worst|one..drop|hard to recover & ! already|too often|prices them
@runsystem|Running a system live|sysstats|c_dd
306 ? Your live drawdown is within the backtest’s normal range. What do you do? :: keep|follow|stick|continu|nothing|stay|hold|normal|trust|run
307 ? What’s a sensible rule for shutting a system off? :: pre|before|limit|drawdown|decided|advance|set|written|max
323 ? A live strategy’s yearly Sharpe falls far below anything in its backtest. How do you treat that? :: review|limit|investigat|evidence|check|compare|pause|warning|reduce|plan & ! proof|by feel|ignore|double
318 rule|system|mistake|learn|follow|discipline|broke|why|review & ! tax|drop|broker
64 ? Your automated system hits its drawdown limit. What do you do? :: pause|stop trading|review|plan|follow|step back|reduce|break|stop & ! turn off|double|new strategy|let it
368 ? Why do fixed rules beat gut feel for many traders? :: emotion|feeling|consisten|disciplin|fear|bias
370 ? Your system says sell XLK, but you feel it will bounce. What do you do? :: follow|system|stick|rules|trust|journal|sell & ! half|wait|feeling is
@callput|Calls and puts||intrinsic,putprofit
49 ? What does buying a call option give you? :: ~buy & right|strike|option|choice|set|fixed|at a & ! obligat|must|have to
50 ? You own a put option. Which way do you want the stock to go? :: ~down
324 ? What is an option’s strike price? :: price & buy|sell|exercise|agreed|set|fixed|contract & ! up front|premium|pay to buy|current
325 ? You buy a call. What’s the most you can lose? :: premium|what..paid|what..pay|paid|cost of & ! plus|strike|unlimited
326 =intrinsic
327 =putprofit
328 ? When is an option “out of the money”? :: no intrinsic|zero intrinsic|intrinsic|worthless|no value|not profitable|wouldnt|no point|not worth|above..stock|below..stock|strike..above|strike..below & ! delta|expired
338 =contract
341 ? What does it mean when an option is assigned? :: seller|writer|obligat|must|has to|fulfill|exercised|have to
@opbreakeven|Option break-even and leverage|callput|callbe
336 =callbe
335 ? A $5 call on a $100 stock is leverage. Why? :: small|~big|percent|%|double|control|less money|wipe|magnif|cheap|little|premium
@greeks|Delta and theta|callput|delta
52 =delta
51 ? What is theta? :: time|decay|every day|each day|daily & decay|value|lose|day|time|expir|loss|passes
333 ? Which loses more value per day to theta, a 7-day or a 90-day at-the-money option, and why? :: 7|seven|short|shorter & ~fast|near|close|less time|accelerat|expir|time|soon
332 ? What does vega measure? :: implied|volatil|iv|vol
80 ? Which options have the most gamma? :: at the money|atm|at-the-money|near the strike|strike & expir|close to|near|soon|short|days
340 ? What are 0DTE options known for? :: gamma|theta|swing|explos|risk|volatil|fast|huge|worthless|extreme|wild|gambl & ! low-risk|low gamma|barely|safe|cheap
339 ? When does market-maker hedging make a stock’s move bigger? :: short gamma|negative gamma & ! long gamma|long delta
@iv|Implied volatility|greeks,vix|c_iv
329 ? What is implied volatility? :: expect|forecast|predict|future|market think|priced|anticipat|implied by & volatil|move|swing|moves|vol
53 ? What is IV crush after earnings? :: uncertain|volatil|iv|premium|option price|value & ~down|drop|collapse|crush|disappear|gone|vanish
334 ? You buy a straddle: a call and a put at the same strike. When do you make money? :: move|big|swing|volatil|lot|moves & either|moves a lot|big move|both|direction|up or down|any way|way|big & ! after you buy|still|drops after|quiet
406 ? Options priced in an 8% earnings move and the stock moved 3%. Who made money? :: sell|seller|sold|short|writer
337 ? The put-call ratio spikes. How do some people read that? :: fear|hedg|contrarian|bottom|bullish|protect|scared|panic|worried & ! confirmed|broken
@writing|Selling options|callput
54 ? What do you gain and give up when you sell a covered call? :: cap|capped|limit|give up..upside|give up|miss|less upside|lose..upside & income|premium|extra|money|paid & ! unlimited
330 ? You sell a cash-secured put and get assigned. What must you do? :: ~buy & strike|share|stock|100|assigned & ! buy a call|sell the stock|cash only
331 ? You own a stock and buy a put on it. What does that do for you? :: insur|protect|hedg|floor|downside|limit
79 ? You sell a naked put. What stock position does it act like, and what is your risk? :: ~buy|long|own|stock & strike|down|loss|fall|premium|big|drop|risk|crash|lose|limit & ! short
@pe|P/E ratio|mcap|pe
55 =pe
343 =pe
342 ? What does EPS stand for? :: earning|profit & share
344 ? Which earnings does a forward P/E use? :: next|future|expect|estimat|forecast|forward|predict|projected & ! revenue|sales|past|last
353 ? A stock trades at 50 times earnings. What must happen for that to be fair? :: grow|growth|future|higher earning|more profit|expan
359 ? The S&P trades at 22 times forward earnings; its long-run average is about 16. What does that tell you? :: expens|high|rich|overvalu|above|elevat|pricey|lower return
@peg|PEG ratio|pe|peg
58 ? The PEG ratio adjusts P/E for something. What? :: grow|growth
347 =peg
@ev|Enterprise value|mcap,pe|ev,evebitda
345 =ev
82 ? Why use EV/EBITDA to compare companies instead of P/E? :: debt|capital structure|financ|leverage & ! never|only the share price|ignores all
352 =evebitda
354 ? When is price-to-sales more useful than P/E? :: no profit|unprofit|no earning|not profitable|losing|startup|young|without profit|negative|early|growth|profits yet
@margins|Margins and returns||grossm,roe
346 =grossm
351 ? What does operating margin tell you? :: operat|before interest|core & revenue|sales|per dollar & ! gross|assets|debt|net profit
355 =roe
356 debt|leverage|borrow|liabilit & ! raise equity|drag
410 ? What is operating leverage? :: fixed|cost|scale|leverage|spread & profit & faster|more|than|bigger|grow & ! debt|revenue grows faster|variable|buyback
400 ? Revenue beat, but margins shrank. What might worry investors? :: pric|cost|profit|expens|compet|margin
@fcf|Free cash flow|margins|fcfy,c_cash
56 ? What is free cash flow? :: cash & capital|capex|spend|invest|after|left|minus|expens|equipment & ! dividend
350 =fcfy
412 ? Net income is up, but operating cash flow is down. Why doubt the earnings? :: cash|real cash|isnt cash|isnt real|accru|not real|paper|collect|receiv|manipul|not..cash & ! taxes|doesnt affect|split
@shares|Buybacks and dilution|pe,share|buyback
348 =buyback
349 ? A company issues 10% more shares. What happens to your slice? :: small|smaller|less|slice|reduc|lower|worth less|stake|piece|own less & ! exactly|extra shares|bigger
407 ? What do companies often leave out of “adjusted” EPS? :: stock-based|stock based|stock comp|compensation|one-time|one time|one-off|special|restructur|sbc|unusual
@dcf|DCF valuation|pe,cagr
81 ? Which inputs swing a DCF valuation the most? :: discount|rate|growth|terminal|assumption & ! wage|employee|revenue|share price
357 ? In a DCF, how much of the value usually comes from the terminal value? :: most|majority|big|bulk|large|sensitiv|over half|assumption|main
@eyield|Earnings yield vs bonds|pe,bondbasics|eyield
358 =eyield
@beats|Beats, misses and guidance|pe|surprise
396 ? What is an earnings beat? :: above|beat|better|more|exceed|higher|over|top & expect|estimat|consensus|analyst|forecast
399 =surprise
397 ? What is guidance? :: management|company|ceo|exec|firm|their own|forecast|outlook & forecast|expect|future|predict|outlook|next|project|estimate & ! analysts|last quarter|past
57 ? A company beats earnings and the stock still drops. What’s the most likely reason? :: expect|guidance|priced|forecast|outlook|future|forward
398 ? What is the whisper number? :: unofficial|real|secret|higher|rumor|informal|actually|traders|hidden|unspoken
405 ? What does it mean when a company sandbags its guidance? :: low|under|conservative|lowball|down & beat|easy|later|exceed|surprise|look good|top
413 ? Analysts keep raising their estimates before a report. What does that do to the odds of a happy surprise? :: bar|harder|expect|tough|priced|higher..estimate|less impress & ! guarantee|expect a miss|signal
409 ? What is post-earnings drift? :: drift|keep|continu|slow|direction|gradual|same way & surprise|direction|week|weeks|month|earning|after|same|price
@reports|Reading an earnings report|beats|c_earn
401 ? What is a read-through from one company’s earnings? :: other|peer|supplier|competitor|related|similar|compet|industry|sector & infer|other|tell|clue|mean|predict|result|imply|compan|affect|peer|same|hint|suggest|info
402 ? A chipmaker reports booming demand for AI servers. Who else might benefit? :: supplier|ai|semiconductor|chip|infrastructure|equipment|memory|nvidia|data center|peer & ! only|unaffected|bank
403 ? What is earnings season? :: quarter|weeks|report|month|period|companies & report|earning|result|quarter|companies
404 gap|overnight|jump|unpredict|surprise|volatil|random|big move & ! insider|legal|dries up|spread risk
408 ? What do same-store sales measure? :: store|location|existing|same & sale|grow|revenue & existing|same|open..year|already|exclud|without new|not new|old & ! including|online|total revenue
411 ? Inventory is growing faster than sales. Why is that a warning? :: demand|not selling|isnt selling|arent selling|unsold|slow|markdown|discount|weak|pile|sell|obsolete
@rules|Rules, journals and checklists|onepct
60 pattern|mistake|learn|improv|review|track|see what|error|habits|progress
363 ? What is pre-commitment in trading? :: rule|decid|plan|stop|exit|commit|set & before|advance|ahead|pre|early|beforehand|first & ! return target|goal for|before the news
377 ? What does a pre-trade checklist protect you from? :: impuls|emotion|rule|rushing|mistake|bad trade|careless|hasty|fomo & ! tax|broker
83 ? By process thinking, what makes a trade a good trade? :: plan|rule|process|edge|follow|risk|system|decision
375 disciplin|patien|calm|emotion|control|wait|rules|hold & ! hardly|hidden data|faster
@lossbias|Loss aversion and holding losers|rules|c_loser,c_winner
61 ? What does loss aversion make traders do with winners and losers? :: hold..los|hold on..los|cut..winn|keep..los|losers..long|hang..los|ride..los|sell..winn|sell..early|take..quick & ! hold..winn|sell losers
364 ? What is the disposition effect? :: sell..winn|winn..early|winn..soon|sell..gain|cut..winn|take..profit|hold..los|keep..los|los..long & ! hold winners|sell losers|losers far
369 ? How much worse does losing $100 feel than winning $100 feels good? :: 2|two|twice|double
361 ? What is the sunk cost fallacy in trading? :: hold|keep|stay|continu|not sell|won't sell|refus & lost|already|loss|loser|losing|invested|put in|spent|money
366 ? What does anchoring look like with a losing stock? :: purchase|bought|entry|paid|original|cost basis|fixat|break even|breakeven|stuck on & ! percentage below|200|placing
376 ? You check your P&L every hour during a drawdown. What does that do to you? :: emotion|loss aver|panic|worse|mistake|fear|bad decision|overreact|anxi|break..rule|stress & ! reduce|always know|improve
@impulse|Revenge, FOMO and herding|rules|c_limit,c_chase
59 ? What is revenge trading? :: win..back|make..back|get..back|recover|make up|get even|emotional|angry|after a loss|lost & ! holding|hold on
62 ? You buy out of FOMO after a huge run. What’s the problem with that entry? :: late|high risk|more risk|bad|poor|top|overpay|expensive|peak|chas|risk & ! lower risk|low risk|good|best|proven
374 ? What is herding? :: crowd|others|everyone|copy|group|people|same as & ! against|opposite|index fund
365 ? What does overconfidence after a winning streak usually lead to? :: ~big|size|sizing|oversiz|careless|sloppy|reckless|risk|bets|too much
@storybias|Biases that bend the evidence|rules
84 ? What does confirmation bias look like in trading? :: support|agree|agrees|own view|only|one side|already believe|favor|confirm|ignore & news|read|information|view|believe|evidence|position|opinion|see|data|trade|against
362 ? What does recency bias make traders do? :: last|recent|latest|just happened|last few & ! ignore|only the long
367 ? How does hindsight bias make past moves feel? :: obvious|predict|knew|easy|clear|saw it coming|inevitable|certain|expected
373 ? Why is a good story dangerous when you’re picking a trade? :: ignore|story|blind|data|fact|evidence|convinc|overlook|believ
`;
// A real quote now and then, matched to what you just answered: the opening words of rows in sages.js, by idea first, then by topic.
var MKT_QUOTES = {
  lossbias: ['Always sell what shows you a loss', 'Of all speculative blunders', 'We suffer more', 'The only thing to do when a man is wrong'], impulse: ['Getting sore at the market', 'The desire for constant action', 'Men, it has been well said', 'I can resist everything'],
  rules: ['It takes a man a long time', 'The market does not beat them', 'Men who can both be right'], storybias: ['Nothing is easier than self-deceit', 'Ignorance more frequently begets', 'Every man takes the limits'],
  streaks: ['Pride goeth before', 'All people are most credulous'], margin: ['Nations, like individuals'], kelly: ['The chance of gain is by every man'], stop: ['When you want to get out', 'The only thing to do when a man is wrong'], drawdown: ['This at least, if nothing else'],
  sizing: ['The chance of gain is by every man', 'The overweening conceit'], runsystem: ['Men who can both be right', 'It never was my thinking'], trend: ['Prices, like everything else'], momidea: ['Prices, like everything else', 'Men who can both be right'], rotation: ['There is only one side'], credit: ['Every great crisis reveals'],
  Risk: ['The chance of gain is by every man', 'This at least, if nothing else', 'Nations, like individuals'], Psychology: ['The market does not beat them', 'The speculator', 'It never was my thinking', 'Getting sore at the market'], Momentum: ['It never was my thinking', 'There is only one side', 'Prices, like everything else'],
  Charts: ['Prices, like everything else', 'There is nothing new in Wall Street'], 'Systems & backtesting': ['Nothing is easier than self-deceit', 'Doubt is not a pleasant condition', 'To be ignorant of what happened'], Macro: ['Every great crisis reveals', 'John Bull can stand', 'Every age has its peculiar folly'],
  Valuation: ['What is a cynic', 'Every age has its peculiar folly'], Orders: ['When you want to get out'], Basics: ['For knowledge itself is power', 'There is nothing new in Wall Street'], Earnings: ['Doubt is not a pleasant condition'], Options: ['The chance of gain is by every man', 'Every great crisis reveals'], 'Bonds & rates': ['John Bull can stand', 'Every great crisis reveals']
};
