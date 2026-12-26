# Keep the original renderer after six walking trials

20 December 2026 Pacific · director · pacing · 87fd175 working tree on Athena

![Ascent and approach comparison](visuals/stride33-trial.png)

Fewer triangles in [offline replay](DRAW33TRIAL.md) did not deliver a consistent improvement on foot. The original missed 6 of 22 timing windows, timber alone 11, and timber with the seven road and water meshes 9. The combined selector missed the 30 fps target on both climbs and hit 266.7 ms under the portico. No renderer change has been installed. The [independent reader and verdict](evidence/survey33draw-live.md) give rates, p95, peak, scale and uncertainty. Revisit city shading versus submission cost under matched scale before promoting either idea.

## Scope and files

Chrome 159, M4 Max, WebGL 2, architecture only, clear. First visit then repeat in each page. Summit 09:00 in baseline, timber, combined order. Market 17:45 in reverse order. Each visit uses the game walker. Three fixed views followed each pair of visits. Six runs, 48 movement legs, 18 fixed windows and 18 original PNGs at 1440 × 810. The captures have identical fixed eye positions and end at scale one. No captured input loss, collision, page error or GPU error. No observed Chrome console warning or error in spot checks. No full network audit. Variable load on the shared Mac and different adaptive scale histories limit causal conclusions. The first visit does not imply a cleared shader cache.

The [native pixel comparison](evidence/stride33-pixels.txt) counts all changed pixels, then those exceeding eight channel levels, bounding box and maximum channel difference. The timber stair view is byte-identical. Other images differ, with up to 93,125 pixels above that threshold in the market. A single ordered capture cannot isolate temporal variation from a geometry difference. Do not certify visual equivalence. The [hash list](evidence/stride33.sha256) covers six unabridged path traces and the original frames in the local out/chrome-review/stride33 archive.

## Replay

Use the repository root. [Build](evidence/stride33-build.mjs) generates three disposable entry pages and selector copies from the local index, [candidate patch](evidence/draw33trial.patch) and 514da1ce source. It refuses existing files. Run the [server](evidence/stride33-serve.mjs) on a free port 8034. Open [the trial](http://127.0.0.1:8034/docs/coordination/evidence/stride33.html) only with exclusive foreground access. New results go to the fresh directory printed by the server. Use a separate archive for each run. The accepted baseline remains unchanged.

```sh
node docs/coordination/evidence/stride33-build.mjs
node docs/coordination/evidence/stride33-serve.mjs
```

To recheck the original records locally run `shasum -a 256 -c docs/coordination/evidence/stride33.sha256`, `node docs/coordination/evidence/survey33draw-live.mjs` and `python3 docs/coordination/evidence/stride33-pixels.py`. The chart uses [stride33-plot.py](evidence/stride33-plot.py).
