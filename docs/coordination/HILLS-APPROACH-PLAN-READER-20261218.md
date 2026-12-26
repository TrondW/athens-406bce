# Independent western approach plan review

18 December 2026 UTC · datum-audit-reader · construction charter · R-0039. Three native *plan* stages reviewed independently of the preceding accepted horizontal corridors and the road-survey plans owned by the separate plan reader. No prior authorship, no geometry edits. **Return all three:** missing archaeological edges/upper drainage and distinction from conjectural surfaces. A nominal clear route is not sufficient evidence for an accurate construction plan.

![Native approach top profiles and sample counts](visuals/hills-approach-plan-reader-20261218.png)

## Sources and method

[Ficuciello §2.30.1 pp. 110–111 fig. 18](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=111) distinguishes surviving rock-cut treads and water channels, narrow reaches, adjacent house rock cuts and an inferred connection through the modern intersection. It gives places under a metre wide and more than one ascent flight, not a constant section or dimensioned 406 risers. Her proposed entrance across phases does not license later assembly ramps.

[Ficuciello §2.32 p.117](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=118) describes the saddle through the two hills: northern rock-bank trimming, wheel traces, adjacent sacred access, and rock-cut runoff near the earlier sanctuary ascent. The proposed collector continuation and westward fork are inferred, not excavated stratigraphically or fixed to 406. [Lalonde 2006 pp. 84–86 fig. 3](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=4) independently relates rock-cut stair C, path D and two north-side rock-cut horoi. Their lettering, dating and exact boundary implications are a separate phase task.

Compared to the actual native hill geometry from `buildHillSites(heightAt)`, surveyed line coordinates, declared widths and current city obstacle layout. The earlier [location review](HILLS-APPROACH-LOCATION-READER-20261218.md) confirmed relative orientation and control distances, not ancient grade. Vertically raycast actual model stones at intervals ≤0.24 m along the centerline and both near-edge offsets of ±0.4 width. Counts include repeated segment junction samples. Sampled top is the greater of raw modern modeled terrain or stone top, and sample-to-sample rise is a **proxy**, not measured archaeological riser or actual collision trajectory. Tested nominal .38 m half-box on the centerline against the actual city obstacle register. All three had zero overlaps; not proof of a dynamic clear walk, actual terrain cuts or safe stairs. Existing paint-only path traces, broad corridor reserves and historical slope constraints are distinct from solid geometry.

## Pnyx East Road: return

The 133.63 m model route has four tread runs added as illustrative blocks, with the adjacent first two contiguous. It remains a constant 1.22 m declared width, without a marked local <1 m pinch or channel. Its limestone group has 10,848 vertices. Center stone hits 281/569; all hit tops are at or above sampled terrain, while 29 near-edge stone hits are below terrain. Max sampled crossfall 18.80%, largest center sampled change 0.222 m at an approach transition, and segment grades range from 7.31 to 24.19% uphill. No level, exact stair count or cart access follows. Preserve the hypothetical final connection; location approval had already reserved the distant assembly endpoint rather than certify the doorway.

**Retest:** distinguish surviving near-Pan rock treads, cut drain and narrowing from reconstructed flight lengths and undetermined endpoint. Mark unlocated constriction if its exact coordinate is unknown rather than inventing exact width throughout. Plan a plausible surface runoff exit with no later paved or Phase III ramp. Measure both edge directions and the .222 m transition on current finished surface/collision separately. The plan should not imply a measured archaeological slope.

## Nymphs–Pnyx road: return

146.98 m, nominal 2.45 m broad saddle connection. Its limestone shoulder blocks have 7,872 vertices: 0 of 622 center stone hits, 202 near-edge hits including 63 below terrain, showing genuinely discontinuous edges. Centerline obstacle register is clear. The modeled sample crossfall reaches 28.13%, segment grade ranges −3.28% to +21.74%. The existing plan conflates loose shoulder blocks and cut rock traces; it does not distinguish reported wheel wear, north-side cut bank and later western route from the conjectural local earthen track. An unstratified wheel trace does not justify importing lower-Koile cart ruts or designating the whole road a cartway; explicitly acknowledge it as a documented but phase-uncertain observation.

**Retest:** distinguish north rock cuts and the observed wheel traces from trial 2.45 m width and generic shoulders; relate the upper precinct channel to a probable but not established runoff direction with unregistered outlet; preserve unresolved forks and no later gate. Provide dated plan/section, both edge checks at maximum crossfall without assigning ancient grade or requiring speculative full cart access.

## Zeus precinct access: return

27.0 m approach, width 1.32 m; stone group 3,552 vertices. 77/119 center hits, no center tops below raw terrain. C section has 19/19 center hits and 17/38 near-edge stone hits below terrain; D section 56/56 center hits with all sampled near-edge stones above terrain. Largest sampled center change 0.0963 m and crossfall 12.18%; not ancient riser heights. The two separate modeled horos blocks reproduce the previous relative position review and omit speculative lettering. The model declares an open upper runoff course but neither cut drainage section nor outlet is traced. The watercourse is material evidence at the ancient approach, irrespective of the unresolved downstream collector.

**Retest:** show the known upper runoff cut, its relation to C and D and unknown endpoints separately; provide local grade/outlet assessment without inventing a collector or channel invert. Restore readable stair margins in the actual surface; verify both approaches at foot height. Retain the two markers as relative rock remnants, no reconstructed inscription or assumed boundary.

No approval of build, phase, lived movement, lighting, or actual ancient terrain. No Chrome reservation was used because the parent agent is coordinating browser capacity; the missing plan evidence is substantive without it.

## Reproduction

[Read-only probe](evidence/hills-approach-plan-reader-20261218.mjs), [JSON receipt with eight fingerprints](evidence/hills-approach-plan-reader-20261218.json), [plot script](evidence/hills-approach-plan-reader-plot-20261218.py).

```sh
node docs/coordination/evidence/hills-approach-plan-reader-20261218.mjs >/tmp/hills-plan-reader-repro.json
cmp docs/coordination/evidence/hills-approach-plan-reader-20261218.json /tmp/hills-plan-reader-repro.json
node --test --test-concurrency=1 test/hill-sites.test.mjs test/pnyx.test.mjs test/southern-roads.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

Reproduced byte-identically. All 37 affected tests passed; board and excavation checks clean, scoped whitespace check clean. Plot inspected full-size and milestones verified. No source files changed, no subcontracted review.
