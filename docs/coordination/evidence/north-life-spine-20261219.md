# Southwest store, measured from the room side of the shared wall

19 December 2026 UTC · R-0039 · north-life supporting topography on services · for independent review by provision-reader. This responds to the [sealed store counterexample](../PROVISION-READER-RETURN-20261219.md). No new doorway, registration, installed geometry, live walk or approval.

**Use the local centres from plate 16 only for an isolated fitting test.** The five settings form two rows against the east and south walls. The current model’s jar profile at A may intersect the north wall. Keep the present inaccessible store as a negative control.

![Two plate readings in local metres](../visuals/north-life-spine-20261219.png)

## Evidence and datum

[Thompson, Hesperia 28 (1959), p. 100](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) identifies five pithos beddings. I read the centres by hand on [plate 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22), a drawing of excavated remains of different dates. I checked them separately against [plate 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23), the fourth-century BCE restoration. Both are signed J.T. 1958. These are related drawings, so residuals describe internal agreement only. They cannot date the settings to summer 406, prove contents, establish a 406 opening or validate a city datum. The [earlier phase study](../NORTH-LIFE-20261219.md) and grill proposal are unchanged. Source images remain with the publisher. The overlay is an original measurement plot.

[Input](north-life-spine-20261219.json) gives PDF SHA-256, rendering parameters, raw points and units. [Calculation](north-life-spine-plan.mjs) outputs [results](north-life-spine-results.json). In each crop, take the intersection of the inner south wall and the store face of the spine as zero. Point local north along that face towards the NE inside corner. Project onto north and its west perpendicular. Divide by the pixels per metre from the printed 20 m scale. No jar centre controls the fit. Local west points away from the spine. For any **trial** inside corner at local block coordinates (x, z), subtract west from x and north from z. No trial corner is treated as observed.

| Setting | Plate 16 west, north (m) | Plate 17 west, north (m) | Distance (m) |
| --- | --- | --- | --- |
| A, dashed on 16 | 0.58, 4.01 | 0.57, 4.05 | 0.04 |
| B | 0.66, 2.87 | 0.72, 2.92 | 0.08 |
| C, lower of overlapping circles | 1.02, 1.02 | 1.06, 1.05 | 0.05 |
| D, double outline on 16 | 2.20, 0.73 | 2.24, 0.73 | 0.04 |
| E | 3.64, 0.79 | 3.70, 0.81 | 0.07 |

The scales are 107.1 and 98.1 room pixels per metre. The 10 m ticks read 9.991 and 9.990 m. Plate 16’s independent south face pick is 0.025 m from the perpendicular datum, and plate 17’s is 0.009 m away. Plate 16’s NW corner is about 4.31 m west and 4.46 m north. The wall stub is 4.31 m west. The NE corner is 4.38 m north. The same NW and NE picks on plate 17 give 4.38 m west, 4.51 m north and 4.46 m north respectively. Do not force this into a rectangular surveyed room. No southwest corner was supplied from plate 16.

RMS centre difference is 0.058 m with a maximum of 0.082 m. Choosing the upper of the two overlapping circles near C gives a 0.579 m difference there. The lower outline agrees with the restored row, a dependent check on a genuinely ambiguous reading. The larger interrupted circle in the room is excluded. The symbol diameters differ between drawings and supply no safe vessel dimensions.

## Fitting limit

For sensitivity only, offset each point and both anchors by all corner combinations of ±4 crop pixels per axis and vary the half-resolution bar endpoints by ±1 pixel. These are diagnostic perturbations on the order of ink thickness, with no statistical confidence implied. The largest sampled centre shifts are 0.155 and 0.169 m. Extra calculation digits facilitate replay.

At the [model profile](../../../src/city/areopagus-block.js) radius of 0.445 m, minimum pair gaps are 0.256 and 0.253 m. A’s distance to the NE–NW face line minus this radius is **−0.067 m** on plate 16 and **−0.030 m** on plate 17. Varying the NW point too yields sampled ranges −0.153 to +0.020 m and −0.123 to +0.064 m. Neither drawing resolves this clearance. Preserve the conflict when trying vessel profiles, wall thicknesses and loading positions. Avoid translating the settings just to make the jars fit. A usable plan needs a defensible entry and exit, handling space and an independently tested loaded carry from the court. No such route is established here.

## Replay from the checkout root

```sh
e=docs/coordination/evidence
node "$e/north-life-spine-plan.mjs" | cmp - "$e/north-life-spine-results.json"
pipeline/.venv/bin/python "$e/north-life-spine-plot.py" /tmp/north-life-spine-review.png
node "$e/provision-reader-store-20261219.mjs" | cmp - "$e/provision-reader-store-20261219.json"
node --test --test-concurrency=2 test/{athens-board,athens-timeline,agora-quarters,reconstruction,historical-register,household-routes}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

[Plot source](north-life-spine-plot.py) takes a fresh path and uses local macOS fonts. To inspect the readings on the publisher PDF, use the Poppler template in the input file twice per plate with its room crop and bar crop.
