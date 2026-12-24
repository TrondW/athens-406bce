# Monuments

Branch `monuments`. Base merged in at 53d5bae. Paths below are under `athens-work/monuments/`.

## What changed
- **Marble** (`src/materials/gl-finish-shader.js`, `gl-finish.js`): marble has its own shader branch. Whiter and slightly honey, thinner dry-fitted joints, small tone change per block, flat-chisel strokes and crystal glint close by, warmer cavities.
- **Pigments** (`gl-finish.js`): the blues were almost black, the reds brown. Both are clearer now, and paint flakes less under cornices and ceilings.
- **Carved and painted ornament** (`src/arch/ornament-bands.js`, `src/arch/monument-bands.js`, sheet made by `pipeline/ornament_bands.py`): palmette and lotus, egg and dart, leaf, bead, key, star coffers. Colour, relief and gilding in one shared texture set.
- **Erechtheion**: bands on walls, antae, capitals and doors; jointed Pentelic on the east wall (it was brown poros), the north passage and return; star coffers in the east porch; tighter joints on the south wall; painted egg moulding under the Maidens. A gap in the north facing that showed the ends of the inner steps is closed.
- **Propylaia** (`src/arch/propylaea.js`): blue mutules, key and leaf bands, painted eggs on the Ionic capitals, wall joints, lifting bosses left on the outer walls.
- **Nike**: bands and porch ceilings. **Parthenon and Hephaisteion**: small star coffers instead of large panels, key band, leaf, lion-head door knockers (`src/arch/temple.js`).

`src/arch/parthenon-interior.js`, `pipeline/parthenon.py` and the Parthenos were not touched.

## For other owners
The marble and pigment change is shared. It also alters the Agora stoas and every other marble surface in the city. I looked at the Royal Stoa, Stoa of Zeus and Painted Stoa (`shots/f3/`) and saw no fault. **skylight**: marble facing down reads much yellower than the walls beside it. I took this to be ground bounce, but did not trace it.

**Whoever owns the light bake (skylight / piraeus): a regression that came with base.** After the merge the shaded wall of the Nike temple went almost black: `shots/a2n/npar.jpg` before, `shots/f2/npar.jpg` after (about 100 to 41 of 255). The new `src/data/irradiance/city.bin` (d54efc8) moved its 22 m probe grid. The nearest column of probes to the temple reads 0.42, 0.42 at its second and third levels in the old file and 0.01, 0.02 in the new, probably because they now sit inside stone. Probes at or near zero rose from 413 to 911. I did not reshoot with the old file to prove it. I left the bake alone.
The Parthenon also has black smears on its columns and architrave (`shots/f3/parthenon.jpg`, 9 h, west front; fainter in `shots/a3/p5col.jpg`, before the merge). `summit.bin` holds 3,358 near-zero probes of 29,565, which may be the cause; not traced.

## Before and after
`shots/beforeafter.jpg`, before left, after right, same cameras. Rows in order:

| Before | After | Camera (h above ground) |
|---|---|---|
| `shots/b2/ekor.jpg` | `shots/f1/ekor.jpg` | -25.77,1.65,-51.64;-26.1,4,-56.13;50;9 |
| `shots/b2/e5e.jpg` | `shots/f1/e5e.jpg` | -8.95,1.65,-68.42;-12.8,5.5,-66.13;60;9 |
| `shots/b2/eteleE.jpg` | `shots/f1/eteleE.jpg` | -5.89,1.65,-67.65;-13.27,7.4,-67.1;18;9 |
| `shots/b3/gtele.jpg` | `shots/a3/gtele.jpg` | -156.15,1.65,-17.69;-145.18,10,-18.99;22;17 |
| `shots/b3/gceil.jpg` | `shots/a3/gceil.jpg` | -140.29,3.05,-20.03;-135.88,10,-28.13;60;17 |
| `shots/b4/htele.jpg` | `shots/a3/htele.jpg` | -442.67,1.65,-453.44;-449.55,7,-454.73;22;9 |
| `shots/b4/hin.jpg` | `shots/a3/hin.jpg` | -456.8,2.6,-454.06;-470.56,4,-456.64;65;9 |
| `shots/b1/ptele.jpg` | `shots/a3/ptele.jpg` | -48.85,1.65,6.11;-41.05,11.5,4.32;22;17 |
| `shots/b1/p15e.jpg` | `shots/a3/p15e.jpg` | 43.06,1.65,-4.74;26.87,8,-8.21;60;9 |

The `a3` pictures predate the merge of base. The north door and Nike have after pictures only (`shots/a2n/`, `shots/f2/`): my first cameras there were badly placed.

## Cost
Ornament is one draw per monument, no shadows. Triangles: Erechtheion bands 18,000 and wall facing 8,988, Propylaia 2,864, Nike 3,704, Parthenon and Hephaisteion coffers 3,744 and 1,440 plus 112 each for bands. The three textures are 1.85 MB on disk.
One exclusive run at 1440x810, 9 h, ornament shown and hidden in turn, median ms per frame (56 frames each): Erechtheion 48.5 / 48.3, gate 39.1 / 38.3, Parthenon 32.9 / 31.9, summit from the west 42.0 / 41.8. So ornament costs 0.2 to 1.0 ms. The totals are 21 to 31 fps by this method, below the 30 fps goal in three of the four views, and nearly all of that is there without the ornament.
**Not measured**: the new marble shader branch, the Erechtheion facing and the bosses, which stayed on in both halves, and draw-call totals for the whole frame.

## Tests
After the merge: 110 pass, 1 fail (`gl-finish`, "only exposed Parthenon shaft edges...", in the baseline list) over ornament-bands, erechtheion, erechtheion-porches, gl-finish, gl-pigments, gl-surface-detail, gl-batches, monument-geometry, propylaea, nike-parapet, hephaisteion, preload, summit-votives, parthenon-roof. After the last commit (2839119) I reran erechtheion, erechtheion-porches, ornament-bands, gl-batches, gl-finish, preload, nike-parapet and propylaea: all pass except that same baseline failure.
Three existing tests were changed to fit intended changes: joint depths under the Maidens and the coffer mesh name (`erechtheion-porches`), marble's own shader program (`gl-finish`), new pigment values (`gl-pigments`). New: `test/ornament-bands.test.mjs`.

## Sources
Motifs and places: Paton et al., The Erechtheum (1927); IG I3 474-476; Penrose (1888); Tanoulas and Dinsmoor on the Propylaia. **These were cited from memory; I did not open them tonight, so check plate and line numbers before quoting.** Conjectural: the whole colour scheme, size and spacing of the lifting bosses, lion-head knockers, the flat painted coffers of the Erechtheion east porch and of Nike.

## Still weak
- Eleusinian frieze figures on the Erechtheion are flat white cut-outs; the Nike frieze figures are crude.
- Statues are still bare stone, including the Maidens and the Parthenon pediments; their fold shadows are brown-grey.
- Coffers in the Erechtheion east porch and Nike are painted flat, not recessed.
- The Parthenon's cella walls show no joints in shade (that mesh belongs to its own pipeline).
- The Maidens' porch ceiling keeps large plain panels.

## Not verified
Walking through in play, night, rain. The closed gap in the north facing is seen in `shots/f2/edoor.jpg`.
