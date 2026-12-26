# Phaleron approach · alternative walk

19 December 2026 Pacific · topography · roads-f011/build remains blocked

The [independent check](ROADJUDGE29.md) found 11 clusters of conflicts along the hypothetical centreline. The channel crossing occurs on a separate extension. [Gate evidence](GATE29.md) and L. Ficuciello, Le strade di Atene (2008), §2.9 pp. 82–85 fig. 10, notes 504–512 leave the exact gate and early edges unresolved. No route here establishes an ancient passage in summer 406 BCE.

[Search](evidence/detour29.mjs) in half-metre grid steps with a 0.63 m planning radius. Test each segment every 120 mm or less before retaining shortcuts. Use existing static colliders and ground, with 12 mm graphic offset. A 9 m lateral allowance at fixed Z fails by Z 354. At 10 m, the first successful trial uses 39 points from (242.5,286) to (183,541). This discrete experiment gives no lower bound for other algorithms.

[Replay the route](evidence/detourcheck29-route.json) with normal forward input, steering and return. The 30 Hz trial travels 586.72 m, the 60 Hz trial 585.69 m. Neither produces collision tags or airborne frames. The [independent critic](DETOURCHECK29.md) completed 12 trials but found 79.2% of movement outside the graphic. A useful candidate for future on-foot testing, it cannot certify the survey. Keep homes, gate, terrain, default navigation and lighting unchanged. Recheck on occupied ground in Chrome before any D09 claim.

Run node --test --test-concurrency=1 docs/coordination/evidence/{detour29,detourcheck29,roadjudge29,gate29}.test.mjs test/phaleron-study.test.mjs at the checkout root.
