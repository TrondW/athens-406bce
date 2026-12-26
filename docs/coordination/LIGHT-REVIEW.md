# Independent review of the three light fields

**Return for field evidence · 18 December 2026 UTC · light-reader · R-0039**  
[Submission](LIGHT-PROVENANCE.md) `fc78451d22b8d26e` in the shared tree based on `63e5d223`. The three production receipts agree with the retained exports and encoded assets. The submitted evidence ends before the required Chrome walks. The capture channel was reserved for marker review. I made no geometry changes, ran no production bakes and made no claims about WebGPU or HDR.

![Counts of zero city probes before and after interpolation at five terrain-relative levels](visuals/light-reader-probes-20261218.png)

## What reproduced

Run the [read-only replay](evidence/light-receipts.mjs) from the project root with the original local production files in `out/cinema`. It hashes each ATI input, all four implementation files and the corresponding released binary. It also compares the ATI and ATO headers, then repacks the retained ATO output in memory using the ATI receivers and grade. A later draft may have replaced those local intermediates. Coordinate any fresh scene export with the bake owner. The owner's `npm run bake:gi -- --check-inputs` regenerates scene inputs and compiles the shared tracer even in check mode.

| Region | ATI SHA-256 prefix | Shipped SHA-256 prefix | Texels | Probes | Repacked bytes |
| --- | --- | --- | ---: | ---: | --- |
| [Summit](../../src/data/irradiance/summit.json) | `6a56fdf0b0db322d` | `1520c2e792c7d627` | 28,512 | 29,565 | Exact match |
| [Tripods](../../src/data/irradiance/tripods.json) | `1d1589d3082c6313` | `0b3269eca0de11f0` | 39,744 | 46,200 | Exact match |
| [City](../../src/data/irradiance/city.json) | `e3c7112b2b494bac` | `3f4b44f0b50f48a3` | 53,900 | 36,450 | Exact match |

Each production header specifies 768 samples and a five-bounce limit. The [exporter](../../pipeline/bake-irradiance.mjs) passes both settings to the [tracer](../../pipeline/radiance/baker.cpp). The raw ATO omits these settings, so a byte match verifies packaging and the recorded configuration. I did not retrace the production rays.

In the coarse city field, [gap repair](../../pipeline/probe-gaps.mjs) filled 2,559 of 2,959 probes whose 12 coefficients were all zero. It needs opposite lit neighbours on the same level with grade changes below the vertical step. Of the 400 untouched zeros, 54 lie 0.56 m above terrain and 300 lie 4.96 m above it. Some probes can sit in solid geometry. The [shader](../../src/core/gl-irradiance.js) samples the signed coefficients, sets a lower bound of 0.009 on the probe response and separately weights upward-facing ground. These counts alone cannot establish a visible shadow or leak.

## What the hashes cover

- **City.** Collision boxes represent wall and gate occluders. The general ground grid samples the height field. Site models and selected monuments use detailed meshes, while ordinary houses use roof and wall boxes. A gate opening can change the trace. A new footpath or drain that changes only final paving can leave the receiver hash unchanged. Check actual street and drain edges on foot.
- **Tripods and summit.** Local road support positions the Tripods barrow and festival props. The eight building shells use selected static materials. The summit includes the Parthenon floor, reliefs and cast. The fixed 15:15 indirect sun does not rotate at dawn. The WebGL path changes direct light and scales indirect energy with time and rain.
- **Local contacts.** The [domestic wall evidence](MASONRY-CONTACT.md) still matches the template `1962cb9ca1021e77` and image `27a8488ff78b381c`. The [floor loader](../../src/core/gl-room-contact.js) decoded 832,986 values in 11 room layers (`f2bbe9a5c046361e`) and 3,379,200 in the Agora layer (`22531aa3a2eaddb6`). The displaced stall at (−286.8, −315.45) lies outside the [Agora export](../../pipeline/bake-market-contacts.mjs), including the one-metre margin. Regional receipts cannot prove [furnished room](../../pipeline/bake-room-contacts.mjs) or Agora inputs unchanged. Check changed fixed props, receiving floors and paving against their local bake records and regenerate any affected layers before field comparison.

## Smallest missing check and retest

The submission has no matched moving WebGL 2 evidence across even one transition. For example, follow a clear path through the southern Tripods edge from Z greater than 96 m to Z less than 93.35 m and back, away from the corners. The [edge function](../../src/core/gl-irradiance.js) fades over two probe spacings. The west band runs from X 189 to 191.67 m. Repeat on the western summit approach through X −61.24 to −58.24 m. These are field coordinates, not pre-cleared walking lines.

Use [matched Chrome walks](../visual-review/WORKFLOW.md) at dawn and 15:15, then the owner's dusk contrast. Record original and reverse approaches, a doorway in both directions, wet and dry contact, highlight and shadow transitions, reflections, exposure recovery and any temporal errors. Keep architecture and occupied passes separate. Include build, camera, URL, weather, renderer, actual scale, timings, console and source archive.

**Control the comparison.** In the [WebGL engine](../../src/core/gl-engine.js), `gi=0` skips both shader attachment and loading the room and Agora contacts. Compare regional lighting on surfaces outside those local layers. On covered floors this switch changes two effects. The [optics](../../src/core/gl-optics.js) switch `contact=0` changes the direct sunlight screen effect. Keep it fixed when testing baked contact. Document any isolated local comparison separately.

## Commands run

Seven synthetic tracer tests and 45 Node tests passed, including all nine irradiance tests. The chamber material fixture printed two Three.js warnings about a missing `aux` attribute. No live console was inspected.

```sh
node docs/coordination/evidence/light-receipts.mjs
python3 pipeline/radiance/test_baker.py -v
node --test --test-concurrency=1 test/irradiance.test.mjs test/probe-gaps.test.mjs test/gl-room-contact.test.mjs test/house-light.test.mjs test/room-light.test.mjs test/chamber-light.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
```
