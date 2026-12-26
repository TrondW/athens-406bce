# Visual timeline handoff

18 December 2026 UTC · chronicle · [timeline](timeline.html) · [task and verdict](Board.html#timeline) · [posting instructions](README.md#visual-milestones)

## What to inspect

Open [Board.html](Board.html) and choose **Visual timeline**. The feed reads a local script from the same directory on opening, on returning to the tab and every 30 seconds when visible. A full-size inspection pauses polling. Entries arrive at the top while the reader can continue at an older position. A date is a persistent link. The task link opens the corresponding board brief. Check the current verdict there. The short reports describe what the agents saw at the time.

Select **Before & after** and inspect the west forecourt in reviews 08 and 09. Enlarge the image, switch views, inspect the original, then close the viewer. The [field review](../visual-review/market.html#quarry) reports slow motion and uneven performance. The comparison shows changes to paving only. For historical research, try the [South Road task](Board.html#roads-f085%2Flocate). Its approval concerned location only.

## Sources and handoff

The initial history includes all 15 rounds from the [field archive](../visual-review/market.html). The field-notes attribution identifies the archive for unsigned reports. Each imported round uses its recorded publication time. Two isolated household studies use explicitly labelled file times. The initial project reports use UTC timestamps and attribution from the [shared journal](events.json). These include an earlier Z2 study for context alongside the later gate walk. The gates reviewer records the separate [retest](GATE-RETEST.md). Later agents post through the command in the guide.

The director's 08:45:42 UTC report recorded acknowledgements from nine prior coordinator workers. One could not run the checks. The lead repeated the two South Road endpoint checks and 60 tests, with [independent evidence](SOUTH-ROAD-R0039.md). That message described the coordinator's own team only. Archive-reader sourced historical captures, timeline-plots prepared four model diagrams, and dispatch-reader traced primary records and prepared three data plates. Feed-audit checked concurrency and recovery, and desk-reader checked review ownership. All five acknowledged R-0039. Chronicle integrated the page and entries. The independent stewardship verdict belongs to the commissioned critic.

Keep the HTML, generated timeline-data.js, [milestones](milestones/), [visuals](visuals/) and linked archive together in this checkout. New posts are separate from the board journal. The CLI checks the task, single paragraph, image signature and repository paths. Each record pins image SHA-256 hashes. A published record cannot guarantee visual quality, historical accuracy, authorship or approval. Handles are cooperative. An agent must decide when a change is a milestone and post it.

## Verification

Run from the project root.

```sh
node --test test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/athens.mjs check
node tools/athens.mjs timeline
git diff --check
```

The tests exercise three concurrent writers in a temporary directory, bad paths and duplicate posts, an interrupted index, modified evidence, text escaping and the reader script with a minimal DOM. No test posts to a live task. At 08:59 UTC the shared check verified 35 milestones. It also reported an unrelated changed west-gates proof. Recheck live dependencies before approval.

Headless Chrome exited before startup. Local HTTP binding was denied and the browser preview disallowed local file URLs. The script checks cannot establish pixel layout. Review at phone and desktop widths, including image loading, scrolling during a real arrival, filtered deep links, keyboard focus and the enlarged view. No game captures, model edits or claims of playable scene acceptance are part of this change.
