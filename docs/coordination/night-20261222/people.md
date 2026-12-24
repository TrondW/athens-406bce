# People: the film figures live in the default city

Branch `people`, base merged at 71b02ce. Picture paths are under `athens-work/people/shots/`.

## What changed
- New: `src/living/folk.js` (figures, shaders, five detail levels), `folk-clips.js` (hands on tools, work movements), `folk-props.js` (tools, jars, hats, armour), `folk-wardrobe.js` (looks), `folk-life.js` (walking, steering, conversation, hours), `folk-city.js` (who stands where), `test/townsfolk.test.mjs`.
- `src/living/crowds.js`: option `folk` hands places and seats to the new system. `?crowd=old` keeps the old crowd, `?crowd=film` the film path.
- `src/preload.js`: rerun after the merge.
- Hooks in `src/athens_main.js`: one dynamic import and load start, one option to the crowd, one call to `peopleTheCity` (`window.__FOLK`).
- `docs/PEOPLE.md`, `docs/DAILY_LIFE.md`: how it works, what is conjectural.
- `src/living/cart-motion.js` is untouched.

What you see: walkers steer around walls, one another and you. Talkers turn to the speaker. Potters, masons, spinners, sweepers, kneaders, pounders, squatting children, old men with sticks, women with hydriai at the planned wells, hoplites on guard, some worshippers with raised hands. About 940 spectators sit in the theatre by day. Streets fill and empty by the hour.

## Before and after (same camera)
| View | Before | After | Camera |
| --- | --- | --- | --- |
| Theatre, front rows | `thold/front.jpg` | `th2/front.jpg` | `--abs front:92,100.7,99;86,99.8,95.5;50;10;60` |
| Theatre, wide | `thold/wide.jpg` | `th2/wide.jpg` | `--abs wide:88,101.5,114;92,106,80;60;10;60` |
| Agora | `base/agora1.jpg` | `final/agora1.jpg` | `agora1:-355,1.65,-470;-366,1.4,-440;50;10` |
| Dipylon | `base/dipylon.jpg` | `final/dipylon.jpg` | `dipylon:-690,1.65,-790;-660,1.3,-770;50;17.5` |

Sheets: `final/sheet.jpg` (also dawn, night, well), `th2/sheet.jpg`, `trades/sheet.jpg` (work close up). Four frames of one walk: `life2/m1.jpg` to `m4.jpg`.

## Cost
Median frame at 1920×1080 in one `--bench` run, people shown and hidden in turn. The machine was still loaded, so trust the difference more than the totals.

| View | With | Without | Draw calls | Triangles | Shadow triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Agora, 104 people in view | 57.2 ms | 50.4 ms | 62 | 549k | 407k |
| Lane, 42 | 57.7 ms | 54.6 ms | 32 | 193k | 87k |
| Theatre, 852 | 54.0 ms | 39.1 ms | 28 | 1.46M | 165k |

Steering and drawing setup take about 0.6 ms a frame on the processor (one 10.5 ms peak when the theatre filled).

**The 30 fps and 50 ms targets were not met in these runs, with or without people.** In a 420-frame walk through the Agora, 414 frames passed 50 ms with people and 289 without; the slowest were 106 and 109 ms. This needs a rerun on a quiet machine at 1440×810. No comparison with the old crowd's cost is given: those runs varied by a factor of two.

## Tests
- `townsfolk film-detail gait gl-actor-ranges gl-citizen-finish gl-citizen-motion people-lod greek-dress routed-walk street-casters tripods-actors workshop-people city-walk`: 64 pass, 0 fail, 1 skipped. Run before the last commit's shader, detail and wardrobe edits.
- After those edits: `townsfolk people-lod gl-citizen-finish`: 8 pass, 0 fail.
- The full suite was not run.

## Sources
Young, *Hesperia* 20 (1951), for potters and marble workers near the Agora. Street positions, trades per street, hours and densities are conjectural and marked so. The theatre seats only men and boys, since women's attendance is disputed.

## Still weak
- Animals were not touched. Horses, dogs, goats and birds look as before.
- No Scythian archers.
- Seated people share one hand position.
- Dress colours run strong, and the same few repeat in small groups.
- Himation wearers are bare-chested on one side with no tunic beneath, which suits some men and not all.
- Checked in stills and four-frame sequences only, never as continuous video. Changes of detail level were not watched for pops.
- The walker seen clipping the Dipylon wall early on did not reappear in three later views. The cause was not found.

# Round two: motion, variety, animals, new stages
Branch `people`, on top of base 3bb9a3b. Pictures: `athens-work/reports/people-r2/`.

## Motion
A planted sole now keeps its place in the world and the shader bends the leg to meet it (`src/living/folk-feet.js`). The drift is therefore 0 by construction. The figure to watch is how far the leg is pulled from its recorded pose:

| Strip | Largest correction |
| --- | ---: |
| Straight walk, head load, shoulder load | 3 to 6 cm |
| Propylaia ramp | 2 cm |
| Stop, start | 13 cm, 15 cm |
| Half turn on the spot, man | 19 and 25 cm (two runs) |
| Half turn, woman in a peplos | 44 cm before the fix (leg came through the cloth), 17 cm after |

Turning is limited and eased. The two walkers closest to each other in 20 s on the Panathenaic Way were 0.61 m apart, centre to centre.
Full-cycle strips were viewed for wheel, chisel, spindle, broom, pestle, dough, libation, mourning, and four of the new seated poses. Fixed from them: the distaff hid the spinner's face.

## Variety
Six new seated poses plus cheering, more undyed wool, veiled women, porters with sacks and amphoras, darker-skinned slaves and foreigners, riders, Scythian archers at the Pnyx and Agora.

## Animals (`src/living/beasts.js`, new)
Horse, donkey, laden donkey, mule, ox, goat, sheep, dog, hen, pigeon. Stepping legs, grazing neck, tail. Drovers lead donkeys and small flocks; a few men ride. Hooves keep exact pace with the ground (tested).

## Stages
Altars, tombs, gates, wharves, household courts, plus `kerameikosPosts` and `campPosts`, all seen in pictures. Every court person was at first refused, because the collision world has each house as one block; they now stand on the plan's clear squares. In `kerameikosPosts` I changed the bier group so that it mourns, and enlarged it.

## Hooks in others' files
- `src/athens_main.js`: people start after the outworks; `beasts` and `herds` passed on.
- `src/city/athens_living_props.js`: `herds` parameter; street animals go to `beasts.js` when it is loaded.
- `src/city/kerameikos-life.js`: one line, the bier group.

## Cost
One shared-slot run at 1440x810. **Frame times are not usable**: other agents' pages were running, and the empty city itself took 25 to 140 ms. The quiet `--bench` waited over 40 minutes for all slots and I cancelled it.

| View | Draw calls (round one) | Triangles | Shadow triangles |
| --- | ---: | ---: | ---: |
| Agora | 65 (62) | 535k (549k) | 451k (407k) |
| Lane | 22 (32) | 61k (193k) | 82k (87k) |
| Theatre | 16 (28) | 567k (1.46M) | 153k (165k) |
| Emporion quay | 39 | 290k | 212k |

Animals come on top. Their counter read 9 draws and 23k triangles in all four views, so it was probably stale; treat it as an example. With them the Agora is above round one. Crowd steering during a 500-frame walk: median 0.9 ms, worst 27 ms. The target of no 50 ms frames is **not shown**.

## Tests
14 suites: 66 pass, 0 fail, 1 skipped, before the last edits to courts, archers, veils and robes. After them `planted-feet townsfolk people-lod greek-dress gl-citizen-finish`: 32 pass, 0 fail. The archers were then cut to four places; not rerun. The full suite was not run.

## Still weak
- The new veil dyes were not seen close. One blue veil at the quay still reads as hair. The mantle needs a looser shape.
- Two courts in the pictures have a bare brown floor. That is the house, not the people; cause not looked for.
- Not photographed: Mounichia, stairs proper (only the ramp), a dense crowd passing (the strip caught four people), the dog and ox walking, cats (none made).
- The altar group at -260,-138 stands close together.
- Archers wear painted-on sleeves and trousers.
- Animals are still scans with a painted coat: fine at 5 m, not yet at 1 m.
- The early Dipylon wall clip was never explained.

# Round three, slice A: the named people

Mikon, the woman of Zea, Myrto, Philinna, the clerk, Pamphilos, Simias and Kerdon, in `src/living/cast.js` (API as in GAME.md) and `cast-faces.js`. Pictures in `people-r3/`: `city-sun-shade`, `city-line` (10 m), `lamp`, `detail`, `exposure`, `studio-sun-shade`.

## The four corrections
1. **Frowns.** Resting brows and mouths relaxed; four heads rebuilt with a flatter brow. Mikon and Philinna look friendly. The woman of Zea keeps a sad mouth. Simias and the clerk still look stern in shade.
2. **Burnt-out skin and wool: mostly exposure.** Same people, same sun, before I changed any colour:

| Place | Meter (ev) | Figure, median | 90th percentile |
| --- | ---: | ---: | ---: |
| Awning behind, -300,-336 | +0.79 / +0.88 | 0.92 / 0.92 | 0.97 / 0.97 |
| Open ground behind, -330,-360 | +0.17 / +0.25 | 0.85 / 0.83 | 0.94 / 0.94 |

   (clerk / Kerdon; brightest channel on screen, 0 to 1, over a crop with the figure.) The dark awning lifts the picture by about 0.6 stops. The materials were also too light: skin is now about 17% darker and undyed wool up to 34%, for the whole crowd. **The 0.8 goal is not met under the awning**: the medians there are still 0.77 to 0.90 for seven of the eight. The rest is for the light owner: `adapt` in `gl-optics-shaders.js`, for example a lower upper limit in daylight or less weight for dark areas above the head. Not tried.
3. **Cloth.** The dark ticks were small triangles turned inside out by the cloth simulation, not holes. `tidy()` in `folk.js` smooths them once at load, for the whole crowd. The armhole lies closer to the ribs. Left over: a small flat ledge under the left arm on tunic and exomis, and a faint mark on Mikon's and Kerdon's chest in the city.
4. **White specks at the lips.** Bare skin showed between the moustache strands. Short hair is now painted under it.

## Hooks in others' files
- `src/core/gl-engine.js`: new `linkMeshes(meshes)`, which links programs and uploads maps before a mesh is shown.
- `src/athens_main.js`: creates the cast with `warm: engine.linkMeshes`, and sets `window.__CAST`.

## Cost
First sight of a named person: 41 ms in that frame against 36 ms before; it was 3,488 ms without `linkMeshes`. Loading runs in the background: 0.7 s for one face, 2.5 s for eight. Frame time was 31 ms with eight people and 29 ms without, on a shared machine, so only a hint. **Draw calls and triangles are not measured**: my counter failed. Estimate from the meshes: about 36k triangles a head when near, 6 to 7 draws a person.

## Tests
`cast planted-feet townsfolk film-detail gait gl-actor-ranges gl-citizen-finish gl-citizen-motion people-lod greek-dress routed-walk street-casters workshop-people`: 64 pass, 0 fail, 1 skipped, on the committed code. Left out of that run: `tripods-actors`. Its bench test (`citizens:seated_man:port-emporion`) failed here after the merge and fails in `next` too; it is not in the baseline list. `city-walk` not run.

## For everybody
Python 3.14 with numpy 2.2.6 gave wrong sums on large arrays here: all my hair corrections came out as zero, without an error. `build_cast.py` now refuses that pair; use `python3.11`. Other pipeline scripts run with that pair may be wrong too.

## Not made
Counting on fingers, stoking, measuring and tying ribbon, carrying a pot, shrug, hand on the horse, aprons. An unknown clip falls back to idle. "experience" has the list and the calls `prepare`, `say`, `hush`, `feel`.

`tools/page-slots.mjs`, `tour.mjs` and `ui-shots.mjs` are changed but not committed: that is your two-page rule, not mine.

# Round four: vintage, orchard, stances, folds

Pictures: `reports/people-r4/`. New module `src/living/field-work.js`; all places come from `vintage-plan.js` and `great-grove-plan.js`.

## 1. Workers
- **Vineyard:** pickers who cut, fill a basket and go on to the next vine; two carriers with full baskets on the shoulder; two treaders holding the ropes, one in the basket on the tray; must carried to the jars; grapes turned on the mats; an old owner with staff; a boy with a lyre; a watcher on the platform; a boy leading a laden donkey. At noon water goes round and a man sleeps with his hat on his face.
- **Orchard:** hoeing round trees, mending the wall, drawing water, owner and tenant at the press. No harvest.
- Everybody is clothed. Who they are and how many is conjectural; the ancient passages are cited from memory in the module and were not looked up.
- **Motion check:** 14 people with a round, 110 simulated seconds: all kept moving, none was stopped on the way for more than 1.1 s, no jumps. The treaders, orchard people and mule train were seen in still pictures only.

## 2. Stances
Eight ways to stand (weight on one leg, hand on hip, clasped, behind the back, folded, chin on hand, hand in the mantle), changed every 9 to 26 s. People also follow passers-by with their eyes. The cast has a stance each for `idle`. Not done: companions for people who stand alone.

## 3. Folds in shade
Each point of the cloth knows how deep it lies in a fold; the sky light is dimmed there. `folds-studio.jpg` shows a stronger setting than the final one: that was too striped in the city, so I turned it down. Only near figures have it; far merged figures do not.

## 4. Animals
Eleven goat places on the open slope below the Pnyx (a place that is not free is left out), a train of three at the Dipylon, tied one to the other, dogs lying at the jar roof and the press, a goat outside the vineyard wall.

## Cast colours
Mikon faded grey-blue with a patch, Kerdon off-white with dark red border bands and stone dust, Simias dark madder. **No name in cast.js changed** (`prepare`, `say`, `hush`, `feel`, `place`, `clip`, `look`). `idle` now gives each person their own stance.

## Cost
At the press yard all people together: 30 people, 10 drawn, 21 draw calls, 126,000 triangles, 58,000 in shadow. I have no before/after for the whole picture and no frame time.

## Python and numpy
- **Wrong: `/opt/homebrew/bin/python3`, Python 3.14.7 with numpy 2.2.6.** Right: python3.11 (3.11.14, same numpy 2.2.6) and `/usr/bin/python3` (3.9.6, numpy 2.0.2).
- Inside a function, sums such as `b*3+b*4`, `(b+1)*(b-1)`, `b*b+b` overwrite the local array `b`, without an error. From exactly 262,144 bytes (32,768 doubles) up; below that, and at module level, results were right.
- Scripts run with that pair, from the agents' logs: `build_cast.py`, `ground_layers.py`, `museum_vases.py`, `ornament_bands.py`, `pack_dress.py`, `pipeline/statues/paint.py`, `tools/film-score.py`.
- I ran ground, vases, ornament and dress again under both versions and compared the files:

| File | Result |
| --- | --- |
| `src/data/finishes/ground-relief.webp` | **Wrong in the repo**: it equals the 3.14 output. The right one is 1,687,218 bytes, not 1,928,520 |
| `ground-colour.webp`, `museum-vases-data.js`, `vases.jpg`, the three `.dress` files | Same in both |
| `ornament-{colour,normal,arm}.webp` | Differ, but the repo has the right ones |
| cast data | Was wrong; rebuilt with 3.11 last round |
| `film-score.py`, `paint.py` | **Not compared** |

- The right relief is saved as `reports/people-r4/ground-relief-correct.webp`. I did not put it in: it changes the look of all ground and belongs to its owner. `ground_layers.py` also needs a guard against this pair.

## Seen, not mine
The road below the Pnyx near (-519,-44) has wedges of ground sticking through its steps: `goats.jpg`.

## Tests
`cast planted-feet townsfolk film-detail gait gl-actor-ranges gl-citizen-finish gl-citizen-motion people-lod greek-dress routed-walk street-casters workshop-people vintage`: 69 pass, 0 fail, 1 skipped, on the committed code.

# Round five: followers, room to pass, the people of the land

Branch `people`, last commit `0c1d6b6` (`next` as of 8611a6b is in it). Pictures: `reports/people-r5/`.

## 1. Followers after a jump
- Any follower more than 26 m away is set down beside Lykos before `cast.js` can drop him. After a sudden step of over 6 m, that happens from 4 m on. New shared helper: `src/game/beside.js`. It tries places at his sides on free ground at his height, with no wall between, away from the lens.
- The led horse comes along too, and keeps his halter. If there is no room for a horse, or the place is on the Acropolis, he stays where he was and a line says so.
- In the page: Mikon and Myrto at 57 places of the story, one after the other. Both were there every time, none in a wall. After steps of under 6 m they were 4.7 to 6 m away and came on foot. The horse: 3 jumps, 1.9 m away each time.
- Tests: every person in the cast, six distances, loaded and unloaded; two followers together; the horse at three places.

## 2. Room to pass
- Whoever Lykos presses against looks up, then takes half a step (.32 to .46 m) aside if the ground there is free. After about a second he can be slipped past. That holds for people who sit, lean or work, and for animals. Workers and seated people do not step aside, they only give way.
- Nobody is set down where a lane under about 1.2 m or a doorway would be shut. Exceptions: posts marked `trusted`, `work` and `watch`. They can still stand narrow, but can be slipped past.
- In the page: 9 places, 4 directions, 2.5 s of walking each. 35 of 36 got away by 2 m or more, including both places of the playtest. The other one, at (-893,-503) facing +x, moved .1 m; I took that for the wall there and did not check it.
- Test: a closed ring of eight people at every stop of the story; Lykos is out in under 4 s.

## 3. The land
- New `src/living/land-folk.js`, places from `pasture-plan.js` and `garden-plan.js`: shepherd with dog, a boy who watches the goats, a man at the well, winnower, sweeper, straw loader, six gardeners, and all 52 animals. Three sheep drink at the trough, seven animals lie in the fold.
- Changed against the plans: gardeners stand on the nearest firm path, not on the crop; the sweeper stood on the grain heap and was moved; the winnower uses a basket, because there is no shovel movement. The boy has no sling and the straw has no net.
- Test: free ground, off crops and water, every way between two tasks free.

## 4. Company
Beside 211 of the lone people a friend may stand, beside 84 a child, beside 55 a dog. The friend and the child stay away where there is no room. The dogs are always there, also when their person is not.

## Hooks in others' files
- `walker_controller.js`: `this.wish`, the direction he wants to go (one line).
- `athens_main.js`: `wish` for the crowd, `free` for the cast.
- `horse.js`: `_brought` and its call in the tick.
- No name in `cast.js` changed.

## Not done, not checked
- **No frame time and no draw-call count** for the new people and animals: for `speed`.
- The animals lying in the fold were seen from afar only. They are standing animals sunk so far that the legs are in the ground.
- The straw loader and the leek carrier were not looked at closely, and the rounds not watched in motion.
- No full play-through of Act 2. The jumps were made in the page with the cast alone, without the story running.
- Passers-by who cross the picture during talks (playtest, people 3) are still open.

## Tests
`cast quests townsfolk horse land-folk farm-land vintage workshop-people planted-feet people-lod street-casters routed-walk graves-and-crowd`: 60 pass, 0 fail, 1 skipped, on the committed code.
