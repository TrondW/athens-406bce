# Three bounded road sections · 21 December 2026

Roads for roads-survey · [measured plans](visuals/section40.png) · [measurements](evidence/section40.json) · [replay](evidence/section40.mjs)

Review these as construction constraints within the [accepted research windows](axis-check39.md). Keep the earlier [study surfaces](ridge-dec20.md) separate. These trials identify where to leave breaks. They cannot certify the existing mesh for use. No modification of the city, study, survey or archive geometry.

## F058 · Separate road and water openings

[Ficuciello §2.36](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=129) and the [dated record](../../data/archaeology/roads.json) support fifth-century cart and foot use south of the water. Allow earth and gravel with local reused stone only where attested. No continuous paving. Keep an independent river outlet beside the court. Exclude later diversions, the Dipylon link and any rail-disturbed continuation.

Test 5.50 m through the gate with 2.75 m to each side. This working span fits the nominal 9 m study opening, leaving 1.75 m per side when centred before door and tower checks. Along the gate tangent toward Dipylon the separate model channel reserve occupies 10.21–17.76 m using the 3 m wall section. Its 7.55 m includes obliquity and bank allowance. It cannot supply a dated arch span. The trial road has 7.09 m minimum clearance from the 5 m model channel after subtracting both half-widths. The [south bank test](junction38.md) corrects the former reversal. Maximum distance to indexed study stations falls from 31.48 to 3.82 m. Study full widths 5.25–5.75 m include skirts.

Runoff risk is toward the river near the gate. At (−708.5,−722.5) the northern shoulder is 47.82 m and the southern 48.26 m. Reserve the lower verge for drainage without opening an unverified channel through the wall. Do not carry this fall unchanged across the gate. Maximum crossfall reaches 11.84%. Stop the gate test before (−757.05,−753.21), the first overlap with the current generated burial plot bounds. 727 of 2,515 stations intersect candidate plots, including repeats at joints. This mixes two placements deliberately to test an unsafe transfer. No plotted western branch, grave displacement or passage to the tomb fork. Require separate controls at the shrine before extending.

## F062 · Fork and southeast exit

[Ficuciello §2.37.4–6 and the Shear restoration](junction38.md) permit repeatedly renewed gravel and beaten earth. Test 10 m overall around the F065 and F064 mouths, without the later 29 m widening, Roman slabs or a continuous curb. The strip leaves 1.65 m at Royal Stoa, 16.79 m at the altar and 16.64 m at Mint. Registration uncertainty exceeds the first margin. Keep the stoa step approach and a margin for its runoff unbuilt until tested against steps and roof drip. Between (−376,−528) and (−367,−521) the trial falls transversely from 54.85 to 54.07 m toward the northeast. Do not funnel that flow over the civic approach.

Leave the western reach unresolved. 105 sample centres between X −435.65 and −414.09 lie within the combined nominal half-width of the river and road where the model mask is open at the sample easting. This screening test cannot prove a bridge, bank edge or exposed water contact. Keep the present alternative crossing in the live scene. The maximum study discrepancy is 30.91 m. At the southeast handoff, terminate at (−204,−276). The last leg rises at a mean 12.41% on present terrain. No link to the old hypothetical ascent at (−155,−23), whose 82.97 m gap was recorded previously.

## F064 · Civic approach

[Ficuciello §2.39 and the boundary marker](../../data/archaeology/roads.json) support the access function. Use the three straight sections from the revised fork. Trial 3.8 m compacted earth, no continuous stone paving or uniform gutter inferred. Keep both sides open to frontages. The original 22.03 m gap drops to a maximum 16.12 m. Clearances are 6.13 m to Royal Stoa and 17.32 m to Zeus. Maximum transverse slope 1.63%, maximum mean longitudinal grade 2.67%. Expect drainage north on all three reaches. At (−385.5,−397) the east edge is 57.08 m against 57.10 m west, so do not assume a direct fall west into the Great Drain.

The plan carries both outer [coping faces](../../src/world/agora-drain.js) 1.56 m from the drain axis through and past the boundary area. Preserve the break between the two kerb runs. The nearest trial edge lies 9.64 m from the coping envelope and 5.30 m from the kerb trace. The crossings at Z −384 and −394.5 are 15.45 and 14.47 m from the trial centre. Their 3.76 m decks cannot by themselves connect to this road. Reserve pedestrian approach space across the intervening ground. Stop at (−390,−361) before assigning either road edge past the uncertain horos. The old F047 line lies 30.16 m away. No forced continuation, dated drain cover or crossing.

## Limits and replay

Run `node docs/coordination/evidence/section40.mjs | cmp - docs/coordination/evidence/section40.json`. At intervals ≤0.25 m the script compares each trial to the nearest indexed study centre, tests neighbouring envelopes and records elevations at each segment midpoint and worst crossfall. Edge order is minus and plus half-width along normalized (dz,−dx). Separate segment ends show where corners remain unresolved. All heights derive from atticaGround. No ancient elevations or occupied field test. Repeat each turn, collision check, runoff outlet and access in both directions at walking height, architecture first, then inhabited. All 46 tests passed across agora-drain, agora-drain-approaches, survey-fortifications, sacred-way, attic-waters, eridanos-footbridge, city-gate and southern-roads.
