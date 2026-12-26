# House D floor section

19 December 2026 Pacific · dsoil28 for topography · 7e937dd plus working files · isolated trial for agora-industrial-d/build

[ACCESS20](ACCESS20.md) found 625 mm of terrain over D5 at local (18.50, −4). The coarse triangles also leave the west underside unsupported. The installed clay runs from X 13.55 to 19.23 and Z −6.06 to −2.56 at court datum +40 mm, 230 mm thick. The [loader](evidence/dsoil28-loader.mjs) reuses the SILL28 refinement method without importing any House C edits. [Nine cells](evidence/dsoil28-terrain.mjs) subdivided at 78.125 mm add 64,782 triangles. Soil under the slab is confined to 140–200 mm below its top. Returns start 105 mm past the axes. The projected interpolation footprint extends at most another 106 mm, inside the nominal 224 mm stone half-width. This is a model constraint, not an excavation measurement.

The [paired trial](evidence/dsoil28.mjs) samples a 569 by 351 grid including all edges at 10 mm intervals. [Result](evidence/dsoil28.json) changes 104,237 buried and 64,494 unsupported samples to zero each. Twenty terrain rays confirm interpolation. The industrial support function agrees within 4 µm. The 20 mm perimeter trial measured 200 mm spill under walls and no change beyond the wall band over 10 µm. Maximum sampled cut 1.083 m and fill 0.464 m need construction review. The D2/5 sill now sits 238 mm above soil, with 22 mm overlap. Test its outer toes separately. The other 16 centres and C channels remain stable within rounding.

The public D1 stop and return and southeast passage match the installed controller at 30 and 60 Hz. Centreline passes both ways without contact. The first test incorrectly assumed the two 20 mm offsets did too. The installed and trial runs both have 1–4 contacts per offset leg, all reaching the end. The corrected test pins the exact contacts. D's passage still has 548 buried pan samples. Keep [D grade](evidence/dgrade28-loader.mjs) separate. Reconcile grade and outlet, wall support, the C terrain overlap, cost and D09 live motion, traffic and lighting before integration. No Chrome, bake, field acceptance or installed change.

R. S. Young, “An Industrial District of Ancient Athens,” Hesperia 20 (1951), [p. 204 fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), [pp. 217–219, n. 98, 221–224](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83), and [Nevett 1995 p. 376 fig. 8](https://doi.org/10.1017/S0068245400016257) inform the registered first-period hypothesis only. Retain the covered burnt hollow and separate C and D. No later workshop, reopened D6 well or inter-house connection in summer 406 BCE.

![Offline section at Z −4](visuals/dsoil28.png)

All 15 tests and project check passed.

```sh
d=docs/coordination/evidence
node --import ./$d/dsoil28-loader.mjs $d/dsoil28.mjs | cmp - $d/dsoil28.json
node --test --test-concurrency=1 $d/dsoil28.test.mjs test/industrial-{houses,access,masonry}.test.mjs
node tools/athens.mjs check
```
