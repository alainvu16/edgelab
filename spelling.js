// ===================== SPELLING (Words tab): hear a word, type it, see which letters you missed =====================
// Works with no internet and no AI. The phone's own voice reads the word; the meaning and a sentence are on screen, so it also works with the sound off.
// The app sets the level: new words get harder when you're right and easier when you miss, held near 80 to 85% right.
// Progress lives in App.S.spell, by word, so words can be added anywhere in the list. Never change the spelling of a listed word.
var SP = (function () {
  var $ = App.$, $$ = App.$$, esc = App.esc;

  // the traps: why English words go wrong. [name, the rule or habit that fixes it]
  var TRAPS = {
    dbl: ['Double letters', 'The ear can’t count letters, so these have to be seen. Split the word into its parts (mis + spell) and the double usually explains itself.'],
    vow: ['The vowel you can’t hear', 'A weak vowel sounds like “uh” whether it’s a, e, i or o. Find a relative where you hear it clearly: definite has finite inside.'],
    ie: ['ie or ei', 'I before E, except after C, when the sound is “ee”: believe, receive. Other sounds and a few rebels (weird, seize) have to be learned.'],
    sil: ['Silent letters', 'The letter is left over from an older word. Say it out loud in your head while you write: “colum-n”, “Wed-nes-day”.'],
    abl: ['-able or -ible', 'If a whole word is left when you take the ending off, it’s usually -able: depend, dependable. If not, usually -ible: poss, possible.'],
    anc: ['-ance or -ence', 'They sound the same. A relative with a clear vowel often tells you: substantial, so substance; residential, so residence.'],
    end: ['Adding an ending', 'Drop a silent e before a vowel (use, usable). Double the last letter when the stress is on the last part (occur, occurred). Y after a consonant turns to i (rely, reliable).'],
    snd: ['Same sound, other letters', 'One sound, several spellings: s, c or sc; -ceed or -cede; -tion, -sion or -cian. Tie each word to one relative you already spell right.'],
    twin: ['Words that sound alike', 'Spellcheck won’t catch these, because both are real words. The meaning picks the spelling.'],
    loan: ['Borrowed words', 'Taken from French, Italian or Latin with the old spelling kept. Learn the odd chunk as one piece: -eau, -eur, -aire.']
  };

  // level (1 easy to 5 hard) | trap | the word, tricky part in brackets as [right/wrong/wrong] | meaning | sentence, _ is the word | how to remember it | another accepted spelling
  var RAW = `
1|dbl|a[dd/d]re[ss/s]|Where a place is, or to speak to someone|Send the invoice to our new _.|Add + dress: two d’s, two s’s.
1|dbl|di[ff/f]erent|Not the same|We need a _ plan for this client.|Differ + ent, and differ has two f’s.
1|dbl|su[cc/c]e[ss/s]|Reaching what you aimed for|Her _ came from doing the work daily.|Double c, double s. Success doubles up.
1|dbl|o[pp/p]ortunity|A chance to do something|This contract is a real _.|Two p’s at the front, then port, as in a port in reach.
1|dbl|a[pp/p]ointment|A set time to meet|I have an _ at three.|A + point, with the p doubled.
1|dbl|begi[nn/n]ing|The start|Read it again from the _.|Begin ends on the stressed part, so the n doubles before -ing.
1|dbl|di[s/ss]a[pp/p]oint|To let someone down|I don’t want to _ the team.|Dis + appoint: one s, two p’s.
1|dbl|tomo[rr/r]ow|The day after today|The bid is due _.|One m, two r’s: tom + or + row.
1|vow|sep[a/e]rate|Apart, not joined|Keep the business account _ from yours.|There’s “a rat” in sep-a-rat-e.
1|vow|defin[i/a]te[ly/ley]|For sure|I will _ be there.|It has finite inside: de + finite + ly.
1|vow|gramm[a/e]r|The rules of a language|Check the _ before you send it.|Grammatical has a clear a, so grammar does too.
1|vow|calend[a/e]r|A chart of days and months|Put the deadline on the _.|It ends in -dar, like radar: it watches your dates.
1|vow|probab[/a]ly|Most likely|We’ll _ hear back Friday.|Probable minus e, plus y. Say all three beats: prob-ab-ly.
1|vow|int[e/]rest|Wanting to know more, or the price of borrowed money|The loan charges _ every month.|Inter + est. The middle e is there even when you don’t say it.
1|vow|fam[i/]ly|Parents, children and relatives|The shop is run by one _.|Familiar has a clear i, so family has one too.
1|vow|diff[i/]cult|Hard to do|That was a _ call to make.|Dif-fi-cult: three beats, with an i in the middle.
1|ie|bel[ie/ei]ve|To think something is true|I _ the numbers are right.|There’s a lie in the middle of believe.
1|ie|fr[ie/ei]nd|Someone you like and trust|A _ sent me your name.|It has end at the end: fri-end.
1|ie|rec[ei/ie]ve|To get something|Did you _ my email?|After c, it’s ei: ceiling, receipt, receive.
1|ie|p[ie/ei]ce|One part of something|Take the job one _ at a time.|A pie-ce of pie.
1|sil|[k/]nowle[d/]ge|What you know|Her _ of the market is deep.|Know + ledge. Both words are fully in there.
1|sil|lis[t/]en|To pay attention to a sound|Stop and _ to the customer.|Listen has the same letters as silent.
1|sil|ans[w/]er|A reply|I need an _ by noon.|The w is left from swear: an answer was once sworn.
1|sil|We[dn/n]esday|The day after Tuesday|The meeting moved to _.|Say it in three parts as you write: Wed-nes-day.
1|sil|g[u/]ess|To say without being sure|Take a _ before you look it up.|Gu- keeps the g hard, as in guest and guide.
1|twin|the[ir/re]|Belonging to them|The clients sent _ logo.|It has heir inside, and an heir owns things.
1|twin|the[re/ir]|In that place|Leave the box over _.|It has here inside: here and there.
1|twin|t[oo/o]|Also, or more than enough|The price is _ high.|The extra o means extra: too much.
1|twin|w[ea/e]ther|Rain, sun, wind|Bad _ delayed the crew.|Weather has eat inside, and we eat outside in good weather.
1|twin|y[our/ou’re]|Belonging to you|Is this _ signature?|If you can say “you are” there, use you’re. If not, it’s your.
1|end|writ[/t]ing|Putting words on paper|She is _ the proposal now.|Write drops its e and adds -ing. One t, long i.
1|end|hop[/p]ing|Wanting something to happen|I’m _ to hear back this week.|Hope drops its e: hoping. Two p’s would be hopping on one foot.
1|end|stu[dying/ding]|Learning on purpose|He is _ for the license exam.|Study keeps its whole y before -ing.
1|end|tr[ied/yed]|Made an attempt|We _ two vendors last year.|Try: the y after a consonant turns to i, then -ed.
2|dbl|a[cc/c]ount|A record of money, or a customer you serve|Open a separate _ for taxes.|Ac + count: you count the money in it.
2|dbl|co[mm/m]unicate|To share information|Good teams _ early.|Com + mun: the m doubles where the parts meet.
2|dbl|di[ss/s]atisfied|Not happy with something|A _ customer tells ten people.|Dis + satisfied. Both s’s stay.
2|dbl|mi[ss/s]pell|To write a word with the wrong letters|Try not to _ the client’s name.|Mis + spell. Both s’s stay.
2|dbl|nece[ss/s]ary|Needed|Only buy what is _.|One collar, two sleeves: one c, two s’s.
2|dbl|po[ss/s]e[ss/s]|To own or have|You must _ a valid license.|Double s twice: possess possesses four.
2|dbl|re[c/cc]o[mm/m]end|To say something is good|Would you _ this supplier?|Re + commend: one c, two m’s.
2|dbl|su[gg/g]est|To offer an idea|Can I _ another date?|Two g’s, though you may only hear one.
2|dbl|reco[mm/m]endation|Advice, or praise that helps someone get a job|Ask your old boss for a _.|Re + commend + ation: one c, two m’s.
2|dbl|a[pp/p]ro[x/cks]imate|Close but not exact|Give me an _ cost.|Ap + proxim, as in proximity: nearness.
2|dbl|busine[ss/s]|Work that makes money|She started the _ in her garage.|Busy + ness, with the y turned to i: busi-ness.
2|dbl|unt[il/ill]|Up to a time|Wait _ the check clears.|Till has two l’s, but until has one.
2|vow|cat[e/a]gory|A group of similar things|Which _ does this expense go in?|Cat-e-gory: there’s an e between cat and gory.
2|vow|comp[e/i]tition|Others going for the same thing|Know your _ before you bid.|Compete has a clear e, so competition keeps it.
2|vow|desp[e/a]rate|Close to giving up hope|Never look _ in a negotiation.|Desper-, as in desperado. No “a rat” in this one.
2|vow|priv[i/e]l[e/ed]ge|A special right|Working with them is a _.|It ends like college: -lege, with no d.
2|vow|opt[i/o]mistic|Expecting things to go well|I’m _ about the second quarter.|Optimum and optimist share the clear i.
2|vow|def[i/e]n[i/a]tion|What a word means|Look up the _.|Define has a clear i, and -ition does the rest.
2|vow|int[e/i]lligent|Smart|That was an _ question.|Intel + ligent: think of getting intel.
2|vow|hum[o/e]rous|Funny|He gave a _ speech.|Humor + ous. The whole word humor is there.
2|ie|w[ei/ie]rd|Strange|The report had a _ total.|Weird breaks the rule, and that’s weird: we + ird.
2|ie|ach[ie/ei]ve|To reach a goal|You can _ this in a year.|“Ee” sound, and the letter before isn’t c, so i goes first.
2|ie|n[ei/ie]ghbor|Someone who lives next door|Our _ runs a print shop.|Sounds like “ay”, so ei: neighbor and weigh.|neighbour
2|ie|br[ie/ei]f|Short|Keep the email _.|“Ee” sound, no c: i before e.
2|ie|h[ei/i]ght|How tall something is|Measure the _ of the shelf.|Height keeps ei, like its partner weight.
2|ie|for[ei/ie]gn|From another country|They use a _ supplier.|It ends in reign: a foreign king’s reign.
2|sil|colum[n/]|A line of items going down a page|Total the last _.|The n speaks up in columnist.
2|sil|gover[n/]ment|The people and offices that run a country|She sells to the _.|Govern + ment. The n belongs to govern.
2|sil|envir[on/o]ment|The world around you|A quiet _ helps me focus.|Environ + ment, with iron hiding inside: env-iron-ment.
2|sil|Feb[r/]uary|The second month|Taxes start in _.|Say the first r as you write: Feb-ru-ary.
2|sil|dou[b/]t|To not be sure|I _ they will pay early.|The b is heard in dubious, its relative.
2|sil|rec[ei/ie]pt|Proof that you paid|Keep every _ for taxes.|After c, ei. The silent p links it to reception.
2|sil|s[c/]hedule|A plan of times|The _ slipped by a week.|Sch-, as in school: both run on a schedule.
2|abl|avail[able/ible]|Free, or able to be used|Are you _ on Monday?|Avail is a whole word, so -able.
2|abl|poss[ible/able]|Able to happen|Is a lower price _?|Poss isn’t a word, so -ible.
2|abl|reason[able/ible]|Fair|That is a _ rate.|Reason is a whole word, so -able.
2|abl|terr[ible/able]|Very bad|The timing was _.|Terr isn’t a word, so -ible, like horrible.
2|abl|respons[ible/able]|In charge of something|Who is _ for the budget?|Response loses its e and takes -ible, like sense and sensible.
2|abl|comfort[able/ible]|At ease|Get _ with being told no.|Comfort is a whole word, so -able. Say comfort first.
2|anc|differ[e/a]nce|The way things are not the same|What’s the _ between the two bids?|Differential has a clear e.
2|anc|experi[e/a]nce|What you learn by doing|She has ten years of _.|Experiential has a clear e.
2|anc|perform[a/e]nce|How well something is done|His _ improved every month.|Perform + ance: verbs like perform, attend and assist take -ance.
2|anc|insur[a/e]nce|A policy that pays if something goes wrong|Do you carry liability _?|Insure drops its e and adds -ance, as in assurance.
2|anc|import[a/e]nt|Mattering a lot|Do the _ task first.|There’s an ant in import-ant.
2|end|happ[i/y]ness|Being glad|Money helps, but _ takes more.|Happy: y after a consonant turns to i.
2|end|tru[/e]ly|Really, sincerely|I _ appreciate the help.|True drops its e. Truly is one of the few that does before -ly.
2|end|argu[/e]ment|A disagreement, or a reason|He won the _ with numbers.|Argue loses its e: I lost an e in an argument.
2|end|sto[pp/p]ed|Came to an end|Orders _ in June.|One short vowel, one last letter: double it. Stop, stopped.
2|end|us[able/ible]|Able to be used|Is the old file still _?|Use drops its e, then adds -able.|useable
2|snd|exer[c/s]ise|Movement for health, or practice|A little _ clears my head.|Exer-c-ise: c then s, in alphabet order.
2|snd|de[c/s]i[s/c]ion|A choice you make|Sleep on the _.|Decide has a c, and -sion follows.
2|snd|suc[ceed/ede]|To reach your goal|You will _ if you keep going.|Only three words end in -ceed: succeed, proceed and exceed.
2|snd|pro[ceed/cede]|To go ahead|Sign here and we can _.|Only three words end in -ceed: succeed, proceed and exceed.
2|snd|spe[c/t]ial|Not ordinary|We made a _ price for them.|Specific has a clear c, so special keeps it.
2|twin|lo[/o]se|To no longer have, or to be beaten|Don’t _ the receipt.|Lose lost an o. Loose has room to spare.
2|twin|lo[o/]se|Not tight|The bolt came _.|Loose as a goose: two o’s.
2|twin|qui[et/te]|Not loud|Find a _ place to work.|Qui-et has two beats, like di-et. Quite has one.
2|twin|th[a/e]n|Used to compare|This bid is lower _ ours.|Than compares, and both have an a. Then is about when, and both have an e.
2|twin|adv[ice/ise]|A suggestion, the thing you give|Take _ from people who did it.|Advice is a thing, and so is ice. Advise is what you do.
2|twin|it[s/’s]|Belonging to it|The company changed _ name.|It’s always means it is or it has. No apostrophe when it owns something, like his.
2|loan|rest[au/u]rant|A place to eat|Meet me at the _ at noon.|It has aura in the middle: rest-aura-nt.
2|loan|g[ua/au]rantee|A promise that something will happen|We _ our work for a year.|Gua-, as in guard: a guarantee guards you.
3|dbl|a[cc/c]o[mm/m]odate|To make room for|We can _ a later start.|Room for two c’s and two m’s.
3|dbl|emba[rr/r]a[ss/s]|To make someone feel awkward|Don’t _ a vendor in public.|Two r’s, two s’s: really red, so shy.
3|dbl|commi[tt/t]ee|A group chosen to decide something|The _ picks the winner.|Three doubles in a row: mm, tt, ee.
3|dbl|commi[t/tt]ment|A promise you keep|A lease is a serious _.|Commit + ment. One t, because -ment starts with a consonant.
3|dbl|profe[ss/s]ional|Skilled, or paid to do it|Send a _ follow-up.|Profess + ional: one f, two s’s.
3|dbl|po[ss/s]ession|Something you own|The keys are in my _.|Possess + ion: both pairs of s stay.
3|dbl|a[tt/t]orney|A lawyer|Have an _ read the contract.|At + torney: two t’s, and -ney like money.
3|dbl|a[ss/s]e[ss/s]|To judge how good or large something is|First, _ the risk.|Two pairs of s, like possess.
3|dbl|exa[gg/g]erate|To make something sound bigger|Never _ your past results.|Two g’s, piled up like the claim.
3|dbl|para[ll/l]el|Side by side, never meeting|Run the two tests in _.|All in the middle: par-all-el. The two l’s are parallel lines.
3|vow|sep[a/e]ration|The act of splitting apart|There is a _ between the two teams.|Same “a rat” as in separate.
3|anc|exist[e/a]nce|Being real or alive|The firm has been in _ since 1998.|Existential has a clear e.
3|vow|rep[e/i]tition|Doing something again|Skill comes from _.|Repeat has a clear e, so repetition keeps it.
3|vow|crit[i/]cism|Pointing out faults|Ask for _ early.|Critic + ism. The whole word critic is there.
3|vow|expl[a/ai]nation|Words that make something clear|Give a short _.|Explain loses its i: explanation has plan inside.
3|vow|pron[u/ou]nciation|How a word is said|Check the _ of her name.|Pronounce loses its o. There’s a nun in pronunciation.
3|vow|math[e/]matics|The study of numbers|He was always good at _.|Math-e-matics: the e is quiet, but it’s there.
3|vow|temp[e/]rature|How hot or cold it is|Log the _ every hour.|Temper + ature. The whole word temper is there.
3|vow|b[e/a]n[e/i]fit|Something good you get|The main _ is speed.|Bene- means good, as in benefactor. Two e’s, then fit.
3|ie|s[ei/ie]ze|To grab|_ the chance while it’s open.|Seize breaks the rule: “ee” sound, no c, but e still goes first.
3|ie|l[ei/ie]sure|Free time|Read it at your _.|Another rebel, e first, as in seize.
3|ie|rel[ie/ei]f|The good feeling when a worry ends|Payment was a _.|Lie hides in relief, as in belief.
3|ie|dec[ei/ie]ve|To trick someone|Numbers can _ you.|After c, ei: deceive, receive, perceive.
3|ie|anc[ie/ei]nt|Very old|That is _ history.|The c sounds like “sh”, so the rule flips: ancient, efficient, sufficient.
3|sil|a[c/]knowledge|To admit something, or confirm you got it|Please _ this email.|Ac + knowledge. The c is quiet, but it stays.
3|sil|a[c/]quire|To get or buy|They plan to _ a smaller firm.|Ac- plus quire: c before q, as in acquaint.
3|sil|sub[t/]le|Not obvious|There is a _ difference.|The b is silent: sub-tle. Think of something sub, under the surface.
3|sil|cons[c/]ious|Aware|Be _ of the deadline.|Con + sci, as in science: both are about knowing.
3|sil|dis[c/]ipline|Doing what you planned, even when you don’t feel like it|Saving takes _.|A disciple has discipline: same sc.
3|sil|mus[c/s]le|What moves your body|Selling is a _ you train.|The c is heard in muscular.
3|sil|r[h/]ythm|A steady beat|Find a daily _.|Rhythm Helps Your Two Hips Move.
3|abl|not[ice/ic]able|Easy to see|There was a _ drop in calls.|The e stays to keep the c soft: notice + able.
3|abl|manag[e/]able|Able to be handled|Cut it into _ pieces.|The e stays to keep the g soft: manage + able.
3|abl|flex[ible/able]|Able to change|Our hours are _.|Flex is a whole word, but this one is a rebel: -ible.
3|abl|incred[ible/able]|Hard to believe|The view was _.|Incred isn’t a word, so -ible, like credible.
3|abl|vis[ible/able]|Able to be seen|Keep the price _.|Vis isn’t a word, so -ible, as in vision.
3|abl|profit[able/ible]|Making more than it costs|The first store is _.|Profit is a whole word, so -able.
3|abl|valu[/e]able|Worth a lot|Her time is _.|Value drops its e before -able.
3|anc|independ[e/a]nt|Not controlled by others|She works as an _ contractor.|There’s a dent at the end: indepen-dent.
3|anc|mainten[a/ai]nce|Keeping something in good shape|The lift needs yearly _.|Maintain changes: main-ten-ance. Ten in the middle.
3|anc|attend[a/e]nce|Being present|_ at the site visit is required.|Attend + dance: there’s a dance in attendance.
3|anc|refer[e/a]nce|Someone who vouches for you, or a source|List one client as a _.|Referential has a clear e.
3|anc|relev[a/e]nt|Connected to the subject|Only include _ work.|Rel-e-vant: e first, then a.
3|twin|station[e/a]ry|Paper, pens and envelopes|Order _ with the new logo.|With an e, for envelope. With an a, it means parked.
3|end|o[cc/c]u[rr/r]ed|Happened|The error _ twice.|Two c’s, two r’s. The stress is on -cur, so the r doubles.
3|end|refe[rr/r]ed|Sent to someone, or mentioned|A client _ us.|The stress is on -fer, so the r doubles.
3|end|ben[e/i]fited|Gained something good|Both sides _ from the deal.|Benefit + ed. The stress is on ben-, not -fit, so the t doesn’t double.|benefitted
3|end|contro[ll/l]ed|Managed|Costs were _ from day one.|The stress is on -trol, so the l doubles.
3|end|rel[i/y]able|Able to be trusted|He is slow but _.|Rely: y after a consonant turns to i.
3|end|ju[dg/g]ment|The ability to decide well|Trust your _.|Judge drops its e in American spelling, but keeps the d.|judgement
3|end|sinc[ere/er]ly|Honestly, used to close a letter|Yours _.|Sincere + ly. The whole word sincere stays.
3|snd|ex[ceed/cede]|To go past|Do not _ the budget.|Only three words end in -ceed: exceed, proceed and succeed.
3|snd|suffi[ci/sh]ent|Enough|Is there _ cash for payroll?|Suffice has a c, so sufficient keeps it.
3|snd|effi[ci/sh]ent|Getting a lot done with little waste|Batching calls is more _.|-cient, like sufficient and ancient.
3|snd|po[ss/s]ib[i/a]lity|Something that could happen|A delay is a _.|Possible keeps its two s’s when it becomes possibility.
3|snd|li[c/s]ense|Official permission|Renew your _ before it ends.|American spelling: c first, then s, in alphabet order.|licence
3|snd|a[n/nn]al[y/i]ze|To study something closely|_ the last ten bids.|Analysis has the same analy-, with a y.|analyse
3|twin|[a/e]ffect|To change or influence|Will rain _ the schedule?|A for action: affect is what something does. The effect is the end result.
3|twin|[e/a]ffect|The result of a change|The new price had no _ on sales.|E for end result: the effect. A for action: to affect.
3|twin|princip[al/le]|Main, or the loan amount before interest|Pay down the _ first.|The principal is your pal, and money you borrowed. A principle is a rule.
3|twin|princip[le/al]|A rule or belief|It’s a matter of _.|Principle and rule both end in -le.
3|twin|compl[e/i]ment|To go well with|The two services _ each other.|Complement completes. A compliment, with an i, is what I like to hear.
3|twin|compl[i/e]ment|Something nice said about someone|That was a kind _.|A compliment is what I like to hear. A complement completes.
3|twin|a[cc/c]ept|To say yes to|We _ your offer.|Accept is to take in. Except leaves something out: ex means out.
3|loan|sil[h/]ouette|A dark outline of a shape|I saw her _ in the window.|Named after a Frenchman, Silhouette: sil-hou-ette, with a silent h.
3|loan|va[c/cc][uu/u]m|Empty space, or a cleaning machine|Prices don’t move in a _.|One c, two u’s, straight from Latin.
4|dbl|mi[ll/l]e[nn/n]ium|A thousand years|The town is over a _ old.|Mille + ennium: two l’s, two n’s, like annual.
4|dbl|ha[r/rr]a[ss/s]|To bother someone again and again|Debt collectors may not _ you.|One r, two s’s. Unlike embarrass, which has two of each.
4|dbl|o[cc/c]a[s/ss]ion|A special time|Save it for the right _.|Two c’s, one s.
3|vow|subcontract[o/e]r|A company hired by the main contractor|The _ handles the wiring.|Contractor ends in -or, like actor and inspector.
4|dbl|questio[nn/n]aire|A list of questions|Fill in the vendor _.|Question + naire: two n’s, unlike millionaire.
4|vow|procur[e/]ment|Buying goods and services for an organization|She works in federal _.|Procure + ment: the whole word procure stays.
4|vow|pe[r/]s[ev/erv]erance|Keeping on when it’s hard|Winning bids takes _.|Per + sever + ance. No r between the e and the v.
4|vow|bur[eau/o]cra[c/s]y|Slow rules and offices|The form got lost in the _.|Bureau + cracy, like democracy.
4|vow|sacr[i/a]fice|To give up one thing for another|It was worth the _.|Sacri + fice, with an i as in sacrilege.
4|vow|persu[a/ai]de|To talk someone into something|Facts _ better than volume.|Persuasion shares the sua.
4|vow|incident[al/]ly|By the way|_, the price went up.|Incidental + ly: the whole word incidental stays.
4|ie|counterf[ei/ie]t|Fake|The bill was _.|Another ei: counter-feit, like forfeit.
4|ie|forf[ei/ie]t|To give up as a penalty|Cancel late and you _ the deposit.|Ends like counterfeit: -feit.
4|ie|conc[ei/ie]vable|Able to be imagined|We tried every _ option.|After c, ei. Conceive drops its last e.
4|ie|hyg[ie/ei]ne|Keeping clean|The kitchen passed its _ check.|Hy-gie-ne: i before e, with no c.
4|sil|inde[b/]ted|Owing money or thanks|I am _ to you.|In + debt + ed. The silent b comes with debt.
4|ie|rec[ei/ie]vable|Owed to you and not paid yet|That invoice sits in accounts _.|After c, ei. Receive drops its last e before -able.
4|sil|cons[ci/c]entious|Careful to do the job right|She is a _ bookkeeper.|Con + sci + entious, with the same sci as conscience.
4|sil|a[c/]quisition|Something bought, or the buying of it|The _ closed in May.|Same acqu- as acquire: c before q.
4|sil|as[th/]ma|A condition that makes breathing hard|He carries an inhaler for _.|As-th-ma: the th is silent, but written.
4|sil|mor[tg/g]age|A loan to buy property|They paid off the _ early.|Mort + gage, from old French for a dead pledge.
4|sil|ex[h/]aust|To use up completely|Don’t _ your savings.|The h is silent, as in exhibit.
4|abl|elig[ible/able]|Allowed to take part|Is the firm _ to bid?|Elig isn’t a word, so -ible.
4|abl|negoti[able/ible]|Open to discussion|The rate is _.|Negotiate drops -ate and adds -able.
4|abl|feas[ible/able]|Able to be done|Is a March launch _?|Feas isn’t a word, so -ible.
4|abl|permiss[ible/able]|Allowed|That cost is not _.|After -ss, it’s -ible: permissible, accessible, admissible.
4|abl|access[ible/able]|Easy to reach or use|Make the site _ to everyone.|A rebel: access is a whole word, but after -ss it’s -ible.
4|abl|irrit[able/ible]|Easily annoyed|He gets _ when he skips lunch.|Irritate drops -ate and adds -able. Two r’s, one t.
4|anc|complian[c/s]e|Following the rules|Someone must own _.|Comply turns y to i and adds -ance.
4|anc|occurr[e/a]nce|Something that happens|Late payment is a rare _.|Double c, double r, then -ence, like current.
4|anc|persist[e/a]nce|Not giving up|_ beats talent that quits.|Persist + ence, like insist and exist.
4|anc|guid[a/e]nce|Help from someone who knows|We asked the agency for _.|Guide drops its e and adds -ance.
4|anc|independ[e/a]nce|Freedom from control|Savings buy _.|Depend on it: independent, independence, all e’s.
4|anc|surv[ei/e]ll[a/e]nce|Close watching|The lot is under _.|Sur + veil + lance: the ei is the one in veil.
4|end|transfe[rr/r]ed|Moved|The funds were _ today.|The stress is on -fer, so the r doubles.
4|end|a[cc/c]identa[lly/ly]|By mistake|I _ deleted the file.|Accidental + ly. The whole word accidental stays.
4|end|a[c/]knowledgment|Showing that you got or noticed something|Send an _ the same day.|Ac + knowledge + ment. American spelling drops the e, like judgment.|acknowledgement
4|end|public[ly/ally]|In front of everyone|The award was announced _.|Most -ic words take -ally, but public just adds -ly.
4|dbl|fu[l/ll]fill|To do what was promised|We _ every order in two days.|American spelling: one l, then two.|fulfil
4|snd|super[s/c]ede|To replace something older|This contract will _ the last one.|The only English word ending in -sede.
4|snd|pre[c/s]ede|To come before|A site visit will _ the bid.|Pre + cede, like recede and concede. Only supersede has an s.
4|snd|consen[s/c]us|General agreement|We reached a _ quickly.|From consent, so s: con-sens-us. No census in it.
4|anc|discrep[a/e]ncy|A difference that shouldn’t be there|There’s a _ in the totals.|Dis-crep-ancy: it ends in -ancy, like vacancy.
4|snd|techni[que/ck]|A way of doing something|Practice the _ slowly.|-ique, as in unique and antique.
4|snd|physi[ci/ti]an|A medical doctor|See a _ first.|A person who does a job often ends in -cian: musician, technician.
4|twin|station[a/e]ry|Not moving|The truck was _.|Stationary with an a, as in parked cars. Stationery, with an e, is envelopes.
4|twin|discre[et/te]|Careful not to draw attention|Be _ about the offer.|The e’s stay together to keep a secret. In discrete, the t keeps them separate.
4|snd|prec[e/ee]dent|An earlier example that guides later ones|The ruling set a _.|Precede + ent: what came before.
4|twin|coun[cil/sel]|A group that governs|The city _ votes tonight.|A council meets in city hall, and both start with c. Counsel is advice, or a lawyer.
4|twin|canva[s/ss]|Strong cloth, or a painter’s surface|The bag is made of _.|One s for the cloth. Canvass, with two, means asking for votes.
4|loan|entrepren[eur/uer]|Someone who starts businesses|Every _ hears no a lot.|Ends in -eur, French for a person who does it, like chauffeur.
4|loan|l[iai/ia]son|A person who links two groups|She is our _ to the agency.|An i on both sides of the a: li-ai-son.
4|loan|bur[eau/ow]|A government office|Call the _ of land records.|-eau, as in plateau.
4|loan|l[ieu/eu]tenant|An officer’s rank|The _ signed the form.|Lieu means place: a lieutenant takes the place of the captain.
4|loan|r[e/a]nd[ez/e]vous|A planned meeting|Set a _ at the station.|French for present yourselves: rendez + vous.
5|dbl|a[cc/c]umulate|To build up over time|Let the savings _.|Two c’s, one m. It piles up at the front.
5|dbl|ob[s/ss]e[ss/s]ion|Something you can’t stop thinking about|Detail became an _.|Ob + session: the whole word session is there.
5|dbl|di[ss/s]ipate|To slowly disappear|Give the anger time to _.|Two s’s, one p.
5|dbl|i[n/nn]o[c/cc]ulate|To protect with a vaccine|They _ the staff each fall.|One n, one c. Not built like innocent.
5|dbl|di[l/ll]e[mm/m]a|A hard choice between two options|It was a real _.|One l, two m’s. Emma is in a dilemma.
5|vow|min[u/i]scule|Very small|The risk is _.|Minus is inside: minus-cule.
5|snd|idiosyncra[s/c]y|A personal odd habit|Every founder has an _.|It ends in -crasy, and has nothing to do with democracy.
5|vow|sacr[i/e]l[e/i]gious|Disrespectful to something holy|Skipping lunch felt _.|From sacrilege, not religious: the i and e trade places.
5|ie|caff[ei/ie]ne|What wakes you up in coffee|I cut _ after two.|A rebel, e first, like protein and seize.
5|loan|reco[nn/n]ai[ss/s]ance|Looking over a place before acting|Do some _ before the bid.|Two n’s, two s’s, with ai between: recon + naissance.
5|sil|[m/]nemonic|A trick for remembering|Use a _ for the hard ones.|From Mnemosyne, the Greek goddess of memory: m, then n.
5|sil|[p/]neumonia|A lung infection|He was out with _.|Pneu- is Greek for air, as in pneumatic tools.
5|end|fi[er/re]y|Burning, or full of strong feeling|She gave a _ speech.|Fire swaps its last two letters before the y.
5|abl|indispens[able/ible]|Impossible to do without|Make yourself _.|From dispense + able, with the e dropped.
5|abl|inadmiss[ible/able]|Not allowed as evidence|The email was _.|After -ss, it’s -ible.
5|snd|convale[sce/ss]|To recover after an illness|She will _ at home.|-esce means becoming, as in adolescent.
5|anc|a[c/]quaint[a/e]nce|Someone you know a little|An _ gave me the lead.|Acquaint + ance, with the c before q.
5|anc|exub[er/ar]ant|Full of energy|The crowd was _.|Ex-uber-ant: uber in the middle, an ant at the end.
5|snd|mali[ci/ti]ously|With intent to harm|The file was _ changed.|Malice has a c, so malicious keeps it.
5|snd|recon[c/s]iliation|Making two records or people agree|Bank _ is done monthly.|Reconcile has a c, so it stays.
5|snd|fa[sc/s]inate|To hold someone’s interest|Old maps _ me.|Sc for one s-sound, as in science and scene.
5|snd|o[phth/pth]almologist|An eye doctor|The _ checked both eyes.|Oph-thal-mologist: ph, then th.
5|snd|su[sc/s]eptible|Easily affected|New firms are _ to cash gaps.|Sus-cept-ible: sc, then -ible.
5|snd|remini[sce/ss]|To talk about good old times|They love to _.|Sc before the e, as in convalesce.
5|loan|conn[oi/o]sseur|Someone with expert taste|He is a coffee _.|Two n’s, oi, two s’s, then -eur.
5|loan|bourg[eoi/oi]s|Middle class in taste|Critics called the play _.|French: the e keeps the g soft, then ois.
5|loan|man[eu/u]ver|A skillful move|It was a clever legal _.|American spelling: eu in one piece, as in Europe.|manoeuvre
5|loan|cha[u/]ff[eur/er]|A driver by trade|The _ waited outside.|Two f’s, and -eur, like entrepreneur.
4|vow|survey[o/e]r|Someone who measures land|The _ marked the corners.|Survey + or, like inspector.
`;
  function plain(s) { return String(s).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); }
  // "sep[a/e]rate" gives the word and the misspellings people really make, one for each bracket plus all of them at once
  function parse(tricky) {
    var parts = tricky.split(/[[\]]/), sets = parts.map(function (x, i) { return i % 2 ? x.split('/') : [x]; }), wrong = [];
    var join = function (pick) { return sets.map(function (s, i) { return pick(s, i); }).join(''); }, word = join(function (s) { return s[0]; });
    var add = function (w) { if (w !== word && wrong.indexOf(w) < 0) wrong.push(w); };
    sets.forEach(function (s, i) { s.slice(1).forEach(function (alt) { add(join(function (t, j) { return j === i ? alt : t[0]; })); }); });
    add(join(function (s) { return s[s.length - 1]; }));
    return { word: word, wrong: wrong };
  }
  var BY = {}, W = RAW.trim().split('\n').map(function (l) {
    var c = l.split('|'), p = parse(c[2]); return BY[p.word] = { w: p.word, wrong: p.wrong, lv: +c[0], trap: c[1], mean: c[3], sent: c[4], tip: c[5], also: c[6] ? c[6].split(',') : [] };
  });
  var ORDER = Object.keys(TRAPS), ROUND = 10;

  // ---------- which letters went wrong ----------
  // Lines the two spellings up letter by letter. Each step: [kind, letter typed, letter wanted], kind = same, sub, miss, extra, swap
  function align(typed, word) {
    var a = plain(typed), b = plain(word), n = a.length, m = b.length, d = [], i, j;
    for (i = 0; i <= n; i++) { d[i] = [i]; for (j = 1; j <= m; j++) d[i][j] = i ? 0 : j; }
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
      d[i][j] = Math.min(d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && a[i - 1] !== a[i - 2]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    var ops = [], at = d[n][m]; i = n; j = m;
    while (i || j) {
      if (i && j && a[i - 1] === b[j - 1] && d[i - 1][j - 1] === d[i][j]) { ops.unshift(['same', a[i - 1], b[j - 1]]); i--; j--; }
      else if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && d[i - 2][j - 2] + 1 === d[i][j]) { ops.unshift(['swap', a.slice(i - 2, i), b.slice(j - 2, j)]); i -= 2; j -= 2; }
      else if (i && j && d[i - 1][j - 1] + 1 === d[i][j]) { ops.unshift(['sub', a[i - 1], b[j - 1]]); i--; j--; }
      else if (j && d[i][j - 1] + 1 === d[i][j]) { ops.unshift(['miss', '', b[j - 1]]); j--; }
      else { ops.unshift(['extra', a[i - 1], '']); i--; }
    }
    return { ops: ops, off: at };
  }
  function name(c) { return c === "'" ? 'the apostrophe' : c === ' ' ? 'the space' : '<b>' + esc(c) + '</b>'; }
  // your exact mistake, in words
  function explain(typed, word) {
    var o = align(typed, word).ops, out = [], j = 0, b = plain(word);
    o.forEach(function (x, i) {
      var prev = o[i - 1], next = o[i + 1];
      if (x[0] === 'miss') out.push(b[j - 1] === x[2] || b[j + 1] === x[2] ? 'it takes two ' + name(x[2]) + '’s together, and you wrote one' : 'you left out ' + name(x[2]) + (j ? ' after ' + name(b[j - 1]) : ' at the start'));
      if (x[0] === 'extra') out.push((prev && prev[1].slice(-1) === x[1]) || (next && next[1][0] === x[1]) ? 'you doubled the ' + name(x[1]) + ', and it takes one' : 'there’s no ' + name(x[1]) + (j ? ' after ' + name(b[j - 1]) : ' at the start'));
      if (x[0] === 'sub') out.push('you wrote ' + name(x[1]) + ' where ' + name(x[2]) + ' goes');
      if (x[0] === 'swap') out.push('you wrote ' + name(x[1]) + ', and it’s ' + name(x[2]));
      j += x[2].length;
    });
    var s = out.length > 3 ? out.slice(0, 2).join('; ') + '; and ' + (out.length - 2) + ' more' : out.join('; ');
    return s ? s.replace(/^(<b>)?[a-z]/, function (c) { return c.length > 1 ? c : c.toUpperCase(); }) + '.' : '';
  }
  // the right word with the letters you missed lit up, and what you typed with the wrong ones struck out
  function diffHTML(typed, word) {
    if (!typed) return '<div class="spw">' + esc(word) + '</div>';
    var o = align(typed, word).ops, j = 0;
    var top = o.map(function (x) { var s = word.slice(j, j + x[2].length); j += x[2].length; return x[0] === 'same' ? esc(s) : s ? '<b>' + esc(s) + '</b>' : ''; }).join('');
    var low = o.map(function (x) { return x[0] === 'same' ? esc(x[1]) : x[1] ? '<s>' + esc(x[1]) + '</s>' : ''; }).join('');
    return '<div class="spw">' + top + '</div>' + '<div class="spt" aria-label="You typed ' + esc(typed) + '">' + low + '</div>';
  }
  // right, wrong, or so far off that you most likely heard another word (that one isn't graded)
  function judge(x, typed) {
    var t = plain(typed); if (t === plain(x.w) || x.also.some(function (a) { return plain(a) === t; })) return 'right';
    return align(t, x.w).off > Math.max(2, x.w.length / 2) ? 'other' : 'wrong';
  }

  // ---------- progress ----------
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function int(x, lo, hi) { return typeof x === 'number' && x % 1 === 0 && x >= lo && x <= hi; }
  function nums(a, keep) { return (Array.isArray(a) ? a : []).filter(function (x) { return x === 0 || x === .5 || x === 1; }).slice(-keep); }
  var checked = null;
  function st() { // the saved progress, with anything damaged repaired
    var S = App.S; if (checked && checked === S.spell) return checked;
    var p = isObj(S.spell) ? S.spell : {}, w = isObj(p.w) ? p.w : {}, ok = {}, tr = isObj(p.tr) ? p.tr : {}, tk = {};
    Object.keys(w).forEach(function (k) { var r = w[k]; if (BY.hasOwnProperty(k) && isObj(r) && int(r.s, 0, 4) && int(r.due, 0, 1e6) && int(r.last, 0, 1e6)) ok[k] = { s: r.s, due: r.due, last: r.last, miss: int(r.miss, 0, 1e6) ? r.miss : 0, x: int(r.x, 0, 1e6) ? r.x : 0 }; });
    ORDER.forEach(function (k) { tk[k] = nums(tr[k], 12); }); // your last 12 first tries on each trap
    p.w = ok; p.tr = tk; p.win = nums(p.win, 50); p.lv = typeof p.lv === 'number' && p.lv >= 1 && p.lv <= 5 ? p.lv : 1.5; p.n = int(p.n, 0, 1e6) ? p.n : 0;
    S.spell = checked = p; return p;
  }
  function avg(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  // Same days as Markets (1, 3, 7, 16, 35). A miss or a half-credit answer on a new word comes back tomorrow. A new word you spell right
  // was already yours, so it goes straight to 16 days. Only a right answer on a due day moves a word up.
  function grade(x, credit) {
    var p = st(), t = ML.dayNo(), r = p.w[x.w], fresh = !r;
    p.win.push(credit); if (p.win.length > 50) p.win.shift(); var tr = p.tr[x.trap]; tr.push(credit); if (tr.length > 12) tr.shift();
    if (fresh) { // new words set the level: +.1 when right, -.45 when missed, which settles where you get about 82% right. The first 12 move faster to find it
      p.n++; var step = p.n <= 12 ? 3 : 1; p.lv = Math.max(1, Math.min(5, Math.round((p.lv + (credit === 1 ? .1 : -.45 * (1 - credit)) * step) * 100) / 100));
      r = p.w[x.w] = { s: credit === 1 ? 3 : 0, due: t, last: t, miss: 0, x: 0 }; r.due = t + ML.STEPS[r.s];
    }
    if (!credit) { r.s = 0; r.due = t + 1; r.miss = t; r.x++; }
    else if (!fresh && r.miss !== t && r.due <= t) { if (credit === 1) r.s = Math.min(4, r.s + 1); r.due = t + ML.STEPS[r.s]; }
    r.last = t; App.save();
  }
  function due() { var t = ML.dayNo(), w = st().w; return W.filter(function (x) { return w[x.w] && w[x.w].due <= t; }).sort(function (a, b) { return w[a.w].due - w[b.w].due; }); }
  function idle() { var w = st().w, l = Object.keys(w).reduce(function (a, k) { return Math.max(a, w[k].last); }, 0); return l ? ML.dayNo() - l : 30; } // days since you last spelled something
  function weakTrap() { // the trap you miss most, once there's enough to go by
    var tr = st().tr, k = ORDER.filter(function (k) { return tr[k].length >= 3 && avg(tr[k]) < .8; }).sort(function (a, b) { return avg(tr[a]) - avg(tr[b]); }); return k[0] || null;
  }
  // new words closest to your level, with up to 3 from your weakest trap first
  function fresh(n, trap) {
    var p = st(), out = [], wk = trap || weakTrap(), pool = W.filter(function (x) { return !p.w[x.w]; }).map(function (x) { return [x, Math.abs(x.lv - p.lv) + Math.random() * .6]; }).sort(function (a, b) { return a[1] - b[1]; }).map(function (x) { return x[0]; });
    var mine = pool.filter(function (x) { return x.trap === wk; }); if (trap) return mine.slice(0, n);
    out = mine.filter(function (x) { return x.lv <= p.lv + 1; }).slice(0, Math.min(3, n)); return out.concat(pool.filter(function (x) { return out.indexOf(x) < 0; })).slice(0, n);
  }
  // reviews first (up to 7, so there's always something new), then new words, then the ones you know least
  function queue(trap) {
    var w = st().w, t = ML.dayNo(), q = due().filter(function (x) { return !trap || x.trap === trap; }).slice(0, trap ? ROUND : 7); q = q.concat(fresh(ROUND - q.length, trap));
    var rest = W.filter(function (x) { return w[x.w] && q.indexOf(x) < 0 && (!trap || x.trap === trap); }).sort(function (a, b) { return w[a.w].s - w[b.w].s || w[a.w].last - w[b.w].last; });
    return q.concat(rest).slice(0, ROUND);
  }

  // ---------- one round ----------
  var canHear = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  function full(x) { return x.sent.replace('_', x.w); }
  function hear(x) { App.say(x.w + '. ' + full(x) + ' ' + x.w + '.'); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function blankHTML(x) { return esc(x.sent).replace('_', '<span class="spb" aria-label="the word">      </span>'); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var EAR = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function round(trap, replace) {
    var q = queue(trap), n = 0, got = 0, firsts = q.length, missed = [], again = {}, res = null, view = null;
    App.screen('Spelling', function (v) { view = v; App.setSubj('spell'); draw(); }, { replace: replace });

    function draw() {
      var v = view, x = q[n]; if (!x) return done(v);
      v.innerHTML = '<div class="hcap" style="padding:0"><span>' + (n + 1) + ' of ' + q.length + (again[x.w] && !(res && res.first) ? ', second try' : '') + '</span><span>' + got + ' right</span></div>' +
        (res ? '<div class="panel spr">' + diffHTML(res.typed, x.w) + '<div class="row" style="justify-content:center"><span class="mute">' + esc(x.mean) + '</span>' + (canHear ? '<button class="say" id="spsay" aria-label="Hear it again">' + EAR + '</button>' : '') + '</div></div>' + res.card + '<button class="btn primary big" id="spnext">' + (n + 1 < q.length ? 'Next word' : 'Finish') + '</button>'
          : '<div class="panel spq">' + (canHear ? '<button class="spear" id="sphear" aria-label="Hear the word">' + EAR + '</button>' : '') + '<div class="grow"><b>' + esc(x.mean) + '</b><p class="mute">' + blankHTML(x) + '</p></div></div><div id="spa"></div>');
      if (res) { $('#spsay', v).onclick = function () { hear(x); }; $('#spnext', v).onclick = function () { res = null; n++; draw(); $('#main').scrollTop = 0; }; return; }
      $('#sphear', v).onclick = function () { hear(x); var i = $('#spin', v); if (i.id) i.focus({ preventScroll: true }); };
      typing(v, x); if (canHear) hear(x); PC.mark();
    }
    function typing(v, x) {
      var box = $('#spa', v), last = '', starts = 'starts with <b>' + esc(x.w.slice(0, 2)) + '</b>.';
      box.innerHTML = '<input id="spin" data-ans class="spin" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Type the word" placeholder="Type the word"><p class="small" id="sphint"' + (canHear ? ' hidden' : '') + '>' + (canHear ? '' : 'This device has no voice, so here’s a start: it ' + starts) + '</p><button class="btn primary big" id="spchk">Check</button><button class="btn ghost" id="spstuck">I’m stuck: show choices (half credit)</button>';
      var inp = $('#spin', box), say = function (h) { var p = $('#sphint', box); p.hidden = false; p.innerHTML = h; };
      // letters go in one at a time: swiping, pasting or tapping a keyboard suggestion would let the phone do the spelling
      inp.addEventListener('input', function (e) { var c = inp.value; if (c.length > last.length + 1 || e.inputType === 'insertReplacementText') { inp.value = last; say('Type it one letter at a time, so the keyboard doesn’t spell it for you.'); } else last = c; });
      inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } };
      $('#spchk', box).onclick = check; $('#spstuck', box).onclick = function () { choices(v, x); };
      try { inp.focus({ preventScroll: true }); } catch (e) {}
      function check() {
        var t = inp.value.trim(); if (!t) return say('Type your best guess first. A wrong try teaches you more than a blank.');
        var j = judge(x, t); if (j === 'other') { say('That looks like a different word. This one ' + starts); return inp.focus(); }
        finish(x, t, j === 'right' ? 1 : 0);
      }
    }
    function choices(v, x) {
      var o = shuffle([x.w].concat(shuffle(x.wrong.slice()).slice(0, 3))); // the misspellings people really make of this same word
      if (document.activeElement) document.activeElement.blur();
      $('#spa', v).innerHTML = '<div class="list">' + o.map(function (w, i) { return '<button class="btn opt" data-sp="' + i + '">' + esc(w) + '</button>'; }).join('') + App.idkBtn('sp') + '</div>';
      $$('[data-sp]', v).forEach(function (b) { b.onclick = function () { var w = o[+b.dataset.sp] || ''; finish(x, w, w === x.w ? .5 : 0); }; });
    }
    function finish(x, typed, credit) {
      if (res) return; var second = !!again[x.w];
      if (!second) { grade(x, credit); got += credit; }
      if (credit < 1 && !second) missed.push(x);
      if (!credit && !second) { again[x.w] = 1; q.splice(Math.min(q.length, n + 3), 0, x); } // comes back two words later, once
      var tip = esc(x.tip), text = credit === 1 ? (plain(typed) !== plain(x.w) ? 'That spelling is fine too. The usual American one is <b>' + esc(x.w) + '</b>. ' : '') + tip
        : credit ? 'You picked it out. Next time, type it. ' + tip : (typed ? explain(typed, x.w) + '</p><p>' : '') + tip;
      // the second try in a round is practice: shown, never counted
      res = { first: !second, typed: credit ? '' : typed, card: (second ? App.coachNote : App.coachHTML)(credit === 1 ? 'right' : credit ? 'half' : 'wrong', text) };
      if (document.activeElement) document.activeElement.blur();
      draw(); $('#main').scrollTop = 0;
    }
    function done(v) {
      var wk = weakTrap();
      v.innerHTML = '<div class="hsline"><span class="v">' + got + ' of ' + firsts + '</span><span class="k">on the first try</span></div>' +
        (missed.length ? '<div><h3 class="gh">Back tomorrow</h3><div class="group">' + missed.map(function (x) { return '<div class="cell"><span class="grow"><span class="t">' + esc(x.w) + '</span><span class="s wrapt">' + esc(x.tip) + '</span></span></div>'; }).join('') + '</div></div>' : '<p class="mute" style="text-align:center">Nothing missed. The next words will be harder.</p>') +
        '<button class="btn primary big" id="spdone">Done</button><button class="btn big" id="spmore">' + (wk && !trap ? '10 more, on ' + esc(TRAPS[wk][0].toLowerCase()) : '10 more') + '</button>';
      $('#spdone', v).onclick = function () { App.checkpoint(App.back); }; $('#spmore', v).onclick = function () { round(trap || wk, true); };
    }
  }

  // ---------- the Spelling page ----------
  function when(r) { var d = r.due - ML.dayNo(); return d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : 'In ' + d + ' days'; }
  function screen() {
    App.screen('Spelling', function (v) {
      var p = st(), seen = Object.keys(p.w), d = due().length, wk = weakTrap(), miss = seen.filter(function (k) { return p.w[k].x; }).sort(function (a, b) { return p.w[a].due - p.w[b].due || p.w[b].x - p.w[a].x; });
      var own = seen.filter(function (k) { return p.w[k].s >= 3; }).length, r = p.win.length >= 10 ? Math.round(avg(p.win.slice(-20)) * 100) + '%' : '';
      v.innerHTML = '<h1>Spelling</h1><section class="hero"><div><h2>' + (d ? d + ' word' + (d === 1 ? '' : 's') + ' to review' : seen.length ? 'New words, at your level' : 'Hear it, type it, see what you missed') + '</h2><p class="mute">' + (d ? 'You’re about to forget ' + (d === 1 ? 'it' : 'them') + '. New words follow.' : seen.length ? 'Nothing is due, so today is for new words.' : 'The first 12 words find your level. There’s nothing to pick.') + '</p></div><button class="btn primary big" id="spgo">Start</button></section>' +
        (seen.length ? '<div class="group"><div class="cell"><span class="grow">Words you spell right</span><span class="end">' + own + ' of ' + W.length + '</span></div><div class="cell"><span class="grow">Your level</span><span class="end">' + Math.round(p.lv) + ' of 5</span></div>' + (r ? '<div class="cell"><span class="grow">Right lately</span><span class="end">' + r + '</span></div>' : '') + '</div>' : '') +
        '<div><h3 class="gh">Where spelling goes wrong</h3><div class="group">' + ORDER.map(function (k) { var a = p.tr[k]; return '<button class="cell" data-tr="' + k + '"><span class="grow"><span class="t">' + esc(TRAPS[k][0]) + '</span></span><span class="end">' + (a.length < 3 ? '' : k === wk ? '<span class="s warn">Your weakest</span>' : Math.round(avg(a) * 100) + '%') + '</span></button>'; }).join('') + '</div><p class="foot">Tap one for the rule and 10 words on it. New words lean toward your weakest.</p></div>' +
        (miss.length ? '<div><h3 class="gh">Words you’ve missed</h3><div class="group">' + miss.slice(0, 12).map(function (k) { return '<div class="cell"><span class="grow"><span class="t">' + esc(k) + '</span><span class="s wrapt">' + esc(BY[k].tip) + '</span></span><span class="end">' + when(p.w[k]) + '</span></div>'; }).join('') + '</div></div>' : '');
      $('#spgo', v).onclick = function () { round(); };
      $$('[data-tr]', v).forEach(function (b) { b.onclick = function () { trapSheet(b.dataset.tr); }; });
    });
  }
  function trapSheet(k) {
    var ex = W.filter(function (x) { return x.trap === k; }).slice(0, 5).map(function (x) { return esc(x.w); }).join(', ');
    App.modal('<div class="grab"></div><h2>' + esc(TRAPS[k][0]) + '</h2><p>' + esc(TRAPS[k][1]) + '</p><p class="mute">Such as: ' + ex + '.</p><button class="btn primary big" id="sptr">Practice 10</button>');
    $('#sptr').onclick = function () { App.closeModal(); round(k); };
  }
  function sub() { var d = due().length; return d ? d + ' to review' : Object.keys(st().w).length ? 'New words at your level' : 'Hear a word, then type it'; }
  return { screen: screen, round: round, sub: sub, st: st, due: function () { return due().length; }, idle: idle, W: W, BY: BY, TRAPS: TRAPS, align: align, explain: explain, judge: judge, grade: grade, queue: queue, weakTrap: weakTrap };
})();
