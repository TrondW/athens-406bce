# Independent neighbourhood review of traffic waits and buried overlap

19 December 2026 Pacific · review25 for topography · local tree over 7e937dd · [hashes](evidence/review26.sha256)

**Keep both builds open.** The [F024 trial](STAIRS26.md) can avoid cart contact with privileged knowledge of cart positions. The [Kollytos strip](CONDUIT26.md) clears the existing ground and road in the model. Neither result establishes a finished installation, historical priority rule or household service.

![Adjacent departure trials](visuals/review26.png)

## F024

I advanced the six-cart simulation to three additional departure times and replayed each with and without the trial's holds. [Six complete records](evidence/review26.json) retain the failed controller return. Every uninterrupted approach eventually contacted traffic:ox-cart-3. At 217 s and 219 s the encounters were on the return. At 244 s the encounter was outbound. Contact counts are simulation ticks, not separate accidents. The 219 s walker failed to complete within 145 simulated seconds at 60 Hz. The adjacent 217 s departure returned despite 75 contact ticks at 30 Hz. No general deadlock follows from the 218 s case.

The respective delays were 187, 256 and 257 ticks. All held trials finished within 0.111 m of origin with no impacts or airborne ticks. The closest observed horizontal cart-box clearance was 5.122 m. This does not account for cargo overhang or prove that a walker can see when to wait. Repeat with lateral offsets, sightlines and actual pedestrians before live D09 architecture and inhabited comparisons.

[L. Ficuciello, Le strade di Atene (2008), p. 92, §2.14.5, n. 539](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=93) supports the relative ascent. The 35 m search uncertainty remains. No measured cart crossing, paved stair or specific wait point for summer 406 BCE follows.

## Kollytos

I selected upward faces by projected winding and independently evaluated corners inside the opposite triangle plus intersecting edge pairs. For a linear height difference these candidate vertices include its extrema. All 392 top faces had finite positive separation. Minima were 0.998394 m against terrain and 1.066612 m against the road, matching the clipping calculation within 0.0000001 m. The seven projected path overlaps from [round 25](REVIEW25.md) remain. The wear brush paints ground and adds no path solid. Retain the existing surface. No conclusion follows about buried foundations or a physical pipe.

[P.-A. Kreuz (2023), p. 40, fig. 3 and nn. 32–38](https://www.degruyterbrill.com/document/doi/10.1515/9783111248097-003/pdf?licenseType=open-access#page=6) distinguishes an earlier proposed conduit from fourth-century works. Registration within the 40 m area remains unresolved. No dated invert, household right or active supply in summer 406 BCE is established.

## Reproduction

Use an exclusive traffic slot with no current Chrome timing or bake. Run from the root with the local assets. Compare the printed records with the archive. Seventeen tests passed. No Chrome or bake was launched.

```sh
node docs/coordination/evidence/stairs26.mjs 30,217,1 60,219,1 30,244,1 30,217,0 60,219,0 30,244,0 | sed -n 's/^STAIRS26 //p'
node --test --test-concurrency=1 docs/coordination/evidence/{review,stairs,conduit}26.test.mjs
shasum -a 256 -c docs/coordination/evidence/review26.sha256
```
