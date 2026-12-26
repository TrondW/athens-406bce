# Independent period retest · 21 December 2026 · propscritic76

The [original omission](propscritic76.md) is resolved in [the revision](evidence/props76-r2.csv). WT02 matches the earlier independent test at (235.66,49.65), 16 candidate samples and saved pixel (314,343). One useful water point on the approach is plausible, with no excavated address asserted. Q02 and Q03 return no sightline. OV04 in the late return at (670,228) has its own smoking dome beyond the pedestal, separate from the two smoking bowls. The active baking exception makes sense as a proposed rule. The quiet view cannot prove there was a baker.

In [morning return 275](visuals/propscritic76-morning-20261221.jpg), OV05 is left of the central wreath pedestal at (536,219). T08 and T11 both project onto the large right pedestal. Only one is distinct there. This illustrates why the projection totals describe opportunities to inspect fixtures and cannot establish separate visible objects. Keep individual sightline and actor checks for any actual removals. No model, lighting, historical switch or scene finding changed.

Schmalz PDF pp. 30–31 supports modest choregic forms by the fifth century, with no streetwide number implied. Gadbery's lower sill lots support the late fifth-century interpretation without fixing the altar elevation. The comparison theatre's monumental parapet prizes and paired sacrificial bowls occur after the historical early return in athens_monuments.js at line 4491. The twelve original removal studies remain suitable proposals with the limits in the first review.

From the repository root, the following pipeline matched. Independent tally gives 229 unique IDs, 26 keep, 145 thin and 58 remove. Of these, 167 project into motion and 140 into saved shots. The 70 original tests passed and the following extra 18 passed.

```sh
node docs/coordination/evidence/props76-r2.mjs | cmp - docs/coordination/evidence/props76-r2.csv
node --test --test-concurrency=1 test/{street-supplies,hearth-masonry,gl-hearth-smoke}.test.mjs
```

The four agora-quarters tests passed too, for 92 tests in this retest sequence. The two new images match the original walk files byte for byte. Reconstruction checks passed. The shared desk flagged unrelated coordination, civic, timeline and fire-smoke drift. Accept the [revised register](props76-r2.md) as a read-only proposal for captured public exteriors. The unrecorded stretches remain outside this evidence.
