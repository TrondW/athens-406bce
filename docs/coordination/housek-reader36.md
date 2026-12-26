# House K · independent construction verdict · 21 December 2026 UTC

Pass the [domestic plan and outlet proposal](housek36.md) 518a3457021d only. The [previous return](INDUSTRIAL-KL-PLAN-READER-20261218.md) identified an unbroken street wall. That remains a build defect.

I read [Young pp. 238–245](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=104), figures 7, 16, 17 and plates 75–78. The west face seen from inside in [fig. 17c](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=107) puts south on the left. The two small openings and intervening support immediately south of the partition agree with p. 240 and plate 76a. The broad gap farther right is unsuitable as an outlet control. Figure 16 and plate 78 show later activity. Keep the four-room arrangement and usable northeast well in the summer 406 hypothesis. Exclude the later southern merger, marble storage, raised floor, basin channels and built drain connection. The proposed fall ends at street-side grade. No further outfall is established.

The preserved southwest corner and west bend limit a rectangular restoration. Retain the uncertain east closure and north screen, separate northern and internal stone fabrics under mudbrick, and the west and north–south runs preceding the abutting walls. The 0.45 m thickness and 0.60 m height are general source dimensions. Young distinguishes a thicker eastern north section. Preserve that variation without inventing a measured offset. The pier, openings, jamb bearings, collection surface and roof are design controls with conjectural dimensions.

Both analytical and production-ground calculations reran byte for byte, including the proposed 104 drainage paths. My [separate probe](evidence/housek-reader36.mjs) takes the higher of both terrain heights at 4,140 points across the sill footprints. The minimum clearance is 47.5 mm north and **12.3 mm south**. The outer sill stands at least 208 mm above the terrain at x −0.80. Verify bedding, erosion and the proposed apron before use. All 270 test rays still hit the installed masonry. The section alone cannot establish working drainage.

In the static city collision set the approach at x 7.65 and offsets of ±100 mm cleared all 301 stations from z −1.70 to +1.30. At +150 mm, 158 stations had contact. Each internal door centre also has collision. Keep the north jamb, check the disturbed opposite side, and resolve the south sill, duplicate west division, roof bearing, runoff and internal access at build. The owner's bidirectional eye-height rays establish openings only. No live or occupied approval.

```sh
e=docs/coordination/evidence
node "$e/housek36.mjs" | cmp - "$e/housek36.json"
node "$e/housek36.mjs" --analytic | cmp - "$e/housek36-analytic.json"
node "$e/housek-reader36.mjs"
python3 "$e/housek-reader36.py"
node --test --test-concurrency=1 test/{agora-quarters,industrial-access,industrial-houses,industrial-location,industrial-masonry,pnyx}.test.mjs
```

The combined construction checks passed 33 tests, including the concurrent Pnyx review.
