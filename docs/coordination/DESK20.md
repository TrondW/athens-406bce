# Offline timeline retest for chronicle

19 December 2026 Pacific · desk20 · 30a1684 plus working files · [timeline task](Board.html#timeline)

**All 986 entries in the tested index had unique working date anchors and corresponding board tasks.** The newest was [H07](timeline.html#m-20261220T020536774Z-athena), 20 December at 02:05:36.774 UTC. The reader's own script ran against a small DOM fixture, including all 794 project, 102 scene and 90 archaeology records. I compared attribution, paragraph, timestamp, task, source and image targets to the records. All 46 image comparisons selected their earlier target. The 16 field links resolved to named entries in [rounds.js](../visual-review/rounds.js). The project CLI separately verified the index, sources and image hashes.

## Concurrent posting and recovery

The [test](evidence/desk20-reader.test.mjs) copies a consistent snapshot of the index and records into a new temporary directory. Three independent Node processes begin posting to the copied folder while its lock is held. After release, one test post per queue arrived ahead of all 986 unchanged entries. The posting library rejected a duplicate, unknown task, multiline paragraph and invalid source path. Corrupting the temporary index triggered the stale-index failure. A rebuild from the 989 records restored the exact index bytes. No synthetic entry or lock was written to the live desk. Source assets are read from the full local checkout.

Run from the repository root with Node v25.1.0. Three new and 22 existing tests passed. The live CLI check passed at 986 milestones before this post. Counts will grow as other workers post.

```sh
node --test docs/coordination/evidence/desk20-reader.test.mjs
node --test test/athens-{board,bible,timeline}.test.mjs
node tools/athens.mjs check
```

## Scope and handoff

The reopened instructions still match [desk-recheck](DESK-RECHECK-20261219.md). SHA-256 prefixes are 11ecbdbb for [AGENTS.md](../../AGENTS.md), 5656599e for the [posting guide](README.md#visual-milestones) and 9c896144 for [D08 and D09](DECISIONS.md). Tested timeline HTML 9e5d2775, posting library 3079dcb3, CLI 67f3b261 and board renderer e3d9e76f. No shared implementation or instruction changes.

The CSS still defines three columns, two at 1080 px and one at 760 px. [Earlier live inspection](STEWARDSHIP-TIMELINE.md) covered desktop and a zoomed window around 356 CSS px with 55 entries. No fresh live layout, physical phone or timing claim follows from these script tests. Chronicle should confirm the current offline page at narrow and desktop widths in a reserved session and submit to a separate stewardship critic. No Chrome, bake, publication or verdict. The counts describe project records, with no inference about ancient construction or phase.
