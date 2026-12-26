# Western gates pass the registration and movement review

20 December 2026 Pacific · west-reader36 · independent survey critic · Athena over 87fd175 · west-gates submission 6a8e6512d84b

The [resubmission](west36.md) resolves the [missing returns](GATE-BANK-RECHECK.md). **Pass the fitted relationship of the gates, road, Eridanos and Z2 and the tested player routes.** No authority for a measured Z2 plan, a ford, flood safety, frame-rate or city-scene acceptance. Reopen if new bank or plan evidence conflicts, or if changed geometry or the walking controller breaks this fit.

![Matched walk distances, static probes and slow frames](visuals/west-reader36.png)

## Challenge to the archived movement evidence

The matched WebGL 2 records at 15:15 and 960 × 540 predate the two changes to curbside-stalls.js. Gate 33's earlier manifest missed this transitive input. I checked all 45 current hashes, the terrain core 7a2c4490 and macro c53ed3ac, and the new launcher c0f7bbbb. I checked both [quiet](evidence/stride33-match0.json) and [populated](evidence/stride33-match1.json) traces against the current controller targets. The court turns occur at samples 176 and 162 and the submerged channel turns at 62 and 59. All 860 recorded poses are grounded, with no contacts, missing targets, recorded page errors or GL errors. Maximum final gap is 204.24 mm within the 240 mm live tolerance. These are existing live captures, with only spot console inspection and no complete resource audit.

I independently reconstructed the former station source c5359a43f1a6 in memory and tested it against be98e73aa5ba. For each layout the [reader](evidence/west-reader36.mjs) restores the full neighbourhood floor, 9,194 stair instances, 3,926 terraces, street solids and trees. Each recorded segment was sampled at most 25 mm apart, then offset 100 mm to either side. Static collision tests used the interpolated feet, 420 mm radius and 1.72 m height. The [two results](evidence/west-reader36.jsonl) agree on every route and on a digest of probe coordinates, collision responses and sampled ground heights, 1c359a4abac6. No hit in 24,150 probes per layout. The nearest station centre remains 698.467 m away. This tests local clearance, without simulating crowd trajectories or resampling performance. The largest separation between instantaneous floor and recorded damped feet is 62.7 mm. Retain that distinction when comparing support heights.

The current four sets of seven Node walks, including the expanded floors and moving carts, reproduce the saved returns at their logged precision. All 142 intervals over 100 ms across the matched live circuits remain a performance concern. Do not transfer this pass to pacing or scene review.

## Survey limits

Replaying [the independent position check](evidence/bath33gate.test.mjs) over six fit controls and five withheld controls gives 6.550 m RMS, 6.849 m at Sacred Gate. The sheet scale is 1.73416 m per unit at −0.511° in east/south axes. WGS84 origin 37.9715° N, 23.7267° E, zero datum, X east, Y up and Z south. Keep the walking ring distinct. The provisional house origin is about 23.02 m from the Z locality. The early river is north of the road in the cited [dated comparison](GATE-BANK-RECHECK.md). Retain the unresolved lateral channel, disputed canalization, repairs around 420 and later 394 plan separately from 406. The approach verge is 5.818 m for Sacred Reach and 0.978 m including the collector after bank allowance. The [register](../KERAMEIKOS_Z.md) gives 47.08 m simulated stage over 46.29 m bed at the curtain. The submerged route samples the bed only. The four measured jamb crossings leave over 0.47 m after capsule allowance at the mid-plane. Closed rooms, exact plan, height and archaeological flood line remain unproved.

## Reproduce from the root

Run each layout in a fresh process. Compare lines beginning with west-reader36 against the archived JSONL. The plotting script checks equality of both stored results before drawing. The 41 focused tests passed.

```sh
shasum -a 256 -c docs/coordination/evidence/west36.sha256
node docs/coordination/evidence/west36.mjs
node docs/coordination/evidence/west-reader36.mjs
node docs/coordination/evidence/west-reader36.mjs --prior
python3 docs/coordination/evidence/west-reader36.py
node --test --test-concurrency=1 docs/coordination/evidence/{bath33gate,stride33-gates}.test.mjs test/{fortification-survey,kerameikos-courts,kerameikos-z,riverbank,sacred-way}.test.mjs
node tools/athens.mjs check
```
