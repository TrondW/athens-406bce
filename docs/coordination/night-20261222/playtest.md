# playtest: first report

Branch `playtest`. Pictures are under `athens-work/playtest/shots/`; names carry leg, hour, number, A (ahead) or S (side), x and z. The first tours (`w1`, `w2`, `w3`, `g1`, `l1`) were made before the 20:08 merge of `base`, and **without people or animals**, because my tool did not switch them on. So "empty" below is a judgement about things, not people.

## What I walked
| Leg | Length | Result |
|---|---|---|
| great-way, 16:36 | 1,269 m | clear |
| agora-morning, 8:24 | 535 m | clear |
| gates-graves, 17:24 | 433 m | clear; 0.34 m step at (-720,-811); climbs over grave plots at (-731,-791) |
| drama, 9:36 | 334 m | clear |
| piraeus, 17:12 | 1,940 m | through the sea at Zea, through the sea wall and a tower (see fixes) |
| 13 gates at 8, 13, 18 or 21 h | 45 m out to 30 m in | all open and passable |
| 10 lanes and the Agora at 21 h | | clear; 0.89 m drop in one move at (223,-932), a steep stepped lane |

Tool: `node tools/tour.mjs COPY OUT walk:ID@hour gate:ID@hour road:ID way:x,z;x,z`. It uses the visitor's own route finder and prints blocked places and steps.

## Fixed
Before and after in one picture: `z4.jpg` (rows 1 and 2 Piraeus, not the same cameras; rows 3 and 4 South Gate, rows 5 and 6 Phaleric Gate, same cameras). The "before" pictures are also older than the 20:08 merge of `base`; that merge did not touch the light field.
1. **Dark teal ground over all Piraeus.** The ground shader blends to a far mountain colour with distance from the Acropolis, and Piraeus lies 8 km out. The port and the road to it now keep the eye-level soil.
2. **Black and crimson ground at the South Gate, and reddish light at the Phaleric Gate.** The baked city light was older than the wall and houses. Baked again at full quality, on a wider grid that covers the new north and west. Ground texels sealed inside houses (7,832) now take the light beside them, so they no longer darken lanes.
3. **The Piraeus walk went through the sea, the sea wall and a tower.** The port's circuit wall and towers are now solid, and routes avoid the sea. The new run (`w4`, 1,814 m) stays on land.
4. **The walk's last viewpoint stood outside the wall by the shore**, though the text says "climb". It is now on the hill, at (-6112,3622), beside the closing dawn view. The sentence about Salamis now says it lies behind the crest, which is true there.

## Remaining faults, worst first
1. **South Stoa stands on a stadium-like flight of 25 to 30 steps** along its whole front. Wrong form and scale. `w2/agora-morningh8.4-10A_-261_-311.jpg`, `-11A`, `-12S`. sanctuaries.
2. **Bare first impression inside the Dipylon and in the north and east Agora**: a very wide plain brown road and weedy verges to about (-430,-540). `w1` sheets 0 and 1. ground, houses.
3. **Royal Stoa back corner floats** over falling ground, dark gap beneath, at (-386,-525), on the great walk. `w1/great-wayh16.6-18A_-386_-525.jpg`. sanctuaries.
4. **Armour trophies on the Acropolis read as bullet-headed dummies**; one fills the path at (-94,-36). `w1/great-wayh16.6-47A*`, `47S*`. ground.
5. **Gates almost black at 21 h**; torches light little. `g1/dipylonh21*`, `g1/piraeush21*`. skylight, walls.
6. **Large smooth bun-shaped boulders, alike, on the south slope**, (-30,104) to (39,117). `w3/dramah9.6-12S*`, `13S*`. verdure or ground.
7. **Way's gutter dips under the road and comes out as a stone spike** at (-228,-52). `w1/great-wayh16.6-40A_-228_-52.jpg`. lead (see review).
8. Pale green flat rocks below the Nike bastion, (-184,-14). `w1/great-wayh16.6-43S*`. ground.
9. Retaining wall by the Promachos: crude blocks, bluish undersides. `w1/great-wayh16.6-48A*`. ground.
10. **Drop of 1.04 m and a blocked corner at the end of the Emporion portico**, (-7292,3087), at the start of the Piraeus walk; bales also touch the start point, (-7290,3037). `w4.log`. piraeus.
11. The same notice board at every gate; a tree trunk at the road edge inside Diochares (469,-372). walls, verdure.

## For each agent
- **sanctuaries**: 1, 3. The Mint has a large stair front too.
- **ground**: 2, 4, 8, 9.
- **verdure**: 6, the trunk in 11, and bright round scrub balls (`w2/agora-morningh8.4-10A*`, `g1/itonianh13-03*`).
- **skylight**: 5. The city light field is baked again, see Fixed. Any later move of wall or houses needs `node pipeline/bake-irradiance.mjs --region=city` (41 s of tracing on a quiet machine, 275 s on a busy one).
- **piraeus**: 10. `test/lost-sites` fails since the merge: the register still has the old position of `lost-hippodamian-agora`. The test says to run `node tools/build-lost-places.mjs`. I left it, as it writes a record. Several shop openings are flat dark brown (`w3/piraeush17.2-26S*`, `53S*`).
- **experience**: Mounichia's viewpoint and text changed, see hooks.

## Review of the wall, gates and roads (D34, D35)
**Verdict: substantially true.** 37 of 37 tests passed in the eight files I ran (kept-lanes, fortification-survey, wall-margin, wall-courses, southern-roads, west-gates-walk, survey-fortifications, city-gate).

Confirmed by my own measurement: ring of 78 points, 6,126 m, 231.9 ha, 13 gates. All 60 survey controls lie on it except three (Dipylon 7.2 m, th03 13.0 m, Sacred Gate 10.5 m), each inside its stated error. No planned road crosses the wall away from a gate. Every gate has a road through it, and I walked in through each. The Way no longer has the old 0.41 slope.

Overclaimed, stale or missing:
- "About 1 in 5 at the top" is an average. It is 1 in 4 or a little steeper in places (0.26 at about (-209,-129)).
- "Three roads were added at gates that had none": the South Gate road is new too.
- D34.6 says the kerbs and gutters follow the whole curve. The gutter surfaces as a spike at (-228,-52). The code's own note dates the Way's open stone gutters in the square to Hellenistic and Roman times. I suggest dropping them on the climb as well; `southern-roads` has a test that requires them, so I left the decision to you.
- The D34 heading says five gates; there are thirteen.
- `FORTIFICATION_SURVEY.md` still says lower down that the walking city keeps its nine openings, and gives an older length (5,149.8 m).
- **The light had not followed the wall.** The baked light field was still from 19 December, with the old wall and houses. It left near-black and crimson ground at the South Gate. Now fixed.
- `kept-lanes` walks only the trails left after `stillWalked` has removed the closed ones. It cannot show that a trail was dropped wrongly. Seven older walk checks are skipped.
- D35: every wave 5 entry has a status in the register, and the model names I searched for exist in the code. I did not check the sources, plans or positions of those sites.

## Hooks in others' files
- `src/core/gl-engine.js`: 5 lines, soil of the port plain.
- `src/ui/experience.js`: 1 condition, routes avoid the sea.
- `src/data/places.js`: Mounichia's viewpoint and one sentence of the walk.
- `src/geo/port-town.js`: `circuitSolids()` and one line in `townObstacles`.
- `pipeline/bake-irradiance.mjs`, `pipeline/probe-gaps.mjs`, `src/data/irradiance/city.*`.

## Not checked
Motion, pop-in, flicker, frame rate, rain, interiors, phones, most hours of each place, places off the walks, historical sources.
The other four walks and the remaining gates were not walked again after the merge and the new light. No walk was judged with people in it, apart from the four legs of `w4`. The frame cost of the extra shader lines was not measured.


# playtest: second report, the first playthrough

Played 23 December on `base` b8b9be9 with `tools/play.mjs` (real keys and mouse, 1280x720). Pictures: `athens-work/playtest/shots/RUN/`; the logs are `RUN/log.txt`. Runs a1 to a9 are the story, f1 to f3 free roam. No game file was changed.

**Result: Acts 1, 2 and 3 can be finished, from the title to "The end of Act Three".** No page error, no fall through the ground. One dead end needed a reload (people 1). The tool stands in for a player: it reads the marker and falls back to the game's own route when stuck, so a person may get lost more often than it did.

## The five things that would raise the experience most
1. **Mikon must stay with you after every jump** (people 1). It blocks Act 2 and empties two scenes.
2. **People step aside, and routes go round those who stand** (people 2).
3. **The camera**: not inside Lykos when he sleeps, not in plants, not against his neck in corners (experience 1, hero 3 and 4).
4. **The horse errand really ridden, with one Korax** (experience 2, hero 1).
5. **A marker that never points through a wall, and prompts that show when you stand beside the thing** (experience 3 and 8).

## people
1. **Mikon is lost for good after a jump of more than 150 m.** In `cast.js update()`, `else if(d>FAR&&!s.path){this._drop(s);continue}` drops the follower while `s.x/z` stay at the old place, so the re-placing in `_follow` (d > 26) never runs. The game's own map travel uses the same path (from the code; I triggered it with the page's travel function). Seen: "Talk to Mikon" impossible at (-8,-57), he stood at (44.9,421.3); only a reload freed it. The "sherds" and "sherds-after" scenes showed trees and no people (a9 `h3.jpg`, `j0.jpg`). Suggested: when `s.follow` and far away, set him beside the player before the drop.
2. **Standing, leaning and seated people never yield.** Boxed in for over 90 s at (-893.5,-503.7), between a leaning old man, a wall and the led horse; about 70 s at (-270.3,-335.4) between two talkers (a8 `m1.jpg`, a4 `m2.jpg`). A and D did not free him, S did. Suggested: step aside after about 0.6 s of pressing; give the route finder these people as obstacles.
3. Passers-by cross the frame during talks: a man in the foreground of "in-black" (a8 `s8.jpg`).

## hero
1. **Two Koraxes, one inside the other**, after taking the halter at (-767,-529) (a4 `h7.jpg`, `h8.jpg`). The story's horse stays when yours appears; `korax()` in story-props could use `hero.horse.expect`.
2. "Let Korax stand" beside a wall closes Lykos in on all sides. Only E again frees him.
3. **Climbing plants fill the picture** in the potters' lane at (-615.5,-783) (a2 `s3.jpg`, `s4.jpg`). Fade leaves near the lens. Also verdure.
4. Lens 0.16 to 0.5 m behind his head: (-653,-811), (-655.6,-815.7), (-790,-502), (-898.7,-505.5), (-290,-363.5), (-117.7,-22.4), and in a yard at (-742,-530) and lane at (-743,-552).
5. People near the lens turn into a net of dots: a3 `n2.jpg`, a7 `x1.jpg`, and a woman by Athena Hygieia at (-120,-22), f1 `c1.jpg`.
6. Riding out by the Dipylon, Korax stopped at a grave plot's corner beside a standing man, (-776,-890) (f1 `stuck*.jpg`).

## experience
1. **The sleep and vigil camera sits inside Lykos.** His shoulder and bag fill the picture on both nights (a3 `n4.jpg`, a9 `j3.jpg`). `_sit` and `_vigil`: put the lens about 2.2 m aside, or hide him.
2. **The horse errand is never ridden.** The goal (-960,-476) with radius 16 was met on foot at (-947,-475), before he could mount; the clock went from 14.2 to 17.3. After a reload Korax was gone and "Bring him home" was completed without him (`lead:true` is not checked). Hero asked for (-1100,-462), radius 12.
3. **The marker points through walls**: the gate corner (-664.5,-779.7) (a2 `m3.jpg`), yard wall (-653,-811) twice, (-640,-820.5), Agora stalls and trees (-298,-373), (-325,-350). `_way()` lacks the `wayfinder.clear` check that `_stroll` has.
4. No woodpile where "Fetch wood" sends you, (-634.5,-831) (a3 `f1.jpg`). Jug and wood are not visibly carried.
5. "I couldn't tell you from here. Ask again further on." is said when you stand beside the goal: (-6646,3863), (-644,-820.7), (-10.7,-59.2).
6. Title with a save at 1280x720: "Guided walks" and "Photo" lie over "Sound on is best", and Settings is cut off (a2 `t.jpg`).
7. Doors 2 and 3 in the hinge search are 1.3 m apart with the same prompt, and a door already tried still offers itself.
8. Offers show only while you look at the thing (kiln, bed, Myrto at 1 m). Relax this within 1.5 m.
9. The kiln at full heat is a hard-edged pale disc without flames (a3 `g4.jpg`, `g5.jpg`); "E Wood" stays although it does nothing more.
10. Scenes whose text and picture disagree: Lykos stands in the ribbon table and "A man in a good cloak" is not in view (a5 `p1.jpg`, `p3.jpg`); in "hired" neither man is in frame while coins are counted (a9 `h1.jpg`); in "cloaks" Lykos is at the edge under a see-through Myrto (a7 `x1.jpg`).
11. The sherd puzzle is very good, but it is confirmed with Esc, which reads as cancel. Use Enter.
12. Following the man: you can overtake him and nothing happens. No risk, no feedback.
13. Simias's scene, set for 16.4, stays at dusk when reached at 19.2; "The porch is in shade by now" is said at night. The map label "Find the ribbon-seller" starts on your own arrow (a5 `b6.jpg`).

Good as it is: Act 1, the cart ride, the flute in the dark, the night in the water, the end cards, saving and Continue.

## sanctuaries
- The pictures in the Painted Stoa are nearly black at midday (a7 `y1.jpg`). The friend "looking at the battle on the wall" stands about 12 m outside.

## No active owner
- **Bent crank handle on the public well at (-747,-513)** (f3 `b4.jpg`). To my knowledge that form is attested only much later; turning bars through the axle would be safer. **Not changed:** the part is in `athens_neighborhoods.js` ("court:windlass"), shared by every house of that type, and `tools/crank-station.mjs`, its test and two reviewed records measure its exact tip. I made the change, found this, and took it back. The lead should decide. I checked no source on this.
- `test/crank-station.test.mjs` cannot run in my copy: `docs/coordination/evidence/crank-station.json` is missing. It failed the same way with my edit in place, before the test reached the model.
- Route from the theatre runs into a vine arbour with bench, jar and post at (46,116); three tries to get out (f2 `stuck*.jpg`).

## Halts
Page halts of 250 to 560 ms at arrivals and cuts in the story; in free roam 627 and 722 ms by the theatre and **1.7 s at (-167,56)**. The machine load was 60 to 200, so these are hints, not measurements.

## Free roam
Dipylon, mounting Korax, ramp to Propylaia, Acropolis, into the Parthenon, theatre, then on foot from the theatre to the Agora; court of the house in the lee of the wall, a well, the vineyard. The Parthenon hall, the vineyard and its label, and the house court look good.

## Jumps
- Story: Agora ribbon-seller to (70,500), then on foot to the herm; herm to the Acropolis (-2,-20); (-400,-508) to (-660,-800) near Myrto's yard.
- Free roam: road by the Dipylon to the ramp (-230,-12); Acropolis to (60,150); Agora to (-690,-712); house to well (-742,-530); well to the vineyard (-1170,-335).

## Not checked
- A longer ride: about 10 m were ridden cleanly, about 30 m in all. When stuck, the tool pressed Space, which dismounts. The rest was on foot.
- The rooms of the house (I stopped at a doorway), drawing water, the walk from the Dipylon to the Agora, free roam at other hours than 17:36.
- Act 1 on foot instead of the cart, other choices, and the side meetings with the baker, the bencher and Philinna.
- Sound, touch, gamepad, other window sizes. No test set was run.
