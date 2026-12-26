# House D court and passage section

19 December 2026 Pacific · dgrade28 for topography · 7e937dd plus working tree · isolated proposal for agora-industrial-d/plan

**A continuous earthen fall with one illustrative tile removes the internal clay crossing.** The original section and terrain remain installed. This [trial](evidence/dgrade28-loader.mjs) changes only the in-memory D floor and pan. Keep [the plan return](INDUSTRIAL21.md) open pending independent assessment, the three dependencies and the external grade.

![Court profile](visuals/dgrade28.png)

## Evidential limits

R. S. Young, *An Industrial District of Ancient Athens*, Hesperia 20 (1951), 135–288, [fig. 11 upper, p. 204](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), [pp. 217–219, n. 98](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83), pp. 221–224. [Page 218](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=84) reports court drainage through the passage beside D5 toward the eastern road, one tile in place and gravel traces. The rest of the channel, the tile position in this study and the section below are hypothetical. Its survival count gives no original tile count. Retain separate C and D in the proposed 406 phase. Omit the later Great Drain connection, communicating door and workshop, D6 Geometric well reuse and exposed burned hollow. No new historical dating is inferred.

## Section and approach checks

The [original profile](evidence/industrial21-section.mjs) enters 24 mm above D2. Its trough is below the clay east of local x 16.811 m. In the trial at z −1.82 m the centre falls 59 mm from x 13.26 to 17.05 m, about 1.56%. The fitted tile spans 14.50–15.04 m with a 12 mm body seated on shaped earth. The earthen shoulders rise gradually from the court over 290 mm. The passage ends at the modeled clay edge. No invented pipe continues to the road.

[Mesh rays](evidence/dgrade28.mjs) at 1,001 centre points from 13.261 to 17.049 m found positive eastward fall throughout. All 1,562 paired surface and seat measurements across the tile agreed within rounding. The [tests](evidence/dgrade28.test.mjs) also repeat two-way D passage collision at z −1.91, offsets ±20 mm and the three street stops at 30 and 60 Hz. Centred passage legs take 82 and 163 frames respectively, with no contacts. The narrowest centre interval remains 9.40 mm near x 17.23. Offset wall contact persists. This tests the existing walker support and collision path. It does not show a dry or accessible outlet. [Installed terrain](ACCESS20.md) obstructs D5 and the eastern run. Recheck merged terrain, risers and retaining edges, bearing, lateral runoff, normals, illumination and D09 matched moving field views before installation. No Chrome, bake or approval.

Run at checkout root with Node 25.

```sh
node --test docs/coordination/evidence/dgrade28.test.mjs test/industrial-access.test.mjs
node --import ./docs/coordination/evidence/dgrade28-loader.mjs docs/coordination/evidence/dgrade28.mjs
node tools/athens.mjs check
```
