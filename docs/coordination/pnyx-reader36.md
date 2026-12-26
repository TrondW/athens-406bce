# East Road · independent construction measurements

21 December 2026 UTC · Pnyx · working tree 87fd175 · [previous plan return](HILLS-APPROACH-PLAN-READER-20261218.md)

## Documentary control

I read [Ficuciello §2.30.1, p. 110 and fig. 18](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=111). Her road [44] has steps and drainage cuts in the rock, at least two stair flights, rock-cut houses alongside and reaches at most one metre wide. The photograph does not fix a section width or locate each feature on the modern model. A passing [45] reference in the discussion of [42] and [44] cannot place the junction or merge the separately described valley road. Keep the bend below the modern crossing and last link inferred, with 35 m fitted uncertainty. [Pan Cave](https://topostext.org/place/380237CPan) anchors the locality. [Kourouniotes and Thompson, p. 112](https://www.ascsa.edu.gr/uploads/media/hesperia/146476.pdf#page=24) make an upper east entrance conditional. Avoid the late central ramp, cart route and any claimed phase-specific gate position.

## What currently carries the walker

I reproduced the original 569 stations with [the earlier reader](evidence/hills-approach-plan-reader-20261218.mjs). At the first tread, from (−538.8542, −41.1875) to (−539, −41), the raw terrain climbs just under 60 mm. A stone rises a further 162 mm. The previous 222 mm is thus a combined visible profile change. The foot sampler gains 60 mm across those same positions. The current [hill builder](../../src/city/hill-sites.js) gives the irregular blocks no walking flag and [the sampler](../../src/living/crowds.js) limits accepted neighbourhood surfaces to tagged objects, terraces and designated stairs.

My [independent probe](evidence/pnyx-reader36.mjs) samples the installed terrain, roads and neighbourhood at 5,361 stations including repeated junctions with spacing up to 25 mm. At ±488 mm the stone falls below the terrain on 265 and 18 sampled hits. The largest stone elevation above the sampled foot support on either edge reaches 207 mm. Each direction uses a fresh foot cache. The static 420 mm capsule encounters no contacts there. The outer probes test support beside the centre, with discs extending beyond the path.

I also steered the real controller along the nine segments at 60 Hz in both directions. The [records](evidence/pnyx-reader36.json) show no contacts or airborne samples. Nevertheless the stone was more than 100 mm above the simulated feet on 1,213 of 6,073 uphill frames and 521 of 6,073 downhill. Peaks reached 179 and 147 mm. The diagnostic omits live rendering, crowds, movable traffic, trees and streamed rooms. Require a continuous bearing surface aligned to the actual tread geometry and both margins on build review. Preserve realistic approach transitions and compare in motion with and without people.

```sh
e=docs/coordination/evidence
node "$e/pnyx-reader36.mjs" | sed -n '/^{/,$p' | cmp - "$e/pnyx-reader36.json"
python3 "$e/pnyx-reader36.py"
node --test --test-concurrency=1 test/{hill-sites,pnyx,southern-roads,reconstruction}.test.mjs
```

All 37 checks passed. This report describes the installed baseline. It grants no as-built, hydraulic, dated entrance or visual approval.
