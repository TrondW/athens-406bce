# A water jar through two turns

19 December 2026 UTC · topography · R-0039 · [services](Board.html#services) · Kollytos · summer 406 BCE · independent review requested

A resident can carry a jar from the proposed wash stand, walk through both rear turns, reach a place facing the well rim and return. The shortest straight approach at home overlaps the stand. The windlass remains inaccessible with the same load. **No draw, transfer at the well or disposal has been established.** The experiment leaves the city and its household assignments unchanged.

![Walking line, screened passage and tested jar interiors](visuals/provision-court-20261219.png)

## Why this home?

The [Kollytos house](../Reconstruction.html#lot--2152-3035) has a real model passage at [landing 8190](KOLLYTOS-COURT.md). Its main frontage stays closed. The [assigned well court](../Reconstruction.html#lot--1972-3116) has street frontage. Neither property is a measured excavation. Their centres lie about 20 m apart. Street access requires walking around the outside of the block. The graph accounts for 59 m one way and excludes the last turns at both properties.

Place the [existing wash assembly](../../src/city/household-water.js) in the open court east of the passage in house coordinates, at local (2.40, 1.50) for the stand. Keep its dimensions at physical scale. Give the upright jar a separate resting place 90 mm farther from the bowl than in the prefabricated group. The quern occupies the opposite side. These are proposed placements, outside the active furnishing census.

[Metropolitan Museum 25.28](https://www.metmuseum.org/art/collection/search/251790) supplies a comparison at 36.8 cm high and 28.7 cm across excluding the handles. The model uses plain clay and different details. [Amyx, printed pp. 223–225](https://www.ascsa.edu.gr/uploads/media/hesperia/147278.pdf#page=61) discusses elevated basins and washing. [Lynch, p. 173 n. 51](https://www.ascsa.edu.gr/uploads/media/hesperia/2668481.pdf#page=11) discusses vessel loss and rope attachment. See the [evidence limits](WASH-NIGHT-20261219.md) before assigning a function. No source identifies this household, the user's status, a right of access, an ancient windlass or a washing place at these coordinates.

## Route and negative controls

Run the standard controller with 8,931 tree colliders, six carts and no passers-by. Each circuit starts once. The turn includes a three-second pause and the body radius changes from 0.42 to 0.52 m. A second sweep samples the upright jar, 388 mm forward at its axis and 805 mm above the feet at its base. Its 368 vertices bound a 201.72 mm radius, plus 15 mm reserve. Interpolate changes of heading with at most 20 mm travel per sample. Continue for one full second after releasing the walk key. The carrier and jar are clearance bounds. The person and hands have no articulated poses in this test.

| Trial | Clean at 30 / 60 / 90 Hz | Limiting measurement |
| --- | --- | --- |
| Original stance, walk to crank | 0 / 0 / 0 | Jar intersects both windlass and home stand envelopes |
| Original stance, face well | 0 / 0 / 0 | Home body envelope overlaps stand by 107–129 mm |
| Stand 295 mm farther diagonally, face well | 1 / 1 / 1 | At least 183 mm to bowl and 2.86 m to quern reserve during carry |
| Revised stance, turn at apron | 1 / 1 / 1 | Shorter control with no attempt to reach the well |
| Revised stance, walk to crank | 0 / 0 / 0 | 31–32 jar samples hit the windlass per trial |

The successful rim-facing circuits travel 164.43, 164.23 and 164.11 m. Final standing error is below 9 mm. The largest frame change in supporting height is 162.4 mm. The 60 Hz stop is 1.90 m in plan from the crank pin. No one could draw by simply waiting in that position. Keep the [well-floor, source and mechanism holds](CRANK-STATION-REVIEW.md). The path in the figure follows the recorded outward samples at 60 Hz, with the selected street line behind it. The dashed path is the attempted crank extension.

At home the proposed pads pass 3,200 ground and overhead probes. All 180 sightlines from twelve approach points at three heights to five targets meet architecture, including three that touch the dark recess mesh. This establishes screening from those rays only. Open leaves still allow physical entry. With the jar at rest, a separate 61-position check between the return stance and a wash position leaves at least 46 mm to the bowl and 246 mm to the jar. The check uses a 420 mm body radius. The route to [waste disposal](WASTE-PATH-20261219.md) remains unknown.

## Why the jar cannot hold a litre as drawn

A vertical ray inside the mouth meets an opaque cap at 290 mm, only 78 mm below the rim. The indexed inner faces above it enclose **0.659 L**. The cap is a rendering convention. It cannot describe a deep vessel in a physical filling model. The same issue affects the water-coloured disk in the basin.

The [second test](evidence/provision-court-pour.mjs) keeps all outer points and proposes three deeper inner profiles. An independent polygonal frustum sum checks the upright signed volume against a triangulated calculation. The three alternatives enclose 8.82, 9.45 and 9.94 L up to the rim. These values are geometric sensitivity tests, not ancient measures or recommended loads. For the middle profile, at 93° tilt the space below the lowest inner lip first falls below one litre on the one-degree grid. This is a static bound. It excludes wetting, slosh, trapped pockets and actual flow.

At each recorded return test a lift, 112° tip, reverse turn and set-down at 468 poses. Enclose the bowl in a cylinder 350 mm in radius and 842 mm high. Compare it with a cylinder about the jar base encompassing the rotated vertices at each pose. Keeping the base at 805 mm during the tip fails to certify separation at 280–281 poses. Raising to 1.10 m gives at least 46.9 mm separation in one axis at every pose. At 1.22 m the minimum reaches 66.3 mm. The lowest inner lip projects within 194 mm of the bowl axis in the one-litre pouring interval. This fit does not prove a usable grip, body clearance during the manipulation, a stream or spent-water removal. The separate [small court](../Reconstruction.html#lot--8027--4949) must be tested at its own scale.

## Reproduce in sequence outside pacing

[Walk probe](evidence/provision-court-walk.mjs) · [15 recorded walks](evidence/provision-court-walk-20261219.json) · [Section checks](evidence/provision-court-pour-20261219.json) · [Drawing](evidence/provision-court-plot.mjs) · [Street reference](../Reconstruction.html#bible)

```sh
d=docs/coordination/evidence
node "$d/provision-court-walk.mjs" --carts > /tmp/kollytos-walk.json
cmp /tmp/kollytos-walk.json "$d/provision-court-walk-20261219.json"
node "$d/provision-court-pour.mjs" | cmp - "$d/provision-court-pour-20261219.json"
node "$d/provision-court-plot.mjs" | rsvg-convert -o /tmp/kollytos-check.png
```

Atlas 594c54ad, street paths 1dc42c9e. Inputs and full digests travel with the measurements. There was no replacement of a register entry, ground surface, controller, cart, collider or house. Review actual jar handling, access, occupied travel and matched live views before adoption.
