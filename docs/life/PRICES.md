# Prices, coins and measures

What the market (`src/life/market/`, `src/life/goods.js`) charges, and what is known. Longer notes with links are in `HISTORY.md`, sections 1 and 2. Marks: **attested** (a text, inscription or find says so), **inferred**, **disputed**, **game choice** (nothing solid is known). (L) means the evidence is later than 404 BCE.

6 obols = 1 drachma. An owl is a nickname for the silver, here for the piece of four drachmas (Aristophanes, *Birds* 1105-1108: attested).

## What things cost in an ordinary autumn

| Thing in the game | Obols | What is known | Mark |
|---|---|---|---|
| Barley, 4 days for one | 2 | medimnos (48 days) about 18, half the price of wheat (Pritchett, *Attic Stelai* II) | inferred |
| Wheat, 4 days | 4 | medimnos 36 to 39 in 415/4 (Pritchett); 3 to 6 dr in Agora Picture Book 12 | attested |
| Loaf | 1 | food for one costs about 1 a day | game choice |
| Small fish, a dish | 1 | cheap in *Knights* 645-662; the amount is ours | game choice |
| Eel from Kopais | 18 | *Acharnians* 960-962, a joke about a luxury | attested, comic |
| Olive oil, a flask | 4 | chous 6 to 18 | inferred (L) |
| Local wine, a jug | 3 | chous about 2 to 2.5 | inferred (L) |
| Honey, small jar | 6 | kotyle 3 (Pritchett) | attested, size ours |
| Cup 2, jug 3, jar 5, painted cup 9 | | plain cups under 1, painted jugs 5, water jars 12 to 18 (Johnston, after Stissi). Plain cups are too dear here, so that whole coins can be used | game choice |
| Hoe | 18 | 18 to 19 | attested |
| Stool | 8 | 7 to 8, second-hand, 414 | attested |
| Chest | 60 | one with doors 126 or more; ours is plain | game choice |
| Tunic 48, cloak 120, worn cloak 42 | | tunic 42 to 60, cloak 96 to 120 (Agora Picture Book 12; *Ploutos* 982-986). The worn one is ours | attested |
| Shoes | 30 | 24 to 48 | attested (L) |
| Writing tablet 6, papyrus sheet 8 | | Erechtheion accounts, IG I³ 476, 408/7 | attested |
| Book | 6 | Anaxagoras for a drachma at most, *Apology* 26d | attested |
| Goat 72, piglet 18 | | goat with young about 64 (IG I³ 426, restored); piglet 18 (Erchia calendar (L), *Peace* 374) | attested |
| Hen 4, donkey 300 | | no source found | game choice |
| Bread, cheese, salt fish, onions, garlic, firewood, charcoal, tiles, timber, lime, rope, toys, seeds, cuttings and all the rest | | no source found | game choice |

## Why a price moves

`priceAt(id, slot, {place, sold})` is a pure function: season × news × harbour or city × what he has sold himself.

- **Season**: grain dear in winter, eggs and flowers in spring, charcoal and cloaks in the cold. The direction is inferred, the size a game choice.
- **News**: each event in `prices.js` says in `real` what is behind it (mostly Xenophon, *Hellenika* 1.6 to 2.2). What it does to a price is a game choice.
- **Siege**: no price is recorded for these months. Barley rises to 1.5 times after Aigospotamoi, 4 times by midwinter and 4.5 times in March; cloaks and painted cups fall to half. Game choice.
- **A glut of his own**: every full load sold takes a third off the next one, and is forgotten in three to six lived days. Game choice.
- **Buying and selling**: a seller gives at most 0.75 of the fair price, by bargaining 0.81; nobody can buy below 0.82. So there is no circle to run in.

## Silver and copper

- Bad bronze went round in 406/5, and people kept the old silver back (*Frogs* 718-737, early 405): attested. The same lines set the new coin beside the new citizens, which makes it Lykos's own story.
- **Disputed**: whether this bronze had a silver skin. The Piraeus hoard of 1902 holds thousands of silvered coins, 15 to 25 per cent too light. J. H. Kroll (GRBS 17, 1976, 329-341) takes them for the city's own issue; A. Giovannini (GRBS 16, 1975, 185-190) for a forger's stock beside plain bronze change. The game shows both kinds and lets people quarrel about it. No text of the game states either as a fact.
- City sellers take copper, and pay half or more of a sum in it. Harbour sellers want silver. Silver is worth 12 per cent more at first and 45 per cent more by September 405. All game choice. That copper was one day cried down is told in *Ekklesiazousai* 812-829 (L).
- Small coins were carried in the mouth (*Birds* 502-503, *Wasps* 609): attested, comic. Fish scales handed over as obols: *Wasps* 787-795. Gryllion tries it.
- **The tester**: law of Nikophon, 375/4 (RO 25) (L). He sits among the tables, cuts what has a core of bronze or lead, and gives good foreign silver back. A tester in 406 is likely, not proved.

## What the coins look like

- **Attested types**: on four drachmas Athena in a crested Attic helmet with three olive leaves and a spiral palmette; on the back the owl with olive sprig, small crescent and ΑΘΕ in a sunk square. The drachma and the obol have the owl without the crescent, the three obols an owl from the front between two sprigs.
- **Game choice**: every die, flan, crack and scratch. They are cut from general knowledge of the types in `src/life/market/metal.js`, not after one coin. The foreign owl with its last letter reversed is ours. After a change there, run `node tools/coin-sheet.mjs`.
- **Game choice**: how he stands in the market (people) moves the first price asked, never the usual price or how far a seller can be talked down. Where he is not wanted, a thumb is in the measure two days out of three, and he can see it.

## Officers, measures, loans

- Officers for goods and for measures, drawn by lot: Aristotle, *Ath. Pol.* 51 (L); market officers already in *Acharnians* 719-728. Official measures of bronze and clay have been found (Agora X). Where they stood in 406, and that a customer could pour his corn into them, is inferred.
- Interest is 1 drachma in the mina for a month (*Ath. Pol.* 52 (L)): Stephanos takes 1 obol for 48, rounded up. Debts fall due on the last day of the month (*Clouds* 1131-1153).
- An eranos, a loan among friends, carries no interest and is paid back.
- The two obols (*Ath. Pol.* 28.3; IG I³ 375): attested. Who got them is not known. That Lykos gets 12 for six days when he has neither money nor food is a game choice.

## The balance

`MONEY=1 node --test test/life-economy.test.mjs` prints it. Forty lived days, from 48 obols, rent 18 a month. The wages of the trades are stand-ins, 3 and 6 a day.

| Who | At the end |
|---|---|
| Lazy: no work at all | 8 ob, rent owed 108, hungry on 3 days, the two obols 9 times. Twelve days of carrying put him back at 102 ob |
| Steady: carries, 5 ob a day by hand | 56 dr, after buying a stool, lamp, cloak and jar |
| Busy: skilled, 12 ob a day by hand | 204 dr; with a trading trip every day 231 dr |
| Only trades, bargains perfectly, best goods each day | 6 to 8 ob a day, never more than 11, however much money he starts with |
