# Where the fitted streets and excavation searches diverge

21 December 2026 UTC · slopes-dec20 · independent construction and neighbourhood returns · HEAD 87fd175 with local tree

![Six plan comparisons and two edge contacts](visuals/slopes-dec20.png)

All fifteen submissions lack an accepted upstream stage. The following findings concern the submitted scope only. Keep the successful local checks. Resolve the listed discrepancies at source and secure the preceding verdict before resubmission. For builds, include separate architecture and inhabited walks in both directions with traffic, blocked starts, route timing, lighting and planting checks. No model edits, live browser or visual certification in this review.

| Task | Brief digest | Observation and required retest |
|---|---|---|
| east-z2/build | 71d3878a | Four approaches clear in 2,643 static samples. The model labels its fitted hypothesis correctly. Resolve Beilage 4 footing and entry grades before the resident and supplier return through the bank aperture with traffic. |
| east-academy-road/build | e57d3ecf | 133 of 6,495 samples contact obstacles, first at Dipylon gate (−672.605, −786.325). Centre clear. Bound the 16 m assumption at the gate, distinguish widening phases and west ditch, and retest the constriction and apron with deliveries. |
| east-ker-burial/plan | 4b9029d0 | The modern plot witness is 291.04 m from the marker against 235 m allowed. Bound the excavation plot before using a no-infill zone. Keep the earlier grave buried and the pit position unknown. |
| east-mesogaia/plan | 1cec4c64 | Road axis misses the search centre by 270.45 m against 110 m. At X 754 it runs 602.48 m south of the water. Register the incompatible pair together and restrict 7 m to the excavated section. |
| east-eridanos/plan | b7e1bf05 | Stream axis misses the search centre by 314.33 m against 125 m. At X 754 the modeled stream lies north of the road, reversing AGO 13677. Tie an open cross-section to the road before inferring bends or revetment. |
| hills-koile-gully/plan | ca7caec4 | Five of seven surveyed vertices lie beyond 65 m from the walking axis, reaching 201.38 m. Separate later gate control and alternate local fit, then provide sections showing where two cart streams can pass. |
| hills-koile-gully/build | e93250b7 | 19,617 static samples clear at 4.6 m but peak terrain crossfall reaches 23.22%. Reconcile the 201.38 m divergence, map usable shoulders and replay two-way cart and resident movement on the chosen alignment. |
| hills-koile-convergence/plan | 2c77d255 | The 20 m combined apron centre lies 158.82 m off the walking axis against 100 m. Bound the junction independently before projecting shoulder width through the fitted gate. |
| hills-koile-frontages/build | 165b5444 | Both 1.36 m paths clear in 222 samples, terrain crossfall reaches 15.49%. Trace runoff between close eaves and the retaining face. Replay supply and household turns at both stairs after section review. |
| hills-pnyx-west/build | bc3b6c2c | Second row has 20 house contacts among 732 samples, first at (−774.310, 9.785) on the 1.68 m path. Resolve edge clearance or document a local pinch. Walk all six returns past the stair toes with traffic. |
| hills-pnyx-east-road/build | d0b25e56 | 4,053 samples clear on the 1.22 m trial, which omits the reported sub-metre constriction. Locate the pinch and drain separately from restored treads and test uphill and downhill pedestrian passing without carts. |
| hills-nymphs-road/build | 475c8ff0 | 4,437 samples clear. Terrain crossfall reaches 23.61% across 2.45 m. Separate observed cuts and modeled shoulders, then check both forks and wet-edge returns with traffic after drainage review. |
| hills-nymphs-platform/build | dfe989df | 825 samples clear on the spur. Terrain crossfall reaches 13.30%. Trace upper runoff beside C separately from a conjectural collector and replay the shrine return around the buried edge. |
| hills-kollytos-main/plan | e525dcc2 | All six vertices match stenopos. The independent roads-f041 study end misses it by 47.75 m against 22 m. Separate the alternatives beyond the local fit and supply cross-sections for the earthen branches. |
| hills-kollytos-main/build | 2e7a13a5 | 6,642 samples clear on stenopos. Terrain crossfall reaches 26.47%. Bound the alternate roads-f041 endpoint and retest shrine turns and supplier passing on both branches with traffic. |

## Independent reproduction

Run [the probe](evidence/slopes-dec20.mjs) from the repository root with Node. Its first table compares survey vertices with the current axes in metres, using the modern parking address only as a witness for the burial district. The final line checks the independent roads-f041 alternative. The path rows give ID, nominal width in metres, sample count, contacts, centre contacts, first hit and peak absolute terrain crossfall percentage. Each segment is sampled at most 10 cm apart on centre and both edges inset 42 cm, including shared ends. The capsule radius is 42 cm with feet at terrain plus 18 cm. Contacts count samples, not separate obstacles. Crossfall uses edge terrain heights across the full width, not tread or deck geometry. The screen includes fortifications, monuments, street obstacles, houses and site bases. It cannot establish continuous traversal. Gate narrowing may be intentional.

The 29 focused tests passed with the following commands.

```sh
node docs/coordination/evidence/slopes-dec20.mjs
node --test --test-concurrency=1 test/{hill-sites,eastern-studies,koile-6978,koile-load,kollytos,kerameikos-z,east-bank-reserves,east-bank-wear}.test.mjs
node tools/athens.mjs check
```

Source context and earlier holds are preserved in [eastern corridor](EAST-CORRIDOR-LOCATE-REVIEW.md), [Z2](KERAMEIKOS-ZY-PLAN-DATUM.md), [Academy](AREOPAGUS-KOTZIA-ACADEMY-PLAN-READER-20261218.md), [western alignment](WESTERN-HILLS-LOCATION-READER-20261218.md), [terraces](HILL-TERRACE-PLAN-DATUM.md), [approaches](HILLS-APPROACH-PLAN-READER-20261218.md) and [Kollytos](KOLLYTOS-LOCATION-READER-20261218.md). These are existing source readings. No new excavation registration is claimed.

```
a388c896ccbcb6af263be3d44c8fee41dd773ef5c02adfe630e94e84fb936116  src/city/hill-sites.js
b8460f5cab994ba8733d9b5328032146264463490c3c56e89973b394c30df221  src/city/kerameikos-z.js
da086c589e9d08d994c1d28ee10e5344d36e504eb99eceae0b8e7a763268aaa3  src/city/district-streets.js
1f6f32320b786a97caeeafcaffee8032b221cc028cfa02622b46d83795e09a16  src/city/athens_master_plan.js
40863a5e57ac286df2d6b82f53865cfc3ffad83bcc96f17f219a025ebdff89bd  src/city/athens_roads.js
89fecd9c6db209a3acc2d5d377864f2f40f4dd0a1b2e1bb055419bd3e9f6767d  src/city/koile.js
ea422ab68cc149800454d4eb2564f934e13ed97b52f4a21f48d70648da9f5c29  data/survey/east.json
764b7d22cd14b99817e56f2aac3f044497daf0c795221b7622e552449ba0b79c  data/survey/hills.json
41f9ab1f94f3e4f0228a1db050ac2a2348c0bc5deffe8bedf2a7062ee1a95d99  data/survey/roads.json
```
