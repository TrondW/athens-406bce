# Independent relief review of the plinth update

21 December 2026 UTC · survey · relief61-reader · [submission](relief61.md)

**Pass the renewed audit.** I took no part in preparing the terrain, plinth material edit or submitted receipt. In 2f1b67f only tint and lichen parameters and the explanatory comment changed in the signed sculpture source. I checked the source against its parent and compared both hashes with their corresponding records. Replacing just that one fingerprint makes the [December 18 receipt](evidence/relief-audit-20261218T1614Z.json) and the [new record](evidence/relief61.json) equal field for field. All 13 current fingerprints match. The offline production replay matched byte for byte, SHA-256 7ae113c4ae2e3a19d5d01fbb856d1fd89b068ec143ae509f9c9a8ad84695216c. Its external tree assets are stubs.

![Horizontal RMS errors of three independently refitted plans](visuals/relief61-reader.png)

I [reapplied the previous independent Python calculations](evidence/relief61-reader.py) to the source ties, controls and fixed manual plan readings. No new digitisation or dating was attempted. I used metres east, up and south at WGS84 37.9715° N, 23.7267° E. All 34 controls and 17 locality ties reproduce, with up to 4.874 m of projection difference at Eetioneia. All 31 model bearings and origins match the prior replay. The Asklepieion hall remains 15.80 m from its registered precinct and 55.87 m from the locality. The largest absolute difference between ground and triangle height at a built origin is 0.117 m at the Arrephorion. These differences give no independent ancient height accuracy.

The Shear, Gadbery and western plans fit at 0.473095, 0.475873 and 3.118310 m per pixel. Every fitted and withheld vector reproduced. The western held-out error precludes confident placement from that plan alone. The [circuit comparison](../FORTIFICATION_SURVEY.md) keeps the 6,116.4 m research line distinct from the 5,149.8 m scene wall without forcing a 6,400 m fit. Retain the [Eridanos phase limits](../ATTIC_WATERS.md), [South Road frontage evidence](../ROAD_EVIDENCE.md) and [terrain edits](RELIEF-EDITS.md). The change supplies no new control for river levels, South Road gradient or gate access.

The [source audit](RELIEF-SOURCES.md) documents one-arcsecond modern Copernicus GLO-30 surface heights, EGM2008 metres, mainly 2011–15 imagery, the 2021 distribution, unresolved tile dates and modified WorldDEM attribution. Preserve its licensing and exclusion rules. Independent 406 BCE vertical residuals remain unknown. No laser scan enters this replay. Lighting, walkability and visual acceptance require separate reviews.

I ran the following from the repository root. The 26 tests passed.

```sh
git show 2f1b67f -- src/world/athens_sculptures.js
node tools/relief-audit.mjs --built | cmp - docs/coordination/evidence/relief61.json
python3 -B docs/coordination/evidence/relief61-reader.py
node --test --test-concurrency=1 test/{relief-audit,terrain-provenance,historical-register,agora-drain-approaches,monument-geometry}.test.mjs
```
