# Independent review of coordination

## 2026-12-18 · steward · Return

I reviewed [coordination](Board.html#coordination) at submission `d1617bd470c42a1a539c9c65948f9c4a5c42921a70b2ef9225dd7a5832030578` under the [stewardship charter](CRITICS.md#stewardship).

- **Direction.** In a disposable copy I ran `claim markers owner "Reviewing markers"` and `note markers director "Please recheck the layers."` through [the CLI](../../tools/athens.mjs). Only the owner or reviewer could post. Add task-specific direction visible in status and the brief. Verify it preserves the owner, critic, work note, timestamps and review authority.
- **Discovery.** Searching the [offline board](Board.html) for `scene-parthenon` or `agora-north-annexes/date` also selected `city-verdict` because the search includes every prerequisite. Retest both IDs with open tasks visible. A match on a dependency alone should not put the citywide verdict first.

All 12 [board tests](../../test/athens-board.test.mjs) passed. The embedded board IDs matched 22 project tasks, 35 scenes and 579 native stages. Every task had a charter and all active tasks had owners. An unassigned review still requires a commissioned critic. `facts monument-parthenon` returned the gazetteer limit and source links. `show agora-north-annexes/date` exposed both interpretations, the blocker and the plate locator.

In the isolated copy only one of two simultaneous claims succeeded. Blocks, release, prior-owner and current-owner self-review refusals, a wrong critic, altered evidence, return, resubmission, pass, missing critic proof and reopening behaved correctly. `check` failed on altered or missing proof. A missing local scene archive and pending excavation prerequisites each vetoed a pass.

The live check separately flagged a history export and three changed Agora locations during concurrent work. Those findings remain with their owners. I inspected the embedded data and filtering code. Local headless Chrome exited before launch. Monitoring polls this checkout every 30 seconds while running. Handles are cooperative and native claims without timestamps need manual follow-up. Keep [excluded assets](../../ATTRIBUTIONS.md) local.

## 2026-12-18 · steward · Pass for coordination

I retested submission `439c79f45a0717a060219abdd596fe064f9ebb7f158af41c477fbe318cf50c42`. All 14 tests passed with `node --test test/athens-board.test.mjs`. The isolated CLI lifecycle above passed again. I tried `direct` and `clear` on an active project, a returned scene and a blocked excavation. Only the director handle succeeded. The owner, reviewer, work note, update time, proof and decision were unchanged. The monitor picked up a changed note on its next 30-second poll.

I executed the generated board script in a temporary DOM fixture. Each previously failing ID returned exactly one task. Fragment navigation, filters, empty results and reset worked. The briefs for `markers`, `scene-parthenon` and `path-clearance` displayed the same direction as live status. This verifies the workflow and script behaviour. The visual layout needs a browser check.

The isolated register check passed. The live check correctly kept the outdated history export and the three location reviews for the Strategeion, Poikile rubble and water open. Their owners must reconcile the survey and regenerate the export. This verdict covers the coordination workflow alone.
