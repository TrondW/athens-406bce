# A closer position beside the well crank

> **Superseded, 23 December 2026.** The bent crank measured here is centuries too late for 406 BCE: Landels, *Engineering in the Ancient World*, finds no proof of a crank on a Greek or Roman windlass, where handspikes did the work. The well now has two crossed handspikes. The distances to the crank pin below describe the old model only.

18 December 2026 UTC · R-0039 · topography · [Six trials](evidence/crank-station.json) · [Walking and measurement code](../../tools/crank-station.mjs)

The [first approach](WATER-JOURNEY.md) reached the [water court](../Reconstruction.html#lot-2311-1601). The [independent review](WATER-GRAIN-REVIEW.md) placed that stop 1.803 m from the crank pin in plan. Coming around the open side brings the walker to 0.564 m from the pin. A second constraint then matters. The raised curb along that side leaves little room to stand.

![Horizontal measurements and six trials beside the modeled crank](visuals/services-crank-20261218.png)

## Measuring the court

Four horizontal rays through the stone base at local heights 0.74, 0.95, 1.00 and 1.04 m meet its inner edge at local X 4.10. A vertical ray places the cap 352.5 mm above the fitted floor. The outer end of the wood grip is at local X 3.2945. Their horizontal separation is 766.7 mm after scaling by 0.9518. The schematic uses the same horizontal scale for this separation and the reference widths. Other fixture outlines are illustrative. The curb and handle occupy different heights. A circle wide enough to include a carried jar says little about where a person can plant their feet or reach with one arm.

## Walking to the handle

Run `node tools/service-walk.mjs --crank --carts` and `node --test test/crank-station.test.mjs`. This supplemental controller test uses atlas `f5279fab`, paths `3a431cc0`, six moving carts, 8,931 trunks, active supports and collisions, with people off. From the street at (231.75, 167.75), ascend the six steps, turn through local (3, 3.83), then at each trial X go from local Z 3.56 to 2.25 and return. The stroll speed is 1.32 m/s at 60 Hz. A target within 35 mm triggers the next leg.

| Radius | Target local X | Minimum distance from axis to curb face while alongside | Result |
|---|---|---|---|
| 420 mm | 3.765 | 291 mm | Clear return |
| 420 mm | 3.815 | 244 mm | Clear return |
| 420 mm | 3.875 | 174 mm | Clear return |
| 520 mm | 3.765 | 247 mm | Stopped with 309 contact frames |
| 520 mm | 3.815 | 244 mm | Returned after 29 contact frames, missed target by 28 mm |
| 520 mm | 3.875 | 174 mm | Clear controller return alongside the curb |

At the closest ordinary stop the walker reached (234.8733, 162.0236) on tick 399. The return covered 17.4665 m in 804 updates. The centre was 318 mm from the curb at the turn. If the pin completed a rotation, its furthest horizontal distance from that position would be 627 mm and its height above the court would range from 1.397 to 1.893 m. No arm or moving mechanism was tested. The wider radius rounds up a hypothetical 310 mm carrying offset and 202 mm jar allowance. Its middle target overlaps the windlass clearance by about 25 mm. The loose turn tolerance permits an apparent success.

No run recorded airborne frames or spawn correction. All six centre paths approach the curb more closely than their radius. Passing beside this low obstacle establishes neither full floor width nor a working stance. Keep the previous holds on access rights, source, solid foundation, 88 mm of apparent water, lifting, household entry, washing, disposal and inhabited play. These measurements concern a conjectural model. They provide no evidence for a windlass at this historical location.
