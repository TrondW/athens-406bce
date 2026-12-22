# HOMES82: the excavated homes, seen as a visitor sees them

21 December 2026. Task `excavated-homes`, helper `homes`. Before and after images are in [docs/visual-review/homes-20261221/](../visual-review/homes-20261221/).

## The main finding

Every fitted house and shop was a sealed box: shut doors, one solid collision box and nothing inside. Kerameikos Z was the exception. Doors now stand open where the hill allows, walls collide one by one, and the rooms are furnished.

Room uses and furniture positions are interpretation throughout, because the excavations give walls and finds but rarely a room's arrangement on a given day. The exceptions are named in the table. No later fitting (Hellenistic metalwork, Roman paving, the later House D workshop conversion) has been added.

## By building

Page numbers for the plot sources are those already registered in [AGORA_QUARTERS.md](../AGORA_QUARTERS.md) and [INDUSTRIAL_HOUSES.md](../INDUSTRIAL_HOUSES.md). I did not re-read those reports. Lalonde 1968 is the one source I read for this work.

| Building | Source | Attested | Was wrong | Changed | Interpretation | Left |
| --- | --- | --- | --- | --- | --- | --- |
| North slope, four houses | Thompson 1959, pp. 99-102, pls. 16-17, 20-22 | Four courts, lanes, crosswalls, NE court support, five jar beds (SW), loomweights, jars, grills | Shut street doors, solid boxes, empty | Doors open inward with ledges and studs; wall colliders; floor level for the walker; altar, basin, loom, couches, stores | All arrangement. **A door into the SW jar store is conjectural** (the wall was split to reach the jar beds) | Some rooms read bare from the doorway |
| House C | Young 1951, pp. 161-165, 187-201, 206-207, 228-249 | Plan, door widths, loomweights in C9, C5's own court door and tapered partition | Shut, solid, empty; ground above the floors of C5-C9 | All doors open; every room furnished; C9 loom with weights and whorl | Other contents. The C5 taper is reshaped so a person can pass | See open items |
| House D | same | Plan | Shut, solid, empty | Entry, court, D3-D5 open and furnished | Contents | Smithing and marble hearths belong to later phases and are not restored |
| Industrial A, B, E, L, corner house | Young 1951 | Plot dimensions, A's doorway | Shut, solid, empty | Open, furnished; B has court altar and basin | All contents | B's court is sparse |
| Industrial F | Young 1951 | Open plastered trough | Solid | Open; paddles outside the trough | Paddles | Function of the trough unproven |
| Industrial K | Young 1951 | Four spaces, lined well | Shut; well collider larger than the curb | Open; well curb collides at its own size; one door moved clear of the curb (its place was already inferred) | Door position, contents | None seen |
| NE Areopagus, west and east houses | Shear 1971, p. 266; 1973, figs. 4-5 | Three eastern rooms and well (west); 12.60 x 12.10 m (east) | Shut, solid, empty | Open; courts with altar and basin, couches, stores | East house wings were already restored; all contents | Floors follow the slope |
| Mikion and Menon | Shear 1969, pp. 384-390 | Marble working in this house | Shut, solid, empty | Open; tool benches with a stylus, marble blocks, rough basins, statuettes, chips | Positions and forms | Exterior yard is narrow and dark |
| Building southwest of the Tholos | Camp 2007, pp. 657-660 | Outline, poros face, three eastern crosswalls | Shut, solid, empty | Open; **one court door from the third room is a choice**, without which two ranges could not be reached; plain tables, stools, chests | Door, contents. Ownership and use stay open | - |
| Northern and eastern shop ranges | Shear 1971, pp. 265-266; 1973, fig. 3; 1975, figs. 4-5 | Frontages, median wall | Shut, solid, empty | Open; counters, shelves, jars | Door counts were already illustrative; wares | Rooms repeat one another |
| Triangular hieron (`agora-triangle`), new | Lalonde, Hesperia 37 (1968), pp. 123-133, figs. 1-2 | North wall 8.67 m and 2.40 m of east wall at 60 degrees; walls 0.50 m of Acropolis limestone in stacked polygonal work (p. 127); clay floor 0.83 m above road (p. 129); no entrance (p. 126); marble horos 0.77 x 0.27 x 0.17 m reading TO HIERO, 28 mm letters (p. 127); curb to 0.40 m, 1.20 m north of it (p. 128); date in the last three decades of the century | Not drawn | Built, with horos, lettering, curb and trimming chips | Closed west side after Lalonde's fig. 2; wall height above 1.10 m; red paint in the letters | See below |
| Kollytos triangle and small shrine | Dörpfeld 1895; register notes | As registered | Register says unbuilt | Nothing: `src/city/hill-sites.js` already builds both | - | Register entries are stale. I did not inspect their appearance |
| Kerameikos Z | [KERAMEIKOS_Z.md](../KERAMEIKOS_Z.md) | - | Court open, room doors shut pending evidence | Nothing | - | - |
| Simon's shop | Thompson 1954, pp. 51-55, pl. 13b (read) | Small rooms and yards behind the Agora boundary stone (p. 51); hobnails and small bone rings in a yard, cup foot P 22998 naming Simon (p. 54); a later well in use then (p. 51); fitted stone wall with squared end blocks (pl. 13b) | Generic civic hall on a stepped podium | Shop, entry room, work yard, two back rooms; fitted street facing; boundary stone; cobbler's bench, sandals, hobnails, bone rings and the cup | **Whole room plan, doors, roofs, furniture, stone size and lettering.** No plan is published | Well not drawn: its place is not given. Neither the occupant nor the link with Socrates is established |

## Two disagreements with the survey (`data/survey/agora.json`, not edited)

1. `agora-triangle` draws the north-east corner at about 90 degrees. Lalonde gives 60 (p. 124). The model follows Lalonde.
2. Its east end lies across `areopagus_road`. The model stands 2.4 m west, inside the stated 24 m uncertainty.

The survey plan also says not to close the lost southern apex. I closed it after the excavator's restored plan, because in 406 the precinct was whole. It is marked `restored` in `userData`; delete the third side if the register's rule should hold.

## Second pass

- **Ground in Houses C and D.** `terraceCut` is in `src/world/house-terraces.js`, not `athens_terrain_mesh.js`, and moving coarse vertices could not clear the rooms without a trench outside. `terraceCut` is unchanged. `refineNorthTerrain` in the same file now appends a finer block inside the two outlines, cut to the house datum less 0.55 m, and `ground-dressing.js` reads the north block by its new `count`.
- **Weeds.** `src/city/roofed-rooms.js` keeps grass and weeds out of roofed rooms and Simon's yard. It is read by `ground-dressing.js` and `civic-growth.js`. No plant was restyled.
- **Seam lines.** `boxC` marks chamfers with 1 in the channel the quarter builder read as the wash number, so every chamfer on unpainted work was whitewashed. Washes are now stored one higher. The coats over and beside doors are cut square.
- **Simon.** Images `simon-before.jpg` and `simon-after.jpg`. The plot is kept out of `quarterPlans`, so no seeded house moves.

## Files

- New: `src/city/home-fittings.js`, `src/city/home-plans.js`, `src/city/agora-triangle.js`, `agora-simon.js`, `roofed-rooms.js`, `test/excavated-homes.test.mjs`, `test/agora-triangle.test.mjs`
- Changed: `src/city/agora-quarters.js`, `agora-layout.js`, `areopagus-block.js`, `industrial-houses.js`, `athens_neighborhoods.js`, `src/living/crowds.js`, `src/core/collision_world.js`, `src/world/athens_monuments.js` (one line), `house-terraces.js`, `ground-dressing.js`, `civic-growth.js`
- Tests updated because the doors are now open: `agora-quarters`, `industrial-access`, `industrial-houses`, `reconstruction`

Now out of date: statements in `INDUSTRIAL_HOUSES.md`, `AGORA_QUARTERS.md` and `RECONSTRUCTION.md` that these doors are closed.

## After the independent review (HOMES-CRITIC-20261221)

- **Triangle, chosen stage.** Lalonde pp. 128-129 gives three road levels in the last thirty years of the century: the wall beside the old road; then the curb; then curb, horos and lower wall buried by about 0.40 m of fill that covered the inscription. The model shows the second, with curb and legible horos together. That is a choice. Which stage held in 406 is not established.
- **Doors.** Furniture sealed doorways in the north NE, SW and SE houses and in D (2/6). The pieces are moved, and `excavated-homes` now walks both sides of every door in the north houses, C and D.
- **Wall coats.** Each panel's coat starts at its own seat. A real-terrain test fails on any socle stone standing proud of the coat above its foot. The House C and D coats are cut square.
- **Goods.** Bedding and folded clothes are soft forms with woven bands, the paddles lean, the part-worked block has drafted margins, pick marks and tools, and D5 and C8 have amphorae, a mortar and a lamp stand. All of this furniture is conjectural. The hobnails, bone rings, cup, loomweights and the other finds named above are the only attested goods.
- **Old court profile.** `courtProfiles.simon_shoemaker` and its two tests are removed. `buildCivicHall` in `athens_monuments.js` keeps an unused branch for that name.

All `-after` images were retaken on the final code, the triangle's from the road. `house-d-room-d4-after.jpg` shows D4. The North house coats are now cut square too.

## Open

- A thin bright line can still be seen at some inside corners in Houses C and D (`house-d-room-d4-after.jpg`). A ray sweep of one such corner finds only the two wall faces meeting, so it is taken to be a lighting or shadow effect. The cause is not established, and renderer settings were not touched.

- Room interiors have no window openings and depend on the doors for light.
- Superseded on 2026-12-22 by D28: Simon's house moved 41 m to its excavated corner, with a new plan.
