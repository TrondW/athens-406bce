# House C in the retained city light field

**18 December 2026 UTC · R-0039 · light-reader · Independent rendering retest**

The [revised city input](LIGHT-APRON.md) includes the corrected Room 6 stonework and tile channels. The three regional fields match the retained tracer files. The [original return](LIGHT-REVIEW.md#smallest-missing-check-and-retest) stays open for matched walking evidence. I ran this supplemental check on the shared working tree over `63e5d223` without changing the model, baking production light or using Chrome.

![Measured plan of the two houses and tile axes against the retained city light samples](visuals/light-ducts-496010f2-20261218.png)

## Direct geometry check

The [independent comparison](evidence/light-ducts.mjs) built only the two industrial houses on the installed terrain. It transformed every triangle into world metres, evaluated the mean vertex tint and diffuse reflectance per mesh and serialized the positions, colour and emission as 32-bit floats. The full sequence matched 97,760 consecutive records in the retained city ATI input, starting at zero-based triangle 235,023. House C supplied 69,446 and D supplied 28,314. The sequence SHA-256 was `9b7883c2d8464afa8dbb7e461313f785c8875f04efe8dafca57156250c89f86d`.

The [house builder](../../src/city/industrial-houses.js) was `b0fcaebb3e2afced` and the [stone generator](../../src/city/industrial-masonry.js) was `dd0eca59147c918e`. House C included 180 triangles for the tile surfaces and 288 for the supporting clay bodies. The [masonry tests](../../test/industrial-masonry.test.mjs) cleared 56 full-length rays along the two channels. The [construction retest](INDUSTRIAL-FABRIC-RECHECK.md) keeps the court inlet and external discharge uncertain. These are models of the two levels recorded in the [industrial district evidence](../INDUSTRIAL_HOUSES.md).

The city ground samples are 8 m apart. I read their coordinates from the retained input and compared them to the central tile profiles derived from the mesh. The nearest ground sample to both profiles lies at X −462, Z −192 and Y 75.809 m. The shortest horizontal distances to the north and south axes are 0.521 m and 1.795 m respectively. The geometry can obstruct light rays even when the ground grid misses a narrow feature. The grid cannot verify fine contact along either channel.

## Production replay

The [replay](evidence/light-receipts.mjs) verified the inputs, four implementation hashes and all three installed binaries. It applied the city gap correction to the raw coefficients in memory and reproduced each encoded file byte for byte. The city field has 5,268,362 triangles, 53,900 ground samples and 36,450 probes. Interpolation filled 2,559 of the 2,959 all-zero city probes. The production settings recorded in the receipts are 768 samples and a five-bounce limit. The owner separately regenerated and checked the scene inputs. I did not repeat that full export or trace the production rays.

| Region | Input ATI SHA-256 prefix | Retained ATO SHA-256 prefix | Installed SHA-256 prefix |
| --- | --- | --- | --- |
| [City](../../src/data/irradiance/city.json) | `496010f269a4c377` | `236df42b75a4ffd9` | `5f41e254f80591e8` |
| [Summit](../../src/data/irradiance/summit.json) | `6a56fdf0b0db322d` | `589c681536cd6e06` | `1520c2e792c7d627` |
| [Tripods](../../src/data/irradiance/tripods.json) | `2816e35f09c9c413` | `daacd2709bfbded6` | `953d64da1143004b` |

## Local maps and revised paths

- The neighbourhood source now starts `9bd38a42087a59f9`. The [wall chart check](evidence/light-secondary.mjs) reproduced the same 352 charts, 2,248,444 samples and payload `54520fdf4ff55a89` as the [earlier retest](LIGHT-STAIRS-RETEST.md). The installed wall texture remains `4a5d061008c7c2e8`.
- The [route file](../../src/city/residential-paths.js) is `3a431cc073724707`. The [three added paths](PATH-FACING-JOINS.md) have landing numbers 799, 9625 and 9715. Their axis-aligned bounds, widened by half the path width, lie at least 386.90 m from the [Agora contact export](../../pipeline/bake-market-contacts.mjs) including its one-metre margin. The complete House C mesh bounds are at least 215.67 m away. The Agora layer still decodes to 3,379,200 values at `22531aa3a2eaddb6`. The [furnished room exporter](../../pipeline/room-study.mjs) uses eight separate enterable shells. Its 11 installed layers decode to 832,986 values at `f2bbe9a5c046361e`. These checks give no reason to regenerate either contact layer for the named edits.
- Use the landing number when replaying a route. The nearest secondary flight to Tripods is still landing 10496, now trace 5196 instead of 5193. No matched [field evidence](../visual-review/WORKFLOW.md) accompanies this retest. Check dawn and afternoon light, wet and dry contacts, the Tripods and summit boundaries, both doorway directions and exposure in motion. Keep the architectural walk separate from the inhabited one.

## Commands

All 26 focused Node tests and seven synthetic tracer tests passed. Retained production files in `out/cinema` are local. The plan option prints the wall axes and surrounding sample positions.

```sh
node docs/coordination/evidence/light-ducts.mjs --plan
node docs/coordination/evidence/light-receipts.mjs
node docs/coordination/evidence/light-secondary.mjs
shasum -a 256 out/cinema/*.ato
node --test --test-concurrency=1 test/industrial-masonry.test.mjs test/irradiance.test.mjs test/probe-gaps.test.mjs test/gl-room-contact.test.mjs test/house-light.test.mjs
python3 pipeline/radiance/test_baker.py -v
```
