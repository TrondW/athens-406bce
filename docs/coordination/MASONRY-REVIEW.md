# Masonry construction review

**18 December 2026 · construction-reader · Return to materials.** The submitted meshes have duplicate threshold tops. The requested walking and lighting comparisons also remain open.

Reviewed [masonry](tasks.json) under the [construction brief](CRITICS.md#construction). Working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`, submission digest `6bad57f38d4c6d4133064412cf368f7501ff707aae1f4971c10c7488a012f16b`. No model or bake edits.

## Overlapping sills at 30 entrances

In [athens_neighborhoods.js](../../src/city/athens_neighborhoods.js), `addCutoutBasePlinth` creates a sill 0.34 m deep and `addRecessedDoor` adds a second one 0.40 m deep. Both tops lie 5 mm above the nominal floor. On template 0 the front slabs span local Z 5.56–5.90 m and 5.66–6.06 m before dressing. They overlap by 0.24 m in depth.

A downward ray at local (−2.111, 0.890, 5.828) hits two distinct upward faces at Y 0.725000024 m. Close faces 901 and 4042 and distant faces 41 and 136 belong to different slabs. The rear door repeats the defect. The inner court door has one top. Across the 16 domestic templates the probe below gives 30 duplicate locations at **both** detail levels. These are template openings, independent of the number of placed houses. This demonstrates coincident geometry and a risk of flicker. Actual flicker in motion remains unverified.

Run from the repository root with Node 25.1.0. The output lists template, local X and near and distant face indices.

```sh
node --input-type=module <<'NODE'
import {DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three'
import {buildHouseArchetypes} from './src/city/athens_neighborhoods.js'
import {hewnHouseGeometry, distantHouseGeometry} from './src/city/hewn-house.js'
const material = new MeshBasicMaterial({side: DoubleSide})
const ray = new Raycaster(new Vector3(), new Vector3(0,-1,0), 0, .25)
for (const [seed, h] of buildHouseArchetypes().entries()) {
  if ([10,11].includes(seed)) continue
  const near = hewnHouseGeometry(h.socle, {seed, quality: [3,9].includes(seed) ? .59 : 1, far:true})
  const meshes = [near, distantHouseGeometry(near)].map(g => new Mesh(g,material))
  const {position:p, normal:n, uv} = h.recess.attributes
  for (let i = 0; i < p.count; i += 6) {
    if (uv.getX(i) >= 2 || Math.abs(n.getZ(i)) < .99 || p.getY(i) > 2.63) continue
    const x = (p.getX(i)+p.getX(i+1))/2 + .009
    ray.ray.origin.set(x, p.getY(i)+.17, p.getZ(i)+.103*n.getZ(i))
    const hits = meshes.map(m => ray.intersectObject(m).filter(t =>
      t.face.normal.y > .999 && Math.abs(t.point.y-p.getY(i)-.005) < 1e-6))
    if (hits.some(a => a.length > 1))
      console.log(seed, x.toFixed(3), hits.map(a => a.map(t => t.faceIndex)))
  }
}
NODE
```

## Checks and evidence limits

- Reproduced 114/114 passing tests with the following command. The [socle tests](../../test/house-socle.test.mjs) check stone beds, the single court supports and the gallery. The [hewn geometry tests](../../test/hewn-house.test.mjs) check closure and detail switching. Two closed solids can still occupy the same space.

```sh
node --test --test-concurrency=2 test/house-*.test.mjs test/houses.test.mjs test/hewn-house.test.mjs test/hearth-masonry.test.mjs test/household-water.test.mjs test/industrial-houses.test.mjs test/gl-finish.test.mjs test/facade.test.mjs test/gl-facade-ranges.test.mjs
```

- The shared wall atlas SHA-256 matches `52dc4cc6e58651a76017111c3314054f9994cc4a124477455a072eaed1afe4d4`. [Choragos](../../src/streaming/interior_streamer.js) retains a separate charted facade. Its [scene record](../scene-reviews/choragos-house-south.json) covers interpretation. The submission lacks corresponding close, grazing and moving comparisons.
- [Thompson 1959, pp. 99–100](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) supports one central support west of the northeast court, with weaker evidence for the other restored porches. The [domestic account](../DOMESTIC_MATERIALS.md) labels cloth and upper gallery choices as conjecture. Checked `agora-industrial-b` and `agora-industrial-c` against the local register. The 0.30 m rise and 0.45 m bearing combine two contexts. Young and Camp were unavailable for direct page comparison in this check.
- Board, reconstruction and history checks passed, as did all 14 board tests and `git diff --check`. City history and the scene gate still flag the Parthenon. No Chrome walk or visual approval in this review.

## Required retest

Give each opening one bearing sill. Preserve the independent gate and side sills where no recessed door supplies one. Add a regression for one continuous top at each affected threshold across both detail levels, including the raised rear entrance on template 12. Test the jamb seats, stairs and collision after the change and refresh affected lighting with its owner.

Resubmit with a walk in each direction along the street, up the stairs and through accessible entrances. Check both sides of closed fronts in the model without assuming interior access. Trace roof and court drainage to an outlet. Compare the ordinary and bespoke fronts, including the Choragos light fields, at walking height in grazing light and through detail changes. Check repeated cuts, gravel joints, plaster and soil grids and a precision monument control. Keep the architecture and inhabited observations separate.
