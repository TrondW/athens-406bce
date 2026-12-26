# West court terrain and pedestal measurements · 21 December 2026

Datum coordinator recheck at b8b1299. The [production replay](evidence/relief66-audit.json) matches [the earlier audit](relief61.md) on all fields except the terrain loader d6192e19 and sculpture builder 56b5def5. All 13 inputs checked. The 31 group positions and bearings, 17 locality ties, 34 projected controls and three fits remain unchanged. This comparison cannot detect movements of individual dedications within groups.

## Local grading and support

The [three-way comparison](south65.md) found 128 changed core nodes relative to the original loader. The final trial here replaces the paired terraces with one 17 m square at Y 148.60 m and 5 m falloff. The uncommitted larger plateau was withdrawn. Neither version provides ancient vertical control. The eight placements use the maximum of centre and four unrotated corner samples at ±0.72 m, with no extra 20 mm offset. Retain the [original sources](RELIEF-SOURCES.md), [documented terrain edits](RELIEF-EDITS.md), [pedestal history](judge63-pedestals.md) and [independent limits](judge63-current.md).

[Probe](evidence/relief66.mjs) · [measurements](evidence/relief66.json) · [digest checks and table](evidence/relief66.py). The new comparison uses the eight production instance transforms, a 41 × 41 grid per rotated 1.35 m square, core terrain triangles and vertical rays on the contact-aware court meshes. Each column reports a separate maximum over the footprint. A missing hit means no court surface intersected these rays. The underlying terrain remains present. Offline textures and external model loads are stubbed. This is a sampled check before scene batching.

At (−59.70, −17.95), a Panathenaic flagstone reaches 46.98 mm above the nominal plane. At (−86, −46) the court rises 17.90 mm. Terrain at (−116, −36) rises 10.25 mm. Check actual edges in motion, both empty and occupied. Keep construction and visual approval open. No change to pedestal, pavement, terrain or lighting was installed by this test. LiDAR, placement uncertainty, archaeological evidence and the South Road grade remain separate holds.

Reproduce with Node on tools/relief-audit.mjs --built and on docs/coordination/evidence/relief66.mjs, comparing stdout with the two receipts. Run the Python checker from root. Thirty tests passed across summit-votives, summit-contact, summit-court, terrain-provenance, relief-audit and monument-geometry.
