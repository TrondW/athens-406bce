# Vourvachi candidate critique · 21 December 2026 UTC

Eaststreets, independent of the candidate author. This is a pre-installation critique only. No approval of F010 or change to shared sources.

## East and west

I compared [the patch](evidence/vour37.patch) with [Ficuciello §2.8 p. 81](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=82), including the preceding discussion of [9]. The southern intersection is a relationship. The 3 m local passage has at least six principal surfaces, with the oldest reaching at least the early fifth century BCE. Keep the west strip open as a possible footway. The later domestic structure reused an earlier curb on the **east**. Neither that earlier edge nor a raised western walk is dated to 406. The fourth-century BCE central brick channel must stay out. The correction reflects the source. The whole fitted length and gateways still require separate evidence.

I ran node docs/coordination/evidence/vour37.mjs with the traffic slot released. Standard output reproduced [the receipt](evidence/vour37.jsonl) byte for byte. Both camera-free controller legs fail. The outbound leg recorded 6,323 updates, 60 airborne and 3,263 house contacts. The return recorded 5,641 updates, 15 airborne and 670 ledge contacts. Trees and the other obstacle class also impede both directions. These walks use a study alignment in the default scene with moving carts and no people or animals. The patch changes no geometry. Preserve both misses as build issues.

## Why installation needs coordination

Git apply --check succeeded. [The native replay](evidence/vour37-impact.py) made F010 location stale, plan, build and review waiting. It saw 39 signed direct dependencies at first inspection. Native per-find scope alone understates desk impact. The desk signs whole input files and preceding task digests.

I then ran python3 docs/coordination/evidence/eastcheck37.py at the repository root. This independently applies the patch to disposable copies, loads the candidate reconstruction and calls the unchanged board assembly twice against one in-memory event snapshot. The callback supplies actual SHA-256 hashes from the three candidate files and ordinary fileHash for everything else. It writes no events. See [observed differences](evidence/eastcheck37.json). At this second snapshot 44 direct signed tasks referenced the survey. Of these 38 would go stale and six submissions would retain review status with a blocking issue. Four further accepted tasks would go stale through dependency edges, namely the K and K-well plans plus South Road build and period review. Three additional F010 stages would wait. The count changes as the desk moves.

Keep the correction isolated until a coordinated installation window. Recount the live dependencies and reserve the survey, register, ROAD-LOCATE and export owners together. Preserve old signed files as evidence. Install the three edits together, refresh history with npm run history:build, reconcile F010 through reconstruct in order, and recheck the desk. Submit affected tasks again through the normal desk process only after checking the actual changed evidence. Review locations before plans, then dependent builds and reviews. No silent digest migration or approval by the patch author. A future change to per-record signatures needs its own review and compatibility proof. The old source should remain flagged as erroneous until corrected.

The current checkout passed 60 tests across athens-board, city-history, historical-register, reconstruction, southern-roads, survey-corridors and survey-fortifications. This does not certify the patched export. Both disposable copies were removed.
