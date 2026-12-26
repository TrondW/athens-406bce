# Independent summit timing review

21 December 2026 · Eastpair39 · [Performance charter](../CRITICS.md#performance) · pacing remains blocked

**The two west climbs fail the 30 fps minimum.** The [owner's diagnostic](pulse42-live.md) is supported within its stated windows. I recomputed intervals from successive elapsed path times and fixed-view gaps, applied the [city gate](../../../tools/city-gate.mjs) limits before rounding, checked the recorded travel, and grouped the raw draw records independently of the owner's reader. No recapture, engine change, visual acceptance or approval.

| West climb | Seconds | fps | p95 ms | Peak ms | Full / 79% / two-thirds city targets |
|---|---:|---:|---:|---:|---:|
| First | 10.669 | 27.37 | 66.5 | 83.3 | 3 / 9 / 280 |
| Same-document repeat | 10.651 | 26.38 | 64.8 | 81.8 | 3 / 7 / 271 |

[All 13 timing windows](pulse42-critic.json) exceed two seconds. The eight chamber legs and three stationary views pass those timing thresholds, with a maximum 83.4 ms interval on the warm east entry. Both climbs meet the recorded ascent, station, displacement and step requirements. No movement reported a collision or dropped held key. The [driver](pulse42-run.mjs) uses walker controls and directed aim. It cannot establish physical input latency or pointer lock.

Across the wider callback log, 133.3 ms separates the first west return and east setup, 116.6 ms separates the east return and repeat setup, and 133.4 ms separates the warm east return and fixed-view setup. These unscored gaps cross camera changes with no held movement input. Missing callbacks need not be single rendered frames. Do not extend the 83.4 ms claim to the entire session.

## Attribution limits

Of 3,322 city draws, 187 fresh draws were excluded. Of 3,135 cached pairs, 2,188 had held movement keys and 947 did not. On the climbs the paired CPU wall medians are 32.90 / 35.60 ms and GPU elapsed medians 2.44 / 2.45 ms. City submission and driver waits merit investigation. These overlapping intervals cannot isolate shader work, exclude other GPU passes, distinguish host contention or demonstrate a speedup. The two climbs have different scale distributions. No control measures the cost of the probe.

The archive identifies Chrome 159, WebGL 2 on ANGLE Metal Apple M4 Max, 720 × 405 CSS at DPR 2, 1440 × 810 canvas, 09:00 clear and people, animals and sound off. Recorded readiness took 18.811 s. The first traversal provides no cold cache guarantee. Empty visibility, page error, GPU validation and failed resource lists apply only to captured observations. Error listeners attached after frame load. The raw data cannot prove complete console coverage, uninterrupted foreground visibility or system idleness. The trace has no visual image comparison. Selected source hashes agree with the manifest. The revision alone cannot establish all executed bytes.

Missing work includes a controlled native comparison without timer instrumentation, cold and repeat visits with matched conditions, the market jar approach, turn and retreat, inhabited coverage and other districts. Keep timing and appearance gates open. Match build, device, camera, hour, traffic and scale behavior, preserve quality, isolate heavy jobs and retain complete browser logs and armed frame records across resets.

## Audit trail

The [independent reducer](pulse42-critic.py) pins the local archive digest and checks timing, target counts, movement, query status and route fields. The owner's reader reproduced its receipt byte for byte. All 40 affected tests passed.

```sh
d=docs/coordination/evidence
python3 "$d/pulse42-critic.py" | cmp - "$d/pulse42-critic.json"
node "$d/pulse42-read.mjs" out/pulse42-summit-a/trace.json | cmp - "$d/pulse42-live.json"
shasum -a 256 -c "$d/pulse42.sha256"
node --test "$d/pulse42.test.mjs" test/city-profile.test.mjs test/gl-optics.test.mjs test/city-gate.test.mjs
```
