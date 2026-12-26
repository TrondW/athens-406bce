# Cached city pass timing preflight · 21 Dec 2026

The stride33 trials left the pacing gate open. The standard profiler's city stage records wall time on the submitting thread, which can include driver stalls. It cannot establish how much time the GPU spent on those commands. This isolated review page keeps the same profile flag and movement functions. Production code never imports the probe. The probe changes no render settings or clock values.

## Measurement

[pulse42.mjs](pulse42.mjs) wraps only the current renderer instance for the duration of the trial. It records the original main scene and camera draw to one of the three city radiance targets. It excludes reflections, other render targets and nested calls from separate counting. It marks fresh or unknown shadows separately before Three can consume the update. A shadow refreshed by an earlier reflection still excludes that frame. Each cached row includes the actual submitted target, dimensions, movement phase, held keys and scale. CPU duration brackets the original draw alone, in the game window's performance timebase.

The optional WebGL 2 elapsed query includes commands between begin and end. It can include GPU idle gaps during CPU submission. Neither interval is shader time. They can overlap and must never be summed or subtracted for attribution. The probe skips occupied timers. It polls on later animation callbacks without waiting, finishing, flushing or reading GL errors. Up to 12 queries can remain outstanding. Disjoint observations discard the pending batch. Missing, invalid, expired, lost-context or saturated measurements have explicit statuses and null GPU values. Only valid pairs enter the paired summary. A successful synthetic test proves no real device speed or timer support.

## Repeat

From the repository root after foreground clearance and a field booking, use a fresh run name per invocation.

```sh
node docs/coordination/evidence/pulse42-serve.mjs summit-a summit timer quiet
node docs/coordination/evidence/pulse42-serve.mjs market-a market timer quiet
```

Open the printed loopback page once in foreground hardware Chrome. Close the tab after the report saves. The one-shot server closes on save, interruption or timeout. Raw reports go to out/pulse42-NAME/trace.json with selected boundary hashes. These identify local files only. They cannot prove runtime bytes, GPU use or host idleness. For controls use cpu (wrapper only) or control (standard stages only). Compare the same route, device, build, population, target dimensions and weather. Instrumentation itself can perturb timings. No production switch, benchmark certification or visual acceptance follows from this diagnostic.

[pulse42-run.mjs](pulse42-run.mjs) reuses the summit and market walk paths twice in the same document, then checks three still poses for at least 2.1 seconds each. First means first traversals in that document, with no guarantee of cold driver or disk caches. Error listeners begin after frame load. Inspect the original browser log for earlier failures before relying on any run. Preserve incomplete reports and check resource, visibility, input, route, frame size and drift evidence separately.

## Preflight result

39 tests passed including asynchronous pairing, invalidation and disposal. The accompanying plotted values are deterministic synthetic fixtures in [pulse42.test.mjs](pulse42.test.mjs).

```sh
node --test docs/coordination/evidence/pulse42.test.mjs test/city-profile.test.mjs test/gl-optics.test.mjs test/city-gate.test.mjs
python3 docs/coordination/evidence/pulse42-plot.py
```
