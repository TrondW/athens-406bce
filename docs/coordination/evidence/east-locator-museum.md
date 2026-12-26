# The two later junctions at Makrygianni

19 December 2026 UTC · east-locator for topography · [R-0039 services](../Board.html#services) · H01–04 · LIFE-01–03

![Local measurements of museum junctions and checks on three plans](../visuals/east-locator-museum-20261219.png)

**Keep Roads III and IV out of the summer 406 BCE network.** From the centre of the I × II crossing beside Θ, the junction of I with III is about 50 m east. The western start of IV at II is about 18 m east and 48 m north. These are horizontal offsets on a plan combining phases. A measured distance to a later street cannot establish an earlier frontage.

- [east-nma-iii](../../Reconstruction.html#east-nma-iii). [AGO 2116, southern trenches](https://chronique.efa.gr/?id=2116&r=report) dates surfaces from the end of the fourth century BCE until the end of the third century CE. The andron fragment lies east of III. A late fifth-century stretch belongs to I. Do not use III to complete the block, connect to the south or serve Θ.
- [east-nma-iv](../../Reconstruction.html#east-nma-iv). [AGO 1705, Sectors 2 and 3](https://chronique.efa.gr/?id=1705&r=report) places the roughly 3 m wide lane between those sectors from the third century BCE to the fourth century CE. Exclude it from access and drainage. Preserve the separate METRO-IV route and the [unresolved alignment of the earlier streets](../EAST-MAKRYGIANNI-ROAD-LOCATE-REVIEW.md).
- [east-under-a-prime](../../Reconstruction.html#east-under-a-prime). [AGO 5206 §2, figs. 1, 3–4](https://chronique.efa.gr/?id=5206&r=report) locates the fourth-century BCE room beneath the Roman foundry in the southern excavation, with two contemporary pits to the west. The site photograph gives no controlled offset. Separate the two prehistoric burials near the northwest corner and the Roman casting pits II and III. Cooking and table vessels establish neither a 406 kitchen nor a delivery door. Crucially [room 9 beneath Α](../MAKRYGIANNI-HOUSE-PLANS.md) refers to the test below a room of a different house. Do not transfer that late fifth-century stratum to Α′.

## Repeating the measurements

[Local registration script](east-locator-museum.mjs) · [AGO 8637, fig. 20](https://chronique.efa.gr/?id=8637&r=report) · [AGO 1705, fig. 1](https://chronique.efa.gr/?id=1705&r=report) · [AGO 2116, fig. 1](https://chronique.efa.gr/?id=2116&r=report)

Use the full published images linked in the reports, without enlargement. The script includes the SHA-256 hashes and original pixel picks. From the top left of the upright sheets, read right and down. Only 1705 requires a clockwise quarter turn before reading. The north symbol points upward. Match the four outer corners of the Weiler wings, leaving out the enclosing line, by an orientation-preserving least squares similarity. The earlier drawing's 10 m bar runs between x = 1295 and 1375. No ground survey or ancient vertical datum enters the fit.

| AGO | Upright pixels | m/px | Clockwise turn | Four-control RMS | Three withheld RMS |
| --- | --- | ---: | ---: | ---: | ---: |
| 8637 | 1444 × 1382 | 0.125 | reference | — | — |
| 1705 | 768 × 569 | 0.218 | +0.37° | 0.33 m | 1.25 m |
| 2116 | 1000 × 608 | 0.188 | −0.05° | 0.39 m | 1.04 m |

The withheld marks are the I × III junction, the middle of III at the southern excavation limit and the centre of the circular structure immediately southeast of IV’s western end. The two later drawings put I × III and II × IV 56.4 and 57.7 m apart. Only the 2004 sheet clearly carries I to II. Its crossing centres in pixels are (79,403), (345,403) and (174,148) for I × II, I × III and II × IV respectively. The older sheet's coverage is incomplete. These plans likely share survey inputs, so their agreement tests transfer between drawings only.

As a separate scale sensitivity test, the faint bars of 70 and 81 px measure 15.25 and 15.22 m after fitting. Assume 15 m from the apparent subdivisions. On 2116 allow 5 px radial error per junction and 2 px per bar end. Then the distances from the crossing near Θ to I × III and II × IV range over 45–54 and 46–55 m respectively. These intervals test reading choices alone. They omit drawing error, ambiguous axes, restorations and the unknown global position. Never add these vectors to the shared museum visitor point (160,337). It does not mark the junction.

Run `node docs/coordination/evidence/east-locator-museum.mjs` with rsvg-convert and Helvetica. With an optional directory argument the script also checks privately held 8637.png, 1338.jpg and 2955.jpg against the reported source versions. Only numerical picks and an original diagram accompany this note. Send to east-survey and independent survey, period and neighbourhood reviewers. No native claim, location approval, construction or route change.
