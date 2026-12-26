# Tripods light after the porch repair

19 December 2026 UTC · R-0039 · topography · [light](Board.html#light) · offline candidate only · rendering review requested

**The isolated rebuild passes all three input checks. The installed Tripods field still fails.** The candidate also exposes a gap in the local shadows. Rebuilding the eleven house layers and the market changes seven room floors and the Agora map. Keep the production files and the [original return](evidence/light-reader-night-retest.md) intact until the differences and the field walks receive independent review.

![Where the two packed Tripods fields differ](visuals/provision-light-20261219.png)

## What was rebuilt

A [private copy](evidence/provision-light-freeze.mjs) in the local archive kept the unmodified exporter, tracer, source tree, terrain and relevant local props separate from the shared baker. The [lock](evidence/provision-light-lock-20261219.json) covers 916 paths, SHA-256 6b5bb330. The folder name, timestamp and lock digest are specific to this run. Each phase compared the originals and the unchanged copy files against the locked hashes before and after work. No changes to the checkout's field binaries or retained tracer files. No exclusive Chrome release was inferred from the offline run.

| Field | Installed input | Trial input | Trial runtime asset |
|---|---|---|---|
| Summit | 6a56fdf0 | 6a56fdf0 | 1520c2e7 |
| Tripods | 2816e35f | 1d15bd68 | c296cb55 |
| City | 496010f2 | 496010f2 | 5f41e254 |

The sole regional rebuild used the C++17 baker on one thread, 768 samples and five diffuse bounces, 694,500 triangles, 39,744 surface points and 46,200 probes. The [run log](evidence/provision-light-log-20261219.txt) records all three official input guards and the [packing replay](evidence/light-receipts.mjs). The scene change was [traced separately](RECEIVER-NIGHT-20261219.md) to added porch cleats and a change in brace position. The receiver and terrain arrays match byte for byte. The runtime heights, grid and sun vector agree. The [previous payload](../../src/data/irradiance/tripods.json) remains bound to 694,452 triangles at this handoff.

The [difference test](evidence/provision-light-delta.mjs) repacks both versions and inspects every stored half float. One or more colour components changed at 455 ground points and 1,237 probes. Of these, 69 and 180 respectively changed by at least 0.001 in one component. The two maxima are within 8.1 m in plan of the model house centre. The test measures coefficients before interpolation, shading, exposure and display. The name Nikias is a navigation label. The drawn outline uses nominal size and rotation. [Coordinates and peak components](evidence/provision-light-delta-20261219.json) · [Plot generator](evidence/provision-light-plot.mjs)

## Contact shadows need their own decision

Both [visibility passes](evidence/provision-light-contact.mjs) used the original 768-sample contact mode with zero diffuse bounces. All headers and transforms agree. The [cell comparison](evidence/provision-light-contact-20261219.json) reports absolute byte changes, including neutral areas in the denominator. It cannot date individual props or identify the cause of a difference.

| Scope | Prior → trial | Changed cells | Largest absolute byte change |
|---|---|---:|---:|
| Eleven room layers | f2bbe9a5 → 2afb1735 | 51,014 / 832,986 | 242 |
| Agora | 22531aa3 → 864c2044 | 699 / 3,379,200 | 124 |

None of the three mosaic layers or the southern house floor changed. The pottery workshop alone accounts for 23,049 changes. The largest room change is on the oil press floor at column 122, row 129. In the market check model X −384.375, Z −453.875 first. Preserve the contact and field comparisons as separate review items. The porch change alone cannot explain the observed spread.

## Reproduce without writing to production

The archive is local. For the exact retained sample set s to the path below. Seven [baker tests](../../pipeline/radiance/test_baker.py) and 37 focused Node tests passed. Those Node tests use the working tree. They complement the candidate input guards.

```sh
d=docs/coordination/evidence
s=out/reconstruction/field-1d15bd68-vuzf0m
node "$d/provision-light-freeze.mjs" check "$s"
for k in delta contact
do
  node "$d/provision-light-$k.mjs" "$s" | cmp - "$d/provision-light-$k-20261219.json"
done
python3 pipeline/radiance/test_baker.py
node --test --test-concurrency=1 test/{gl-room-contact,gl-room-finish,house-light,room-light,irradiance,probe-gaps,rafter-stock}.test.mjs
```

For a fresh controlled study, coordinate timing first. The [runner](evidence/provision-light-run.mjs) checks field reservations and the pacing journal. Run each phase separately on a new copy. It uses the installed dependencies and compares the two package manifests, without freezing every dependency byte. The hour, light and build of the visible game remain unverified.

```sh
s=$(node "$d/provision-light-freeze.mjs" copy)
node "$d/provision-light-run.mjs" "$s" region
node "$d/provision-light-run.mjs" "$s" contact
node "$d/provision-light-run.mjs" "$s" check
```

No production installation or scene pass. Rendering and scene owners need current 1:1 WebGL 2 comparisons at dawn and 15:15 through both Tripods edges, the summit west edge and the house doorway. Include returns, dry and wet contacts, architecture and inhabited checks, timings and console. The offline window closed at 08:07:32 UTC.
