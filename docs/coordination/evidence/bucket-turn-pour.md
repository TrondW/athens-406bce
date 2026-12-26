# What reaches the bowl?

19 December 2026 UTC · R-0039 · services · bucket-turn for topography · private calculation at 63e5d22 with concurrent work retained

**An 800 mL charge gives a layer only 3.83 mm deep** on the water-coloured floor of the proposed Kollytos bowl. A point 50 mm above the floor stays dry. At a greater load the pot itself intercepts some of the earliest vertical drops. This is a geometry and mass balance test with assumed discharge conditions. It does not demonstrate a working stream.

![Transverse section at 45 degrees and volume lost to the last eight millilitres](../visuals/bucket-turn-pour-20261219.png)

## Independent of K

Start at [the proposed wash stand at 392](../PROVISION-COURT-20261219.md), in the generated Kollytos rear court. Supply a separate, already filled [generic bail pot](../../../src/city/household-water.js). Leave the hydria parked. No one walks from the [K comparison](bucket-turn-edge.md) to this home by inference. The supply, user, receiver installation, load, speed and posture are all hypothetical. The [household source review](../WASH-NIGHT-20261219.md) discusses pouring and dipping beside raised bowls. It cannot place this furniture or this act at this address. The full movement requires a separate body, floor and approach test.

Use both emitted disks as closed floors for this trial. Their likely role as visual shorthand makes the resulting capacities **model volumes only**. The dark pot return ends at 154 mm. Its mouth lies at 245 mm. The blue disk starts the bowl at 770 mm above court floor, below the 842 mm lip. The hydria’s neck is closed too. Any correction to those interiors or addition of standing water needs a fresh calculation.

| Mesh cavity | Inner faces | Volume to brim, L | Floor area, m² |
| --- | ---: | ---: | ---: |
| Portable bail pot | 34 | 1.30121 | 0.01599 |
| Wash bowl | 98 | 18.66011 | 0.20571 |
| Hydria for comparison | 68 | 0.65916 | 0.00729 |

The [shape calculation](bucket-turn-liquid.mjs) welds duplicate floor vertices by position. Only a mouth boundary remains for each interior. All 246 geometric edges of the pot body pair with opposite winding. The 40 bail facets reaching mouth height or lower clear the inside in X by at least 3.76 mm. This tests geometric closure. Actual watertightness, the strength of a clay lug and the substance of these walls are unknown.

## From one mesh to the other

1. Clip each inward-facing triangle against the horizontal plane through the lowest **inner** lip, or a lower fill plane if less water is available. Sum signed tetrahedra and first moments with the apex on that plane. Cross-check upright by polygonal frusta. Check the two complementary clipped volumes on five oblique planes against the closed total. For the tested pitch axis the lower inner edge remains vertex 75. In the pot frame, retained points satisfy z ≥ z₇₅ + (y − y₇₅) cot θ. Since y ≤ y₇₅, the allowed volume only shrinks.
2. Start the pot at (0, 1.10, −0.40) m in basin coordinates, handles of the bail along X. Tip toward +Z about the base centre. Assume quiet equilibrium at every pitch. The 800 mL surface stands at 207.40 mm in the upright pot. Spill starts at 29.817°. At 60° the pot retains 236.47 mL. Even at 90° it holds 7.97 mL. Continue to 98° and the calculated residual reaches zero. The 2° carry control holds at least 1.2718 L on a 360-heading grid. A spill threshold says nothing about acceleration or slosh.
3. Assume the escaping liquid crosses the downward-sloping rim to **outer** vertex 63 and leaves as point parcels. Require each angle to stay fixed until the parcels have descended. For the nominal pour a supporting plane through 63 with normal (0, sin 26°, cos 26°) in pot coordinates leaves every other vertex at least 6.33 mm behind. Through discharge its world normal faces forward and down. Forward or vertical drops accelerated by gravity separate from the pot, including its bail. No fluid adhesion, spreading across the lip, air effects or splash is computed.
4. Solve the flight to receiver height under 9.81 m/s², with zero initial vertical speed. Count only parcels inside all twenty projected opening edges. Also test the floor. From first spill to 98°, the outlet height decreases. Its forward distance has a single maximum, bounded by its y–z radius, and its minimum lies at an endpoint. Flight to the floor takes at most 0.319 s. For any forward speed from 0 to 0.5 m/s, lateral speed up to 0.1 m/s either way and pivot errors of ±25 mm on both plan axes, all trajectories stay within 234.22 mm of the receiver axis down to the disk. That leaves at least 17.01 mm within the floor polygon. Errors of 40 mm in depth plus 50 mm sideways still clear the opening but lose that floor guarantee. A lost bound alone cannot prove a miss.
5. Return all captured water to the upright bowl calculation. The [transfer record](bucket-turn-pour.json) includes film depth from 150 mL to 10 L and the full nominal balance. It assumes a dry level disk and no losses after entry. The 3.83 mm result is sensitive to roughness, initial level, splash and surface tension.

## Opposing controls

Use the [parcel calculation](bucket-turn-pour.mjs) to credit each change in retained volume to the end of its angular increment. Four grids span 0.5° down to 0.0625°. Outside means missing the clear aperture, possibly striking the rim. A pot strike has no assigned subsequent destination. The following fine-grid figures are sensitivities, rounded to the nearest millilitre.

| Change alone | Entering | Outside | Pot strike | Left |
| --- | ---: | ---: | ---: | ---: |
| None | 800 | 0 | 0 | 0 |
| Stop at 60° | 564 | 0 | 0 | 236 |
| Move back 150 mm | 452 | 348 | 0 | 0 |
| Move sideways 240 mm | 659 | 141 | 0 | 0 |
| Forward speed 2 m/s | 102 | 698 | 0 | 0 |
| Start at 1,000 mL | 964 | 0 | 36 | 0 |

The 150 mm retreat gives 340–348 mL outside across the four grids. At one litre the earlier onset is 19.53°. A vertical ray at 19.5625° hits body triangle 64 after falling 73.38 mm. Across grids 35–36 mL encounter the pot. Keep this adverse result even though the same charge fits at rest. None of the point tests measures washing efficiency, reuse, disposal or permission.

~~~sh
d=docs/coordination/evidence
node "$d/bucket-turn-pour.mjs" | cmp - "$d/bucket-turn-pour.json"
node "$d/bucket-turn-pour-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/bucket-turn-pour-20261219.png
~~~
