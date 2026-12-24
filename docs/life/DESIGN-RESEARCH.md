# Athens 406: design research for the open-world game

23 December 2026. For the lead and the agents who build quests, trade, people, interface and learning.

**How to read this.** A sentence with a link reports what that source says. A line that starts with **Do** or sits in a table marked *ours* is a design proposal; its numbers are starting values to tune in play, not findings. "(opinion)" marks reviews and player comments. Section 13 lists what I could not verify.

**Fixed points I kept** (from decision D37 and `briefs/STORY.md`): Lykos and "The Meal Tub", no combat, no magic, no floating markers, no score pop-ups, nobody dies on screen, history does not change, the free museum mode stays open to everyone.

**The one structural proposal everything below leans on: play the day, live the week.** Twelve Attic months, four played days in each, about 20 real minutes per played day. When Lykos goes to sleep, the rest of that week passes in one short reckoning: the work he chose for the week, the bread it bought, what the builders, the kiln and the garden did. So 48 played days make a year (about 16 hours at full length, 10 to 13 for players who sleep early). It lets every price stay historically true, lets crops and walls grow at a believable speed, and removes the repeated chores that sink most games of this kind. A model of it is in section 4.

---

## 1. Twelve principles, with evidence and what to do

**1. Controls before content.** In the first study of Ryan, Rigby and Przybylski, easy controls predicted the wish to go on playing (β = .57), but that effect fell to .13 once autonomy and competence were counted: controls matter because they open the door to both ([Ryan et al. 2006](https://www.rochester.edu/warner/lida/wp-content/uploads/2022/11/02bfe513dd59366750000000.pdf)). Higher input delay lowered both performance and experience in a study of 36 players, in third person as much as in first person ([Halbhuber et al. 2023](https://epub.uni-regensburg.de/55325/1/3611070.pdf)). Red Dead Redemption 2's most repeated complaint is its slow controls ([GamingBolt](https://gamingbolt.com/red-dead-redemption-2-10-features-players-dislike), opinion).
**Do:** input to visible motion under 100 ms (our target); Lykos starts to turn on the first frame, and the pretty part of the turn follows. No new quest work is accepted while walking, turning and talking score below 4 in the rubric.

**2. Autonomy: free order and more than one way.** Autonomy, competence and relatedness each predicted enjoyment and the intention to play again among 730 online players, better than a list of player "types" did ([Ryan et al. 2006, study 4](https://www.rochester.edu/warner/lida/wp-content/uploads/2022/11/02bfe513dd59366750000000.pdf)).
**Do:** after the first 30 minutes always offer 3 open threads (one story, one household, one curiosity), never 1 and never 12. Every task has two honest solutions, such as pay, persuade, work it off, or find out something.

**3. Praise informs; pay controls.** Across 128 experiments, rewards promised for finishing a task lowered later free-choice interest (d = -0.36). Unexpected rewards did no harm (d = 0.01). Positive feedback raised it (d = +0.33), but feedback phrased as control did much worse than feedback phrased as information (d = -0.78) ([Deci, Koestner & Ryan 1999](https://depts.washington.edu/techdocs/papers/deciExtrinsicRewardsAndIntrinsicMotivation99.pdf)).
**Do:** pay obols for work, trade and service. Never pay for looking, reading or learning. Gifts arrive later and unannounced. Comments name what the player did ("You heard which hinge it was"), not what he should do next.

**4. The history is the move, not the wrapping.** Children learned more from a maths game in which the maths was the core action, and chose to play it seven times longer than a version with the same maths in quizzes between levels; the free-choice part had only 16 children ([Habgood & Ainsworth 2011](https://nottingham-repository.worktribe.com/output/23577510/motivating-children-to-learn-effectively-exploring-the-value-of-intrinsic-integration-in-educational-games)).
**Do:** for each fact worth teaching, find the action that needs it. If no action needs it, it goes in the optional second layer of the Journal.

**5. Knowledge is the best key.** In Outer Wilds collectibles and upgrades were cut so that only curiosity drives exploration and only knowledge carries over ([Game Developer](https://www.gamedeveloper.com/design/live-die-repeat-how-i-outer-wilds-i-piques-curiosity-in-an-ambivalent-solar-system)).
**Do:** at least one third of all "locks" open to something the *player* knows (who sits where, which law, which hour, whose mark), with no item or number involved. They still work in a second playthrough at minute one.

**6. Nobody is curious about a place they do not know yet.** Outer Wilds first dropped a meteor on the player's village as a hook. It "didn't work at all": players did not know the village, so nothing stood out ([same](https://www.gamedeveloper.com/design/live-die-repeat-how-i-outer-wilds-i-piques-curiosity-in-an-ambivalent-solar-system)).
**Do:** make the first 30 minutes one harbour and one street. Let the player learn four faces and one routine. Then change one thing in it.

**7. Something real should always be calling.** Ghost of Tsushima tuned its map so that something visibly draws the traveller every 30 seconds or less ([Game Developer](https://gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)). Breath of the Wild used shapes at three sizes: landmarks to steer by, middle ones that hide what is behind, small ones that set the rhythm. Its first plan, towers with events between them, made testers feel led; pulls of different strength fixed it, checked with maps of where testers walked ([CEDEC notes](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)).
**Do:** Athens has the large shapes already (rock, temples, walls). Add middle and small calls: smoke, a crowd's back, hammering, a flute, a lamp, bread. Record play-test paths and stand calls where the 30-second rule breaks.

**8. Mix loops with arcs, and know which is which.** Loops (act, see, adjust) can be repeated for a long time; arcs (scenes, one-off tasks) are used up once seen, and stretching a game with arcs alone becomes a treadmill ([Cook](https://lostgarden.com/2012/04/30/loops-and-arcs/)).
**Do:** the story and monuments are arcs. The four loops are trade, workshop, standing and household. Build one loop to a high standard before writing the twentieth side task.

**9. Pressure is chosen, visible and survivable.** Time pressure raised immersion where plain extra effort did not ([Cox et al. 2012](https://www-users.york.ac.uk/~pc530/pubs/Cox_CHI2012.pdf)). In another study it raised flow but not enjoyment or need satisfaction ([Yıldırım 2015](https://open.metu.edu.tr/handle/11511/25101)). Potionomics' fixed 50 days clashed with its cheerful tone and it later added gentler and endless modes ([PSU](https://www.psu.com/reviews/potionomics-review-ps5/), [Nintendo World Report](https://www.nintendoworldreport.com/review/69114/potionomics-masterwork-edition-switch-review), opinion).
**Do:** follow the fairness rules in section 5. Ship a calm mode on day one.

**10. Consequences live in people.** The Walking Dead's team added its small "will remember" note because players might forget that their choices counted ([Game Developer](https://www.gamedeveloper.com/design/-t-m-i-preserving-the-suspension-of-disbelief-through-ambiguity)). Disco Elysium feels alive through "probably thousands" of small callbacks to stored choices, most without effect on the plot ([Game Developer](https://gamedeveloper.com/business/understanding-the-meaningless-micro-reactive-and-marvellous-writing-of-i-disco-elysium-i-)).
**Do:** no meters and no "will remember that". A person says it, one or two played days later, in another place. Budget three callbacks per named choice before adding a new choice.

**11. People love what they built, if it gets finished.** People value things they assembled close to experts' work, but not if the work was left undone or taken apart ([Norton, Mochon & Ariely 2012](https://papers.ssrn.com/abstract=1777100); [summary of the unfinished case](https://en.wikipedia.org/wiki/IKEA_effect)).
**Do:** each homestead stage is a few real hand actions and finishes within two sittings. Nothing in the game ever destroys the homestead.

**12. Good stopping places keep people longer than hooks.** About a quarter of players finished Red Dead Redemption 2 after six years ([Galaxus](https://www.galaxus.at/en/page/hardly-anyone-finishes-games-so-why-are-they-so-long-37002)). A 2025 meta-analysis found no memory advantage for unfinished tasks, but about two thirds of people do resume one when they can ([Ghibellini & Meier 2025](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html)). Critics class forced grinding and "playing by appointment" as dark patterns ([overview](https://arxiv.org/html/2412.05039v1)); the concept itself [is disputed](https://eprints.whiterose.ac.uk/156460/1/DiGRA_2020_paper_189.pdf).
**Do:** every night ends with a closed page and one line about tomorrow. No streaks, no real-time waits, no "come back tomorrow". The story proper must be finishable in 5 to 6 hours.

**Method.** Design backwards from the feeling to the rule ([MDA](https://users.cs.northwestern.edu/%7Ehunicke/MDA.pdf)). Ours, in order: discovery, fellowship, narrative; challenge serves them. Bartle's four types came from multi-user worlds and concern the balance of a population ([Bartle](https://mud.co.uk/richard/hcds.htm)), so do not use them as a checklist here. The [twelve Quantic Foundry motivations](https://quanticfoundry.com/2015/07/20/how-we-developed-the-gamer-motivation-profile-v2/) fit better: serve Discovery, Story, Fantasy, Design, Completion and Strategy well, and leave Destruction and Competition alone. For difficulty, let the player choose it inside the activity, as in [Chen's flow work](https://www.gamedeveloper.com/design/go-with-the-i-fl0w-i-jenova-chen-on-console-independence): a higher asking price, a longer load, a harder question in court.

---

## 2. What each comparable does best, and where it fails

| Game | Learn this | Known weakness | For Athens |
|---|---|---|---|
| Stardew Valley | A day of about [14 real minutes](https://www.ginx.tv/en/day-how-long) that always ends cleanly; people one gets to know slowly | [Money stops being a goal](https://pcgamer.com/why-stardew-valley-needs-to-be-discovered-not-beaten) late; [short days feel stressful](https://www.rblind.com/post/9423252/5478793) to some; [saving only by sleeping](https://steamcommunity.com/app/413150/discussions/0/3459345750021924445) (opinion) | 20-minute day, clock stops while reading and talking, save anywhere |
| Red Dead Redemption 2 | Anyone can be spoken to; the choices [depend on the person and the situation](https://wccftech.com/rockstar-explains-npc-interaction-rdr2/); kindness makes [shops cheaper and greetings warmer](https://reddead.fandom.com/wiki/Honor) | [Missions fail you for trying another way](https://www.resetera.com/threads/red-dead-redemption-ii-lacks-player-agency-during-its-story-missions.80582/page-1); heavy controls (opinion) | Two verbs on everybody (greet, press); story steps accept any sensible route |
| Zelda: Breath of the Wild | [Three sizes of shape and competing pulls](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399); a [small set of rules between elements and materials](https://gamesbeat.com/the-legend-of-zelda-breath-of-the-wild-makes-chemistry-just-as-important-as-physics/); players [mark the map themselves](https://www.videogamer.com/features/why-dont-you-hate-the-towers-in-zelda-breath-of-the-wild) | Little human story in the landscape (our reading) | Five material rules: fire, water, wind, load, light. A lamp blows out, wet clay fails, wool hides sound |
| Kingdom Come: Deliverance | [Skills grow by doing](https://www.pcworld.com/article/3254197/kingdom-come-deliverance-review.html); text is [unreadable until Henry learns to read](https://kotaku.com/kingdom-come-deliverance-the-kotaku-review-1823606430); [each town has its own opinion](https://kingdomcomedeliverance.wiki.gg/wiki/Reputation) | [Restrictive saving](https://gameinformer.com/b/features/archive/2018/02/21/10-reasons-kingdom-come-deliverance-needs-a-save-anywhere-system) (opinion) | Lykos learns to read: inscriptions clear up letter by letter over the year |
| AC Discovery Tour | Conflict-free history for schools; later versions added [guides and end quizzes](https://montreal.ubisoft.com/en/discovery-tour-ancient-greece-a-behind-the-scene-look-with-maxime-durand), then the Viking one moved to [playable story quests](https://store.epicgames.com/p/discovery-tour-viking-age) | In a study of about 330 pupils scores rose from 21 to 41% with the tour and 22 to 53% with a teacher ([HuffPost UK](https://huffingtonpost.co.uk/entry/assassins-creed-discovery-tour-turning-a-video-game-into-a-living-museum_uk_5a81e55de4b044b3822006c9)): good, not better than a person | Start where Ubisoft ended: a role and a reason, no walking lecture |
| AC Odyssey | An [exploration mode](https://www.pcgamer.com/assassins-creed-odysseys-exploration-mode-culls-the-map-markers) with spoken directions in place of markers | [Level gates and grinding](https://godisageek.com/reviews/assassins-creed-odyssey-review/); [effort far exceeds story progress](https://gamedeveloper.com/design/less-is-still-less-ac-odyssey-s-exploration-mode-and-time-wasters) (opinion) | Directions by landmark are the default, not a mode. No levels |
| Ghost of Tsushima | [Wind as the guide](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/); the 30-second rule | Testers sometimes [could not follow the wind](https://www.gcores.com/articles/168695) in woods and bad weather | Any guide in the world needs a second channel (sound, a person) |
| Animal Crossing | A place that is yours and is kept; low demands | [Slow crafting, no bulk actions](https://screenrant.com/animal-crossing-new-horizons-crafting-system-bad-boring/), [repeated lines](https://www.svg.com/205372/big-problems-animal-crossing-new-horizons-needs-to-fix/) (opinion) | Do a craft fully once; afterwards one press or hand it on |
| Spiritfarer | [Caring for others is the mechanic](https://gamedeveloper.com/design/inside-the-thoughtful-design-of-thunder-lotus-i-spiritfarer-i-), and leave-taking is progress | Its director grants that [loops take time and can drag](https://www.gameskinny.com/culture/thunder-lotus-on-spiritfarer-death-hugs-and-legacies/) | Each homestead room is built *for* somebody by name |
| Pentiment | A character may teach only what [he himself cares about](https://kotaku.com/pentiment-obsidian-josh-sawyer-interview-xbox-gamepass-1849932260); the [culprit is never certain](https://Techraptor.net/gaming/features/pentiment-promises-murder-mystery-and-art-history) | [One autosave only](https://trueachievements.com/n51845/pentiment-xbox-review); some [feel hurried](https://legacy.prod.metacritic.com/game/xbox-series-x/pentiment/critic-reviews) (opinion) | Ask of every history line: why is this person saying it, today? |
| Heaven's Vault | Players may be wrong; the game [advises and builds on the mistake](https://gamedeveloper.com/business/road-to-the-igf-inkle-s-i-heaven-s-vault-i-) | Travel: [long empty sailing](https://gamesradar.com/heavens-vault-review) (opinion) | Wrong readings of an inscription stay in the Journal in pencil. A walk made twice may be skipped |
| Disco Elysium | Most scenes let you [fail forward](https://gamebanshee.com/3u3wu) | Some players hit [a required check with no way round](https://steamcommunity.com/app/632470/discussions/0/3758852249522256931/?ctp=3) (opinion) | A failed talk opens another door, always |
| Ace Attorney | Argument as contest. The first prototype hid one contradiction in a whole trial and testers were lost; the fix was [a marked question phase, five pieces of evidence, visible commands](https://nintendoeverything.com/ace-attorney-creator-on-initial-prototype-and-nearly-suspending-development-maya-and-mias-origins-more/) | Guessing the author's one answer (our reading) | Max five things in the hand; several valid objections |
| Papers, Please | Work under a clock where [accuracy costs family money](https://www.gamedeveloper.com/design/designing-the-bleak-genius-of-i-papers-please-i-); rules grow; the stamp feels good | Bleak by intent; hard to add to its fixed schedule ([same](https://www.gamedeveloper.com/design/designing-the-bleak-genius-of-i-papers-please-i-)) | The coin tester's table, the grain measure, the gate |
| Frostpunk, This War of Mine | A coming storm one can see; [no good or obvious choice](https://gamedeveloper.com/design/why-11-bit-studios-endeavors-to-put-emotion-and-meaning-first-in-game-dev) | Hope [stops being a problem](https://medium.com/@dan_nailed/the-morality-of-frostpunk-8b810af8f1fb) once strong laws are in; [less replay](https://www.destructoid.com/reviews/review-frostpunk/) (opinion) | Pressure must change its kind in each season, not only its size |
| Recettear | [Weekly debt](https://www.gamedeveloper.com/design/saving-the-world-through-profit-recettear-an-item-shop-s-tale-analysis-) gives every sale a meaning; progress survives failure | Few customer types, random wishes, [rules never explained](https://www.gamedeveloper.com/design/saving-the-world-through-profit-recettear-an-item-shop-s-tale-analysis-); haggling [becomes habit](https://www.siliconera.com/?p=86295) | Customers have names and reasons; regulars skip the haggle |
| Moonlighter | You sell what you yourself brought home | [Little depth in the shop itself](https://game-wisdom.com/analysis/moonlighter) (opinion) | The counter must be as good as the road |
| Potionomics | Haggling is a contest with [the customer's patience](https://pcgamer.com/potionomics-review); [friends teach you new arguments](https://www.gamedeveloper.com/road-to-igf-2023/how-potionomics-turned-price-haggling-into-a-card-game) | Fixed deadline (see principle 9) | Arguments learned from people are the skill tree |
| Obra Dinn | Answers are confirmed [only in threes](https://en.wikipedia.org/wiki/Return_of_the_Obra_Dinn), so guessing does not pay | Last ones [can still be cycled](https://filmstories.co.uk/features/exploring-return-of-the-obra-dinns-rule-of-three/) | Use for the witnesses in Act 3. If players stall, say ["two or fewer are wrong"](https://gamedeveloper.com/design/case-of-the-golden-idol) |
| Outer Wilds | Knowledge as progress; a log that shows [what you know and what is open](https://rigdern.github.io/a/learning-about-learning/learning-design-insights-from-outer-wilds/) | Little help when stuck (our reading) | Journal page "What I have heard", with open ends drawn |
| Crusader Kings 3 | [Acting against one's nature costs strain](https://www.pcgamer.com/crusader-kings-3-is-taking-the-grand-strategy-series-deeper-into-rpg-territory); [secrets and favours](https://www.pcgamesn.com/crusader-kings-3/review-ck3) as currency | [Too easy once ahead](https://admin-forum.paradoxplaza.com/forum/threads/ck3-is-too-easy.1599035) (opinion) | Favours owed are the second currency. Success brings duties |
| Medieval Dynasty | Home to hamlet over seasons, on foot | Settlers become [drones with nothing to say](https://www.pcgamer.com/medieval-dynasty-review/) (opinion) | A household of 4 real people, never 40 |
| Manor Lords | [Watching people work](https://www.gameskinny.com/reviews/manor-lords-early-access-review-the-strategy-of-surviving-and-conquering/) is a pleasure; plots shape themselves | Thins out after [about 30 hours](https://opencritic.com/game/16697/manor-lords/reviews) (opinion) | Building progress is seen as people carrying things |

---

## 3. The loops (*ours*)

**30 seconds: notice, step in, act with the hands, get an answer.** The world answers inside one second, by movement or a voice and never by a number. Eight hand verbs cover the whole game: *carry, pour, turn, strike, tie, weigh, light, mark*. Each has one input pattern everywhere. Two people verbs: *greet* and *press*.

**5 minutes: one small matter.** Somebody wants something; the place shows how; one thing is not as told; it is settled. The turn is required: STORY.md asks it of every side task, and the well that turns out to stand four and a half furlongs away is the model. Length 3 to 8 minutes, at most two locations more than 60 seconds apart.

**One played day: about 20 minutes, five watches of 4 minutes.** Dawn (ask, plan), forenoon (market, work), midday (shade, talk, errands), afternoon (work, story), evening (supper, lamp, symposium, rehearsal). A good day holds *one piece of work, one person, one open question*. Then the night page: three sentences on what happened, the week's reckoning in one line, one line on tomorrow. A player can stop here and lose nothing.

**One season: 12 played days, about 4 hours.** One festival a month, one building stage, one pressure of its own kind, one public moment in which standing shows.

**The whole year: 48 played days.** The existing five acts fill months 1 to 3. The rest of the year needs three new chapters of 60 to 90 minutes each, so the whole story runs 4 to 6 hours. The month and festival pairs come from the [Attic calendar](https://en.wikipedia.org/wiki/Attic_calendar); items marked * need the historian.

| Season | Months | Main thread | Pressure of the season | Home |
|---|---|---|---|---|
| 1 Late summer to autumn | Metageitnion, Boedromion, Pyanopsion | Acts 1 to 5; [the Apatouria falls in Pyanopsion](https://en.wikipedia.org/wiki/Attic_calendar) | A promise, and who gets to use it | A borrowed roof, then a door |
| 2 Winter | Maimakterion, Poseideon, Gamelion | *Bread*: fewer ships, dear grain. Then the Lenaia, where Aristophanes' *Frogs* (early 405) [jokes about the rowers freed after Arginousai](https://muse.jhu.edu/article/1335/summary): Lykos hears himself laughed at by the whole city | Scarcity | Hearth, jars, garden, well |
| 3 Spring | Anthesterion, Elaphebolion, Mounichion | *Bad coin*: Lykos speaks for a household against a richer man | Word against word | Kiln and workshop |
| 4 Early summer | Thargelion, Skirophorion, Hekatombaion | *The ships again*: they want rowers. Mikon wants to go*. Ends at the Panathenaia, the player's own place in the procession earned over the year | Loyalty, with an end the player may know and Lykos cannot | Guest room, a stone with names |

Why this shape: it ends in the summer of 405, the year of [Aigospotami](https://en.wikipedia.org/wiki/Battle_of_Aegospotami) (the historian should fix the order inside that summer), so the player who has learned some history feels the dread that the characters do not. Tension from knowledge costs nothing to build. After the last card the city stays open, without a calendar, with two things a year of standing unlocks: hosting and teaching an apprentice.

---

## 4. Economy

**The anchors.** From the [Agora excavations' own booklet](https://warwick.ac.uk/fac/arts/classics/intranets/staff/rowan/bsanumismatics/an_ancient_shopping_center_picture_guide_book.pdf): 6 obols = 1 drachma, 100 drachmas = 1 mina.

| Thing | Price |
|---|---|
| Skilled day's wage | 6 obols; state support for the poor 2 obols a day |
| Wheat | 3 to 6 dr a medimnos, so about 0.4 to 0.75 obol for one person's daily choinix (our division by 48) |
| Local wine | 4 to 5 dr for some 39 litres, well under an obol for a jug |
| Hoe 3 dr, ladder 2 to 8, oar 3, drill 5 dr 1 ob, millstone 5 to 10 | |
| Shoes 4 to 6 dr, cheap cloak 16, good cloak 20 | |
| Cow 25 to 51 dr | |
| A family of four, a year | 272 to 396 dr |

A house purchase at Olynthos is recorded at [400 dr](https://helios.eie.gr/helios/bitstream/10442/13911/1/HESPERIA_75_4_561.pdf). Resident foreigners could not own land and paid [12 dr a year](https://en.wikipedia.org/wiki/Metic). So **owning a house should not be the money goal**. Lykos rents a ruin and makes it a home; ownership, if ever, is an act of the city and the best late reward. Whether men like him paid the tax or were citizens is argued about ([Muse](https://muse.jhu.edu/article/1335/summary)); let the clerk argue it too. Do **not** pay the player for attending the Assembly: that pay is credited to [Agyrrhios, around the 390s](https://en.wikipedia.org/wiki/Agyrrhius). Jurors did get [3 obols](https://www.cambridge.org/core/journals/classical-quarterly/article/rates-of-jury-pay-and-assembly-pay-in-fourthcentury-athens/9674B12AE62AF0E8BB95C20E6C4A131D).

**"Owls" or drachmas?** Count in obols and drachmas. The four-drachma coin carries Athena and [her owl](https://warwick.ac.uk/fac/arts/classics/intranets/staff/rowan/bsanumismatics/an_ancient_shopping_center_picture_guide_book.pdf), so people may say "an owl" for that one coin. By 407 Athens had [stopped mass-producing its owls and turned to gold and silver-coated bronze](https://www.colorado.edu/project/expressionsofidentity/2026/04/20/athens). That is the most useful monetary fact in the setting: the first owl Lykos ever holds should be an event, and the money itself is a mystery to solve (section 5, no. 5).

**Sources (*ours*).** Week's work, unskilled 18 obols (six days at 3); skilled 36, opened by a person who vouches, not by a level; own kiln about 54 after clay and wood; in the played day 5 to 9 obols from errands, resale and small commissions; two windfalls a year (the unpaid half of the navy money, one festival commission).

**Sinks (*ours*).** Food 10 to 11 obols a week, plus 4 for each member of the household; rent 1 dr a month from month 2; tax 1 dr a month from month 4; six building stages of 3, 10, 20, 50, 60 and 80 dr; clothes that change how one is received; then *giving*: a contribution to a friend's loan, a feast, a dedication, a name cut in stone. An *eranos* was a loan raised among friends, probably without interest ([GRBS](https://grbs.library.duke.edu/index.php/grbs/article/download/15243/6577/17165)). It is the perfect late sink, because it turns coins back into people.

**Checked with a small model (48 weeks, these numbers):**

| Player | Earns in the year | Lives on | Builds | Dues missed |
|---|---|---|---|---|
| Wanderer, paid work in 4 of 10 weeks | 152 dr | 120 dr | stages 1 and 2 (months 2, 6) | 0 |
| Steady, 3 of 4 weeks | 272 dr | 116 dr | stages 1 to 5 (months 1, 3, 5, 9, 12) | 0 |
| Worker, every week | 408 dr | 126 dr | all six by month 10, then 60 dr to give away | 0 |

The steady and the busy player land close to the 272 to 396 dr reported for a family of four. Wages, food and tax rest on the sources above; the rent and the price of each building stage are ours. The model leaves out the two windfalls, clothes, false coins and the dear winter grain, so expect real purses to swing more. Two things to fix from it: the wanderer gets too little house, so stages 1 to 3 must also be payable in labour and favours (half the price); and the steady player's months 6 to 8 are a plateau, so put a smaller purchase there (shoes, a goat, a loom).

**First hour (*ours*, obols):** clerk's part pay +12, support +2, bread and onions -1, half a day carrying +3, resale of a piece of rope +2, one coin refused as false -1, a lamp and a mat -5. **Purse at the hour: 12.** Supper and a sleeping place are given, not bought. Every coin has moved once for a reason; nothing has been "looted".

**Against grinding.** A job is played fully once or twice, then becomes a choice for the week. Paid work cannot be repeated inside a day. A second identical delivery sells for a third less because the buyer has enough. No random drops, no crafting timers in real time.
**Against hoarding.** The bag holds 12 things; no item is "maybe useful later" (its page says who wants it). Coins above about 30 dr at home worry the household and draw requests, which are invitations, not theft. Tell the player in plain words: *there is no prize for money left at the end.*
**Against inflation.** Total earnings are bounded by 48 weeks, so prices never need to rise with the player. They rise with the season: grain up by half in winter, back after the first ships.

---

## 5. Fifteen tensions without violence (*ours*, with reasons)

**Fairness rules for all of them.** (1) Announced at least one played day ahead. (2) Seen in the world: the sun's height, the level in the jar, faces. (3) Two ways out, one of which costs only pride. (4) Failing opens a scene and never a "failed" screen. (5) The price is time, money or standing; never the home, a friend's life or a save. (6) At most two at once. (7) The clock stops for talk, reading and menus. (8) Each one switches off or slows down in the settings. A limit works better when players [know what they choose between and roughly how long they have](https://nerdburglars.net/question/does-metaphor-really-need-a-persona-style-calendar/) (opinion).

| # | Mechanic | Why it grips | Keep it fair |
|---|---|---|---|
| 1 | **The promise with a sun on it.** "Before the shadow reaches the step." | Time pressure with a face; no counter needed | If late, the person has gone on without you and says what it cost |
| 2 | **Reckoning day.** Rent and food at month's end | Gives every sale a meaning, as [weekly debt does in Recettear](https://www.gamedeveloper.com/design/saving-the-world-through-profit-recettear-an-item-shop-s-tale-analysis-) | One month's grace, then you owe a favour. Nobody is evicted |
| 3 | **Word against word.** A speaker makes 5 claims. Ask, doubt, or lay down one of max 5 things you hold | A contest won by attention | Phase and evidence count as in [Ace Attorney's fix](https://nintendoeverything.com/ace-attorney-creator-on-initial-prototype-and-nearly-suspending-development-maya-and-mias-origins-more/); more than one right answer |
| 4 | **The temper of the crowd.** A hill or a jury that murmurs, turns, laughs | A living meter of bodies and sound; the best use of a big crowd | Three clear states, each with its own sound *and* posture |
| 5 | **Bad coin.** Cut, weigh, ring or smell the obol before you take it | Papers, Please's [speed against care](https://www.gamedeveloper.com/design/designing-the-bleak-genius-of-i-papers-please-i-), and true to 406 | Taught with one coin. Passing one on is possible, and is remembered |
| 6 | **Haggling against patience.** 3 to 5 exchanges; arguments learned from people | [A race against the customer's patience](https://pcgamer.com/potionomics-review) | Fair price always available in one press; regulars skip it |
| 7 | **Four circles that disagree.** Street, workshop, the rich, the rowers | One act pleases two and offends one; no "good" score | Show it by who greets you. Never lock the story |
| 8 | **A rumour on the move.** A false version of your story spreads by night from person to person | Turns gossip into a chase | Ask "who told you?" and follow it home. Three evenings before it reaches everybody |
| 9 | **The kiln.** Once lit it cannot be undone: draught, wood, colour of the glow, sleep | Irreversible, tactile, a night to remember | A partial failure always leaves something; Myrto keeps the cracked pot |
| 10 | **Dear bread.** Ships late, price up, queue long, measure short | Scarcity shared with everyone in view | Announced by the harbour days before. Beans exist. Helping others is an option from day one |
| 11 | **Two calls at the same hour.** A friend's rehearsal and a paid day | A real choice needs a real loss | Both are named beforehand, and the one you miss is told to you warmly or coldly |
| 12 | **The red rope.** Archers sweep the Agora to the Assembly; stained cloaks | Comedy with a pulse; a chase nobody is hurt in | 40 seconds, wide lanes, being caught is funny |
| 13 | **What you know about somebody.** Tell, keep, or trade it | [Secrets as currency](https://www.pcgamesn.com/crusader-kings-3/review-ck3) without murder | The Journal states before you choose whom it would hurt |
| 14 | **Korax.** A horse with moods: crowd, dog, dark, thunder | Skill and trust, growing by doing | He stops and does not throw you; calm him with voice and time |
| 15 | **Fever in the house.** Mikon is ill; whom do you ask, what do you give up? | Care as pressure, the lesson of [Spiritfarer](https://gamedeveloper.com/design/inside-the-thoughtful-design-of-thunder-lotus-i-spiritfarer-i-) | He always recovers. The question is who sat with him |

Change the kind of pressure each season (table in section 3). Frostpunk's hope problem [fades once solved](https://medium.com/@dan_nailed/the-morality-of-frostpunk-8b810af8f1fb) (opinion); a new sort of problem does not.

---

## 6. Learning that lasts and does not feel like school

**What the evidence says.**
- Recalling beats rereading. After a week, people who recalled a text repeatedly kept 61%, rereaders 40% ([Washington University](https://source.washu.edu/2006/03/repeated-testtaking-better-for-retention-than-repeated-studying/)). Rereaders [felt surer](https://pubmed.ncbi.nlm.nih.gov/16507066/), so never judge learning by asking players whether they learned.
- Spacing: for a test one week away the best gap was about [20 to 40% of the delay](https://pubmed.ncbi.nlm.nih.gov/19076480/), so 1 to 3 days.
- Guessing first helps, but [only for the thing guessed](https://eprints.soton.ac.uk/474491/), not for facts nearby.
- Interesting but irrelevant details [lower learning](https://news.wsu.edu/2020/03/19/seductive-details-inhibit-learning/).
- Museum labels work at [30 to 75 words](https://archive.informalscience.org/sites/default/files/VSA-a0a2e7-a_5730.pdf); one museum's [50-word labels](https://aam-us.org/wp-content/uploads/2024/04/10Wellchosenwords_Bartlettexhfall2014-9.pdf) were found easier and more interesting.
- A warning. Players of the history game Mission US were more engaged, but a rigorous trial found [no significant gain in historical thinking or empathy](https://assets.mission-us.org/wp-content/uploads/2019/12/28182538/Mission-US-508c-IES-research-summary-5.28.25.pdf). Its critics say it [rarely asks for complex analysis](https://www.geneseo.edu/research-briefs/made-school-history-oriented-videogames-case-mission-us/). Being absorbed is not the same as learning.

**The cycle for each idea (*ours*): meet, use, use again after a gap, tell somebody.**
Example, the well law. *Meet:* a quarrel at a dry well. *Use:* pace out four furlongs to settle it. *Again, 1 to 3 days later:* your own yard has no water; may you dig, or must you walk? *Tell:* Mikon asks why the neighbour let you fill two jars.

**Template for every monument: one question, one thing for the hands, one person who cares, one later use.** First layer at most 50 words. Second layer on request, up to 150 words with sources. Each line is marked **attested**, **likely** or **ours**. Showing doubt is part of the subject: the two columns *Saw* and *Was told* already teach source criticism and should run through the whole year, not only Act 3.

**Eight ways to ask without a quiz.** (1) Mikon asks, and takes a wrong answer seriously. (2) A countryman asks the way and you give landmarks. (3) A buyer asks what is painted on the pot. (4) A mason hands you the wrong tool. (5) A speaker says something false on the hill and only an attentive player can object. (6) You draw a missing part of a monument on wax before you see it. (7) You guess a price, then hear it. (8) In the last month you show a newcomer round, choosing what to say at five stops. That last one is the examination, and it is also the most satisfying scene for the player.

**Test it.** Twelve core facts, chosen now and linked to actions. Volunteers answer before play, right after, and a week later without notice; a second group reads the same facts on a page. Aim: 60% at one week and clearly better than the page. If players only match the page, change the verbs and not the text.

---

## 7. Townspeople who feel alive, cheaply

**What works elsewhere.** Valve's system matches [facts about the world to thousands of lines](https://gdcvault.com/play/1015528/AI-driven-Dynamic-Dialog-through) and picks [the most specific rule, with general lines as fallback](https://emshort.blog/2012/03/16/gdc-2012-talk-on-dynamic-dialogue/). Research on *Talk of the Town* has characters who [see, pass on, misremember and lie](https://aitopics.org/doc/conferences:EA0682D9). Kingdom Come simulates [the whole day of some 2,400 people](https://gamedev.net/news/5526-supporting-thousands-of-npcs-in-kingdom-come-deliverance-kingdom-come/), which a browser game must not try. Majora's Mask needed only [twenty people with timetables](https://zeldadungeon.net/wiki/A_Fish_Wish) for a town that is still remembered.

**Three tiers (*ours*).**

| Tier | Who | Schedule | Memory | Lines |
|---|---|---|---|---|
| 1 | 12 principals | 5 watches × 4 kinds of day (work, market, festival, bad weather) | 20 facts | 60 to 80 each |
| 2 | 40 named neighbours | 3 anchors (house, work, water or wine) | 5 facts | 12 each |
| 3 | crowd by role | place and hour only | one shared by the street | 150 in all |

About 1,350 to 1,600 lines. People out of sight have no body: compute where they *should* be when the player comes near, and place them walking in from a corner, never popping up.

**Memory is one small record:** who, did what, to whom, where, day, saw or heard, weight. Forget the lightest first. **Gossip runs once a night:** each person passes one fact to one or two ties; a heard fact loses one weight per step; one in five changes one word (who, how many, why). Cost: some 100 operations a night.

**Barks.** One line per person per meeting; at least 25 seconds between any two in earshot; none repeats within 3 played days; the player's last public act outranks everything for one day. Rank of triggers: what you just did, what you wear or carry, who walks with you, weather or festival, your standing, general. Callbacks are cheap only when they are lines: letting players choose among four call signs in Disco Elysium [took 428 extra dialogue cards](https://gamedeveloper.com/business/understanding-the-meaningless-micro-reactive-and-marvellous-writing-of-i-disco-elysium-i-), so never let the player choose a name that others must say.

**Ten signs of life worth more than smart behaviour:** they make room on the bench; stop work to answer and pick up the same tool; greet *each other*; look at what you carry; walk faster in rain; carry a lamp after dark; are missing one day with a reason a neighbour knows; use the door you mended; argue without you; go quiet when a widow passes.

---

## 8. Screen, map, Journal, bag, controls

**Type and contrast.** Default at least 18 px on a computer at 1080p, 26 px on a television, and text that scales [to 200% without loss](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101). Switch to 26 px when a gamepad is in use. Lines of at most 80 characters, line spacing 1.5, one plain sans-serif option ([same](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)). Contrast [4.5:1, large text 3:1](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102): white marble at noon will break this, so text always has its own ground.
**Subtitles.** On by default, [two lines of 40 characters, speaker named, adjustable ground](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/104), arrow for a speaker off screen.
**Speed.** Under [0.1 s feels immediate, 1 s keeps the thought](https://www.nngroup.com/articles/response-times-3-important-limits/). Menus respond [within 200 ms](https://web.dev/articles/inp). Map, Journal and bag open in under 200 ms, close with the key that opened them, and return to the last page.

**On screen while walking (*ours*): nothing.** At most three things at once, and each leaves by itself.

| Element | When | How long |
|---|---|---|
| Prompt: key and verb, "Lift the jar" | within 2.2 m and 50° of view; released at 2.6 m so it does not flicker | fades in 0.12 s. One main prompt, never more than three |
| Current thread, one line | on change, or while "look around" is held | 4 s |
| Purse | when money moves | 2.5 s, coins shown as coins |
| Journal note | after a scene, never during one | 4 s or 60 ms per letter, one at a time, others wait |
| Hour | "look around": a small sun over a horizon line | while held |

**The map is Lykos' own drawing (*ours*).** It fills in where he has walked. Names appear when someone has said them. Routes people describe are drawn as a string of landmarks. The player has five marks of his own. It shows at most one story thread, one household and one curiosity. It never shows a count, a percentage or a place not yet heard of: the common complaint about tower maps is the [flood of icons](https://www.videogamer.com/features/why-dont-you-hate-the-towers-in-zelda-breath-of-the-wild) and a constant [dotted line](https://amara.org/v/C3BFk) takes the eye off the world. Quick travel: any place already reached on foot, from a gate, cart or bench, free in museum mode.

**The Journal has four pages:** *Now* (3 threads, one sentence each, who and where), *People* (what they told me, what I owe, what they owe), *What I have heard* (saw / was told, open ends), *City* (monuments, sources, attested or ours). On returning after more than a day: a three-sentence "last time". [Progress summaries and objective reminders](https://gameaccessibilityguidelines.com/full-list/) are also accessibility guidelines.

**Bag:** 12 spaces drawn as real things in a cloth, two hands, no weights in numbers. A chest at home without limit. One press gives, uses or puts down. Story things cannot be sold.

**Input.** Everything can be remapped, no required holds or button-mashing, no two buttons at once ([Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/full-list/)).

| Action | Keys | Gamepad | Touch |
|---|---|---|---|
| Main act | E | A | tap the thing |
| Greet / press | F / G | X / B near a person | two buttons at the thumb |
| Run (switch, not hold) | Shift | press stick | push the stick to its edge |
| Look around | Q or Alt | LB | two-finger tap |
| Map / Journal / Bag | M / J / I | View / Menu / D-pad down | one button, three tabs |
| Call Mikon (the way, a hint) | H | D-pad up | long list in the Journal |

Touch targets at least [24 × 24 CSS px, important ones 44 × 44](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); the stick appears where the left thumb lands. Prompts change with the last device used, within one frame. The brief in GAME.md gives X as the interact button on a gamepad; decide once, everywhere.

---

## 9. The first 30 minutes

**Evidence.** Across 45,000 players tutorials raised play time by up to 29% in a complex game and made no significant difference in two simple ones ([Andersen et al. 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/)). So walking and looking need no lesson; trade, evidence and the week do. The designer of Plants vs. Zombies [blended the lesson into play](https://uxdesign.cc/lessons-in-onboarding-from-plants-vs-zombies-d936d58c10c) and held [money back until level 10](https://gamezone.com/news/plants-vs-zombies-creator-trusts-in-good-tutorials/amp).

| Minute | What happens | What is learned | Check |
|---|---|---|---|
| 0 | "New story" pressed; playing within 15 s. Subtitles and text size on one card | | no other menu first |
| 0-1 | Dark, water, a voice counting strokes; the player only turns his head | look | input within the first 10 s |
| 1-3 | Zea at dawn. The line of women. Walk along it | walk | no text unless still for 8 s |
| 3-5 | "Which ship?" First answer, three choices | talk; words count | she comes back later |
| 5-7 | Mikon takes the bag; run, climb over nets | run, climb; he cannot be lost | done within 90 s |
| 7-9 | The clerk pays half | money: hear the coins; one line in the purse | 12 obols |
| 9-11 | Bread at a stall; the first loaf costs 1 obol | buy, eat | first price known |
| 11-15 | The Long Walls, on foot, by cart or skipped | free choice; the first far landmark | nothing required |
| 15-17 | The gate, evening, the rock. Front street or side lane? | the city; the first quiet choice | 10 s without any text |
| 17-22 | Three doors; which hinge? Myrto | listen: **the first thing solved by attention** | hint from Mikon after 60 s |
| 22-26 | Carry jars and stack the kiln with her | hands; work together | feels good without a reward |
| 26-28 | A mat on the kiln roof; she names the rent | the ruin next door, seen for the first time | the wish for a home |
| 28-30 | Night page: three sentences, one line on tomorrow | the day's rhythm; safe to stop | saved, says so |

Hold back: map (when Mikon draws it, day 2), bag limits (when it is first full), haggling (minute 40), the week (end of day 2), standing (never explained, only noticed), arguments (first quarrel, about hour 2). At most one new system every 10 minutes, at most [8 words](https://www.jikguard.com/news/gdc-2012-10-tutorial-tips-from-plants-vs-zombies-creator-george-fan) in a teaching line.

---

## 10. Feedback for a quiet game

**Evidence.** With 3,018 players, medium and high feedback beat both none *and* extreme on play time, experience, motivation and performance ([Kao 2020](https://www.x-mol.com/paper/1307980428882448384)). A later study found that amplified feedback could [lower the sense of competence](https://publikationen.bibliothek.kit.edu/1000171104/152952099). Papers, Please shows how far [one shutter and one stamp](https://www.gamedeveloper.com/design/designing-the-bleak-genius-of-i-papers-please-i-) can carry a game.

**Rule (*ours*): medium feedback made of matter.** No glow, no flying numbers, no confetti, no fanfare.

| Moment | Eye | Ear | Hand (gamepad) | Time |
|---|---|---|---|---|
| Every act begins | body or thing moves | contact sound of the real material | short tick | under 100 ms |
| Lift something heavy | shoulders drop, step shortens | breath, clay on stone | low pull while carried | 0.3 s settle |
| Money | coins counted into the palm | silver; a false one is dull | one tick per coin | under 1.2 s, may be skipped |
| Something understood | the pencil line in the Journal turns to ink | pen on papyrus | none | after the scene |
| Standing changed | someone shifts along the bench | your name in a sentence | none | next day |
| A stage of the house done | household comes to look; smoke rises | hammering stops, first silence | none | 8 s, player keeps the camera |
| A mistake | the thing shows it: a crack, a spill | the room goes quiet | short double tick | then a way on |

Keep one great moment per session: the kiln glow, the hill falling silent, the first ride. Music marks these and is otherwise absent. Say thank you with objects at home (Philinna's ribbon on the door), so that the house becomes the record of the year.

---

## 11. Accessibility and difficulty

Celeste's helpers were welcomed, but its first wording about how the game was "intended" and the icon on assisted saves [had to be removed](https://www.vice.com/en/article/celeste-assist-mode-change-and-accessibility). So: settings, never "easy mode"; no mark on the save; changeable at any time. Most items follow the [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/full-list/).

**Pace and pressure:** length of day (20, 30, 40 minutes, or no clock); pressures full, gentle (double time, grace) or off; money true, generous, or none; the week's reckoning by hand or by itself; skip any hand task after one try, with no loss.
**Finding the way:** landmarks only (default); Mikon runs ahead; a quiet line on the ground and a marker (for those who need it, although D37 forbids it as a default).
**Thinking:** hints after 60 s, 3 min, on request; "two or fewer are wrong"; full text log; last-time summary; plain-language text.
**Seeing:** text 100 to 200%; plain font; high-contrast prompts; outlines on usable things; nothing by colour alone; colour-blind check for the crowd's mood.
**Hearing:** subtitles and captions, direction arrows, separate volumes for voice, city, music and hands; mono.
**Moving:** remap all; toggles for run and carry; one-hand layouts left and right; stick dead zone and sensitivity; vibration off.
**Comfort:** field of view, camera shake off, head movement off, steady camera on stairs, motion reduced when the browser asks for it.
**Content:** a note before drowning, slavery and mourning, with a short summary in place of each scene.
**Always:** save anywhere, three slots and an automatic one; export of the save, because browser storage can be cleared.

---

## 12. Play-test rubric

One critic, one unbroken hour on a fresh save, sound on, then ten minutes with a gamepad and ten on a phone. Score 1 (fails) to 5 (as good as the best games named above); yes/no counts 5 or 1. **Ship bar:** average 4.0, nothing below 3, and all questions with ● at 4 or more. Write the minute and place for every score under 4.

**Feel**
1. ● Does Lykos do what I meant, at once, in tight turns, doorways and crowds?
2. ● Was I playing within 15 seconds of pressing start? (y/n)
3. Do the hand tasks feel good before they pay anything?
4. ● Did it run smoothly the whole hour, with no pause that broke my thought?
5. Could I tell every time what I could act on, without a glowing sign?

**Freedom and direction**
6. ● At minute 30, could I name three things I wanted to do next?
7. Did something in the *world* draw me off my path at least twice in ten minutes?
8. Did I solve one matter in a way the designers might not have expected?
9. Did I find my way by streets and landmarks, looking at the map less than once in three minutes?
10. Was the screen empty most of the time? (y/n)

**People**
11. ● Did somebody refer to something I had done, without being asked? (y/n)
12. Could I tell five people apart by voice, manner and what they want?
13. Did I hear the same line twice in an hour? (no = 5)
14. Did a person teach me something because *he* cared, not because I needed to know?
15. Did my standing show in behaviour, not in numbers?

**Tension and money**
16. ● Was there a moment when my heart beat faster, and was it fair?
17. Did I have to give up something I wanted?
18. When I failed, did it get more interesting?
19. Did I know what I was saving for, and could I reach it within two sittings?
20. Did I repeat any job only for the money? (no = 5)

**Museum**
21. ● Can I now explain three true things about Athens in 406 that I did not know, without looking?
22. Did I *use* at least two of them to get something done? (y/n)
23. Could I always tell attested from invented? (y/n)

**Whole**
24. Was there a natural place to stop, and did I want to come back?
25. ● Which moment will I tell a friend about? (none = 1)

Ask question 21 again after a week, unannounced. That answer is the real score of the museum half.

---

## 13. Order of work, and what I could not verify

**If only six things are built first:** (1) movement and talk to rubric level 4; (2) one street for one full day, with 8 people on schedules, memory and gossip; (3) the night page and the week; (4) one trade loop, Myrto's kiln, complete with bad coin and haggling; (5) homestead stages 1 to 3; (6) one full contest of words. Test that slice with five strangers before writing anything wide.

**Weak or open points.**
- Several sources were read as pages or abstracts through a summarising tool, not in full: Cox 2012, Kao 2020, Cepeda 2008, Habgood 2011, most reviews. Deci 1999 and Ryan 2006 were read in the papers' own text. The Discovery Tour figures come from the press, and the 61/40 recall figures from a university release.
- The Xbox guideline pages (101, 102, 104) now say they are an archive; the current ones are at [docs.xbox.com](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display), which I did not compare.
- The Mission US summary was closed to me when I tried to open it; its finding is taken from the search extract.
- I found no primary developer source for *why* Obra Dinn confirms in threes, nor for the timing values used in any game's prompts. All timings in section 8 are ours.
- History for the historian to check: the plated coinage of 406/5 is [disputed in detail](https://dialnet.unirioja.es/descarga/articulo/6070770.pdf); whether the summer 405 Panathenaia was the great or the yearly one; months of building work and of dear grain; navy pay rates; the exact status of the freed rowers.
- Olynthos' 400 dr house price comes from a search extract, not from the article itself.
- The economy model is a spreadsheet-level simulation of averages. It shows that the prices fit together. It does not show that the game is fun.
