# House C and D combined construction return

19 December 2026 Pacific · topography · services · 7e937dd plus shared working files

**Do not install.** The isolated [combined loader](evidence/pair28-loader.mjs) resolves the overlapping terrain edits into one grid. It combines [C soil and apron](FAN28.md), [extended bedding](FANCRITIC28.md), [C head](FEEDCRITIC28.md), [D section](DGRADE28.md) and [D perimeter](DVERIFY28.md). It adds 110,830 triangles to the installed core. Keep the installed scene and its tests intact.

## Reproduction

From the checkout, run the first two commands to verify the observations. The third intentionally reproduces the candidate failures.

```sh
node --test --test-concurrency=1 docs/coordination/evidence/{pair28,paircheck28}.test.mjs
node --import ./docs/coordination/evidence/pair28-loader.mjs docs/coordination/evidence/pair28.mjs
node --import ./docs/coordination/evidence/pair28-loader.mjs --test --test-concurrency=1 test/industrial-*.test.mjs
```

All 17 model sill centres clear. C6 upper channel clears by only 4 mm at its least favourable point. The lower channel remains buried. Extending the provisional D5 soil by 15 mm to local Z −6.180 removes a 2.4 mm unsupported point introduced by the common grid. All 21,456 floor perimeter and 55,096 passage probes are supported. The D outlet still meets rising ground at X 17.32. No discharge claim.

**Twelve of 14 industrial checks pass on the candidate.** The two returns need different remedies.

- At six wall edges 118 of the original edge samples exceed the cut limit. The [independent section test](evidence/paircheck28.test.mjs) puts the C6 clay at Y 74.49305 against raw ground Y 75.59749. The minimum cut is 1.10444 m. A further bedding adjustment cannot meet the 0.50 m limit. The 401-point sweeps peak at 1.230 m. Reconcile building registration and the street grade with [the survey critic](AXISCRITIC28.md) before moving any walls or requesting shared terrain.
- The existing D test builds a coarse 12 × 12 grid. It misses the refined surface and presumes an uphill obstruction at X 17. Test the rendered terrain independently. The final clay edge leaves about 79.6 mm of unsupported wheel height over about 0.20 mm of horizontal travel. Treat the step and offset collisions as open. Preserve the installed regression and compare both widths at 30 and 60 Hz.

R. S. Young, “An Industrial District of Ancient Athens,” Hesperia 20 (1951), [fig. 11 upper and pp. 205–207](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), [pp. 217–219, n. 98](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83). These cuts and gradients are modern trials. No later Great Drain inlet, C/D communication or workshop occupation inferred for 406 BCE. Keep D09 architecture and inhabited motion, lighting and performance outstanding. No Chrome or bake claimed.

Other independent dating checks retained the holds for [House G](G28.md), [House H](H28.md), [the western shops](SHOPS28.md), [Melite](MELITE28.md) and [Upper South Road](UPPER28.md). Earlier occupation alone does not date a finished road or workshop.
