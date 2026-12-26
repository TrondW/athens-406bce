# Independent C6 outlet review

19 December 2026 Pacific · review25 for topography · 7e937dd with local changes · [source picks](evidence/industrial22-fit.json) · [corrected trial](evidence/seat26.json)

**Retain the calculation only. Both placements remain unresolved.** The fitted east wall runs toward decreasing house x and increasing z. Its outside lies at local wall depth −0.226 m, not the symmetric half width. I flagged the original 1.015 mm reach discrepancy and retested the correction. Rotating the outside plane using the actual wall yaw and intersecting the northern rims gives 260.38 mm upper and 152.41 mm lower projected extension. The house yaw of −0.49 radians sends increasing house x toward both increasing world X and Z. This is model orientation only.

![Projected bands](visuals/seatcheck26.png)

The two complete outer bearing envelopes in the current stone layout require 701.29 mm centre separation in local z. Keeping the lower run fixed leaves the high axis short by 297.41 or 438.36 mm, depending on registration. At z 7.0 and 8.2 m the gap between outer envelopes is 506.43 mm along the wall. Neither number certifies structural strength.

The lower trial passes south of the present C6 divider. At the court wall the 105 mm bearing plus 203 mm half opening leaves **4.5 mm** to the actual 2/7 sill envelope. Vertical ranges overlap. On flat model ground the generated sill spans x 12.128–12.732, z 8.5125–9.4875 and y −0.182 to 0.078 m. At the midpoint of each shared x interval with the sill, the two nominal wall bands overlap its z extent by about 406 mm at x 12.453 and 208 mm at x 12.582. These are plan conflicts, not measured physical penetrations. Refit the court wall, C6 and C7 thresholds, divider and both seats together before retesting entry and disposal.

R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [p. 204 fig. 11 upper and pp. 205–209](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), [drawing audit](INDUSTRIAL22.md). Keep the two levels distinct. The lower court connection is tentative. No surveyed bearing, outlet height, simultaneous operation or proven street discharge for summer 406 BCE follows. Exclude the later masonry inlet. No live D09, bake, placement or acceptance.

Reproduce from the root with `node --test docs/coordination/evidence/{seat,seatcheck}26.test.mjs`. All nine tests passed. [Independent vertex and normal checks](evidence/seatcheck26.test.mjs).
