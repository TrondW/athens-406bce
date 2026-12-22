# A search area for the early alley between G and J

20 December 2026 Pacific · alley33 · agora-ne-alley/locate · working tree over 7e937dd

**Retain the existing 34 m search radius at (−257, −208).** The location is consistent with the excavation vicinity. No surveyed endpoints, absolute bearing, contemporary ground level, opening, western kerb position or through route follow from this point. No changes to the survey, atlas, model or terrain.

![North-up comparison to the modeled Way](visuals/alley33.png)

## What the sources control

[Shear 1971, p. 266](https://www.ascsa.edu.gr/uploads/media/hesperia/147527.pdf#page=26) gives approximately 50 m west of the rising Panathenaic Way for the **overlying Roman house**. [Section Ω p. 22](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-25) locates J under its northeast corner in Q20, while [p. 24](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-27) gives Q21. [P. 23](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-26) associates the early north–south passage with the eastern aisle of the later peristyle. It estimates 2.20 m width, a curved western stone gutter and no surviving road metal. [Shear 1973 pp. 151–152](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=32) places the earlier gutter below the central court. The later shift about 7 m east, wider passage and branching poros gutter remain excluded under the [period decision](ALLEYJUDGE31.md). No tie to F088.

I read [fig. 5, p. 149](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=29) with north up. On PDF page 29 rendered by Poppler at 1250 px high, the bar from x ≈ 281 to 634 spans 20 m or 0.05666 m/px. Near the hearth, approximate outside edges of J at x ≈ 600 and 822 give 12.58 m versus 12.60 m reported. The facing wall near x ≈ 314 suggests roughly 16 m to J. Allowing a broad 14–20 m range for wall selection still leaves more than 10 m unexplained by the scene's 31.29 m at Z = −208. Preserve the [paired return](NE-TERRACE-LOCATE.md). The mixed-phase drawing and restored late [fig. 4](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=28) cannot supply an early absolute fit. Obtain surveyed grid ties, check PD 2114 and reconcile the conflicting field references before fitting individual features.

## Scene comparison

WGS84 origin 37.9715° N, 23.7267° E at relative zero. X east, Y up, Z south in metres. Interpolate between (−210, −220) and (−215, −120) on the Way. At Z = −208 its X is −210.60. The marker is 46.40 m west or 46.34 m by shortest distance. The 3.60 m difference from the nominal 50 m is contextual only. The overlying house has no precise reference point or surveyed slope break here. Two trial offsets 40 m apart north–south both satisfy 50 m and fall inside the search area. Neither is a proposed site. The [central marker](SURVEY31.md) lies 9.055 m away with 33 m uncertainty, so the centre separation cannot measure the shift.

The [regional fit](../../tools/map-registration.mjs) uses the Hephaisteion, Tholos, Twelve Gods altar, Aiakeion and southeast fountain. Shear 1984 fig. 2 and Gadbery 1992 fig. 1 give 0.47310 and 0.47587 m/px, rotations −0.043° and +0.042°, control RMS 2.10 and 1.60 m, held-out RMS 5.53 and 5.15 m. These are regional checks only.

The marker is inside the circuit, 661.75 m from its modeled ring, 324.74 m from the Eridanos centreline and 12 m from Melite Terrace Street. At modeled terrain Y = 78.555 m the study point sits 0.349 m outside the procedural house at (−264.632, −210.441). A 0.42 m radius, 1.72 m tall capsule hits the house and moves 0.071 m east. The tiny quarter reservation probe is false. Resolve infill before building. No ancient grade, summer use or motion approval.

## Replay

From the root with the local terrain installed, run `shasum -a 256 -c docs/coordination/evidence/alley33.sha256` and `node --test --test-concurrency=1 docs/coordination/evidence/alley33.test.mjs test/{agora-quarters,reconstruction,historical-register}.test.mjs`. All 24 passed. [Test](evidence/alley33.test.mjs) · [inputs](evidence/alley33.sha256) · [plot](evidence/alley33-plot.py). Source SHA-256 prefixes for Shear 1971 and 1973 are f3bfe870 and cf020fa6, field previews 074a6cdc, 7764f92a and 2897313e. Independent survey review required.
