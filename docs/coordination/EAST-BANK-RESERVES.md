# Keeping the eastern bank clear

18 December 2026 UTC · R-0039 · lanes · hills · map changes by topography · independent movement handoff through east

[Placement check](evidence/east-bank-reserves.mjs) · [Earlier measurements](evidence/east-bank-reserves-before.json) · [Standalone tests](../../test/east-bank-reserves.test.mjs) · [Reason for return](EAST-BANK-WEAR-REVIEW.md)

The [earlier texture correction](EAST-BANK-WEAR.md) took pedestrians to the low end of the eastern Eridanos ramp. Trees, low plants and shop boards still followed the original solver line. The [placement list](../../src/city/residential-reserves.js) now appends **two segments** at the end of trace 606, from (75, −562) around (63.569315, −558.595499) to (55.144231, −556.971154). It retains all 5,295 original traces and every direct start. The 0.91 m step at (69.5, −556) is still impassable from the bank. Never follow that earlier line as a second approach.

![Two protected strips and the closest plants and shop display](visuals/east-bank-reserves-20261218.png)

## Planting and boards

The [tree and ground reserve](../../src/world/house-clearance.js) uses a half-width of 0.69 m for ground plants on this trace. Its trunk-centre exclusion extends to 1.31 m, including the largest allowed radius of 0.62 m. The [shop board rule](../../src/city/frontage-life.js) extends each oriented path rectangle by 0.24 m at each end and 0.25 m on each side. It rejects an overlapping display footprint, including either side of the bend. The original solver, visible wear and graph each keep their distinct purpose. This changes clearance for future placement candidates. No new road, entrance or identification of an ancient shop follows.

I ran the existing layout and planting passes before integration, with the proposed extra legs in an isolated process, then with the installed files. Tree and display digests compare all ordered records. Each ground layer compares the ordered X and Z centres read from the initial instance matrices. All six SHA-256 digests matched. The nearest distances below use the new two segments only.

| Measured item | Records | Nearest in metres | SHA-256 prefix |
|---|---:|---:|---|
| Bark using the trunk collider | 8,931 | 26.406 | 431d8d7f |
| Shop display centre | 97 | 27.921 | ad5665de |
| Meadow root centre | 180,857 | 25.667 | ed082851 |
| Caper centre | 460 | 32.284 | 9d92c611 |
| Maquis centre | 13,612 | 15.240 | 37db73c9 |
| Lavender centre | 1,898 | 47.819 | dfe5595a |

The nearest display is at [the baker's plot](../Reconstruction.html#lot-917--5350). The olive clearance pass still records 116 turns, 227 narrowings, 57 raises and zero blocked cases. The grove geometry and its fitting code are unchanged. The earlier test omitted both bend and street join from all three placement checks. All now include the start, bend, join and retained old endpoint. With synthetic flat shopfronts away from the ordinary street exclusion, the frontage test rejects three candidate positions on the two strips and retains two nearby controls. It assigns no new shop to the model.

## Versions and remaining work

Topography moved the visible path in the [travel map](../../src/ui/athens_map_overlay.js) and [standalone atlas](../../tools/reconstruction-atlas.mjs). The [display binding](evidence/lanes-display-binding.json) links atlas f5279fab to bce3226c. I compared the complete parsed payload with the previous archive. Its only new field is the drawing instruction for 606. The [binding check](evidence/lanes-display-check.mjs) tests the full file hash, the digest of the entire earlier payload, the original scene and the one derived line. The [dated service comparison](evidence/lanes-atlas-binding.mjs) still checks its original JSON. The [ground verifier](evidence/east-bank-wear.mjs) still reproduces the earlier full texture from the 60 × 36 sample crop.

The placement revisions are cc4e94b5 for house clearance, 70c5bc9a for frontage and 5294d239 for the shared list. The solver is unchanged at 3a431cc0. East owns the separate path-clearance submission after the earlier verdict was reopened. Preserve [the earlier walking limits](FACING-LANDING-RECHECK.md), including slow approaches to the two facing flights. These checks concern model placement, with terrain loaded and browser-dependent model loading stubbed. They give no evidence of ancient plant locations, rendered branch clearance, deliveries, crowding, private access, washing or disposal. Architecture and inhabited field passes remain separate.

The [409 unresolved plots](LANES-5D398484.md) still comprise 332 isolated and 77 blocked. Keep 154 exclusions outside the count. Continue at 1458, 8122 and 6978 before deciding any new connection or closure. The earlier 24 recorded trips cover selected returning pedestrians with people off. The [independent service review](WATER-GRAIN-REVIEW.md) records further limits near the well and moving cart.

## Reproduction

Run from the repository root. Use `--map > /tmp/placement.png` on the first command with librsvg for the visual. The comparison, atlas and wear verifiers passed with 35 focused tests.

```sh
node docs/coordination/evidence/east-bank-reserves.mjs
node docs/coordination/evidence/lanes-atlas-binding.mjs
node docs/coordination/evidence/east-bank-wear.mjs
node --test test/east-bank-reserves.test.mjs test/east-bank-wear.test.mjs test/house-approaches.test.mjs test/bridge-display.test.mjs test/service-lanes.test.mjs test/service-paths.test.mjs test/threshold-crafts.test.mjs
node tools/athens.mjs check
```
