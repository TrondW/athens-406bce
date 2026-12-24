# speed: report, 22 December, 22:55

Branch `speed`, commit `e5409c6`. Merged with `base` at f993dcf; `base` has since moved on by some commits.

## Result against the goals
| Goal | State |
|---|---|
| First control under 15 s | **Not met.** 30.7 s in the last title start (boot-4, reserved slots, machine still busy). 21.3 s in the last quiet run, before today's changes. |
| No frame over 50 ms on walks or fast travel | **Not met.** 379 of 3,274 frames in the last walk. Over 100 ms after the first 2.5 s: 1 frame. |
| 30 fps at 1440x810 | Median reached at 6 of 10 places. Not at the Agora (38 ms), Hephaisteion (47), Pnyx (45); Propylaia is at the limit (32.8). |
| Under 12 M triangles at worst in the Agora | Reached in the far-form test (15.8 to 11.3 M, 14.9 to 10.2 M). Not measured again since. The 8 M goal is not reached. |
| Same or better pictures | Far forms: 0 to 0.94 % of pixels differ, noise 0 to 0.25 %; no difference seen by eye. |

## Ten-place walk, 1440x810, people on (median / p95 / worst frame, ms)
| Place | time-1, quiet, before today's cuts | time-5, e5409c6, load about 100 |
|---|---|---|
| tripods | 22.6 / 31.6 / 147 | 31.5 / 44.3 / 82 |
| parthenon | 17.1 / 35.7 / 58 | 21.9 / 36.7 / 145 |
| propylaea | 22.7 / 51 / 262 | 32.8 / 38.7 / 145 |
| agora | 28 / 42.5 / 71 | 38.2 / 51.2 / 307 |
| hephaisteion | 27.7 / 44 / 532 | 47.3 / 62.6 / 119 |
| theatre | 21.7 / 26.1 / 249 | 31.4 / 40.5 / 124 |
| pnyx | 27.2 / 35.2 / 74 | 44.8 / 64.3 / 130 |
| dipylon | 16.7 / 20.9 / 52 | 23.5 / 35.9 / 129 |
| melite | 20.3 / 28.5 / 147 | 26.7 / 38.7 / 133 |
| ilissos | 18.8 / 33.5 / 173 | 19 / 31.9 / 92 |
| frames over 50 ms | 100 of 4,660 | 379 of 3,274 |
| over 100 ms, after 2.5 s | 6 | 1 |

**The medians are worse, and I cannot say why.** Reserving the page slots does not stop tests, Blender and other work, the city has gained much content since time-1, and time-1 did not let its own GPU readings drain. A paired run on a quiet Mac must decide: `node tools/city-bench.mjs OUT --against COPY`.

## What changed since the last hand-over
- `src/core/late-shaders.js` (new), hook in `gl-engine.js`, option `look` in `gl-water.js`: a mesh whose material has no shader yet waits unseen until the driver has linked it. Nearing the House of Nikias stopped the page 480 to 815 ms on every walk; one draw took 589 ms. After: no Tripods frame over 120 ms, 17 meshes held, none left waiting. A room can therefore appear some frames late.
- `src/world/live-fronts.js`, `src/city/outworks.js`: after a jump, work is spread over short frames (it was up to 450 ms in one). In play a dark veil covers this moment. The first view is still filled at once.
- `src/core/gl-far-forms.js`, `far-forms-worker.js`: lighter forms for distant things (`farforms=0` switches off). Meshes are now copied for the worker in short steps, with identical output. Forms can take up to a minute to appear after arrival on a busy Mac.
- `src/core/sight.js`, `gl-horizon.js`, `gl-rooms.js`, `tree-batches.js`, `view-grid.js`: what a hill hides is tested again only after the eye has moved. Choosing is 2 to 6 ms shorter per frame, with no gain in Melite.
- `src/city/city-plan.js`, `src/world/city-grading.js`: same plan and heights (hashes equal), grading about twice as fast in Node.
- `src/athens_main.js`: staged title start; people and beasts load from the very beginning.
- `tools/speed-lab.mjs`: drains its readings between places; the profile's clock is tied to the page's.

## Files outside my area
`src/city/`: athens_neighborhoods, public-places, stone-streets, city-plan, outworks. `src/world/`: live-fronts, house-fronts, tree-batches, civic-plants, city-grading. `src/core/`: gl-water, gl-optics, gl-rooms, gl-horizon, view-grid. `src/living/crowds.js`, `src/plants/grass-field.js`, `src/plants/grass-ground.js`.

## Pictures (looked at)
- Far forms on/off, same build and moment: `speed/shots/far-1/sheet.jpg`, `speed/shots/far-1/crop.jpg`. This is the only strict before/after pair.
- e5409c6: `speed/shots/nikias/sheet.jpg`. Cameras `inside:230,1.6,43;236,1.3,41;70`, `door:222,1.65,44;232,1.6,42.5;60`, `tripods:218.5,1.65,62.5;208,1.9,44;60`, `agora:-330,1.7,-440;-430,5,-440;60`, all at hour 16.2.
- f993dcf, six places: `speed/shots/final/sheet.jpg`. Title at 3c35392: `speed/shots/boot-4/first.jpg`.

## Tests
- At f993dcf, 17 files: 72 pass, 2 fail. Both failures are in `city-visibility` and also occur in `base` since c811483 (shorter reach of detailed trees). Not changed by me.
- At e5409c6: 8 files (late-shaders, live-fronts, outworks, far-forms, gl-water, interior-streamer, street-start, frame-streams): 27 pass, 0 fail.
- The whole set was not run.

## Not verified
Quiet-machine timings of any commit since time-1; the title start after f993dcf; memory over a long visit; film links after the late-shader change; other Macs and browsers.

## Next
1. The paired quiet run.
2. Hephaisteion, Pnyx and Agora: uniform uploads per draw and choosing plants are the largest costs in the profile (`shots/slow-6.log`).
3. First control: neighbourhoods 4 to 5 s, monuments about 6 s, shaders 4 to 7 s. Baking plan, grading and plant scatter ahead is the largest step left.
4. Three Poikile paintings are uploaded in one frame (29 to 71 ms each) when a link starts without the title.

## Notes for the lead
- **Two corrections to my messages of this evening.** I first reported arrival spikes of 104 to 774 ms, then said an unknown part was my benchmark's own work. With the benchmark repaired they were still there (361 to 1,046 ms): they were the city's own, mostly house fronts. They are now 82 to 307 ms.
- `tools/page-slots.mjs`, `tour.mjs` and `ui-shots.mjs` hold an uncommitted change in my copy (two page slots, matching the 22:35 news). I did not make it and did not commit it.
- I read the 22:35 news only at the end. After it I still had a picture run and a timing run queued at the same time.
- `late-shaders` is switched on through `window.__PLAYABLE` in `gl-engine.js`. When `src/core/session.js` arrives, this should use it.
- The scratch folder is shared by all agents. Another agent and I both used the name `walkin.js`; theirs is intact, and their script ran in my picture page.
