# Experience: report

Branch `experience`, copy `athens-work/experience`. Base merged twice, the second time with the new city walls. One conflict, in `src/athens_main.js` (the end of loading), resolved to keep both.

## What changed

A plain visit now opens on a title over a live view of the Dipylon, then a short camera move sets the visitor down before the gate in late afternoon light.

- **Loading and title.** The loading picture is the live title view, so one fades into the other. Six short notes on the year. Returning visitors get "Continue".
- **Places.** 37 places name themselves on arrival. Each has a label with what is known, inferred and invented, and links to its sources in our registers. `src/data/places.js`.
- **Five guided walks.** Panathenaic Way, Morning in the Agora, The living and the dead, Gods and playwrights, Down to the sea. The way is marked, and "Walk for me" walks it while the visitor looks round. `src/ui/wayfinder.js`.
- **Map.** Relief, streets, houses, wall, a list of places, "Go there" and "Show me the way", wheel and pinch. The old research atlas is one click away. `src/ui/atlas.js`.
- **Menu.** Light and weather, settings (sharpness, field of view, people, head movement, look speed, text size, contrast, sounds in words, four volumes), controls, about.
- **Photo mode** (K), **touch** (left thumb walks, right looks), **gamepad** map and menu buttons, saved place and progress.
- **Sound.** Fifteen placed sources plus sea and crickets, all generated in the browser: bronze and marble work, shipwrights, sellers, talk, aulos, lyre, goat bells, birds, frogs, sea, crickets. No recordings, no known melody. `src/core/soundscape.js`.
- **Review tool.** `tools/ui-shots.mjs` drives the whole page and photographs it. `tools/title-picture.sh` retakes the loading picture.

Files: `index.html`, `src/ui/{experience.js,experience.css,atlas.js,photo.js,touch.js,settings.js,wayfinder.js}`, `src/data/places.js`, `src/core/{soundscape,athens_audio,walker_controller,walking-camera}.js`, `src/athens_main.js`, `src/preload.js`, `media/title.jpg`, `test/visit.test.mjs`, `docs/LOOKDEV_BIBLE.md` (section "Interface").

## Two choices for the lead to check

1. **People are on by default for a plain visit.** `docs/CITY_PLAN.md` says off. The setting is under Settings; links with `view`, `walk`, `spot` and so on behave as before.
2. **"A Song for Two" no longer starts itself.** It is in the menu under Journal.

## Pictures

Paths under `athens-work/experience/shots/`.

| | Before | After |
| --- | --- | --- |
| Loading, title | `before/loading.jpg` | `m/title.jpg` |
| First control | `before/start.jpg` | `m/start.jpg` |
| Map | `before/map.jpg` | `k/map.jpg` |
| Phone | `before/phone.jpg` | `d/phone.jpg`, `k/p-map.jpg` |

Also `c/small.jpg` (walk cards, menu pages, photo mode, label with sources, sounds in words) `j/all.jpg` (twelve arrivals, before the walls merge) and `m/all.jpg` (title, opening, first control, two arrivals, with the new walls).

To repeat: `bin/fast node tools/ui-shots.mjs . shots/NAME ready shot:title 'click:.title-actions .primary' wait:2 key:Enter wait:4 shot:start key:KeyN wait:2 shot:map`.

## Cost

- The interface adds no draw calls or triangles to the scene. Its script takes 0.0 to 0.1 ms a frame (median), 0.2 ms at most in two measured spots.
- A route is searched in slices; the longest slice measured with the final settings was 10 ms.
- Opening took 20 to 44 s in the runs after merging base (44 s before I began, on a quieter machine).
- `media/title.jpg` is 309 KB.
- Frame times are **not** a fair measurement: ten agents shared the machine. At 1440x900 with people on, the median was 33 ms, 95% under 67 ms, worst 167 ms at the gate. With people off, 17 ms at the gate but 50 ms in the Agora, so the noise is larger than the difference.

## Tests

`visit` (new, 6 tests), `song`, `inhabited-save-restore`, `inhabited-jar-motion`, `camera-motion`, `travel-map`, `atlas-records`, `architecture-mode`, `street-grid`, `routed-walk`: pass. `guide-target`: one failure, already in the baseline list. `bridge-display`: still fails; before the merge the cause was that `docs/coordination/evidence/service-atlas-binding.mjs` is not in this copy.

After the second merge I reran `visit`, `camera-motion`, `travel-map`, `atlas-records`, `architecture-mode`, `street-grid`, `routed-walk` and `outworks`: pass.

"Walk for me" walked every leg of all five walks to its end in the live city. The Agora walk and the upper Panathenaic Way were walked before the walls were merged, the rest after. The harbour stops and routes were also checked against the new town on branch `piraeus`: open ground at every stop and a route for every leg.

## Sources

Labels cite `data/history/athens.json` and `data/manifests/lost_places_406bce.json`; the test fails if a label loses its source. The loading notes carry their sources in a comment in `index.html`. All sounds are conjectural.

## Still weak

- Nobody has listened to the sound. I checked that it runs, is placed and is described; the mix needs an ear.
- The Mounichia arrival looks over bare hillside in this copy. Look again after `piraeus` is merged, and retake `media/title.jpg` if the Dipylon changes again.
- The map does not draw the new Piraeus town.
- Not tried on a real phone, a real gamepad, Safari or Firefox, or with a screen reader.
- `tools/verify-controls.mjs` was not run, because it opens its own browser outside the shared slots. I repeated its map keys and a virtual gamepad with `ui-shots`.

# Round two

Pictures are under `athens-work/experience/shots/r2/`.

1. **Phone.** The name and the walk card no longer meet the hint, "Tap to go on" appears on touch screens, the menu tabs wrap, and a dark gradient sits behind the compass and links. `f2/`, `early3/`.
2. **Map.** Piraeus with its circuit, harbours, moles, ship sheds, streets and houses; the Long Walls and the Phaleric Wall; names on water and walls. Views: City, Piraeus, City and sea, Where I am. 28 new places with evidence labels (66 in all), in `src/data/shrines.js`. `map/`, `f1/both.jpg`.
3. **Moments.** Each walk ends at a view with moving light, two short lines, and any key to go on: sunset over Salamis, the square from the temple hill, dusk at the Dipylon, the theatre, dawn over the Mounichia harbour. The same views offer "Look" to anyone who walks there. "Sit down" works on every bench and on the stone rows below the Hephaisteion; an hour passes in about five seconds until the visitor takes a step. `v1s.jpg`, `v2s.jpg`. Code `src/ui/moments.js`, `src/data/outlooks.js`.
4. **Close looking.** 30 objects, each with what it is, what our model copies or invents, where the original is, and sources. Key X, gamepad Y, or a touch button. `o1/`, `o2/`, `o3/`, text in `src/data/objects.js`.
5. **Entry.** The title and its buttons show about 0.5 s after opening. A choice made during loading is kept; the opening words are read over the still, then the camera moves off. Control still came at 39 to 43 s in these runs, with the machine very busy. That time belongs to building the city, not to this layer. `e2.jpg`, `e3.jpg`. Code `src/ui/threshold.js`.
6. **Sound.** `tools/sound-levels.js` renders 15 places and every single sound offline (BS.1770 loudness).

| | Before | Now |
| --- | --- | --- |
| Places, LUFS | -46 to -37 | -35 to -27 |
| Rain in the square | not measured | -24.9 |
| Talk from 3 m, loudest 0.4 s | -45.8 | -27.1 |
| Loudest thing that is not a voice, from 3 m | mallets, -30.4 | lyre, -28.6 |
| Highest peak | -12.7 dBFS | -10.9 dBFS |

Before, the mallets were 15 dB louder than speech. The stallholder's call (-25.3) is a voice and stays a little above talk. A limiter guards against pile-ups. Sounds that go out of reach, or stop for the hour or rain, now fade instead of hanging. The tool counts a few "cuts" for chisel taps and swallows; those are the short sounds themselves.

## For others

- **After merging `skylight`: run `tools/title-picture.sh`.** The loading picture must match the live sky. The dusk view at the Dipylon says lamps are being lit; on this base none can be seen, and it relies on `skylight`'s `night-lights.js`.
- **"ground":** the Chalkis decree at (-69, -12.6) on the Acropolis has its inscription towards a wall that seems to stand right in front of it. I left it out of the notes.
- **Lead:** two notes concern statues that are nude in the original, the bronze god from Artemision and the reclining Dionysos. Both statues already stood in the city. If the "nobody nude" rule covers statues, delete those entries (`zeus`, `dionysos`) and tell "ground".

Hooks in shared files: one script line in `index.html`; an `offline` switch, trims and limiter in `src/core/athens_audio.js`; gains and fades in `src/core/soundscape.js`. Nothing was added to the 3D scene, so draw calls and triangles do not change.

Links: the Attic Inscriptions, Agora, Cleveland, Acropolis frieze and two Chicago pages opened. The British Museum, SMK and Met refused an automated check, and one Chicago page redirected, so those need a click by hand.

# Round three, slice 1: the story, Acts 1 and 2

Branch `experience`. The words are in `src/game/story-text.js`, the quests, places and Journal evidence in `src/game/story-acts.js`. Both are plain data.

**What there is.** A title with Story, Free roam, Guided walks and Photo. Seven quest steps are possible: go, talk, find, carry, choose, wait, plus catch (Mikon runs) and stay (Philinna's queue). Act 1 runs from the oars counted in the dark to the city gate. Act 2 has the four errands in any order, three short meetings between them, and Mikon as guide. Every scene can be skipped and every act replayed. Saves are in `athens.game.1`.

**Hand work.** Listening to three hinges, stacking and firing the kiln (wood, vent, smoke, vent), finding the fourth flute with the eyes shut.

**Hooks in other people's files**

| File | Change |
| --- | --- |
| `src/athens_main.js` | one line: the interact key asks the story too |
| `src/living/folk.js` | `talkFill`, one uniform and one line in the shared material: the lamp beside the lens. Off (zero) outside talks |
| `src/ui/experience.js`, `moments.js`, `threshold.js` | modes, Journal link, hints wait for narration |

**What the story expects from others**

- `globalThis.game.hero` (hero): `lock`, `release`, `faceTo`, `play`, `hold`, `mount`. All are optional. Without `mount('korax')` the ride is told on two cards instead of played. When it returns true, the steps `ride` and `back` are played; that path is untested.
- `window.__CAST` (people): `place`, `remove`, `look`, `clip`. Not there yet, so `src/game/story-cast.js` borrows townspeople. There is no run clip, so Mikon walks fast.

**Choices about history**

- Sannion's flute is found by touch, not by raking light: the porch faces east and lies in shade in the evening.
- The first night is spent against the kiln wall, not on a roof. The potters' yard lies outside the Dipylon.
- Ours: the Halkyone and the Thetis, and everything about Sosias, Theodoros and Timon. The Journal says so.
- From memory, to be checked before the Journal is called finished: Thucydides 2.17, 2.48 and 2.52 (huts and plague), IG II² 1604–1632 (dockyard lists), Hellanikos F25.

**Checks run**

- `t.sh quests visit`: 13 of 13 pass. `song` and `travel-map` passed earlier and were not rerun after the last edits.
- Act 1 was played from the title into Act 2's first card with real key presses (`shots/play6`), before the last edits.
- Act 2 was played in parts, not in one run: page-generated key events, and jumps between places and quests. The hinge is in `play7`, the ribbons and flute in `play8` and `play9`, the horse in `play12`, the two chairs in `play13`. The end of the act is in `play9`; its test marked the hinge and horse quests as done by hand.
- The fire was retaken in `play11`. Upright phone talks are in `play12`, except a two-person talk, which was changed after `play10` and not pictured again.

**Not checked**: a real gamepad, sound by ear, frame rate and draw calls during talks, the played ride, a hand-played run of all of Act 2.

**Still to come**: Acts 3 to 5 and epilogue, map mode, challenge list, the 24 voices, the twelve side tasks.

**Seen, not mine**: a magenta climber on the Melite houses reads as bougainvillea (`play12/05chairs`, `07chairs`), which 406 BCE cannot have. `tools/page-slots.mjs`, `tour.mjs` and `ui-shots.mjs` were changed in this copy from three slots to two by someone else; I left that uncommitted.

## Round three, slice 2 (part one): corrections, Act 3, map mode

**Corrections from slice 1**
1. First sight of the rock: the scene moved to the south Kollytos street (-356, 260), looking north-east at 17.9 h. The whole Acropolis with the Parthenon is clear in the frame. The player reaches it by a cut with a card.
2. Head room: frames use the real eye position from the recorded pose, seated or standing.
3. The chase opens with a short low lens that runs ahead of the boy; the sack is on his back.
4. Lykos keeps the ochre tunic. Everybody he talks with has another cloth. If `cast.js` from "people" is used, its own colours win: mikon, kerdon and simias there are close to Lykos's ochre and should change.
5. Eyes: the recorded head turn is taken off, so that they meet.

**Act 3, What the sea said** (`src/game/story-acts.js`, `story-text.js`; new `story-trail.js`, `story-sherds.js`, `story-water.js`)
- Two men in good cloaks, a cousin of one of the generals, four witnesses in any order, the hired mourner (follow, then expose, ask or leave), two rows of sherds (Saw / Was told, two pieces lie wrong), and the night in the water.
- Xenophon and Diodorus differ on two points; both are in the Journal, with references.
- Invented: every witness, the mourner and his brother, and that Lykos shared a plank with the general who was saved. The Journal says so. Xenophon has a speaker mention such a general without a name (1.7.32).

**Map mode** (`src/ui/atlas.js`; new `map-memory.js`, `small-map.js`)
- Errands, own notes, city gates, hatching over ground not yet walked, and in the story a walk on foot to places he knows, with the time it takes. An optional small round map in the settings and on the map. Its sheet took 11 ms to draw, once every 180 m or so.
- Outside the story "Go there" works as before.

**Hooks in others' files:** none. `src/preload.js` was regenerated.

**Checks run**
- `quests`, `visit` and the new `map-memory` tests pass.
- Act 3 was played in parts with page-generated key events and jumps between quests, not in one run (`shots/play15` to `play18`). The sherds were moved by script, and the fragments of the night were called up one by one. The last stretch, from the sherds to the end card, ran in order in `play18`.
- Corrections: `shots/play19` (chase, rock) and `play20` (where the boy waits). Seated head room was last pictured in slice 1; the pose-based frame was not pictured with somebody seated.

**Not checked**: `cast.js` from "people" (not in base yet; `say` and `hush` are called when they exist, `prepare` and `feel` not yet), a real gamepad, the new screens on a phone, sound by ear, frame rate, the played ride.

**Still to come**: Acts 4 and 5, epilogue, challenge list, the 24 voices, side tasks. The oarsman and the sister are called Dromon and Aristylla, because VOICES.md already has a Manes and a Nikarete.

## Round three, slice 2 (part two): corrections, Acts 4 and 5, the epilogue

**Corrections**
1. Mikon carries the bag on his shoulder with his hand on its neck (new clips `runBag`, `standBag`).
2. The night in the water asks the sky for a few low, thin bands; the moon's path lies on the water, and the dark overlay is lighter.
3. `prepare` and `feel` are wired; a line in the story can name a mood.
4. Cloth: see "For people".
5. Korax is now the hero's own horse (`expect`, `mount`, `sendHome`), as hero.md asks. The ride ends at (-1100,-462). If a save is taken up again in the middle of the ride, he is fetched back.

**Act 4, The presidents**: singing behind the walls, Mikon's cousin, the Round House at night, and the old man on the bench. Sokrates says a few plain words. All of them are ours, and the Journal says so. Whether he chaired the meeting is disputed; that stands only in the Journal.

**Act 5, The hill**: the red rope, about 740 seated men, the speech, the vote, the six names, Diomedon, and one thing nobody asks for.
- The speech is made from what the player kept as Saw or Was told. Speaking of the storm, of the men, or not at all are all possible. The charge is then read whatever he said, and a test holds that.
- The jug at the altar of Zeus is not a task. It is offered only to somebody who walks up to it.
- Execution is not shown.

**Afterwards**: the empty bier, the stele, and Myrto's front door. Then the closing card.

**Sources**: Xenophon, Hellenica 1.7; Diodorus 13.101-103; Thucydides 2.34; Pausanias 1.29.7; Memorabilia 1.1.18; Demosthenes 57.30-35. The rest that is marked [M] in STORY.md is still from memory. That Zeus had an altar before his stoa is taken as certain in the code; its place and shape are ours.

**Hooks in others' files**
- `src/living/folk-props.js`: `bag`. `src/living/folk-clips.js`: `runBag`, `standBag`, `ground`, `groundHand`, `handUp`, `shout`. `src/living/folk.js`: one line. `src/living/cast.js`: carrying the bag, putting a follower back in place, a fourth argument for `clearView`.
- `src/core/gl-clouds.js`: `clouds.ask(...)`. `src/game/hero.js`: one word, `!this.away`.
- `src/preload.js` was regenerated.

**For people**, cloth colours: Mikon grey `0x7b766c`, Kerdon off-white `0xd3cfc4`, Simias dark brown `0x5d4632`. Lykos stays `0xb39a70`. The lead has since given them grey-blue, off-white with dark red bands and dark madder; that serves the same purpose.

### After the playtest's second report

- **The horse errand.** After a reload away from the stable Korax had neither a place nor a body, so he was never fetched and the errand let Lykos through on foot. He is now fetched, "Take Korax out" counts only once Lykos is mounted, and "Bring him home" only with the horse beside him. There is one Korax. Nobody begins an act on horseback.
- **The mark.** It points to the farthest point of the way that can be walked to in a straight line, never through a wall. Anyone who leaves the way is told it again from where he stands. Beside the goal the answer is "It's here. Look round."
- **Prompts** hold within 1.7 m whichever way one looks.
- **Night.** The lens stands 2 to 3 m to the side of Lykos, in tested free space, and he sits on the ground (`shots/spot`).
- Also: a woodpile where the wood is fetched, tried hinges are no longer offered, Enter leaves the two rows, asides no longer show behind the names, the title no longer shows behind the first card.
- **A block found while playing:** after the trial, the card "They went down as they had come up" came up again for ever, so the story could not be finished. Fixed (the leap happens once).

### The hand-played run

Real key presses only, sent by a script (`page.keyboard`), which reads the page to know what a player would see. Title to closing card in several sittings with save and Continue, and with fixes between the sittings: it is not one unbroken run of one version. Acts 4 and 5 were played from the start of Act 4, chosen in the Story menu; the run stopped at the block above and went on from its save to "The Meal Tub". Pictures in `shots/hand`.

Hesitations:
- People blocking the road: (-203,-246), (-256,-330), (-446,-554), (-616,-778), (-923,-1045). The last two cost seconds only.
- The jamb of the Piraeus Gate (-935,-471); plane leaves over the lens (-928,-468).
- The 1,040 m walk to the wrestling ground.
- Fixed on the way: hinge doors, Myrto offered at the door and not the kiln, an old way kept after a step, a way that ran out after 75 s, Act 3 beginning on the yard wall, the way out of the two rows, Simias by night, Korax lost on reload.

### Checks run
`quests visit horse hero`: 31 pass, 0 fail, on the final code. The horse and night fixes were checked by a second script that sets the scene directly (`shots/spot`), not by a played run. The changes after the closing card (horse, aside, title) were not played through again from Act 4.

### Not checked
Sound by ear; frame rate and draw calls with the full Pnyx; gamepad and phone on the new screens; the changed mark over all of Acts 1 to 3; the lamp at the round house after it was turned down; `render-roles` since the merge.

### Known, left
Mikon stands all night beside the sleeping Lykos. The jug and the wood are not seen in the hands. The kiln's full heat is still a hard-edged disc. One can overtake the man being followed without being told.

### Still to come
Challenges, the 24 voices, twelve side tasks.
