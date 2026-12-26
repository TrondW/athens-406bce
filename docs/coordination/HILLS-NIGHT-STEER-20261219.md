# Carrying water, grain and bread around the corner at 9750

19 December 2026 UTC · R-0039 · lanes · hills · isolated steering by director · summer 406 BCE model

![Proposed and previous walking targets on the installed 1.38 m strip, with complete controller returns](visuals/hills-night-steer-20261219.png)

**All six complete round trips cleared under the proposed steering.** The [unaltered replay](HILLS-NIGHT-SCREEN-20261219.md) recorded 19 house contact frames on each of the three 0.50 m returns. The same 0.42 m and 0.50 m trials under [director’s target adjustment](NIGHT-CORNER-20261219.md) reached each turn and came back without contact, lost support or a spawn adjustment. Each destination and graph distance stayed fixed. The ordinary walker started at the top of the home stair. The wider walker started at the service point and approached from the other direction. The [records](evidence/hills-night-steer-20261219.json) include all updates and distances as totals per walk.

The [replay](evidence/hills-night-steer-20261219.mjs) applies the optional 0.375 m shift to the ordinary steering line on the installed network. It asserts that each errand actually visits (−224, 622.625) once on the proposed one-way line. It reads the existing graph 1dc42c9e and atlas 594c54ad, independently of the western pocket experiment. Cart motion was 50960933. The six carts move continuously through each run, so their precise phases can differ when the path length changes.

Each of the 980 centre samples at most 10 mm apart remained inside the model's existing ground wear reserve. The lowest unfiltered green channel fell from 122 to 83 out of 255. Samples can share texture pixels. Minimum separation to a trunk surface fell from 2.333 to 2.229 m and to a plant centre from 1.296 to 1.099 m. The four plant groups include meadow groves, capers, maquis and lavender. These checks cover the two altered legs. They do not establish a full load-width strip, foliage overhang, an ancient street, access rights, appearance or behaviour with people. The [plot](evidence/hills-night-steer-plan-20261219.mjs) uses the existing width of wear and the two target lines.

```sh
node docs/coordination/evidence/hills-night-steer-20261219.mjs --carts | cmp - docs/coordination/evidence/hills-night-steer-20261219.json
node docs/coordination/evidence/hills-night-steer-plan-20261219.mjs | rsvg-convert -o /tmp/hills-night-steering.png
```

Keep the original control. The proposed steering still requires independent review, other cart phases and separate live architectural and inhabited walks. No production inputs, atlas, bakes or shared steering changed.
