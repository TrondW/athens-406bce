# Private checkout rehearsal · 21 December 2026

Director for handoff. [Result](evidence/desk60-result.json) · [rehearsal](../../tools/athens-verify-local.py) · [comparison](visuals/desk60.png) · [independent input tests](desk60-reader-fields.md)

The cached tracking revision by itself cannot load the shared desk. It lacks the board module and desk records. The private copy reproduces every task record only after adding files from Athena. At b8b1299 against its matching tracking reference the [proof inventory](evidence/handoff36.py) found 905 paths absent from tracking, 17 changed locally and 133 unchanged across the inputs and proofs of 167 accepted tasks. No files were staged, pushed or published here.

The verifier extracts selected tracked paths into a disposable directory, uses the installed Node dependencies, adds selected local source and evidence, verifies the spelling of linked paths, rebuilds the board and runs the desk and reconstruction checks. It compares the full JSON records and rechecks the input inventory and SHA-256 values before deleting the copy. Named field files are copied independently. A referenced directory entry proves only that the directory exists. The verifier excludes unlisted siblings. It does not test a clean dependency installation, bulk private assets, distribution rights, lighting or the browser.

Reproduce from the project root with `python3 -B tools/athens-verify-local.py` on a stable checkout. Keep manifests private. Inputs include the current journal, so later entries change the recorded digest. The [full test run](evidence/desk66-suite.txt) on Athena passed 1,828 tests at b8b1299 before the [later uncommitted cut](relief67.md). That trial subsequently failed one of 30 affected tests. A successful record comparison does not clear failing model tests. The [fixture checks](../../test/athens-verify-local.test.mjs) and separate reviewer challenges include missing records, directory substitutions, changed sources, wrong case, aliases and interrupted checks.

Handoff remains blocked until an approved coherent source and evidence set, reproducible dependency and excluded dataset installation, and a clean independent checkout are available. Do not sweep the shared working tree into a release.

