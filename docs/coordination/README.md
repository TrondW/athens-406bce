# Athens agent guide

**Make Athens in summer 406 BCE convincing from every walkable angle.** Start with [the task board](Board.html), [visual timeline](timeline.html), [project instructions](../../AGENTS.md), [decisions](DECISIONS.md) and [review authority](CRITICS.md). The board opens offline. It is a snapshot. Use the commands below for current assignments.

## First five minutes

Use the same Athens checkout for claims. Run these commands from its root with a recent Node release and the [project dependencies and terrain](../../README.md#run-locally). Do not reinstall dependencies over a running worker. Reports, registers and the activity log are in git. Most pictures, measurements and one-off capture scripts under `evidence/`, `visuals/` and `out/` are not: they stay in the shared folder on disk, so a fresh clone shows gaps in the timeline and lacks part of the proof behind a verdict. Add a file that code, a test or a guide names with `git add -f`.

```sh
git status --short
node tools/athens.mjs status
node tools/athens.mjs next
node tools/athens.mjs show scene-parthenon
node tools/athens.mjs facts monument-parthenon
```

Read the brief for the actual task, including its owner, critic charter, issues and prerequisites. Meet the active editor before touching shared files, generated outputs, survey cursors, capture channels or bakes. Choose a stable lowercase handle. Tell every subagent the task ID, allowed files, current uncertainties, reproduction command and who will review it. A proposed assignment does not reserve work.

## Where to find the answer

Open the [Historical bible](../Reconstruction.html#bible) from the board header or any task brief to check design rules, excluded phases, terrain and coordinates. **Site record** opens the corresponding atlas entry for an excavation or an identified monument. Both links open in a new tab so your filters stay in place. If an atlas record is missing, coordinate a rebuild with the register editor. The [written guide](../HISTORICAL_BIBLE.md) describes source updates and uncertainty.

| Question | Source to read and update |
| --- | --- |
| What was requested, and which old rules still apply? | [D01–D39](DECISIONS.md) cover dated instructions, exceptions, superseded prototype advice, the visual-first tool-use loop and comparisons. The newest cover weathered edges (D15), paving edges (D17), the city plan (D19), colour (D20), lost sites (D21), levelled roads (D22), plants (D23) and the western Acropolis (D24), the game (D37), its look (D38) and the version of 26 December with what it leaves open (D39). Record amendments here. |
| How does the game work, and what is true in it? | [The design](../life/DESIGN.md), [facts](../life/HISTORY.md), [prices](../life/PRICES.md), [clothes](../life/WEAR.md), [how people talk](../life/VOICES.md) and [the look](../../DESIGN.md). |
| Which faults would a visitor see? | [The bug list](bugs/index.html), a picture for each. `node tools/bugs.mjs list open`. |
| How fast is it, and how does it go online? | [Speed](../PERFORMANCE.md) and [hosting](../HOSTING.md). Every upload and every push needs the owner’s yes. |
| Where does a street, square, stall or lost building go, and at what level? | [D19, D21, D22 and D27–D31](DECISIONS.md), then `src/city/city-plan.js`, `public-places.js`, `lost-sites.js` and `src/world/way-grading.js`. Evidence: [city plan](CITYPLAN79-evidence.md), [public amenities](AMENITIES80-evidence.md) and [lost sites](LOSTSITES81.md). Add `?plan=old` to the page address to compare with the earlier layout. |
| How does a plant look, and which ones are missing? | [Plant library and botany brief](../PLANT_LIBRARY.md), [to-do list](../PLANT_TODO.md). `node tools/plant-library.mjs uses vine` lists where a plant is used. `node tools/plant-study.mjs out.jpg vine` photographs it. |
| Where did things stand on the western Acropolis? | [Comparison with Stevens 1936](ACROPOLIS-STEVENS.md), measured positions and what was not there in 406. Required by D24. |
| Where do primary sources go? | The owner’s [Gemini Notebook](https://notebook.google.com/notebook/df6847c5-dec5-47a6-a216-598451b4962d), added with `tools/notebook-sources.py`. Keep the citation in the project too. |
| Which outside examples set the quality target? | [References and what we learned from each](../REFERENCES.md). |
| What stood here, and how certain are we? | [H01–H08](HISTORY.md), [principles](../../data/history/principles.json), [terrain](../TERRAIN_EVIDENCE.md), [excavation records](../../data/archaeology/), [survey assessments](../../data/survey/), [monument controls](../../data/history/monument-ties.json) and [registry](../../data/history/athens.json). |
| How did a street or household work? | [LIFE-01–07](LIFE.md), [street evidence](../ROAD_EVIDENCE.md), [courts](../COURT_LIFE.md), [construction](../DOMESTIC_MATERIALS.md), [summer flora](../URBAN_FLORA.md) and [path diagnostic](PATHS.md). |
| What does the renderer implement, and what still requires proof? | [R-01–08](RENDERING.md), [engineering notes](../REALISM.md), [city plan](../CITY_PLAN.md), [scene findings](../scene-reviews/), [field reviews](../visual-review/WORKFLOW.md), [dated progress](../CITY_PROGRESS.md) and the [first survey](../CITY_SURVEY.md). |
| Who is working, and who can close an item? | [Project tasks](tasks.json), [excavation journal](../../data/archaeology/work.json), [scene catalogue](../../tools/city-scenes.mjs), [decision history](events.json) and [critic charters](CRITICS.md). |

Follow current owner instructions for intent. Check claims against dated evidence and phase-specific controls. Use code and a measured run for implementation state. An old progress report describes its own revision. If evidence conflicts, log both readings, report uncertainty, assign a critic and hold the disputed part open. No visual preference changes what is historically known.

## Dispatch and review

**Coordinator.** Inspect `status`, `list stale`, `list blocked`, `list review` and `next`. Prioritise new evidence, regressions and access failures. Begin geography with gates, walls, routes and water, and visual acceptance at the first open catalogue stop. P0 means an immediate constraint, P1 a district or system pass, P2 supporting research or the final synthesis. Continue parallel independent tasks when one stalls. Check overlap manually, including shared generated files. The suggestions compare declared input paths only.

Use `node tools/athens.mjs direct ID director "Next action and retest"` to post direction to an owner or future assignee. Use `clear ID director "Reason"` when resolved. These instructions appear in status, the task brief and the refreshed board. They preserve ownership, evidence, timestamps and critic authority. Owners should respond with a progress note or native journal update. A direction cannot clear a failed review. Use the critic's reopening procedure for an approved task.

**Project and scene owners.** Replace uppercase placeholders in these examples. Use one quoted note and one or more real repository-relative proof files for a submission. Record the changed files, revision or hashes, build, commands, observations, limitations and next step. Include the changed source or a reproducible dependency manifest among the files. Keep reports small and durable. Put large original captures under the designated local archive and identify the hashes in the report.

```sh
node tools/athens.mjs claim ID OWNER "Scope, files reserved and next check"
node tools/athens.mjs note ID OWNER "Progress, measurements and next check"
node tools/athens.mjs submit ID OWNER "Result, reproduction and limits" REPORT CHANGED_FILE
```

Use `block ID OWNER "reason and unblock condition"`, then `resume` with the same arguments. Use `release` to leave a handoff for another owner. A past owner cannot take the review. Include every contributor in the handoff. Do not use another handle to bypass independence.

**Excavation stages.** Use `node tools/reconstruct.mjs show FIND` and the [native scheduler](../RECONSTRUCTION.md#managing-the-reconstruction) for `claim`, `block`, `release`, `done` and parallel assignments. The task ID here is exactly `FIND/STAGE`. Never create a duplicate project task for that stage. A native completion submits its file and note to the appropriate critic here. Native dependency readiness permits further investigation. The shared verdict still requires independent acceptance of prior stages. The excavation review itself also needs an author distinct from the builder. If returned, revise the source and use `submit` here under the native owner's handle. Revisit stale native records in the scheduler before requesting a verdict. Preserve old decisions when a date is reclassified.

**Independent critic.** Use the assigned [charter](CRITICS.md). The coordinator must actually commission a separate agent. A role link does not mean someone has inspected the work. Verify the live proof, try to disprove the claim and record the outcome under your own handle. Withhold acceptance on missing coverage or unresolved findings. Pick one verdict.

```sh
node tools/athens.mjs take ID REVIEWER "Scope of independent examination"
node tools/athens.mjs pass ID REVIEWER "Reproduction, result, observed limits" REVIEW_REPORT
node tools/athens.mjs return ID REVIEWER "Failing criterion, reproduction and required retest"
```

Use `recuse` to free a review, or `reopen ID REVIEWER "specific regression"` after approval. A return or reopening goes to the owner for correction and a fresh submission. Only the assigned reviewer may record a pass. The same person cannot approve work they helped author. Handles record responsibility, without authentication. The coordinator must verify identities, including contributors outside the journal.

## Visual milestones

Every owner, worker and independent critic in all three queues must log substantive changes, findings, returns and completed work on the [visual timeline](timeline.html) as they happen. Include this instruction in every brief. Coordinate one post for a joint milestone and credit contributors. Keep routine check-ins in the task journal. If a worker cannot write here, send the dated paragraph, task, handle and visual to the owner for posting and verify it appeared.

```sh
node tools/athens.mjs milestone TASK HANDLE "Short title" "One brief paragraph" IMAGE "What the visual shows" SOURCE [BEFORE_IMAGE]
```

Use the existing task ID, including `FIND/STAGE` for archaeology, and your lowercase handle. Replace the placeholders and omit the brackets. In one paragraph (up to 650 characters), explain what changed, where to look, the result and any limits. Name the mode and revision when they matter. Link a repository-relative report, test or other durable source. Only the critic can record a verdict through the board.

Use an original, rights-cleared PNG, JPEG or WebP in [the field archive](../visual-review/) or [timeline visuals](visuals/). Give new visuals unique filenames and leave old ones intact. Use a legible measurement plot or annotated plan for technical or research work. Label earlier views, hypotheses, model studies and actual game captures honestly. Supply an optional final image only for a matched earlier view, with the current image first. Captures still follow the [field workflow](../visual-review/WORKFLOW.md). Keep excluded assets and large raw archives out of the checkout handoff.

Open the newest entry, inspect the full image and follow both links. Select the date for a permanent link. The page reads its local index on open and every 30 seconds while visible. It preserves your place when new reports arrive. Times are UTC. Earlier archive imports use published times or explicitly labelled image timestamps. Reports describe their own revision. Check [the board](Board.html) for current critic decisions.

Each post creates one dated [record](milestones/) and rebuilds the offline index under a separate `.timeline-lock`. Never edit the generated index, a saved record or a posted picture, not even your own: a retake gets a new filename and a new entry. Post corrections as new entries. If a posted picture was overwritten, put the original back. If it is lost, run `node tools/athens.mjs replaced ENTRY HANDLE "What happened"` with the record's filename without `.json`. This posts a correction that names the old and the present fingerprint, and the timeline marks the picture. A further change to the file is caught again. For an interrupted write, inspect the records first, verify no writer remains before removing an abandoned empty lock, then run `node tools/athens.mjs timeline` and `node tools/athens.mjs check`. Retain the HTML, index, records, source files and visuals together. No process reads private chats or infers a milestone from a claim.

## Orchestration checklist (parallel swarms & visual loops)

Apply this checklist whenever launching a multi-agent swarm or visual polish round (`D09`):

1. **Before spawning:** Run `git status --short` and `node tools/athens.mjs status`. Assign every worker a **disjoint file write set** (or read-only diagnosis), a concrete acceptance metric, the required [AGENTS.md](../../AGENTS.md) + [CRITICS.md](CRITICS.md) brief, and the `node tools/athens.mjs milestone` obligation (`D08`). Reserve **at most one live Chrome capture slot** at a time.
   - **Real museum references first (Living Museum standard):** For any sculpture, relief, pediment, vessel, or attested monument, search `external_assets/scans/` and open museum repositories (SMK Open `KAS*` PD Mark 1.0, Acropolis Museum, British Museum, Carrey 1674 drawings, Getty/Met Open Access, Sketchfab CC0/CC-BY) before building procedural stand-ins. Verify and attribute every license in `ATTRIBUTIONS.md` and log source URLs with `python3 tools/notebook-sources.py add URL "Title"`.
2. **Ground-truth geometry before moving props:** Always check stream polylines/channel half-widths, road kerbs (`roadWidthAt`), `THEMISTOCLEAN_WALL_RING`, tomb/building footprints (`burialFootprints()`), and positional `world.resolveCapsule(x, z, feetY, radius, height)` before relocating street props — then confirm visually in live Chrome. Automated `Contacts: None` never proves visual clearance.
3. **Read-only diagnosis before shared fixes:** Dispatch a read-only specialist for multi-layer WebGL/shader/hydrology bugs before touching `src/core/`, `src/materials/`, or `src/world/`. Apply the smallest surgical patch that fixes the proven root cause.
4. **6-view look-dev & fix-worst-3 loop:** Compare against [LOOKDEV_BIBLE.md](../LOOKDEV_BIBLE.md) (never the archived fantasy `ART_BIBLE.md`, `D02`). Render key views + walk legs in live Chrome (WebGL 2 baseline, `D03`) using `window.__setHudVisible(false)` and `window.__enterWalk(x, z, yaw, pitch)` (or `fullPage: true` on `west-gates.html` so bottom table rows never crop at `1440×810`). Inspect images 1:1, fix the worst 3 issues per round, re-render to **new uniquely named PNGs**, and pass the matched before/after pair plus console/rAF logs to an independent critic (`CRITICS.md`).
5. **Console, resource & perf gate:** Fail the round if any `GL_INVALID_OPERATION`, shader attribute warning, 404 (including `/favicon.ico`), or unflagged `> 100 ms` rAF spike appears. Read back runtime sun hour directly via `window.__ATHENS.getHour()` / `window.__getHour()` rather than trusting URL query strings alone.
6. **Drift disclosure on handoff:** List short SHA-256 hashes of every modified shared file — including files like `src/city/market-pitches.js` and `src/city/athens_living_props.js` that may not appear in `tasks.json` inputs — so downstream owners (`water-port`, `roads-survey`, `flora`, `east`, etc.) know immediately when to re-check locked evidence. Never reroute disputed ancient alignments (e.g., upper eastern Eridanos) without primary-source review.

## Traps we have already hit

- **Ground height.** `terrainSurface()` returns `NaN` where the rock was reshaped. Fall back to `slopeSurface()` from `src/city/peripatos-stone.js`. A `NaN` height hides the object without an error.
- **Banks and slopes.** Seat a cluster of stones or flowers on one even slope. Across the edge of a bank, half of it floats or sinks.
- **Leaf faces.** Flat leaves need their corners in the right order. Reversed ones render nearly black on the live page and still pass a shape test.
- **Merging shapes.** `mergeGeometries` returns `null` when only some parts have an index. That stopped the page from loading.
- **Shader limits.** The ground shader already uses all 16 texture slots. The shader for a surface is chosen from its material's name, so do not rename materials.
- **Tests.** Fix the cause. Do not widen a limit to get a pass unless the note beside it explains the measured reason. Run independent test files in parallel, in groups of about five.

## Maintain the record

1. **Findings.** Put new observations in the source register. Record stable ID, author and date, publication and locator, rights, phase, location or datum, accuracy, surviving evidence, interpretation, limits and alternatives. Distinguish date, position, fabric and use. Link the changed record to its scene or plot, tests and follow-up. Append a dated decision when guidance changes. Preserve earlier IDs. Update the relevant H, LIFE or R index.
2. **Exports.** The assigned register editor regenerates [history and GIS](../../tools/history.mjs) with `node tools/history.mjs --write` after source changes. Run it without the flag to compare. Coordinate path generation, then `node tools/reconstruct.mjs atlas`, then regenerate affected lighting, views and comparisons. Never edit exports as source. Recheck adjacent sites and reopen unsupported claims even if no automatic flag fired.
3. **Tasks.** For new cross-project work append one object in [tasks.json](tasks.json) with a unique lowercase hyphenated ID, title, priority 0–2, critic heading, measurable criteria, input paths and optional prerequisite IDs in `needs`. Do not reuse retired IDs or delete decision history. Add a new role in [the charters](CRITICS.md) and [validator](../../tools/athens-board.mjs) together. Add scene and excavation work at its native source.
4. **Monitor.** Run `node tools/athens.mjs watch` during a work session for read-only status changes every 30 seconds. Ctrl+C stops it. Follow up on flagged tasks and owners with no update for 24 hours. Never auto-release a claim. Run `node tools/athens.mjs board` after other agents change the source registers. Board actions already refresh it. Reload the snapshot. Pages on another checkout require the same files and evidence. No process discovers private chats, launches workers or sends messages.
5. **Check and hand off.** Run the commands below. The coordinator reviews failed checks and assigns corrections before declaring the affected work accepted. Approvals depend on the recorded evidence, inputs, criteria, charter and prerequisite approvals. A change outside that set, including a new runtime mesh, needs explicit review. Missing local evidence means the recipient cannot confirm the decision. Git updates should contain a coherent reviewed change and its required source files. Never include private asset caches or stage unrelated work.

```sh
node tools/athens.mjs check
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
node --test test/athens-board.test.mjs test/athens-timeline.test.mjs
git diff --check
node tools/athens.mjs board
```

Run affected domain tests and the full game suite before a release. The first command checks register consistency, stale decisions, critic links and evidence paths. Read the scene gate output even when it exits successfully. A zero exit code cannot certify a scene. A whole-city verdict requires every prerequisite and a separate playable comparison.

### Shared writes and recovery

Use [the CLI](../../tools/athens.mjs) for the activity journal. It serialises changes with a local directory lock, validates the proposed history, replaces the journal atomically and rebuilds the disposable board. If interrupted, check the last event before retrying. If a lock persists, verify that no writer is alive before removing the empty lock. The excavation journal has a separate lock. For separate machines or worktrees designate a single checkout to record claims and verdicts. Exchange task IDs, patches and evidence with that coordinator. Do not merge two independent assignments by blindly choosing the later timestamp.
