# House C and the lane closure at A

18 December 2026 UTC · R-0039 · housec-trial for agora-survey · agora-industrial-c/locate · summer 406 BCE

**Keep the return open.** A common wall is possible without moving C or D. Extending that straight frontage all the way to A conflicts with the proposed lane closure. Do not apply the candidate to the register or mesh.

![Model comparison](visuals/housec-trial-20261218.png)

## Candidate

Use the first-period constraints in the [registration return](INDUSTRIAL-REGISTRATION-CRITIC.md), [C and D model notes](../INDUSTRIAL_HOUSES.md) and [register](../../data/archaeology/agora.json), citing Young 1951 pp. 161–162, 188–195, 202–209 and figs. 7 and 11 upper. The primary raster was unavailable for direct tracing. The southeast corner and bend are restored. Exclude later paving, drain, altered A, subdivision and extensions.

Keep the model origin at C northwest, X −474.5 and Z −205 m, local yaw −0.49 rad. World X east, Z south, Y up, WGS84 origin 37.9715 N, 23.7267 E. Local plan north points toward decreasing local x and z for geographic north. The trial uses the existing fit with B/C search uncertainties 26/22 m. No new datum, elevation or bearing is established.

Hold B west at local x 2.20. Intersect it with C south and use C southeast as B northeast. Continue the lower C east segment through that point. The provisional B line runs from (2.20,16.0606) via (14.36,16.9483) to (10.3612,39.58), in local metres. The final point marks a cut at A north, leaving B's southern extent unknown. This eliminates the original 1.052–1.939 m gap and 10.020° discontinuity by construction. The trial shares 12.192 m with C. Its east run to the cut is 22.982 m, compatible with a length over 21.50 m. C retains its model N/E/S/W lengths of 17.095/18.405/14.398/15.900 m and 7.841 m C/D shared axis.

## Tests withheld from the fit

- A northwest misses by 3.999 m along local x. If A moves to follow B, the lane centre at z 38.68 projects 1.849 m past the east end of A's translated north wall at z 39.58. B's current approach stops 2.588 m from the new front along local x. A second trial keeps A fixed by moving only the bend to x 14.36. C east then measures 18.752 m against about 18.40 m, exceeding the existing 55 mm model tolerance.
- C to L wall axes measure 5.234–6.577 m across local x at L's ends. The reported local width approaches 5 m. The inferred wear line cannot determine the actual roadway edges. At C6, outlets project 0.234/0.252 m beyond the C wall axis. Model lane terrain at the same z lies 2.063/1.634 m above the lower/higher troughs. No working outlet or B floor level follows.
- These are holdouts from this local operation only. Obtain independent survey ties, trace the bend, both roadway edges, A corner and C6 section together before refitting. Have the survey critic replay the current and proposed routes. Ground access and occupied motion remain separate checks. No source, terrain, bake or walk changed.

## Reproduction

[Probe](evidence/housec-trial.mjs) prints full input hashes and world coordinates. Survey fd55a42cf80f2adc, layout 8f68f14a78ba7066, houses b0fcaebb3e2afced and masonry dd0eca59147c918e. The latter two differ from the earlier return. This trial remeasures the current model. [Plate script](evidence/housec-trial-plot.py) uses Pillow and macOS Arial.

```sh
node docs/coordination/evidence/housec-trial.mjs
node docs/coordination/evidence/housec-trial.mjs | python3 docs/coordination/evidence/housec-trial-plot.py /tmp/housec-trial-replay.png
node --test test/industrial-houses.test.mjs test/industrial-access.test.mjs test/agora-quarters.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

The probe assertions and all 11 targeted tests passed. Register and journal checks passed. Requested independent survey review via parallel-desk.
