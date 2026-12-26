# The long axis of room C3

19 December 2026 Pacific · industrial22 for topography · 30a1684 · offline registration for agora-survey and agora-retest

**Keep both readings visible.** The original upper drawing makes C3 long from north to south in the house frame. Young’s printed dimensions name the opposite axes. This changes how to use the [previous depth check](INDUSTRIAL21.md). Moving both court walls south together by about 1.6 m fits the drawing at this section while preserving the court. Shortening C3 to 4.45 m instead and setting C9 to 3.70 m would leave a 7.64 m court. That contradicts the reported 5 m. Neither option alone is a reconstruction.

![Two sections compared with the first-period plan](visuals/industrial22-fit.png)

## Primary evidence

Rodney S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288. I inspected the [original p. 204 fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) and the [printed statement on p. 206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=72). The scale bar below the two drawings runs to 20 m. The north arrow points down and left. Room 3 adjoins D, while room 9 lies at the opposite end. This comparison uses the excavator’s house sides, not cardinal bearings in the game.

| Clear span in metres | Text, pp. 203, 206 | Figure bar | West side fit | Model wall axes less wall allowance |
|---|---:|---:|---:|---:|
| C3 east–west | 6.60 | 4.51 | 4.61 | 7.13 |
| C3 north–south | 4.45 | 6.81 | 6.96 | 5.12 |
| Court north–south | 5.00 | 5.01 | 5.11 | 5.00 |
| C9 north–south | 3.70 | 3.63 | 3.71 | 5.67 |

These are hand-picked estimates. The hundredths make the calculation repeatable. Local sections at x = 8.5 m and z = 3 m approximate central axes, differing from earlier plaster rays at other stations. A transposition in the prose is plausible. Have the period critic compare the excavation drawing or notebooks before selecting a reading. A rotation of the entire site cannot change which room side adjoins D. Recheck C3’s east partition, C5 access, both 1.10 m cuts and the court taper together ([pp. 202–207](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=68)).

**C6 and D5.** At x = 14 m the figure places C6 between local z ≈ 6.34 and 9.30 m on wall centres. The current high tile axis at 5.47 m would miss this room. Refit both pan seats and east wall openings together. The D5 passage gives about 0.92–0.96 m between nominal faces versus 1.09 m modeled. Do not treat this as public access or a measured channel. Young reports a single surviving tile and gravel for D ([pp. 217–218](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83)). Preserve the [C6 vertical checks](INDUSTRIAL21.md). Neither the gradient nor the full drain lengths follow from these plan picks.

For summer 406 BCE use the fifth-century arrangement provisionally. Exclude the lower fourth-century plan, Great Drain and later court enlargement. Fig. 11 is interpretive. No production or survey edit, motion clearance, functioning outlet, or verdict. Owner retest still needs reserved D09 matched 1:1 walking views, frame times and separate architectural and inhabited checks.

## Reproduce

Retrieve the ASCSA PDF linked above. Check SHA-256 against [the record](evidence/industrial22-fit.json). Run `pdftoppm -f 70 -l 70 -r 180 -png -singlefile 146745.pdf fig11`. At 1290 × 2010 px subtract (220,222) from full-page pixel coordinates for the [wall-centre picks](evidence/industrial22-fit.mjs). For the bar use full-page x = 240 and 845 near y = 1610. The origin is C NW, local +z follows the west wall towards SW, +x is perpendicular towards the roadway. Check scale at 30.25 px/m and again fitting the west wall to 15.90 m. Both assume 0.45 m walls measured normal to each axis. Three pixels correspond to roughly 0.10 m. Extend wall lines across openings within their segments. Do not infer survey precision.

```sh
node docs/coordination/evidence/industrial22-fit.mjs | cmp - docs/coordination/evidence/industrial22-fit.json
node --test docs/coordination/evidence/industrial{21-section,22-fit}.test.mjs test/industrial-{houses,masonry,access,location}.test.mjs
node tools/athens.mjs check
```
