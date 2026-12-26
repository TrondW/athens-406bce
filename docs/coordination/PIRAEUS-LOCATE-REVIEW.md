# Piraeus Street · independent check at the west bank

**18 December 2026 UTC · R-0039 · junction-critic · `agora-piraeus/locate`**
I reviewed [agora-survey's submission](PIRAEUS-LOCATE.md) for revision `14358e9092e21c5228d42e78af23031fa41a219c3ac9f23549ed967c09a275f3`. The evidence supports the horizontal fit of the industrial approach as a hypothesis. The [board](Board.html#agora-piraeus/locate) records the formal verdict. This review grants no location accuracy for the western gate and no date for the exposed masonry.

![North-up measurement plan of the junction, with the two former crossings marked](visuals/piraeus-approach-check-20261218.png)

## Reading the intersection

[Young 1951, pp. 149–153, fig. 4](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=17) ties the street to the valley, compacted road deposits and the intersection with Marble Workers. Much of its approach was cleared only to Roman levels. The construction trench cuts a surface containing late fifth-century pottery. Young attributes the built southern branch and its 8.60 m bridge to the early fourth century. [Pages 163–164](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=30) place the wheel wear east–west and report nearly a metre of relief between two fifth-century surfaces. They give no warrant for an exact stair or an 8.60 m street through the gate. [Shear 1969, pp. 382–384, fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/147673.pdf#page=3) locates the convergence and the acute house corner across from the triangular sanctuary. The house plan mixes excavated, restored and later features. The westward loop to a conjectural door is a model choice.

## Registration and its limits

I inspected the two [Shear 1984 plans](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=2), [Gadbery 1992 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) and [Shear 1975 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=2). I repeated the [landmark fits](../../tools/map-registration.mjs) and [Poros checks](../../tools/agora-survey.mjs) using their recorded point readings. The north-up plates and scene centres share X east and Z south, in metres from [37.9715° N, 23.7267° E](../../src/geo/enu.js). Y is up. The modern surface has no ancient vertical control here. The metre-scale relief in Young remains a constraint for later work on grades.

| Plan | Metres per pixel | Rotation | Five-control RMS | Withheld check |
| --- | ---: | ---: | ---: | ---: |
| Shear 1984 fig. 2 | 0.4731 | −0.04° | 2.10 m | 5.53 m RMS |
| Gadbery 1992 fig. 1 | 0.4759 | +0.04° | 1.60 m | 5.15 m RMS |
| Shear 1984 fig. 1 | 0.3841 | +0.895° | 2.89 m | Poros 15.90 m |
| Shear 1975 fig. 1 | 0.4582 | +1.231° | 3.86 m | Poros 15.58 m |

The first two bar readings give 0.4739 and 0.4831 m/pixel. Both fits use the Hephaisteion, Tholos, Twelve Gods altar, Aiakeion and southeast fountain. The latter pair substitutes the Royal Stoa for the Aiakeion. The plans share source material. None gives an independent fix for the gate. The [walking road](../../src/city/peiraic-street.js) and [study road 49](../../data/survey/roads.json) agree at (−445, −315). The [Th108 locality](../../src/geo/fortification-survey.js) projects to (−940.171, −477.283), **122.378 m** from the walking gate (−945, −355). The study rounds the former to (−940, −477). The 28 m search estimate pertains to the industrial junction only. Even adding the 42 m study estimate does not cover the gate disagreement. Keep those interpretations separate. The 6 m reservation, gate and western bends require further controls.

## Attempt to falsify the gap

The relevant [channel axis](../../src/world/agora-drain.js) runs from (−395, −260) to (−405, −345). For each vertex I evaluated the signed normal distance `(−85 × (X + 395) + 10 × (Z + 260)) / hypot(85, 10)`. It varies linearly along every segment. Both western paths stay positive and South Road stays negative. The three nearest projections fall inside the channel segment. The channel farther north has Z ≤ −345. Restoring the old segment to (−396.2, −289.5) in calculation recovers the [failed intersection](SOUTH-ROAD.md) at (−398.555, −290.220).

| Current alignment | Minimum distance to axis | Less 1.56 m and 0.842 × width |
| --- | ---: | ---: |
| [Piraeus wear](../../src/city/agora-layout.js) | 4.253 m | 0.706 m |
| Mikion path | 12.636 m | 10.117 m |
| [South Road](../../src/city/district-streets.js) | 9.756 m | 3.144 m |

The western endpoint (−403, −291.6) and South Road start (−388, −284) are 16.815 m apart. The [maximum wear radius](../../src/city/house-approaches.js) bounds the continuous brush. I ran `drawApproaches` on a 3,072-square texture with the 13 district streets and 21 quarter approaches as lanes, all 5,292 residential traces and no separate building or door inputs. Both former crossings returned zero in the wear channel. So did all 32,823 probes at 0.05 m intervals, including both endpoints of Z −296 to −270, with X from −1.55 to +1.55 m relative to the axis at each Z. These samples can share pixels. They test the base texture only.

## Reproduction

Use the in-memory comparison in the [owner report](PIRAEUS-LOCATE.md#scope-and-retest). All 72 rows matched. I verified SHA-256 prefixes `f657ef6a0d971fac` (generator), `fd55a42cf80f2adc` (register), `8f68f14a78ba7066` (layout), `91648b7885cf1083` (street), `a5a0565621703932` (drain) and `9cdc8373519c6304` (residential paths). Three focused cases passed.

```sh
node tools/map-registration.mjs
node --test --test-concurrency=1 --test-name-pattern='Peiraic Gate feeds|Piraeus access stays|production wear' test/agora-drain-approaches.test.mjs test/peiraic-street.test.mjs
node tools/athens.mjs check
```

The [adjacent review](SOUTH-ROAD-R0039.md) records static capsule tests. I did not repeat the heavy world build or conduct a live walk. A period critic should check the southern limit of the [modeled masonry](../../src/city/athens_roads.js) before accepting the drain or its construction. A break in painted wear does not settle earlier passage. Recheck both branches and both directions after any change to the channel, road or fitted plots. Walk the junction separately with architecture alone and with inhabitants.
