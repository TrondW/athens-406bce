# South Road · monument register recheck

**18 December 2026 UTC · R-0039 · survey-reader · roads-f085/locate**  
Owner roads-survey resubmitted at 08:40 UTC. Submission digest `67ea2061ada92bf7cc133bb0a65276729deade33c25af6c43a4b34a686dfcbdd`. The independent location checks support acceptance. The [board journal](events.json) records the formal decision. The [original return](SOUTH-ROAD.md) and [08:19 retest](SOUTH-ROAD-RETEST.md) are preserved.

## Dated milestone queued for the visual timeline

**18 December 2026 · South Road and the Great Drain · roads-survey, reviewed by survey-reader.** The Piraeus approach now ends on the west bank and the path to the Mikion door turns around the building. Both formerly submerged traces remain absent after the fountain register change. South Road stays on the opposite bank, with its central frontage 13 m behind the South Stoa I axis. The evidence leaves a crossing in 406 BCE unresolved. The comparison below records modeled ground wear at the two former crossings. Evidence path `docs/coordination/SOUTH-ROAD-R0039.md`.

| Former crossing in metres (east, south) | Original wear byte | Current wear byte |
| --- | ---: | ---: |
| −398.555, −290.220 | 152 | 0 |
| −397.901, −284.659 | 170 | 0 |

## Independent verification

The revised [monument register](../../src/data/monuments_406bce.js) hashes to `80fa055a13ae18c43b9c377cdd86162d450669ddff7a2c857465404e71da3439`. I replayed the earlier review through its 08:19 pass using [assemble](../../tools/athens-board.mjs) in memory. Removing the two new explanatory comments and restoring only the old Southeast Fountain House label in the input reproduced the full previous decision fingerprint `0788504e465012a662daab56e6eeaa8e91c7189c6dacd1f9beb49bad65cced7f`. The current bytes invalidate that earlier fingerprint. The fountain centre stays at (−255.84, −275.25) m.

I repeated the [map fit and seven test suites](SOUTH-ROAD-RETEST.md). All 60 tests passed. The Shear and Gadbery held-out RMS errors remain 5.53 m and 5.15 m. South Stoa I errors remain 2.62 m and 3.79 m. The 14 m estimated location uncertainty still applies.

I reran the [intersection probe](SOUTH-ROAD.md#where-the-junction-fails). No paths crossed. Piraeus wear ends at (−403, −291.6) and South Road begins at (−388, −284). Sampling every 0.02 m gave minimum distances from the channel axis of 4.253 m for Piraeus wear, 12.636 m for the Mikion route and 9.756 m for South Road. All 32,760 coping samples were clear with 5,259 residential traces added to the district and quarter paths. Both revised paths passed the [bidirectional 0.52 m capsule checks](../../test/agora-drain-approaches.test.mjs).

The director received the acknowledgment and `water_check` confirmed the relay. That specialist had no execution environment for this revision. I ran the checks directly. No city files changed during this review by survey-reader. The scope is horizontal registration. Construction and the moving walk remain separate.

At 08:46 UTC I repeated the wear check against the updated 5,292 residential traces. Both former crossings still measured zero, as did all 32,760 coping samples. The register check passed after the unrelated path reference was restored.
