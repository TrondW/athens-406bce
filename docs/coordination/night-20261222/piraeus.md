# Piraeus: report

Branch `piraeus` at `5732476`, copy `athens-work/piraeus` (base merged once, no conflicts).

## What changed

- **Town.** A Hippodamian grid of 3,158 plots inside the walls, with houses drawn from the city's own house types, yards, 676 trees and cobbled streets from the city's stone cutter. `src/geo/port-town.js`, `src/world/port-town-model.js`.
- **Walls.** Circuit walls with towers on land and towers at the harbour mouths. Floating booms at the three mouths, swung open.
- **Ship-sheds.** 238 (Zea 138, Mounichia 54, Kantharos 46), pairs under one gable, with triremes on the slips, drawn up without oars. `src/geo/port-layout.js`, `src/world/port-kit.js`.
- **Harbours.** About 220 moored merchantmen, triremes, lighters and fishing boats; shear-leg cranes, amphora stacks, timber, sacks, nets, beached boats, shore rocks, gulls. `src/geo/port-fleet.js`, `src/world/port-harbour.js`.
- **People** on the quays, in the sheds and in the agora: `src/geo/port-people.js`.
- **Ships.** The open slit at bow and stern of every hull is closed (`src/city/ships.js`).
- **Record.** What is attested and what is conjectural: `docs/coordination/MISSING-SUBURBS-PIRAEUS-406.md`, last section.

### Small hooks in files I do not own

`src/athens_main.js` (mount and update), `src/city/athens_neighborhoods.js` (exposes the house kit), `src/core/collision_world.js` (town and fleet obstacles), `src/world/gymnasium-groves.js` (town trees), `src/world/ground-dressing.js` (no crops in town), `src/living/crowds.js` (port people), `src/preload.js` (regenerated).

## Pictures

All under `athens-work/piraeus/shots/`.

| Before | After | Camera |
| --- | --- | --- |
| `a0/aerial.jpg` | `b8/aerial.jpg` | `-6300,420,4500;-7100,0,3350;55;10` |
| `a0/agora.jpg` | `b8/agora.jpg` | `-6964,1.65,3330;-6964,1,3270;60;9.5` |
| `a0/empor.jpg` | `b3/empor.jpg` | `-7270,1.65,2990;-7300,1,3130;60;9` |

Also: `b9/sheet.jpg` (Phaleron strand, `-3260,1.65,3965;-3420,1,3990;62;17`), `b4/sheet.jpg` (from the water, `--abs`), `b7/sheet.jpg` (jars, lane, sheds, strands; sheds still with oars), `b8/sheet.jpg` (latest).

## Cost

Measured at 1440 x 810 with the town switched on and off, two passes each; other agents' jobs were also running. Frame time is the median, draws and triangles include shadows and all passes.

| View | On | Off | Added draws | Added triangles |
| --- | --- | --- | --- | --- |
| Emporion quay | 15.9 / 17.8 ms (p90 24 / 31) | 11.3 / 11.4 | 97 | 0.3 M |
| Avenue | 16.7 / 13.2 | 8.0 / 8.0 | 169 | 1.1 M |
| Hill over Zea | 14.4 / 14.3 | 11.5 / 11.7 | 152 | 0.8 M |
| Agora | 15.2 / 14.6 | 11.2 / 11.1 | 127 | 0.6 M |
| Acropolis | 32.9 / 28.8 | 29.2 / 28.3 | 35 | 0.6 M |
| Street in Athens | hidden | hidden | 0 | 0 |

The Acropolis is near the 30 fps limit with the port switched off as well. Hitches while walking were not measured.

## Tests

- Pass, 40 of 40: port-town (new, 3 tests), port-approach, attic-coast, attic-waters, lost-sites, outer-treads, crowds, survey-fortifications, travel-map, gymnasium-groves, ground-dressing.
- Neighbouring city tests, 16 files: 150 pass, 6 fail (agora-stoa twice, ilissos-temple, kerameikos-yard, kollytos-court, parthenon). All six are in the baseline list too.
- `frame-streams` fails here and also in a clean export of base, so it came with the merge.
- `phaleron-study` and `long-wall-shelters` fail as in the baseline.
- A wider run of 111 files was stopped part-way when the machine was overloaded; its remaining files were not run.

## Sources

Thuc. 1.93, 8.90, 8.93; Xen. Hell. 2.4.11; Zea Harbour Project (shed form and bay widths); Hoepfner and Schwandner (grid type). The brief's register gives the links; I did not re-read the ancient texts.

## Still weak

- The crown of Mounichia is open ground with scattered rocks, trees and grass. It needs more relief and planting.
- Phaleron has beached boats, nets and craft offshore, but no people or huts.
- Rope and sail stores are not separate buildings, though the brief asked for them.
- Empty plots are bare earth, house socles and yard walls are still beige-brown.
- Emporion wharf paving looks like trodden earth beside the cobbled lanes.
- Cranes and nets were seen only at middle distance, the booms and gulls not close up.

# Round two: eye level

## What changed

- **Emporion wharves.** Flag paving, pierced mooring stones, landing steps and jetties with gangplanks. Under the shelters stand scales, dry measures, money tables, sample tables and a scribe. Around them: jars in Chian, Mendean and Thasian shapes, grain sacks, bales tied with rope, hides, timber, sailcloth, anchors. Porters carry loads between ships and portico. `src/geo/port-quay.js`, `src/world/port-cargo.js`, `src/world/port-loads.js`, `src/world/port-model.js`, `src/world/port-harbour.js`.
- **Animals.** Dogs, cats, pack donkeys and pigeons, using the city's own models, fetched when the visitor comes within 120 m of the town. `src/world/port-animals.js`.
- **Streets.** Flags from the kerb to the wall and down the side of corner houses, fewer empty plots, walled gardens, planes, wells, benches, herms and stalls. The slanting link streets have gravel verges with planes and low shrubs. `src/geo/port-town.js`, `src/geo/port-places.js`, `src/world/port-town-model.js`.
- **Agora.** Gravel and flags, a two-aisled stoa on steps, stalls round the planes, boundary stones, people in groups, on the steps and walking. `src/world/port-agora.js`, `src/city/lost-sites.js`.
- **Triremes on the slips.** Planked hull, pitch, wales, ram, eyes, outrigger, oar ports, girding cables, shores and blocks. No oars are aboard. `src/world/port-trireme.js`.
- **Mounichia.** A fort with a path from the hill road, shrubs, limestone and more trees. The camouflage patches are gone.
- **People.** 900 standing or walking (32 of them porters) and 90 seated. `src/geo/port-people.js`.

Small hooks in files I do not own: `src/living/crowds.js` (seated people), `src/world/hill-relief.js` (softer bush tint within 560 m of Mounichia only), `src/preload.js` (regenerated).

## Pictures

Under `athens-work/piraeus/shots/`. Cameras marked abs need `--abs`. Pairs marked * have a similar, not identical, camera.

| Before | After | Camera of the after picture |
| --- | --- | --- |
| `b8/quay.jpg` | `c2/quay.jpg` | abs `-7291,3.25,3040;-7280,3.2,2990;64;9.5` |
| `b7/wharf.jpg` * | `c5/wharf.jpg` | abs `-7376,3.25,3192;-7388,3,3176;64;9` |
| none | `c3/scales.jpg` | abs `-7287.6,3.25,3011;-7282.7,2.8,3010;62;10` |
| none | `c5/bank.jpg` | abs `-7289.3,3.2,3043;-7294,2.6,3044;60;10` |
| none | `c3/steps.jpg` | abs `-7306,3.25,3033;-7303.5,1.2,3027;66;10` |
| `b8/avenue.jpg` | `c5/avenue.jpg` | abs `-6812,20.95,2754;-6990,20,2843;62;9` |
| `b7/zealane.jpg` | `c5/zealane.jpg` | abs `-6941,13,3528;-6900,16,3440;62;9` |
| `b8/agora.jpg` * | `c5/agora.jpg` | abs `-6966,30.3,3316;-6964,31.5,3270;62;9.5` |
| none | `c5/stoa.jpg` | abs `-6975,33,3268;-6948,35.5,3255;66;10` |
| `b8/shed.jpg` * | `c5/bow.jpg` | abs `-6838.6,3.0,3624.5;-6838,3,3612;66;10` |
| none | `c4/crown.jpg` | abs `-6238,87.95,3500;-6230,89.5,3440;60;10` |
| `b4/moun.jpg` | `c4/moun.jpg` | abs `-5830,3,3850;-5920,6,3680;62;9` |

## Cost

1440 x 810, port switched on and off, two passes each, with other agents' jobs running. Frame time is the median of a forced render, draws and triangles include shadows and all passes.

| View | On (p90) | Off | Added draws | Added triangles |
| --- | --- | --- | --- | --- |
| Emporion quay | 21.5 / 24.2 ms (56 / 35) | 17.7 / 17.2 | 157 | 1.8 M |
| Avenue | 24.2 / 20.6 (31 / 22) | 14.4 / 12.3 | 250 | 1.6 M |
| Hill over Zea | 16.3 / 16.4 (27 / 26) | 12.8 / 12.4 | 172 | 0.9 M |
| Agora | 21.4 / 22.5 (31 / 33) | 17.8 / 19.3 | 215 | 1.4 M |
| Ship-sheds, 3 m from a hull | 17.5 / 16.7 (19 / 18) | 13.4 / 12.9 | 147 | 1.7 M |
| Acropolis | 35.9 / 32.1 (38 / 34) | 32.3 / 31.0 | 45 | 0.7 M |
| Street in Athens | hidden | hidden | 0 | 0 |

The shooting tool's own frame measure is higher: quay 28.8 ms (p90 30.0), avenue 30.4 ms (p90 36.5). So the avenue is close to the 33 ms limit and some frames pass it. The Acropolis is about at the limit with the port off, and the port adds 1 to 4 ms. The quay's first pass had a p90 of 56 ms, so a hitch above 50 ms on arrival is possible; I did not measure hitches while walking, nor load time.

## Tests

46 of 46 pass on the final code: port-town, port-approach, attic-coast, attic-waters, lost-sites, outer-treads, crowds, survey-fortifications, travel-map, gymnasium-groves, ground-dressing, gl-image-light. The wider city tests were not repeated in this round.

I changed `test/port-town.test.mjs`: it now checks the new quay plan and the walkers' paths, and its limit on people is 1,000.

## Sources

Ath. Pol. 51 (port officers) and 19.2 (fort on Mounichia); Lys. 22; Xen. Hell. 5.1.21 and Dem. 35.29 (Deigma); Hermippos fr. 63 (goods); Grace and Lawall (jar shapes); Morrison, Coates and Rankov, and Loven (triremes and slips); IG II2 1604-1632 (hypozomata). Cited from general knowledge; I did not reread the texts this round. All positions, the stoa's plan, the fort's plan and the fittings are conjectural. The register is updated: `docs/coordination/MISSING-SUBURBS-PIRAEUS-406.md`.

## Still weak

- The lower part of the agora, nearest the camera in `c5/agora.jpg`, is still open gravel.
- Wide verges on the link streets are plain between the planes and the walls.
- Close up, shrubs show coarse leaves, and the ground on the crown is smooth.
- Seated men wear the cloak with chest bare, because that is the seated figure the city has.
- The theatre and the Artemis shrine on Mounichia are the round-one versions; I did not work on them or check them close up.
- Porters on the gangplanks were seen only at middle distance.
