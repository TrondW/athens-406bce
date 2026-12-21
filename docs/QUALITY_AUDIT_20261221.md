# Athens quality audit · 21 December 2026

Working tree on `b8b1299`, with other agents' uncommitted edits present. Chrome 1440 × 810, WebGL 2, Apple M4 Max, isolated profile. Frames and raw measurements are in [visual-review/audit-20261221](visual-review/audit-20261221/). This is an outside review. It records no board verdict.

## Verdict

**Keep Three.js and the browser runtime. Change how the content is made and how the work is directed.** The Street of the Tripods proves the engine can carry a high-quality scene. Most other places have not had the same lighting, ground, planting or prop treatment. The current process spends its effort on millimetre-level fixes and paperwork, while visible, city-wide weaknesses have no owner.

| Area | State | Evidence |
| --- | --- | --- |
| Frame rate, this Mac | Strong | Median 4–10 ms still, 8–18 ms while turning. Uncapped frame rate. |
| Hitches | Needs work | Worst turn 105 ms with people, 47 ms without |
| Load | Poor for the web | 23 s to ready from local disk. 241 MB, or 315 MB with people. About 2–2.5 GB JS heap. |
| Hero street | Good | `arch-tripods.jpg`, `people-tripods.jpg` |
| Other districts | Uneven | `arch-pnyx.jpg`, `arch-hephaisteion.jpg`, `arch-theatre.jpg` |
| Tests | 1,820 of 1,828 passed in the working tree | The affected files pass in a clean copy of `b8b1299`. The failures come from uncommitted edits in progress. Five remained on a rerun minutes later. |
| Acceptance | 0 of 35 scenes | All 35 blocked |

## What holds the image back, in order

1. **Lighting is baked for one moment, and coarsely outside three small areas.** All indirect light is baked for 15:15 (`pipeline/bake-irradiance.mjs:85`) and only scaled by hour. The city field has probes every 22 m and 8 m ground texels. The summit, Tripods and theatre fields use about 1.3–1.5 m probes. The Agora, Hephaisteion, Pnyx and Kerameikos therefore get almost flat ambient light. This is the largest single visual gap.
2. **Ground.** Noise-like texture at one scale fills the lower half of most frames. It lacks real relief, wheel ruts, stones, edges and drifted dust.
3. **Trees.** Leaves clump into dark, hard-edged masses. Source trees have about 8–17k triangles. Pnyx, the Agora and Hephaisteion suffer most.
4. **People.** None of the 35 citizen models has a skeleton or animation clip. A shader bends them into poses. Up close they read as figurines, with similar stances. A stride-based trial exists behind `gait=1`.
5. **Repeated scenery.** Pale plinths, basins, benches and lit braziers fill open space in every district, and flames burn in full sun.

## Period errors to fix or defend

| Finding | Where | Confidence |
| --- | --- | --- |
| A broad marble stair climbs to the Propylaia. General references give Mnesikles a **ramp**, and date the marble stairway to the first century CE. The code itself calls the approach interpretive. | `src/world/athens_monuments.js:3965` | High on the ramp. Sources vary on the stair's exact date. Confirm width and line in Bundgaard or Eiteljorg. |
| Flowering "jardinière" urns stand on the Acropolis. They were adapted from the fantasy prototype. | `src/world/athens_sculptures.js:1446` and `:1634` | High that they are carried over. No supporting record found in the files searched. |
| Fluting continues over the Hephaisteion capitals. A Doric echinus is smooth. | `hephaisteion-capitals.jpg` | High |
| Grand flight with parapets and braziers up to the Hephaisteion | `buildHephaisteionTerrace` | Already marked interpretive. A quick search neither dated nor supported it. Needs a primary source or a plainer path. |

Several of these passed through a process with hundreds of critic returns. Reviews checked the fine detail of the approach and did not ask whether it should be there.

## How the effort is being spent

- 122 agent handles and 2,614 journal events in four days, with 455 returns or reopenings against 276 passes.
- 1,008 Markdown reports, about 847,000 words, and 1,524 timeline posts. `docs/coordination` holds 920 MB.
- 1,112 changed or untracked paths, mostly coordination files. `out/` is 45 GB.
- Recent commits level plinths and add dowel pegs. None addresses the five gaps above.

The gate is part of the cause. It asks for two complete passes, 9/10 in five categories, a second hour and no frame over 100 ms before any scene can pass. Nothing has passed, so it no longer helps anyone choose what to do next.

## Target approach

**Runtime.** Three.js with WebGL 2 as the baseline. Keep WebGPU optional until a measured feature needs it. Moving to Unreal or Unity would discard the evidence-linked city and make browser delivery harder.

**Build step (new).** There is no production build; `dist/` does not exist and the page loads 482 separate scripts. Roughly 11 s of startup generates the city on the main thread. Generate it once offline and ship streamed district packs: glTF with meshopt compression, KTX2 textures, bundled code. Budgets: 40 MB to first walk, 8 s ready on a typical connection, 1 GB heap.

**First saving.** Six startup textures ship at 4096 px and are resized to at most 2048 px on arrival. Sending them at 2048 px removes about **75 MB** with no intended visual change (re-encode measured at JPEG quality 85).

**Lighting.** Extend the existing baker: 1.5–2 m fields for each walkable district, baked for four sun positions and blended. Store them per district so they stream.

**Hero assets.** Author in Blender, which is already installed, with sculpted wear and baked detail. Generate the ordinary city procedurally.

**People.** Rig with the MPFB2 data already on disk, bake walk, talk, carry and sit clips to vertex-animation textures, and vary build, dress and timing.

## Work plan

Each stream owns its files. No two streams edit the same file.

| # | Stream | Owns | Done when |
| --- | --- | --- | --- |
| 0 | Stabilise | Current uncommitted work | Tests green, coherent commits, tree clean |
| 1 | Period corrections | Propylaia approach, urns, Hephaisteion capitals and stair | Primary source cited, or the element removed |
| 2 | Light | `pipeline/radiance`, `gl-irradiance.js` | Agora then Pnyx match the Tripods at 09:00 and 17:45, frame time within 1 ms |
| 3 | Ground and trees | Terrain shader, flora | Same three views judged better side by side by the owner |
| 4 | Delivery | New build scripts, asset packs | Load budgets met on a clean profile |
| 5 | People | `src/living` | Twelve distinct moving citizens hold up at 2 m |

Order: 0 first. Then 1, 2 and 4 in parallel. Then 3 and 5. **Finish one vertical slice, Tripods to the Agora, to final quality before widening.** Suggested split for three agents: one on 1 and 3, one on 2, one on 4 and 5. This reviewer directs and compares frames.

## Lighter rules

1. Freeze new excavation, alley and margin tasks until the slice ships.
2. One tracker entry and one before/after pair per change. No separate reader, judge and desk reports.
3. One independent review, against five fixed cameras. Two returns at most, then the owner decides.
4. Block on: wrong period, broken walk, console errors, failing tests, or a clear visual regression. Log everything else.
5. Ask "should this be here in 406 BCE?" before "is it aligned?"
6. Commit daily. Keep evidence images and `out/` outside Git.

## Limits

One fast Mac was tested, from local disk, in one session. Turning was scripted; sound, long walks, interiors, story mode and phones were not tested. Other agents were active, though the capture slot was free. The slot tool only accepts task owners, so this session was not booked.

Sources for the approach: [Propylaia overview](https://en.wikipedia.com/wiki/Propylaea_(Athenian_acropolis)), [World History Encyclopedia](https://www.worldhistory.org/Propylaea/), [Beulé Gate](https://Wikipedia.com/wiki/Beul%C3%A9_Gate).
