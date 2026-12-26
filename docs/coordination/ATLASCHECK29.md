# Round Bath atlas change and installed lighting

19 December 2026 Pacific · bathfit29 · independent light review

The changed file among the twelve [previous](evidence/light27.json) and [current](evidence/light29.json) hashes is the reconstruction atlas. Restoring just two serialized [prior rows](evidence/bath29-prior.json) in memory reverses its SHA-256 from bf00e38e7db3 to d03b9765f9c8. The native bath build moved from blocked to done with an implementation file and the review became ready. No placement or review decision follows from this transition.

All three installed irradiance binaries and their three signed asset receipts independently match the prior and new SHA-256 values. The receipt asset hashes agree with the bytes. This verifies unchanged artifacts. It does not resolve the [Tripods shortfall and Agora differences](LIGHT27.md). No field write, tracing, Chrome, D09 or pass.

The [bath evidence](BATH29.md) and [registration check](BATHFIT29.md) concern only a separate study of the first system. Stroszeck, [e-Forschungsberichte 2014/2, pp. 48–50, figs. 3–7 and 9](https://publications.dainst.org/journals/efb/article/download/1749/4657#page=4). The late fifth-century destruction leaves operation in summer 406 BCE uncertain. Keep later chambers excluded.

Reproduce all 18 checks with `node --test docs/coordination/evidence/{atlascheck29,light22,h07sync19}.test.mjs test/{irradiance,probe-gaps}.test.mjs`.
