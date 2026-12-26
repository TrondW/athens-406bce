# Shared Agora survey recheck

19 December 2026 Pacific · survey27 · independent of the M 17:7 revision and survey submissions · summer 406 BCE.

**Retain the 17 horizontal location decisions within their original limits.** The [replay](evidence/survey27-check.mjs) reconstructs the exact pre-change survey bytes in memory and checks both SHA-256 values. With the journal at event 1434, substituting only that old survey hash restores all 17 prior decision digests. The only differing fields are date, decision and sources on agora-north-pit-lane. [M 17:7](https://www.agathe.gr/id/agora/deposit/m%2017%3A7), circa 450–425 BCE, gives no warrant to open a hole in 406. The sealing year remains uncertain. No court, access, height, construction, field or phase decision follows.

## Control checks

WGS84 origin 37.9715° N, 23.7267° E, zero reference height. X east, Y up, Z south in metres. North is negative Z. Bounds are search tolerances. Fits describe the model.

- [Block, four houses and two lanes](AREOPAGUS-LOCATE.md). Thompson 1959 pp. 100–103, pls. 16–17, 20–21. Rotating around (−306.35, −290.18) by the inverse 10.5° stoa bearing reproduces the block from −21 to +1.01 across and 17 to 40 deep in local coordinates. Spine −10, cross walls 27.8 west and 28.1 east, lane axes −22.5 and +2.5. Keep 12 m and 13 m uncertainties and the vertical return.
- [NE centre](NE-TERRACE-LOCATE.md). Shear 1971 p. 266 locates the later overlying house. Retain only a 33 m search radius around (−266, −209). Leave infill and the paired lots unresolved.
- [K, well and L](INDUSTRIAL-KL-RECHECK.md). Young 1951 pp. 238–243, 246–247. Retain 26, 26 and 27 m respectively. West fronts 8.60 and 7.60 m are fitted. No later enclosed workshop implied.
- [Strategeion and Gamma](GAMMA-DELTA-LOCALITY-CRITIC.md). Reproduced marker to centre 22.31 m within 25 m, and Gamma (−430.39, −337.33) within rounding of its projected point. Preserve 24 m for Gamma. Simon well remains outside this decision.
- [Painted Stoa alley, rubble and water](POIKILE-LOCATE-REVIEW.md). Shear 1984 pp. 5–7, 48–49, fig. 4. Fitted pipe starts on the alley axis and spans 12.056 m against roughly 12 m reported. Preserve 21, 23 and 23 m bounds. West crossing unresolved.
- [South Road](SOUTH-ROAD-LABEL-FIT.md). Shear 1984 fig. 2 and Gadbery 1992 fig. 1 give 0.4731 and 0.4759 m per drawing unit, RMS 5.53 and 5.15 m. Held-out stoa distances 2.62 and 3.79 m. South Road label offset 9.76 m. No inference of a drain crossing or approval of the dependent plan.

Run node on evidence/survey27-check.mjs, industry-workshops-critic.mjs, gamma-locality-critic.mjs and south-road-label-fit.mjs in this directory's evidence folder. All four ran successfully. Node tests industrial-location, agora-drain-approaches, agora-quarters, reconstruction and evidence/pits22-check passed 17/17. Initial project check reported 17 stale locations plus roads-f085/plan. See the CLI journal for current verdicts. [Replay counts](visuals/survey27.png).
