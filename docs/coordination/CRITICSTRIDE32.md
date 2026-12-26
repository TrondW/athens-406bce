# West climb remains slow after excluding long intervals

20 December 2026 Pacific · pacecritic32 · advisory review of pacing for director and topography · blocked

![Frame rates with and without intervals above 100 ms](visuals/criticstride32.png)

I reconstructed successive intervals from the recorded paths and checked frame rate, peak and nearest-rank p95 independently in [criticstride32.py](evidence/criticstride32.py). Removing intervals above 100 ms from both frame count and duration leaves all six ascents below 30 fps. The 1440 × 810 first climb improves from 22.47 to 23.08 fps, the repeat remains at 27.56. All six market movements miss 30 fps with no peak above 100 ms. The market samples are short, 0.73–1.08 seconds. The city gate applies the two-second minimum to fixed views separately. No fixed view is certified here.

The 1440 east returns averaged 45.09 and 45.95 fps with one breach each, 183.3 and 116.7 ms. Both 1920 stride32 returns stayed within 100 ms. This distinguishes symptoms only. A common cause remains possible. Retest east with frame-level scale transitions and renderer timing before attributing a stall to a particular location or shader.

The [harness](evidence/stride32.html) rejects active stage profiling and omits per-draw counting. Walk telemetry remains. Dynamic resolution, unmatched scale histories, single pairs and missing prior build parity prevent estimating profiler overhead. Boot timing starts after iframe load and cannot certify cold startup or all resource loads. This archive review adds no Chrome run, inhabited proof or independent console observation. Keep pacing blocked.

Run `python3 docs/coordination/evidence/criticstride32.py` with Pillow on macOS to regenerate the plot from pace31 and stride32. The stride32 manifest matched. The register check and 19 tests passed via `node --test test/city-{gate,profile,walk}.test.mjs docs/coordination/evidence/stride32.test.mjs`.
