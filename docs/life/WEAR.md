# His clothes

Lykos begins in a brown sack, a cord and road sandals, and buys better things when he can. He never needs them to go on
with the story. The city notices them: that is all they do, and it is enough. No bar, no number for the player, nothing
that punishes. Code: `src/life/wear/`, `src/game/hero-wear.js`. Tests: `test/wear.test.mjs`,
`test/wear-pace.test.mjs`, `test/wear-hands.test.mjs` (what his hands do, on the real body), `test/wear-change.test.mjs` (some
hundred visits with buttons pressed at random moments), `test/hero-wear.test.mjs`.

## What there is
`catalogue.js` holds every garment: place on the body, price, who sells it, from which book and in which months, numbers
for whoever draws it, words, what may be wrong with it, and a note that says what is known, what is likely and what is ours.
Gifts name the giver and have no price. A new garment is one more entry there; stalls, pages, drawings and tests follow.

| | obols | where, from which day ashore | where the price comes from |
|---|---|---|---|
| woven belt | 12 | Kleiso, 1 | ours: two to three days of bread, for some evenings' work on tablets |
| leather belt | 8 | Dexias, 1 | ours: a strip that is left over from the soles, a quarter of a cheap pair of shoes |
| laced sandals | 30 | Dexias, 1 | attested range: shoes 24 to 48 a pair (HISTORY.md), eight drachmas in Aristophanes, Wealth 983. The lower half of it |
| nailed boots | 48 | Dexias, book two | the top of the same range |
| working tunic | 21 | Theano, 1 | a workman's tunic new: 42 to 60, attested (HISTORY.md). Second hand is half of new, as with the auction prices of 414; so half of 42 |
| old cloak | 48 | Theano, Sostratos, 1 | half of a cloak at 96, the lower end of 96 to 120, attested |
| red cap | 8 | Hagne, 3 | ours: a plain felt cap for about five, and a little of a vat that takes nine for a whole cloth |
| staff | 3 | Kydon, 8 | ours: a day's casual work in a bad year. Before the eighth day the wood is still green |
| blue belt | 14 | Hagne, 9 | ours: the woven belt, and two more for the woad |
| cream tunic | 96 | Melitta, 1 | ours: twice the 48 of a plain new one, for finer wool, more of it, and the band. Ten drachmas for a tunic are in Plutarch (Moralia 470F) |
| madder mantle | 150 | Melitta, 12 | a cloak at 120, attested (Aristophanes, Wealth 982: twenty drachmas); thirty for two baths of madder and the border are ours |
| sea-green tunic | 102 | Hagne, 15 | ours: a little more than the cream one, for two vats, one over the other |
| winter cloak | 108 | Sostratos, book two, cold months | the middle of 96 to 120, attested |
| white mantle | 144 | Melitta, book three | ours: 120, and the fuller and the border on top |
| fine linen tunic | 132 | Battos, book three | ours: it has come over the sea |
| travelling hat, wreath, short riding cloak | 9, 2, 96 | Kydon, Kleiso, Sostratos | not drawn yet, so promised and never sold |
| plain tunic, plain cloak | as goods | the counters | `market/prices.js` |
| Hagne's blue, a lent cloak, Karion's own staff (the goat's teeth in it), Myrto's red belt, her brother's tunic, a feast wreath | gifts | nowhere for sale | `index.js`, `pack-people.js` |

The stall price follows the cloth of the market (`market/prices.js`) and the seller. `when.day` in the catalogue is the day ashore
from which a thing is his to buy; before that it hangs there promised, or is not ready, and the seller says why (`KEPT`). The red
cap and the blue belt are the old cap and the woven belt in another colour: no new mesh was made for them.

## Pace
`MONEY=1 node --test test/wear-pace.test.mjs` prints it. With 48 obols on the first day, rent, food and a month's rent kept back, on
day … ashore:

| who | woven belt | laced sandals | red cap | working tunic | staff | cream tunic | blue belt | red mantle |
|---|---|---|---|---|---|---|---|---|
| earns well (12 a day) | 1 | 2 | 3 | – | 8 | 5 | 9 | 12 |
| carries (5 a day) | 1 | 2 | 3 | 4 | 8 | 12 | 13 | 26 (book two) |
| carries, furnishes his house as well | 2 | 4 | – | 6 | 10 | 15 | – | 32 (book three) |
| careful: only the picture, two months' rent kept back | 1 | 2 | – | – | 10 | 9 | – | 21 (book two) |
| only follows the story | 1 | not in two books | 8 | 2 | 9 | not in two books | – | – |

Book one has 18 lived days, book two nine. Until he has the mantle, whoever earns well has something new every three days at the
latest. The carrier buys a leather belt on day five too, and waits four days at the most in book one. Whoever only follows the
story has the working tunic on day two; if he buys sandals first he can still pay for it by day eight, but then with his last
obols. If he saves for the cream one and passes Theano by, he wears the sack through both books: that is his own choice.

Whoever only follows the story and buys no tunic has at most 74 obols in two books, and the cream tunic costs 96. For him Myrto
brings her brother's old tunic on the morning after `b2-table`, before he has to stand up in court (`gifts`, `bare`): plain undyed
wool without a border, cut like the plain one of the counters. It is on him from that morning and cannot be sold. Only the tunic
counts: a belt, shoes, a hat or a mantle change nothing. Whoever has another tunic, on him, in his satchel or at home, never hears of it.

## In the satchel
A garment keeps its number and its state wherever it goes. `Wardrobe.fold(id)` lays it in the satchel (`own[id].folded`): it is
listed there under its own name, counts as a cloak, a tunic or shoes for whoever wants one (`satchel.js`, `also`), and
`put(id)` gives back the same piece. `satchel.plain(kind)` counts only the plain goods. Sold or given (`leaving` names the
piece), it is gone. Plain goods that he puts on become `m-plain`, `t-plain`, `m-old`, `f-laced` (`GOODS`), never a better thing.
The plain ones lie on the counters as well, for a neighbour who has asked for a cloak.

## Trying on
`hold.js` is his hands, and the only place that changes his clothes in sight. Whoever wants something says what is to be true
(he holds this; the wardrobe has said something else), and `Hands` does it: one state (`phase`, `held`, `late`), one owner for each
body (`handsOf`). Every step that has to wait asks afterwards whether it is still wanted (`run`, `got`). `stop()` ends all of it at
once, whatever was going on; a scene, a jump, a hidden page or a closed one ends there too. `tick` looks in every picture whether a
cloth hangs on him that nobody holds, and takes it away. `test/wear-change.test.mjs` presses the buttons at random moments, some
hundred visits long, and asks at the end: is on him what the wardrobe says, are his hands empty, does no gesture run?

It is told as film tells it, for no net of threads shows well how a head goes through wool:
- He takes the packet, it falls open, and he holds the garment itself before him by the shoulders (`held.js`, `sheet.js`): its own
  neck, sleeves, band, weave, colour and dust. `worn.js` feels where the cloth on him is: no hand goes nearer.
- He lifts it, and it goes past the lens (`sweep.js`), out of focus, upwards, as his hands go. In all the lens is covered for a quarter
  of a second (`covers`), a mantle that he throws a little longer (`THROW`): his arm has first to come down from above his head. Its colour is that of the cloth in the light in which he stands, taken from the picture itself (`shade.js`).
- Behind it he has it on. The cloth on him has come to rest before the picture opens: it falls at many times its speed (`FALLS`) and
  is then braked (`rests`). His hands are at the knot already, he ties his belt and pulls the hem straight. There is never a picture with two of one garment.
- Taken off: the same the other way, and he has it folded on his hands. That packet is made before the lens is
  covered (`spare`), and it sags between his hands until he lays it down (`give`). Belt, shoes, cap, staff, and everything on his own page: the
  same, shorter.
- A mantle: when the picture opens he has it over his arm and is throwing it (`THROWN`). The one that he has on lies on the counter
  meanwhile (`motion.laidAside`) and comes back when he is done.
- `rest()` is the promise that nothing is in his hands and nothing before the lens. A moment begins only after it.
- A belt: he lifts the blouse a hand's breadth and looks down for as long as he thinks about it. Afterwards the blouse of whoever
  wears a leather or a woven belt hangs above it in front (`girding.js`). What he has lifted has only as much play as there is in a closed hand (`GRIP`), what hangs over
  the belt a little more (`HELD`): without that the wide sack slipped out of his hand; over a rope it hangs as it did.
- His hands stay on what they hold (`hold.js`, `_hands`). After a gesture has placed them he still looks about and breathes, and
  his arms hang on his neck: they went along by up to a hand's breadth. So `hero-acting.js` calls `gesture.hands(pose)` when it has
  turned his head, as it does for a scene, and both arms are led there once more before the cloth is drawn. Behind the cloth, arms and wool settle against each other (`_settles`).

What is added to his body while a new piece is made for it is kept unseen with that piece (`hero-body.js`, `later`). So the held
cloth is always made first, and only then what he is going to wear.

`UNDRAWN` in `hero-wear.js` names what no part can draw yet: it hangs there promised, is never sold, and nobody speaks of it. A
test compares the list with what the parts really make. What a seller says goes by seller and by kind (`shops.js`, `says`).

## The lens and the people
Before a counter the table hides him from the belt down, and the next man's table is at his back. So he first takes a step or two out
into the aisle (`aisle.js`), on his own feet at 1.25 m a second, while the lens already goes round him: to the nearest place, at most
2.8 m away, where his feet and his belt are free from the lens, where they stay free if he comes to a stand a finger's breadth or
two beside it, and where he has room for his arms. The page holds the keys meanwhile; the walker goes on for him alone
(`walker.stepping`). A journey can set him down between two tables from where there is no way out on foot: then the picture changes
over to him outside. So it does with reduced motion. Before his own chest he stays where he stands if he can be seen there.
As long as the page is open nobody within 1.5 m of him is drawn (`room.js`, `alone`) but the seller, nor anybody who stands up to 3.2 m
right behind him, so that his legs would be seen between Lykos' own, or before him, nearer to the lens and larger than he: who can go, goes; who keeps his
place fades out in a third of a second. Who goes aside unseen comes back into the picture when he stands. While he walks out afterwards
nobody is drawn nearer to the lens than he; then all are there again. What the story gave him to carry he puts down.
`test/wear-aisle.test.mjs` holds all eight stalls to it, as they stand in the city (`test/fixtures/clothes-stalls.json`, read off the
running game: a stall that is built anew has to be read off again).

`mirror.js` looks for a side with the light on his front from which all of him is free: no post, no leaves, nobody who sits or works
there. What he runs into is not all that hides him: so `sight.js` first sorts what is really drawn within 5 m of the aisle before the stall (tables, rolls of
wool, awnings, posts, plants) into cells of 7 cm. It begins when the counter opens (`prepare`) and is finished, if need be, while the sheet
waits: 6 ms a picture (a third of a long one) and 1.3 s at the most. From each of 32 sides and five distances,
at chest and at eye level, 18 rays go to his shoulders, chest, waist, lap, knees and feet. What is hidden of him counts for more than the
sun, and his feet, his belt and what this seller sells (`sold`) count twice. Whoever sells is beside him in the picture if there is room
(`seller`, `_beside`). Whoever stands close beside him or behind him
costs a side something, and only who stands before him shuts it. Who stands in the way (`room.js`: 1.6 m round him, .85 m beside the line) goes two or three steps aside on his own feet, looks
on, and goes home afterwards; who passes by waits a while. The sheet waits until he and the lens stand (3.6 s at the most, or any key). After three seconds without a
hand on anything he turns this way and that by himself. The exposure of the lens goes by him, and not by the shade about him (`shade.js`, `bright`, `eased`): under an awning the sun may lie
on his breast all the same. Three times a second the picture itself is asked how bright his wool and his skin are in it. Cream stays
below .6 of white and his skin below .4, as in the street, so that the weave is seen; only where hardly any light comes to
him, by day, the lens takes in up to twice as much. The night stays night: whether it is day the height of the sun says (`sunUp`), for by
night the engine's `sunDir` is where the moon stands. The first page of a counter on which
clothes hang has him beside it too; the lens is handed on from page to page (`stage.js`, `hands`).

## The three moments
`moment.js`: the first good tunic, the first good mantle, the first day on which all of the picture is on him. Each once, each
skipped by any key. Then somebody near comes a step closer and says a line, the last words are what becomes of the brown sack,
and one "Go on" ends it.

After every purchase he goes six to eight steps out into the open, on to level ground with nothing and nobody within a metre
(`leave.js`). For four seconds (`SHOWN`) the lens goes before him, backwards, a little aside, chest high: he is seen whole and from the
front. The way is only taken if the lens too is free on all of it: no wall, no post, no person that will not move, and no
jar or basket before his feet and his belt but for a moment in passing (`sight.js`, sorted 8.5 m round him while he pays); who would come between waits a moment. Nothing is offered to him in that time. Then the lens comes round behind him. If there is no such way he
stays where he is and is looked at as long. Any key of the player's ends it at once.

On a small screen the price stands beside the name while he holds a thing up, and the button that turns him is an arrow at the edge
of the picture, where no arm of his comes.

## Rules
- What he has tried on stays on him when he pays: no cloth goes past the lens again and no mantle is thrown a second time. The seller nods:
  she is found by her name in the cast (`room.js`, `seller`), never by who stands nearest. Where she is not drawn nobody nods.
- With a staff in his hand he does not pull at his tunic, he nods: the staff would stand there by itself.
- When several payments are added up in one note it names all they were for, or, if that gets too long, none of it (`hud/queue.js`, `added`).
- What he tries on is on him at once and off again when the page closes. Only `Wardrobe.put` changes what he owns to wear.
- The live picture (`mirror.js`) is he himself where he stands. Nothing is built for it. No body yet, on a horse, in the water: drawings only.
- He is never without a tunic. The first sack is never sold and never thrown away.
- The sack can go to the fuller too, if another tunic is here. Until it is back, whatever comes off him is changed for another tunic that is here (`Wardrobe.instead`); if there is none he keeps it on and says so.
- What he had on when he gave it away he puts on again when it comes back, but only if he still has on what he took instead (`away[id].instead`). Both are in the save.
- The cloak for the court (`index.js`, `loan`) is lent by Pamphilos while `b2-court` goes on. He still has it when the poet comes in book three, and it goes back when he has been to see Pamphilos about the chorus (`b3-money`, step `father`). Whoever loads a later save never gets it.
- The second-hand cloak that he buys for his house is the garment `m-old` (`Wardrobe.peg`), once.
- Each piece is wet by itself (`index.js`, `wets`, `dampens`): off a peg or out of the chest it is dry and has on him the colour that it had in his hands. The rain gets into wool slowly, and not at all while he tries on; the river gets into all that he has on.
- The woven belts have the ground in their own colour and the lozenges in cream, as drawn on the page (`game/hero-belt.js`).
- Dust and wear come with the days, wet with the rain. Beating out is free; the fuller takes 3 obols and two days, a darn 2, new soles 8, the vat 9 and two days. Dark goes over light only.
- People speak of what is news (`new`, for three days on the road) before the weather, and of what he always has on (`wear`) after it.
- A quest can ask `{wears:'m-madder'}` or `{owns:'t-cream'}` and give `{garment:'m-hagne'}`.
- Old saves: a cloak, tunic or pair of shoes in the satchel or the chest is put on once, as the plain piece that it was; the second one stays goods.

## Programs and halts

- A picture of the city may be drawn in slices (`src/core/between.js`). Whoever links a program between two slices of the light
  list doubles that list, and the engine then links every program of the city again: up to a minute of standstill, seen twice
  at Melitta’s stall. `whole(hero)` in `hold.js` therefore finishes the open picture (`engine.between.finish()`) before anything
  of his is linked. `engine.linkMeshes` itself has no such guard: other callers can still set it off.
- A new piece is drawn once, one triangle of it, before it is put on (`once()` in `hero-body.js`): the first drawing with a
  linked program costs the card up to a third of a second.
