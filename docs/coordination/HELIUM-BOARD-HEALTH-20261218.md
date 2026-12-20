# Stewardship & Board Health Audit — 18 December 2026

**Task:** `handoff` (P1 · owner: `director` · critic: [`stewardship`](CRITICS.md#stewardship) · directive: R-0039)  
**Agent:** `helium-handoff` (read-only audit under coordinator `helium`)  
**Audited at:** `2026-12-19T04:13:44.113Z` against board snapshot `2026-12-18T21:17:18.000Z`  
**Visual:** [helium-board-health-20261218.png](visuals/helium-board-health-20261218.png)  
**Data & script:** [helium-board-health.json](evidence/helium-board-health.json) · [helium-board-health.mjs](evidence/helium-board-health.mjs)

> Scope note: Read-only audit. No edits were made to `src/`, `data/`, `pipeline/`, `tools/`, or any existing report/evidence file. No `git add`, `git commit`, `git push`, or `tools/history.mjs --write` was run. No scene or task approval is claimed; `handoff` remains open for independent `stewardship` review.

---

## 1. Core Stewardship Verification Suite (Read-Only)

All six read-only checks exited `0` with zero errors or whitespace regressions:

| Command | Result | Exact output summary |
| --- | --- | --- |
| `node tools/athens.mjs check` | **PASS** | 638 tasks, 10 critic charters, 262 instruction files, **305 visual milestones** verified |
| `node tools/reconstruct.mjs check` | **PASS** | 296 fit (`compatible: 115`, `uncertain: 139`, `excluded: 42`); 579 stages (`done: 308`, `ready: 75`, `blocked: 169`, `waiting: 27`); 80 source entries |
| `node tools/city-history.mjs` | **PASS** | 34 reviewed, 1 with open flags (`parthenon`), 0 awaiting review |
| `node tools/history.mjs` (read-only compare) | **PASS** | 543 records, 506 geolocated, 571 source entries |
| `node --test test/athens-board.test.mjs test/athens-timeline.test.mjs test/athens-bible.test.mjs` | **PASS** | **22/22 tests passed** (0 failed, 0 skipped, 1.56 s) |
| `git diff --check` | **PASS** | Exit 0, 0 whitespace issues |

---

## 2. Board & Queue Inventory (`Board.html` · 638 Tasks)

### By queue × status

| Queue | Accepted | Active | Review | Ready | Changes | Blocked | Waiting | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `archaeology` | 86 | 0 | 129 | 75 | 93 | 169 | 27 | **579** |
| `scene` | 0 | 0 | 0 | 35 | 0 | 0 | 0 | **35** |
| `project` | 7 | 1 | 0 | 0 | 9 | 6 | 1 | **24** |
| **Total** | **93** | **1** | **129** | **110** | **102** | **175** | **28** | **638** |

### By priority × status

| Priority | Accepted | Active | Review | Ready | Changes | Blocked | Waiting | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **P0** | 4 | 0 | 0 | 0 | 3 | 2 | 0 | **9** |
| **P1** | 3 | 1 | 0 | 110 | 6 | 7 | 27 | **154** |
| **P2** | 86 | 0 | 129 | 0 | 93 | 166 | 1 | **475** |

### By critic charter (10 charters)

| Critic | Total | Accepted | Active | Review | Ready | Changes | Blocked | Waiting |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `period` | 247 | 2 | 0 | 0 | 75 | 0 | 143 | 27 |
| `survey` | 119 | 71 | 0 | 0 | 0 | 48 | 0 | 0 |
| `construction` | 117 | 16 | 0 | 53 | 0 | 48 | 0 | 0 |
| `neighbourhood` | 108 | 1 | 0 | 76 | 0 | 4 | 27 | 0 |
| `cinema` | 37 | 0 | 0 | 0 | 35 | 0 | 1 | 1 |
| `botany` | 3 | 1 | 0 | 0 | 0 | 1 | 1 | 0 |
| `stewardship` | 3 | 2 | 1 | 0 | 0 | 0 | 0 | 0 |
| `rendering` | 2 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |
| `experience` | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| `performance` | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |

Top owners: `agora-survey` (159), `roads-survey` (154), `(unassigned)` (138), `east-survey` (102), `hills-survey` (61), `agora-retest` (3), `east` (3), `topography` (3), `datum` (2), `director` (2), `flora` (2).  
Top reviewers assigned: `(unassigned)` (545), `east-location-reader` (23), `road-critic` (12), `datum-audit-reader` (11), `roads-hills-reader` (9), `pinax` (8), `plan-reader` (7), `industry-survey-reader` (5).

### Journal (`events.json`)

- **923 events** spanning `2026-12-18T07:50:49.139Z` → `2026-12-18T21:17:18.762Z`.
- Action breakdown: `take` 259, `note` 208, `return` 146, `pass` 113, `submit` 80, `direct` 65, `claim` 23, `reopen` 20, `block` 7, `clear` 1, `resume` 1.
- **R-0039 coverage:** cited across **85 distinct tasks** and **47 distinct handles**.

---

## 3. Milestone Integrity Audit (305 Files)

Compared to [HANDOFF-AUDIT.md](HANDOFF-AUDIT.md) (18 Dec 09:07 UTC, **64** published milestones), the visual timeline has grown nearly 5× to **305 milestones** (`2026-12-12T18:40:45.377Z` → `2026-12-18T21:17:18.984Z`) across **93 distinct tasks**, **301 distinct images** (17 with `before` pairs), and **278 distinct source files**.

Every single milestone JSON passed file existence, task ID, and SHA-256 verification:

- Invalid JSON files: **0**
- Broken `image` links: **0** · `hash` mismatches: **0**
- Broken `before` links: **0** · `beforeHash` mismatches: **0**
- Broken `source` links: **0**
- Unknown `task` IDs: **0**

---

## 4. Git Working-Tree Gap vs `HEAD` / `origin/main`

`HEAD` and local `origin/main` both point to **`63e5d223b9a88793bef6533e6e7d8aeba3b118cd`** (755 tracked files).

- Checked coordination/workflow paths present on `origin/main`: **0 / 8** (`docs/coordination`, `AGENTS.md`, `GEMINI.md`, `docs/Reconstruction.html`, `docs/HISTORICAL_BIBLE.md`, `tools/athens.mjs`, `tools/reconstruct.mjs`, `data/archaeology`).
- Working tree delta (`git status --short`): **947 compact entries**, expanding to **2,256 files** with `--untracked-files=all` (**2,079 untracked `??`**, **177 modified ` M`**).
- Expanded delta by area:
  - `docs/coordination/`: 1,284
  - `src/`: 423
  - `test/`: 293
  - `tools/`: 102
  - `docs/ (other)`: 86
  - `pipeline/`: 46
  - `data/ (other)`: 10
  - `(root files)`: 6
  - `data/archaeology/`: 5
  - `.github/`: 1

As noted in [HANDOFF-AUDIT.md](HANDOFF-AUDIT.md), a fresh checkout from `origin/main` (`63e5d22`) cannot yet run the shared task CLI, board, timeline, or atlas.

---

## 5. Key DAG Finding & Top 5 Concrete Unblocking Actions for `director`

The most important structural finding from replaying task prerequisites:

- **0 / 129** submitted archaeology `review` tasks and **0 / 75** `ready` archaeology (`review`) stages have all declared prerequisites accepted.
- By contrast, **all 93 returned archaeology stages** (`locate`: 45, `plan`: 46, `build`: 2) have **0 unmet declared prerequisites** today, and **all 35 `scene` tasks** are prerequisite-clear and `ready`.

Recommended sequence for `director`:

1. **Clear the 93 root-prerequisite archaeology refits (`locate`: 45, `plan`: 46, `build`: 2)** — all 93/93 have 0 unmet declared prerequisites. Focus `agora-survey` (31 `locate`, 9 `plan`), `roads-survey` (8 `locate`, 19 `plan`, 1 `build`), `east-survey` (3 `locate`, 10 `plan`, 1 `build`), and `hills-survey` (3 `locate`, 8 `plan`). Clearing these unlocks the 129 submitted `review` items and 75 `ready` archaeology reviews (and cascades toward `city-verdict`, currently 544/637 unmet).
2. **Sequence dedicated Chrome field-capture slots now that P0 `markers` is accepted (21:08 UTC)** — the documented Chrome lock held by `markers` is cleared. Schedule P0 `circuit`, P0 `west-gates`, and P0 `pacing` (idle host required), followed by P1 `coverage`, `optics`, `planting`, and `inhabited`.
3. **Close non-Chrome P0/P1 project returns with verified hashes already attached** — `water-port` (P0, Eleonas fig. 10 hydrology), `houses` (P1, `78363856` C6), `masonry` (P1, `83507c3d` eave/sky), `light` (P1, `1dc42c9e` inputs match), `lanes` (P1, `1dc42c9e` exterior fronts), and `services` (P1, Sacred Way crossings) all have 0 unmet declared prerequisites.
4. **Start the 35 prerequisite-clear ready scene reviews at `scene-parthenon`** — scenes are the only queue with 100% prerequisite-clear `ready` work (`scene-parthenon`, `marble-02 · flock hitch 117.3 ms`) while upstream archaeology refits proceed in parallel.
5. **Isolate and commit a clean coordination/reconstruction revision off the working tree (`handoff`)** — close the 2,256-file gap against `origin/main` (`63e5d22`, 0/8 coordination/workflow paths committed) after reviewing asset restrictions (`ATTRIBUTIONS.md`) and verifying clean-checkout replay under independent `stewardship` review.

---

## Reproduction

```sh
node tools/athens.mjs check
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/history.mjs
node --test test/athens-board.test.mjs test/athens-timeline.test.mjs test/athens-bible.test.mjs
git diff --check
node docs/coordination/evidence/helium-board-health.mjs
```
