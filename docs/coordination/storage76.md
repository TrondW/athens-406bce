# What to retain in the Athens checkout

21 December 2026 UTC · storage76 · working tree afc50f0 · private stewardship review

**Keep 40.486 GB in place. Review 7.786 GB for private archival.** Only 23 loose cache or empty log files qualify for possible removal, totalling 80,034 logical bytes. Leaving all 23 untouched costs little. The project owner decides. No file has been removed, moved or repackaged.

![Logical sizes and retention proposals](visuals/storage76-retention.png)

## Inventory

The [snapshot](storage76-meta.json) started at 21:46:59 and finished at 21:48:36 UTC on 21 December. Ages are elapsed whole days since file modification, which can differ from creation, last use or the date in a filename. All size figures use decimal units unless marked otherwise.

| Area | Regular files | Bytes | Earliest UTC | Latest UTC | In a verdict-related file or subtree |
| --- | ---: | ---: | --- | --- | ---: |
| out | 73,169 | 47,527,674,862 | Dec 5 22:19 | Dec 21 21:38 | 32,383 |
| docs/coordination/visuals | 1,723 | 469,226,884 | Dec 18 08:48 | Dec 21 21:46 | 1,108 |
| docs/coordination/evidence | 4,656 | 275,254,446 | Dec 18 08:47 | Dec 21 21:46 | 3,370 |
| Total | 79,548 | 48,272,156,192 | | | 36,861 |

The regular files account for 49,828,036,608 bytes of reported allocation using 512-byte block counts. Clones, compression, snapshots and filesystem bookkeeping prevent equating this with recoverable space. No duplicated device/inode pair was charged. The 12 links listed in the metadata were neither followed nor charged. Counts exclude storage76’s own outputs. The [first scan](storage76-scan.md) preceded ten additions in the desk folders. A subsequent measurement around 21:49 counted 115 further paths across all three roots. Treat the inventory as a dated observation of an active checkout.

| Age | Local output | Visuals | Evidence |
| --- | ---: | ---: | ---: |
| Under 2 days | 16,037 | 722 | 1,762 |
| 2 to under 7 days | 47,747 | 1,001 | 2,894 |
| 7 to under 14 days | 7,241 | 0 | 0 |
| At least 14 days | 2,144 | 0 | 0 |

The [folder table](storage76-groups.csv) includes each top-level output group, age bins, byte counts and proposal totals. Rows from different sections overlap. The [compressed CSV manifest](storage76-files.csv.gz) gives one row per regular file with modification time, age, sizes, tracking status, proposal and reference keys. The [reference list](storage76-references.csv.gz) maps those keys to source paths or one-based journal positions.

## What a verdict cited

[All cited targets](storage76-verdict-targets.csv) gives each file or directory scope, method and event count. [Verdict ledger](storage76-verdicts.csv.gz) maps each to event number, task, action, critic and time. Filter by method to distinguish explicit proof from inferred links. A directory key protects descendants conservatively. Nested keys overlap, so sum only the per-file manifest. Broad links to the two desk roots are retained in the index for context. Their entire contents already have a keep recommendation.

The [decision journal](events.json) through entry 2,695 contains 276 passes, 347 returns and 108 reopenings. All 375 explicit in-scope pass proof pairs resolve to 204 distinct files. No critic's explicit proof array directly names a file in out. That directory still contains evidence reached through reports and scripts. The ledger preserves all historical decisions, including later returns and reopenings. It does not confer current acceptance.

| Method | How to interpret it |
| --- | --- |
| critic-proof | File explicitly supplied by the passing critic |
| submission | Owner proof active at that event, including prior critic proof at reopening |
| note | A path or unambiguous filename in the verdict text |
| linked | Reference found inside an associated document or script |
| linked-report | A further Markdown report links to the target |

The scanner also consults current task and excavation input paths as pointers. It cannot recover earlier versions of documents solely from recorded fingerprints. This is a static link trace through 8,493 checked-out text files including milestone records, programs and desk evidence. It handles literal paths, relative Markdown links and selected unique filenames. It conservatively falls back to an existing parent folder for partial paths. Dynamic names, generic links, ambiguous basenames, deeper chains, references inside private output copies and external dependencies can escape detection. A match may also overprotect an entire run. The checks cover explicit evidence and recorded scope, without claiming the contents of a prior run match today's files.

## Owner decision

1. **Keep** all desk visuals and evidence, including files without direct links. Keep output associated with decisions, ordinary references or a modification in the last 48 hours. The 48-hour buffer is a proposed safety margin for active sessions. The big three groups are city-loop (13.14 GB), cinema (5.53 GB) and city-review (4.53 GB). Their directory links warrant protection even where individual pictures have no separate mention. Two private coordination ZIPs totalling 1.19 GB also have references. Preserve their local restrictions.
2. **Review for private archive** the 21,356 older output paths without detected references. Start with the nominated portions of attica-review (1.781 GB), agora-check (1.002 GB), water (0.781 GB), trees (0.727 GB) and summit-review (0.724 GB). Inspect Blender drafts and source scripts with their authors first. Retain unique originals with their provenance. Use a private, access-controlled archive, preserving relative paths and licence records. Before any relocation, recheck live references and active owners, verify hashes on both copies, restore a sample and rerun the desk and affected evidence checks. Keep the original until the project owner authorizes a change. These sizes are review ceilings.
3. **Consider dropping** just 15 bytecode cache files and eight zero-length logs after owner confirmation that the corresponding source survives and no tool checks their existence. Review the `drop-review` rows in the manifest. Their 491,520 allocated bytes give little incentive to act.

All three areas had zero paths tracked in the index at scan time. A new clone alone cannot reproduce this local evidence. [Ignore rules](../../.gitignore) and [asset conditions](../../ATTRIBUTIONS.md) apply to copies and archives as well. No approval to upload archives, redistribute assets or delete evidence follows from this inventory.

## Reproduce and verify

Run at the checkout root. The [scanner](storage76.py) reads metadata in out without opening raw captures. The [independent consistency checks](storage76-test.py) compare the journal prefix, direct proof, inherited submission proof, group totals, links and retention boundaries. Each refresh writes new metadata files under a timestamped storage76-refresh directory without changing past inventories.

```sh
python3 -B docs/coordination/storage76-test.py
python3 -B docs/coordination/storage76.py --measure
python3 -B docs/coordination/storage76.py --refresh
```

To validate a refresh, pass its new directory as the single argument to the test. New verdicts, files and changes to unresolved ownership can alter the results. Review any drift before acting.
