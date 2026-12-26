# Piraeus · the width of eight rooms

19 December 2026 UTC · topography · R-0039 · [Services](Board.html#services) · [open the room study](Gounari-20261219.html#room-7) · [source analysis](STOA-SOURCES-20261219.md) · [unplaced record proposal](STOA-REGISTER-20261219.md)

The room sequence is usable in a local drawing. A fitted waterfront warehouse is still out of reach. Select the easternmost room, move west, and toggle the late evidence. Rooms 6 and 7 are both broad. A regularly repeated shop and storeroom pair would erase that observation. Summing eight rectangles gives a nominal 111.245 m² before circulation or equipment. The decimals preserve the arithmetic. They express no confidence in a net floor area or grain capacity.

![Reconstruction worksheet of eight rooms from the east](visuals/provision-stoa-20261219.png)

## What the controls test

1. [Measured room pairs](Gounari-20261219.html#room-1). The Greek [ADelt 61 (2006), B1, pp. 199–201, especially p. 200](https://www.searchculture.gr/aggregator/digital-files-from-preservator/file/689e0ffbd012f719da97e2a6#page=220) gives the east start, room counts, widths, floor remnants, construction and relative offsets. The eight second dimensions are read along the row. At 0.55, 0.60 and 0.65 m per divider the totals are 26.60, 26.95 and 27.30 m. The printed 27.20 m exposure need not bound complete spaces. Width sensitivity, common front or rear alignment and an arbitrary east origin are diagram choices. The straight lines represent intervals, including gaps in preserved masonry. Roman remnants and the final union of 7 and 8 appear on request only. The hatching identifies spaces, with no claim to the extent of a floor.
2. [Construction](Gounari-20261219.html#masonry). Do not carry the 3.40 m three-course foundation T4 to roof level. Its lower base above measures 3.10 m. The T1 course of 0.60 m sits on a 1.30 m footing. Compare these separately. Their face offsets, finished elevation, bond dimensions, dividers' footing widths, doors and roof loads remain unresolved. The suggested road along the north comes from stone bedding. Keep the contrary south reading in [AGO 4937](https://chronique.efa.gr/?id=4937&r=report) visible in the source notes.
3. [Portico](Gounari-20261219.html#portico). T13 is a Classical foundation measuring 1.90–2.00 m across, traced for 9 m. Testing the reported 4.50 m separation against three parts of a nominal 1.95 m width gives three hypothetical positions. The bands share a drawing centre only. The probable Roman course T10 about 3.90 m out, described above T13 along its inner edge, gives no independent reference to a measured column line. Its hatched overlay deliberately shows the ambiguity. Depths relate to modern pavement.
4. [Shoreline](Gounari-20261219.html#shore). The [two locators](evidence/harbour-supply-locators-20261219.md) differ by 11.06 m and land 73.48 and 63.43 m inside the project sea. The geodetic cross-check gives 75.62 and 65.57 m. The inset uses the local line through the project's three eastern vertices. Neither projection gives a location warrant. [ADelt 55 p. 95](https://www.searchculture.gr/aggregator/digital-files-from-preservator/file/689e0fadd012f719da97e298#page=111) gives Gounari 5 despite the reference to 3 in ADelt 61 p. 200. No duplication, forced alignment or projected city gate follows. The [Steinhauer reading](https://doi.org/10.1017/9781108614054.017) belongs in a separate hypothesis. Its five pairs would exceed this exposed length by 2.80 m even without partitions if all were complete across the frontage.

## Reproduce and review

From the repository root, with Node and librsvg available, run these checks. The [metrics](evidence/provision-stoa-metrics-20261219.js) are generated from the [transcription](evidence/provision-stoa-data.mjs) and previous [coast checks](evidence/harbour-supply-shore-20261219.json). The [drawing](evidence/provision-stoa-plan.js) serves both the page and the [print plate](evidence/provision-stoa-plate.mjs). No source scan is distributed.

```sh
node docs/coordination/evidence/provision-stoa-data.mjs | cmp - docs/coordination/evidence/provision-stoa-metrics-20261219.js
node --test docs/coordination/evidence/provision-stoa-check.test.mjs
node docs/coordination/evidence/provision-stoa-plate.mjs | rsvg-convert | cmp - docs/coordination/visuals/provision-stoa-20261219.png
```

All five checks passed including 352 room render settings. In-app browser on localhost tested the shift from room 7 to 8, late layer, west limit, portico outer reference giving 2.550 m inner edge, stonework, shore, return and reset without a logged warning or error. Drawing export not tested in the browser. SHA-256 prefixes in order for page, transcription, metric file, drawing, plate script, tests and PNG are e4e08866, 3fc00cff, 71b542e0, bb28de1e, 9042e798, 16f79d8d and 43cec925.

Request independent yard-reader comparison with p. 200, the seven divisions and the 6477 supply claim. Survey and period critics must resolve cadastral control, published plan, datum, date and phase-specific circulation before a room, gate or service can be placed. The [carrier](HARBOUR-SUPPLY-20261219.md) starts at a model quay. Nothing in this drawing completes its connection to Gounari. No scene, historical exports, terrain or field changes.
