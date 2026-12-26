# Portable handoff check

**18 December 2026 · director · [handoff](Board.html#handoff)**

At 2026-12-18T09:07:51+00:00 the working snapshot produced a readable archive of 638 tasks and 64 published milestones. All 289 SHA-256 entries matched. The [board](Board.html), [Historical bible](../Reconstruction.html#bible) and [timeline](timeline.html) were present, as were all 65 distinct timeline images. Of the 64 source links, 59 pointed to packaged evidence. The remaining links to code or tests and the full field-review archive require the project checkout. This is a dated measurement. Rebuilding the archive captures subsequent entries.

The working tree was changing during the export. I tested a separate temporary copy of the local source, research and supporting project files with the installed Node dependencies. I ran the existing exporter against that stable copy and checked every manifest entry. This verifies the offline reading copy only.

At the check, HEAD and the local origin/main tracking reference both identified 63e5d223b9a88793bef6533e6e7d8aeba3b118cd. Running `git ls-tree -r --name-only origin/main -- docs/coordination AGENTS.md docs/Reconstruction.html tools/athens.mjs` returned no paths. I did not fetch, push or change the index. A fresh reconstruction from that revision cannot yet run the shared workflow.

## Recheck

1. Run `node tools/athens.mjs check` and `node --test test/athens-*.test.mjs`. Regenerate the archive with `python3 tools/athens-handoff.py` after the current edit finishes.
2. Extract into an empty directory and check the manifest with `shasum -a 256 -c SHA256SUMS` there. Open the board and check a dated task, its atlas record, the Historical bible and timeline images.
3. Before signing off a clean checkout, review the [asset restrictions](../../ATTRIBUTIONS.md) and [setup](../../README.md), isolate a coherent revision from concurrent work and verify it separately. The [stewardship reviewer](CRITICS.md#stewardship) must verify that result. The clean-checkout task stays open.
