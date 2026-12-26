# Dipylon approach · east-academy-road/plan · 21 December 2026 UTC

Road_plan for east-survey. [Plan and gate taper](visuals/dipylon38-plan.png) · [Ground profile and relative section](visuals/dipylon38-ground.png) · [Prior return](EAST-KERAMEIKOS-CONSTRUCTION-REVIEW.md) · [Measurements](evidence/dipylon38.json)

## Earlier option for summer 406 BCE

Retain a compacted-earth approach as a restoration. The fitted 16 m strip defines a provisional traffic surface beyond the gate. Taper access through the oblique opening as plotted. Keep both shoulders adjustable. On the western side reserve the ground immediately beside the approach and any overlap with the assumed shoulder against new foundations, hard kerbs, planting or utility cuts until the excavation section can be registered. The hatch indicates the reservation side only. Neither its length nor its offset is a surveyed trench. Leave access to adjoining ground open without installing later burial façades.

[AGO 9040, 2001 report](https://chronique.efa.gr/?id=9040&r=report) records part of the outer slope of an earlier ditch farther west than the later city ditch in front of the proteichisma. The earlier feature left less room for the road. This is a relative position. No proof fixes a parallel run along the whole 216 m model segment, a hydraulic function, continued open use in 406, an invert, a connection to the gate or an outlet. Leave its width, depth, alignment and fill unknown. The later defensive ditch and the separately reported water supply and waste conduits cannot fill these gaps.

[AGO 8629 §2](https://chronique.efa.gr/?id=8629&r=report) reports fifteen road levels, intervening fill and sand-filled channels, a narrow initial road and substantial enlargement near the end of the fifth century. [Binder 565, citing AA 1974, pp. 197–198, fig. 27](https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=231) gives sixteen levels from the early fifth century BCE into the late fifth century CE. I checked the catalogue citation. The original section has no registered transfer here. These records do not identify the particular wearing surface or shoulder limits in 406. Show one working plane. Keep earlier and later layers below or outside the scene as appropriate.

AGO 9040 attributes the 40 m grave-front breadth to a fourth-century enlargement. Several changes could explain both chronologies. The [separate public-space alternatives](apron37.md) retain DAI's wider hypothesis, including the 18 m landward passage. The narrower option here assumes neither completion of that public widening by 406 nor a measured 16 m section. Exclude the later grave-front alignment, inscribed markers and fourth-century east-side postholes. Their interpretation cannot authorize permanent stands. Preserve the separate Sacred Way roadbed and F062 crossing. No change to shared gate or cemetery controls.

## Gate access and the two margins

The [registered fit](../../data/survey/east.json) runs northwest from (−678,−781) at the default wall vertex to the scene bend (−830,−935), 216.379 m. The 40 m search uncertainty is unrelated to the later breadth. The comparison gate is roughly 7 m away. Station s runs outward. Positive offset u points northeast, negative southwest. The west hold is on the negative side as a schematic precaution.

The [model gate](../../src/city/athens_master_plan.js) gives two 5.17 m structural lanes beside the inner pier before door leaves. Farther out, the 11.18 m nominal tower gap contracts to 9.56 m between the projecting footings in the wall frame. The oblique road has a different cross-axis. I tested the contiguous band containing the road axis with the [static fortification colliders](../../src/core/collision_world.js), radius 0.42 m, height 1.72 m and feet at ground plus 0.18 m. Sampling covers 759 transverse points every 0.1 m through 12 m. The independent 217-section resample also reproduces the [ten constrained sections](east-period20.md). Each proposed inner path follows its door centre for 5 m, then converges at the wall centre and continues to s = 12. Each had zero gate contacts over 610 static centres.

| s (m) | Clear centres u (m) | Gate contacts | Access implication |
|---:|---|---:|---|
| 0 | −4.76 to +4.76 | 282 | Maintain centre passage |
| 4 | −3.00 to +7.58 | 229 | West shoulder constrained |
| 7.1 | −1.68 to +7.58 | 295 | Keep west margin clear of added work |
| 9.9 | −7.50 to +7.58 | 4 | Last sampled footing contacts |
| 10–12 | −7.58 to +7.58 | 0 | Test return to full width |

These limits are capsule centres within the test window. They are neither masonry outlines nor a delivery swept path. Treat the first 10 m as a gate transition with priority to the centre paths. Check both directions, shoulder turns, moving carts, burial access and the two gate thresholds in inhabited and quiet field passes before build. The [other model study](apron37.md) already records apron collisions. No field pass is claimed here.

## Section, grading and discharge

| s (m) | West ground at −8 m | Axis | East ground at +8 m |
|---:|---:|---:|---:|
| 0 | 46.52 | 46.89 | 47.35 |
| 32 | 46.39 | 46.96 | 47.57 |
| 70 | 46.86 | 47.54 | 48.24 |
| 150 | 51.28 | 51.59 | 51.88 |
| 216.38 | 51.81 | 51.79 | 51.73 |

Use this model ground as a provisional grading guide only. Follow the central low at 12.5 m into the rising outer reach. Keep both margins permeable pending proof. Over intervals no longer than 0.5 m, centre grade ranges from −2.50% to +6.20% and transverse slope from −1.08% to +8.81%. Runoff could collect against the western margin at s = 20.5 m, y = 46.34 m. The crossfall changes sign near s = 189.5 m. No continuous westward discharge follows. Test ponding on both sides before proposing a receiver. No absolute ancient datum or historic grade is available.

The [generated road](../../src/city/athens_roads.js) uses athens-road-packed-earth, a dished centre and buried end. Of 1,302 vertical mesh rays across offsets 0 and ±7.5 m, only the exact start at −7.5 m missed. At 1 mm outward the same ray finds the surface 115 mm under ground. Inspect the join under build. The merged city curb mesh contains channel-tagged vertices near both margins starting around 9.84 m outward, with absolute offsets about 7.55–8.03 m. These are nearby generated kerb features. Neither these vertices, the sunken meadow cover nor the inner spring demonstrate the observed ditch or a working drain. Omit permanent stone gutter assumptions from the earlier section.

## Reproduction

[Probe](evidence/dipylon38.mjs) · [plotter](evidence/dipylon38.py). Local terrain and macOS Pillow required. Both register checks and all 59 tests passed. The probe repeated byte for byte. No Chrome, traffic, installation or scene edits.

```sh
node docs/coordination/evidence/dipylon38.mjs | cmp - docs/coordination/evidence/dipylon38.json
python3 docs/coordination/evidence/dipylon38.py
node --test --test-concurrency=1 test/{west-gates-walk,kerameikos-z,kerameikos-yard,kerameikos-courts,kerameikos-plots,historical-register,reconstruction}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
