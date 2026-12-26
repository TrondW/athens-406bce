# Phaleron approach study

19 December 2026 Pacific · phaleron29 for topography · roads-f011/build · 7e937dd plus local working files

**Retain the build hold.** The [standalone terrain mesh](../../src/city/phaleron-study.js) implements the local hypothesis from [the accepted survey](MAKRYGIANNI-LOCATE.md). Applying it to the installed neighbourhood produces 508 centreline capsule contacts in 1,319 probes. The [independent plan limits](PLAN-READER-SOUTH-EAST-ROADS-20261218.md) still require dated edges, section, crossing and gate controls. No default city, planting, lighting, walking or collision registration changed.

## Datum and phase

[Laura Ficuciello, Le strade di Atene (2008), §2.9, pp. 82–85, fig. 10, nn. 504–512](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=84) connects the Makrygianni evidence and Phalirou exposures at Donta. [L. Costaki and A. M. Theocharaki (2021), pp. 59–60](https://doi.org/10.1017/9781108614054.005) support an early approach. Keep the gate identification uncertain following [A. M. Theocharaki, Hesperia 80 (2011), p. 88](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=21). Summer 406 allows a route hypothesis. The later 6–7 m minimum, wheel marks, gate, pavement, bridges, branches and coastal extension are absent.

The axis follows the four registered controls from (244,286) through (238,365) and (221,445) to (185,541), metres east and south. Its 263.542 m length is a model quantity. The [Phaleric gazetteer tie](https://topostext.org/place/380237FHal) is 0.66 m from the endpoint and dependent on the same locality. The independent plan fit with this control withheld gives 10.99 m error. Preserve the 65 m search radius. F013 ends 72.09 m short. No channel crosses this reach. The 23.68 m Ilissos cut occurs beyond it on a different 5 km hypothesis.

## Evidence

The ochre swath and teal edge marks are a diagnostic overlay. Its 1.6 m graphic width retains the earlier key. Clipping each band against the exact terrain face keeps its vertices and triangle centres within 0.1 mm of the intentional 12 mm display offset. Peak model grade is 4.27% longitudinal, 9.08% across. Neither is an ancient grade.

[Normal-input trials](evidence/phaleron29.mjs) use a 0.42 m capsule radius, 1.72 m height and a terrain-following study sampler. With no obstacles the out-and-back completes in 4,596 and 9,189 updates at 30 and 60 Hz. Against the prepared city, the longest sampled clear interval spans stations 170.11–218.87 m. Trimming each end by 1 m gives a 93 m round trip in 818 and 1,635 updates without contact or airborne frames. No through route follows. No dynamic traffic, D09 motion, Chrome, visual approval or bake. Reconcile the conflicting plots and dated corridor in a separate study before any promotion.

```sh
node --test --test-concurrency=1 test/{phaleron-study,fortification-survey,survey-fortifications}.test.mjs
node docs/coordination/evidence/phaleron29.mjs | python3 docs/coordination/evidence/phaleron29-plot.py /tmp/phaleron-check.png
node tools/athens.mjs check
```

Eleven tests passed. The plot compares the same station samples with current city collisions.
