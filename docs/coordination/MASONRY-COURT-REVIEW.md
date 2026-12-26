# Where does the lower court drain?

18 December 2026 UTC · court-recheck · R-0039 · [Independent construction review](CRITICS.md#construction)

I verified the seven omitted flights and the new local wall field in submission `80faee95f9ebe880bc7be5bb64af223db2db4471602febd794bd89cd3271f875`. I returned the wider masonry task for water disposal, private access and field evidence. The [earlier sill findings](MASONRY-RETEST.md) remain resolved.

## Lower court of template 12

[Measured plan at the near detail level](visuals/court-recheck-20261218.png) · [Probe and lighting comparison](evidence/court-recheck.mjs)

Across 6.50 m of court floor at local Z 0.37 m, all 66 readings at 10 cm intervals from X −2.08 to 4.42 m gave Y 0.70 m at both levels of detail. From (X 1.17, Z 0.37) I sampled 72 directions, 5° apart, at 0.02, 0.35 and 1.58 m above the floor. Every ray met the surrounding shell in both meshes. The [upper wing](../../src/city/athens_neighborhoods.js) has an uphill street door. That does not explain how the lower court is entered or drained.

This is an exterior model at template scale. The rays could miss a narrow opening or subsurface course. They cannot predict infiltration, infer an excavated drain or test passage through closed doors. Check the roof discharge, court surface and elevation of a feasible outlet or collection point at an actual parcel, including the external grade. Demonstrate the proposed private approach separately from public circulation. Preserve uncertainty. The [local evidence for water handling](LIFE.md) does not support assigning the same installation to every house.

## The seven removals

All 702 independent positions at each level of detail found the lower court and 1.99 m of clear space above it. These include 60 per court along former step edges, centres and side walls, plus the original 282 positions across the 94 cm gap on template 12. The [owner's separate tests](MASONRY-COURTS.md) covered a different section grid and checked 48 openings. The 19 tests below passed on Node 25.1.0.

[Lysias 1.9–10](https://topostext.org/work/462#9) describes stairs in one household around 400 BCE. It gives no dimensions, material or position for these templates. [Thompson, 1959, pp. 99–101](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) distinguishes the support evidence in the northeast court from the more tentative restorations nearby. Keep upper access conjectural. No archaeological placement or new landmark follows from this repair.

## Local visibility

I reconstructed the exporter input in memory, verified its hash and checked the live PNG against [the submission](MASONRY-COURTS.md). The two former files matched the full hashes in [the previous report](MASONRY-CONTACT.md). All 122,850 retained vertex positions matched in triangle order. Each of the seven affected templates lost 60 triangles. Of 366 earlier wall charts, 14 disappeared and 100 changed texture position. Comparing matching faces by geometry and dimensions gave 64,905 gains and zero losses among 2,248,444 samples outside the gutters. Only templates 1, 3, 4, 6, 9, 12 and 14 changed. The largest difference was 251/255 on template 12.

```sh
node --test --test-concurrency=1 test/house-socle.test.mjs test/house-light.test.mjs test/hewn-house.test.mjs
node docs/coordination/evidence/court-recheck.mjs
node docs/coordination/evidence/court-recheck.mjs "$PRIOR_EXPORT_JSON" "$PRIOR_SILL_PNG"
```

The last command requires the owner's temporary previous export and texture. The first two commands stand alone. No model, bake or browser edits were made in this review.

## Before approval

Repeat at walking height and in motion, from street to each accessible threshold and back. Trace runoff and private circulation. Compare the ordinary fronts with the bespoke Choragos lighting and a precision monument in grazing light and across detail transitions. Include plaster, repeated cuts, gravel, ground seams and collision. Check regional lighting separately. Keep the architecture and inhabited trials distinct. These field criteria remain open.
