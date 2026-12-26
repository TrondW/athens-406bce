# Reference experiences

Browser experiences the owner has named as the standard to reach, with what
each one teaches us. Techniques only: copy no code, models, images or text.

| Example | Named | What it shows |
| --- | --- | --- |
| [Ride a bike through New York](https://bikenyc.netlify.app/) | 2026-12-21 | A whole dense city, complete at eye level, from a small download |
| [MANIFEST](https://github.com/Kaivenofficial/manifest) | 2026-12-21 | One counted list drives picture, captions and checks, and the plan is graded before rendering |
| [Ruhrside](https://ruhrside.com/) | December 2026 | Not yet written up here |
| [Roma](https://roma.goskip.app/) | 2026-12-24 | A light trail to the goal, a companion who explains the keys in character, a short montage after the title. Offered to the owner, not built |
| [EpicVogel post](https://x.com/EpicVogel/status/2135074158677557334) | December 2026 | Not yet written up here |

## Ride a bike through New York

Looked at on 2026-12-21 in Chrome on the owner's Mac. "Measured" was read from
the running page. "Read" comes from its public, minified script and may miss
detail. "Seen" is from screenshots of two aerial views and one street.

### What it does

- **Measured:** Three.js r186 on WebGPU. A 3231 × 2338 canvas held 16.7 ms a
  frame (95th percentile 17.6, longest 17.7, over 150 frames, standing still).
- **Measured:** about 12 MB sent and 17 MB unpacked, 250 requests, when the
  first street appeared. The largest files are one aerial photograph for the
  far city (2.2 MB) and a table of landmarks (2.1 MB). There were no large
  model or texture files in the list.
- **Read:** buildings, roads and props arrive as compact tables (rings, edges,
  heights, wall type, colour). Workers turn them into shapes near the rider.
  The street data credits OpenStreetMap contributors.
- **Read:** draws are indirect, from storage buffers, so the graphics card can
  choose what to draw. There is a check for devices that lack enough buffers.
- **Read:** a worker computes ambient light for each patch from the building
  outlines, wall colours, ground types, tree crowns and lamps. The light
  follows the plan and needs no separate bake.
- **Read:** frames are combined over time with depth and motion data. Shadows
  use three cascades of 2048 to 200 m, and exposure adapts to the scene.
- **Read:** quality tiers (phone, low and up) set one table of distances:
  detail 120 m, middle 640 m, props 210 m, 500 people, 100 cars.
- **Seen:** streets are continuous walls of adjoining fronts. Hardly any bare
  ground shows between building, stoop, pavement, kerb and road.
- **Seen:** each front has several layers in the first two metres: steps,
  railings, planters, window boxes, lamps, basement grilles.
- **Seen:** small litter has a cause. Leaves gather in the gutter under the
  trees that dropped them, and thin out towards the crown of the road.
- **Seen:** the opening shot is the city from above while the street loads.
  A short line of text then gives the visitor something to look for. The page
  counts 467 such finds.

### What we take from it

1. **Close the street walls.** Fronts and yard walls should meet along each
   planned street. Any gap should be a gate, garden, lane or square.
2. **Light from the plan.** Compute sky and bounce light for each patch from
   the city plan in a worker. This would replace the baked house lighting that
   goes stale at each layout change (D14).
3. **Build near, summarise far.** Send tables, shape houses in workers within
   about 120 m, and use simple merged blocks beyond. This is the main way back
   to a short first load with some 7,000 houses.
4. **Dress the first two metres.** Thresholds, benches, jars, vines, herms,
   drains and shop goods at every front, before more detail elsewhere.
5. **Give litter a cause.** Leaves under planes and figs, straw by stables,
   chips by masons, washed silt in gutters.
6. **Open on the view.** Show Athens from above within seconds, then descend.
7. **Reward looking.** Short sourced captions on small real things, tied to
   the archaeology registers.

### WebGL 2 or WebGPU

This is good evidence that WebGPU suits a dense city: the card can choose its
own draws, and there is no 16-texture limit on the terrain. It does not settle
our choice. Items 1, 2, 4, 5, 6 and 7 work on the present WebGL 2 path. Item 3
gains most from WebGPU. Test it on one block before deciding.

## MANIFEST

A Claude Code skill (MIT, read on 2026-12-21, not installed). It builds short films in Blender from code, among them Manhattan with 33,974 buildings from OpenStreetMap. It renders offline at 3 to 20 seconds a frame, so its engine does not help a page that needs 30 frames a second. Its method does.

### What we take from it

1. **One counted list.** Every part, its group and its moment sit in one file that the picture, captions and checks all read. `cityPlan()` is that list for our city. Captions, the map and the counts on screen should come from it, never from typed numbers.
2. **Grade the plan before rendering.** We do this in `test/city-plan.test.mjs`. The gap its author would have caught is walking: check every street from end to end, not a sample.
3. **Something new at least every three seconds** along a route. Use it to score the walk from the Tripods to the Agora, at walking pace about every 4 to 5 metres.
4. **An opening that builds the city.** Known monuments first, then streets, blocks and houses, with a count, then people start moving and the visitor is on the ground. It suits our plan's own order and covers loading time.
5. **A camera path that cannot overshoot.** A monotone cubic never passes a key. Ours should be checked for clearance from buildings on every frame.
6. **Bright colour loses its hue** above an emission of about 3.5 in the AgX tone curve. Applies to our braziers and lamps at dusk.
7. **Numbers shown to visitors are computed**, with the share that is measured and the share that is estimated. We should show the same split for known and conjectural places.
