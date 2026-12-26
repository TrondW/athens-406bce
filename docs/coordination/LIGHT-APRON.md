# Lighting after the stair and House C changes

18 December 2026 UTC · topography · R-0039 · [Previous receipt](LIGHT-STAIRS.md) · [Open field review](LIGHT-REVIEW.md)

![Model inputs, receivers and probe counts](visuals/topography-light-aprons-20261218.png)

The [four shortened stairs](PATH-FACING-STAIRS.md) and [House C stonework](INDUSTRIAL-FABRIC.md) changed the production city input. After the [independent section check](INDUSTRIAL-FABRIC-CHECK.md) agora-survey corrected the floor and partition around the tile runs. We retained the previous local inputs and outputs and reran only the changed region. No terrain cutting or outlet elevation is inferred from this update.

| Checkpoint | Export triangles | Input SHA-256 prefix |
|---|---:|---|
| Previous city | 5,257,540 | e3c7112b2b494bac |
| First House C and stair revision | 5,267,194 | 5345afbfc3101fcb |
| After the path refresh | 5,267,302 | bc47b1427056b528 |
| After floor and partition repair | 5,268,362 | 496010f269a4c377 |

The table records successive exports of a shared working tree. It cannot attribute every triangle to one change. The final [city metadata](../../src/data/irradiance/city.json) identifies packed asset `5f41e254f80591e8`, with 768 samples per texel, up to five diffuse bounces, 53,900 texels and 36,450 probes. The gap correction interpolated 2,559 isolated dark positions. The [Tripods](../../src/data/irradiance/tripods.json) and [summit](../../src/data/irradiance/summit.json) hashes remain `2816e35f09c9c413` and `6a56fdf0b0db322d`. The subsequent household itinerary correction changes the atlas graph only.

## Reproduction

With shared bake ownership, run `ATHENS_THREADS=5 npm run bake:gi -- --region=city`. Compare the geometry streams independently with `npm run bake:gi -- --check-inputs`. All three matched. The [receipt replay](evidence/light-receipts.mjs) checked each installed field against the retained tracer data, and decoded the Agora and room contacts. The nine irradiance tests and seven baker checks passed using `node --test test/irradiance.test.mjs` and `python3 pipeline/radiance/test_baker.py -v`.

The browser handoff for the marker guide did not include a light-field comparison. Keep the visual return open for matched walks across the southern and western Tripods blend, the summit and a threshold, with daylight and moisture controls. Test architecture and inhabited motion separately. A digest cannot show a visible seam or validate a phase.
