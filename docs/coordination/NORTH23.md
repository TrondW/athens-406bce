# North block • check the next wall

19 December 2026 Pacific · north23 independent neighbourhood review · agora-north-block/build 87931c5f · 30a1684 plus working files

Return to agora-survey. Each of the 19 interior openings in the installed block measures 818 mm at its centre plane. The [walker](../../src/core/walker_controller.js) uses an 840 mm diameter. This is a model fit issue if residents are to use those passages. It does not establish an ancient minimum width. Preserve deliberate street closures and domestic privacy.

![Measured widths at the SW junction](visuals/north23.png)

The [test](evidence/north23.test.mjs) casts both ways from every opening axis across the actual terrain-fitted [assembly](../../src/city/areopagus-block.js), SHA-256 prefix 6e183f58. The 342 rays cover four NW, three NE, six SW and six SE openings at 220, 1000 and 1700 mm above floor and at three offsets through each wall (−130, 0, +130 mm). They include the full block with double-sided surfaces.

At SW (7.25, 20.20) m in local east/uphill coordinates, the wall at x = 7.80 m crosses the uphill face. At +130 mm, the eastward rays hit fieldstone 377.5 mm away below and plaster 385 mm away above. Opposite timber is 409 mm away. That leaves only 786.5 and 794 mm. Trimming frames alone cannot make a centred walker clear the stone.

Reconcile the adjoining wall and opening together. Test justified routes in both directions, furnished, with drift and loads. Distinguish intended blind spaces from isolated rooms in [HOUSE21](HOUSE21.md). The [five-frame study](HOUSE22.md) addresses only court paths. Ray widths do not prove actual movement or the dimensions of a resident. No traffic, planting, lighting or performance verdict. Retest lane approaches and resident, visitor and supplier stops with matched live 1:1 D09 architecture and inhabited walks separately before acceptance.

H. A. Thompson, [Hesperia 28 (1959), pp. 99–102, pls. 16, 17, 19b, 20](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10), and L. C. Nevett, [BSA 90 (1995), p. 376 fig. 7](https://doi.org/10.1017/S0068245400016257) constrain the interpretation. Plate 17 restores lost walls for a later phase. Neither fixes these frame dimensions in summer 406 BCE. Retain four units counted once, no secondary SW split and no assumption of public interiors. See [NORTH-LIFE](NORTH-LIFE-20261219.md) for storage and the fourth-century grills.

Reproduce at repository root. All 30 checks pass, including those reproducing the defect.

```sh
node --test --test-concurrency=1 docs/coordination/evidence/{north23,house21-cut,house22-path,critic22-doors}.test.mjs test/{agora-quarters,reconstruction}.test.mjs
```
