# Which front door does this route serve?

20 December 2026 Pacific · roads-dec20 · path-clearance and agora-poikile-alley/build · awaiting independent review

![Two possible front doors at route 183](visuals/landing20.png)

The [Poikile review](POIKILE-READER20.md) found that landing 1778 moved within the same plot. Route 946 would still match the plot centre but fail the existing 2.3 m reach check. A harder case occurs on route 183. Landing 334 is 1.593 m from its first wear point. A different front landing on the same plot is 1.879 m away. Both satisfy the old centre and reach checks. Across 5,304 routed starts, 44 have multiple landings within reach on their plot. Seven valid assignments use a landing other than the nearest.

The [regression test](../../test/path-landing-identity.test.mjs) binds the generated route start to the indexed landing at the solver report's millimetre precision. Index, plot centre, landing coordinates, role and the unrounded exported start form one record in route order. Of 180 side doors, 178 have routed starts. Two direct connections remain covered by the separate service checks. A digest mismatch requires comparison with a reviewed solver export. The test does not read ignored reports, write the route export or assume any specific door width. It cannot distinguish submillimetre changes within a rounding cell, validate changes to stair angles alone, or replace the continuity, grade, motion and field tests.

## Reference derivation

The report b901c871cd39a0efc190e919679ba76543a179a075d1ab24f871926e1d73ffe5 and paths 1dc42c9e1be69f0ef3df26e4a6982e4d1feba49bc520f8ffbd2a19a9bec45bf9 agreed on all 5,304 routed assignments. Rebuild the reference only after an intentional regeneration has passed independent review. Compare old and new records, especially any lost landing and shared tails, before updating the digest.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {residentialPaths,routedLandings,routedCenters} from './src/city/residential-paths.js';
const {plots}=JSON.parse(readFileSync('out/reconstruction/residential-paths.json'));
const rows=[];
for(const {fronts,rear,center} of plots){
  for(const d of rear?[...fronts,rear]:fronts){
    if(d.path===undefined)continue;
    assert.equal(rows[d.path],undefined);
    assert.equal(d.index,routedLandings[d.path]);
    assert.deepEqual(center,routedCenters[d.path]);
    rows[d.path]=[d.index,center,d.landing,d===rear?d.side?'side':'rear':'front',residentialPaths[d.path].pts[0]];
  }
}
assert.equal(rows.filter(Boolean).length,residentialPaths.length);
console.log(createHash('sha256').update(JSON.stringify(rows)).digest('hex'));
JS
node --test --test-concurrency=1 test/path-landing-identity.test.mjs test/residential-paths.test.mjs
```

Nine tests passed. In a separate Node process, replacing only landing 334's X/Z with −469.731 and −791.643 after layout generation changed the digest from 8e00c43c to f808152e and failed the live test, as intended. The crafted case inside the suite also tests moving just the start point. The isolated guard trial below is expected to fail due to stale references. It does not change production files.

```sh
POIKILE_PRELOAD=1 node --import ./docs/coordination/evidence/poikile-fix20-loader.mjs --test test/path-landing-identity.test.mjs
```
