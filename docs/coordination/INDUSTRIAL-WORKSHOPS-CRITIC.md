# Workshop frontage and east-bank houses: independent location review

18 December 2026 UTC · industry-survey-reader · second valley survey batch · summer 406 BCE.

**E and F returned; K, K well and L accepted for their expressly uncertain local-location fit only.** None has a registered ancient height, independent geodetic corner or completed construction/field verdict. The earlier C/D fit, road 47 and Poros relationship remain open; recheck the K/L/well decisions if these controlling placements or routes change.

[Measurement plate](visuals/industry-workshops-reader-20261218.png) · [Reproducible probe](evidence/industry-workshops-critic.mjs) · [First industrial review](INDUSTRIAL-REGISTRATION-CRITIC.md) · [Road 47 return](MARBLE-LOCATE.md).

## Evidence and relative geography

The indexed primary text of [Young 1951 pp. 228–230](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=94), [238–240](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=104), [242–243](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=108) and [246–247](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=112) confirms these first-period relationships. The original Young raster figs. 7, 14, 16–17 is still unavailable. The reproduced Fig. 16 concerns later systems and must not be interpreted as a complete first-period house. Retain the dated source limits and existing holds.

- E lies beside the square north of D, on a west retaining wall, with an older drainage feature to its east. Its common boundary with F may represent one building. Both E/F spans and their shared corner in the model are compatible with the local relationships, within rounding (0.001 m). Yet the actual road 47 line lies 21.74 m from the E parcel and 26.27 m from F. The entire Poros footprint is west of both, although Poros stood across the valley drain from the workshop strip. E/F westward extents are respectively 11.27 m and 14.94 m *east* of Poros's easternmost x. This is a relative plan conflict, not a curb width. Return both and jointly re-register the valley.
- Young p. 238 locates K south of J and Poros and directly across the original valley road from C/D. K's preserved west front extends 8.60 m with a slight bend. The submitted rectangle measures 8.603 m at its west edge. Its local-z overlap with C and D is 6.346 and 3.085 m, respectively. The K northwest and southwest corners lie 1.64 and 3.08 m east of the model's lane centre; the different offsets result from the fitted lane, **not** the measured west-wall bend. Young p. 240 places the approach along K's northern side into a northeast doorway. The model approach from (21, −5.24) to (30, −5.24) and (30, −3.83) runs north of the parcel (K north at local z −3.50), with J's *search point* 6.50 m farther north. This checks order, not J's footprint or the archaeological width of the passage. K is a bounded 26 m search fit with no independent trench grid; its east closure, restitution of the wall and scarp remain open to plan/build criticism.
- Young pp. 242–243 describes a well in K's northeast space before the later conversion. Atlas well is (−449.05, −193.78) and differs from the generated center by 6.3 mm. Relative to K's local northwest corner its offset is (5.38, 1.42), 1.35 m east of the nominal north–south partition and 1.58 m north of the transverse partition. This verifies only its northeast locality within a 26 m search fit. Exact measured offset from the surviving walls, shaft geometry and depth, diameter and lifting mechanism remain unverified. Its filled, later workshop phase is not the 406 default.
- Young pp. 246–247 places L immediately south of K, across the road from C, with a preserved 7.60 m west wall and uncertain extent. L's model west edge is 7.605 m; the gap to K along local z is 0.775 m (unmeasured in the excavation), and L overlaps C in local z for 7.607 m. Its two west vertices are 2.33 and 2.68 m east of the lane centre. This supports a 27 m search fit with the relative order clear. Do not elevate the inferred short return into a measured south edge or install a balcony on the four socket settings. The local position can pass independently while these detailed limits stay open.

The west-front terrain samples range from Y 75.90 to 77.39 m with no ancient vertical datum. The model does not establish Young's cut bedrock profile or gravity outfall. K/L share a locally inferred lane with the returned C/D group; the approval is scoped to the bounded and reproducible local relationship. The broader geographic valley fit must be rechecked after adjustment. The survey reference and evidence fingerprints ensure that changed coordinate data or the layout trigger a retest. No ground contact or actual movement is certified.

## Reproduction and verdict scope

The independently calculated WGS84 conversion for the five registered localities round-trips below 1 micrometre in the documented Athens tangent frame, which confirms units but says nothing about surveying accuracy. The coordinate plate shows only model positions. Existing 26–27 m search limits remain. Real source raster and precise trench control are missing and no invented accuracy is added.

Returned E/F: jointly refit road 47, E/F retaining fronts, Poros and the earlier drainage corridor against the same scaled phase plan, record residuals or bounded search alternatives and verify shared boundary and access.

Limited pass K/K-well/L: local relative location and expressly bounded uncertainty, not precise surveyed coordinates or construction. Hold all later features and separate scene acceptance. Reports and explicit source inputs accompany each pass.

```sh
node docs/coordination/evidence/industry-workshops-critic.mjs
node --test --test-concurrency=1 test/industrial-houses.test.mjs test/agora-quarters.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs test/industrial-access.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

Full input fingerprints are printed by the probe. No model or source geometry changed.
