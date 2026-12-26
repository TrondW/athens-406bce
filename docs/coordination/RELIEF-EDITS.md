# Where the Athens ground changes

**P0 relief · H02, H05, H06 · grade for datum · 18 December 2026**

The largest change made by the loader is **−40.396 m** at X −23.4375, Z 65.625. It blends an already reshaped south slope toward the model’s Asklepieion terrace. This difference measures two stages of the software. It cannot tell us how much rock Athenians removed. Obtain a registered section through the rock, west porch and Peripatos before fixing an ancient elevation there. Keep the current terrace explicitly conjectural.

The measurements use the historical default on athena.local, Node 25.1.0, base `63e5d223b9a88793bef6533e6e7d8aeba3b118cd` **plus local changes and untracked files**. Reproduce against the shared working tree with its [terrain cache](../TERRAIN_EVIDENCE.md). The base commit alone is insufficient. All distances are metres, with X east, Z south and Y up. Use the [terrain register](../../data/history/terrain.json) for the source heights and [principles](../../data/history/principles.json) for period limits. Nothing here establishes an ancient vertical datum.

## What changes before the game starts

[build_athens_terrain.py](../../pipeline/build_athens_terrain.py) stacks N38 above N37, samples both 1,025 × 1,025 fields independently by bilinear interpolation in the local projection and writes Float32 grids. `condition_bare_earth_and_paleo` accepts the configured −1.5 m sea offset without applying it. The builder’s `verified_elevations_m` samples its own outputs. Treat those values as regression checks.

| In processing order | Applied transformation |
|---|---|
| Basin, pitch 29.296875 | Five-cell grey opening, Gaussian σ 0.8 cells, at most 75% filtered weight, fading in over heights 0.5–4 and out over 140–220. Protection fades over 0.65–1.25 radii around the Acropolis, Areopagus, Pnyx, Mouseion, Nymphs, Lycabettus and legacy Mounichia masks in `hills_enu`. The last mask is centred on a water sample. |
| Phaleron | Lower by up to 2.4 around (−2800, 4700), fading over radii 1200–2600 and cleaned heights 1.5–5.5. Raw heights ≤0.25 force the result to −2.5 or lower. These depths serve the scene. |
| Centre, pitch 2.34375 | Gaussian σ 5 cells everywhere, then a 29-cell opening with Gaussian σ 7. The latter contributes at most 80%, fading out from 95 to 125 and around the first five hill masks. This grid oversamples the modern radar surface. |
| Summit and approach | Rotate the frame −8° around (−38, −4). A tapered ellipse of radii 148 and 64–76 carries a modelled 142–155 rise, up to 2 lower at the sides. The mask fades at normalized radius 0.90–1.18. A ramp with a 104–142 target only raises the result, over local X −235 to −105, centred at local Z 6. |
| Rivers | Lower along the builder’s Eridanos by 2.8, fading over distances 6–38, and Ilissos by 5, fading over 10–56. The old Eridanos ends at (−1180, −860). The [runtime route](../../src/city/athens_master_plan.js) ends at (−1180, −968). The centre blend attenuates the old cut near the edge. Inspect the diverging reaches for residual grooves before interpreting an apparent bank. |
| Agora and outer blend | Mix in up to 65% of `57.5 + 0.028 × (Z + 370) − 0.015 × (X + 380)` around (−380, −370), fading at 0.65–1.20 times a radius of 145. Across square radius `r = max(abs(X), abs(Z))` from 1008 to 1188, blend the centre into the conditioned basin sampled bilinearly. |

## What changes at load time

[loadAthensTerrain](../../src/world/athens_heightfield.js) changes **28,175** of 1,050,625 centre nodes and leaves the stored basin array intact in memory. Each row compares the loaded array to the file in its own disjoint area. The ranges below include only changed nodes. Values are rounded after differencing.

| Pass in loader order | Lowered | Raised | Minimum to maximum ΔY | Target and footprint |
|---|---:|---:|---:|---|
| Theatre of Dionysos | 226 | 410 | −4.766 to +8.495 | `sculptTheatreOfDionysusBowl` centres on (92.11, 100.79), bearing 168°. Base is the centre sample minus 1.15, with another 0.15 subtracted before seat and berm rises. [dionysosSlopeHeight](../../src/arch/dionysos-plan.js) caps the initial seat rise at 9.55. The outer transition includes a radial rise and a berm of up to 1.45, fading to zero weight at radius 41. |
| Asklepieion | 251 | 24 | −40.396 to +0.073 | [cutAsclepieionTerrace](../../src/arch/asclepieion.js) blends toward Y 109.42 using the [west porch](../../src/data/monuments_406bce.js) at (−46.97478, 74.27794). World offsets run from −26 to +32 in X and −14 to +10.72 in Z, with west/east/north/south fades of 7, 8, 5.3 and 2.6. |
| Erechtheion | 88 | 0 | −1.785 to −0.001 | [cutErechtheionTerrace](../../src/arch/erechtheion-plan.js) only lowers. The target is the pre-cut `erechtheionBase` minus 3.21 for the north floor, then minus 0.14 for paving clearance. The west court and north porch masks extend 6 beyond their edges, fading over the final 2.2. |
| Ilissos | 15,838 | 11,338 | −5.634 to +3.703 | [gradeIlissos](../../src/world/ilissos-bed.js) fits a descending profile from ground +0.16 at ≤3 intervals, with minimum fall 0.0012 and 11-sample smoothing. The bed rises from stage −0.19 to stage +0.20 across lateral distances 1.5–8.5. Fade to existing valley grade over 8–38 and to the uncut rim over 1100–1134. |

The query `heightAt` does another blend over r 1152–1200. Beyond that it samples the basin through r 15000, returns −3 outside and returns zero before loading. [coastElevation](../../src/geo/attic-coast.js) replaces values inside the coastal zone at query time. Water slopes of 0.079 to 0.024 give way to a gentler depth limit capped at 48. Land has a lower bound of `min(0.013 × inland distance, 3.6)`. The model blends Kastella toward 86.5 and Akte toward 58, suppresses the low isthmus toward at most 2.1 plus 0.007 per inland metre, and blends shore slopes 0.113–0.022 toward 1 in 12 at the ports. The bank meets the interior target at 176. The [shoreline and port hypotheses](../ATTIC_COAST.md) and Y 0 sea plane are separate from modern heights.

## What changes in the triangles

[buildAtticaBasinGeometry and buildAtticaCoreGeometry](../../src/world/athens_terrain_mesh.js) produce 650,136 basin and 597,888 central triangles in this run. The [tile splitter](../../src/world/terrain-tiles.js) divides each into 4 × 4 index groups sharing the position buffers. It does not resample the ground.

- **Basin.** The base pitch is 78.125. The cutout tests cell centres against 1140, so the first surviving edge is at 1171.875. [Long Walls](../../src/world/long-wall-terrain.js) replaces eight by eight cells across X −1796.875 to −1171.875 and Z 0–625 with 128 × 128 cells of pitch 4.8828125. It blends over nine fine cells on three sides and tucks the eastern overlap by up to 0.042. [Harbours](../../src/world/harbour-terrain.js) replaces coarse cells in columns 69–177 and rows 211–272 with 546 × 311 vertices at 15.625 pitch, blending over five fine cells on all sides.
- **Outer channels.** [carveAtticRivers](../../src/world/attic-rivers.js) applies the deepest proposed cut once per affected vertex across basin and port buffers, 2,872 in this run. The radius is 1.24 pitches plus reach width, the weighted incision 0.43 plus 0.064 per metre of width, with an extra correction for excess relief above 85. It protects low shore, r ≤1250, patch edges and road or wall crossings. The [outer reaches](../../src/geo/attic-waters.js) have separate gravel and discontinuous pool geometry. A gap can be a deliberate clearance.
- **Rim.** `coreVertex` begins matching the basin at r 1134.375, raises the inner lip at 1171.875 and sinks the outer lip at 1200. Each lip allows 0.05 plus a directional curvature correction. Compared with `heightAt`, 6,696 nodes move down and 14,152 up, from −5.137 to +5.680. The opposite mesh covers the cut edge. These are vertex deltas, not steps a walker necessarily encounters.
- **Urban water.** [eridanosBed](../../src/world/eridanos-bed.js) builds a profile every metre in X at minimum fall 0.0009 toward the west. In the core, 434 vertices lower by up to 3.156 for a bed target 0.143 below stage. Sampling skips the stoa interior and |X| >1122. The water and banks have concealed runs between X −414 and −318 and between −470 and −437.2. The road concealment does not disable the bed cut. [Waterworks](../../src/city/athens_roads.js) also draws the Great Drain separately and seats the Ilissos ribbon via `seatIlissos`, raising the ends to clear soil by 0.078 at the rim. None supplies an observed summer flow rate.
- **Domestic grade.** In the historical default [terraceCut](../../src/world/house-terraces.js) lowers 12 coarse nodes by up to 0.840 beneath [C and D](../../src/city/industrial-houses.js), tapering quadratically across 4.6875. `refineNorthTerrain` replaces eight by eight cells from (−337.5, −281.25) with a 37.5 square patch at 0.1953125 pitch. Under the [four-house block](../../src/city/areopagus-block.js) it caps terrain at the fitted floor minus 0.16. Of 37,249 replacement nodes, 4,917 sit below the former triangle interpolation, by at most 2.242. The original grids still control parcel and floor placement.
- **Cliff.** `writeCorePoint` applies stepped bedding in the steep Acropolis mask at heights 110–152.5 outside the theatre margin. It moves 293 vertices laterally by up to 1.350 and changes their Y by −2.401 to +0.131. `buildSouthCliffGeometry` adds a separate 296 × 97 cell skin over X −32 to 156 and Z 14–92. Spacing accounts for 0.76 times absolute rise. The skin adds fissures, shelves and horizontal lip relaxation, receding near the Peripatos. `buildAcropolisCliffCrags` adds seeded stones and talus. A single-valued elevation cannot describe these overhangs.

## Placement, collision and light

[terrainSurface](../../src/world/ground-dressing.js) interpolates the NE–SW triangle split, including the north patch, and returns NaN on horizontally shifted cliff cells. Use [slopeSurface](../../src/city/peripatos-stone.js) for shifted core triangles and ray-test the separate cliff skin where relevant. [atticaGround](../../src/world/attica-ground.js) uses its supplied core function inside the rim, the higher face in the 28.125 overlap and the basin sampler outside. With `heightAt` as its core argument it specially handles changed Eridanos cells. Its default reconstructed face omits the domestic cuts. Inside the closed north block at (−327, −255), `atticaGround(x,z,heightAt)` returns 66.673 and the inset mesh gives 65.144. This demonstrates a distinction between two surfaces without establishing a playable collision defect.

[Road ribbons](../../src/city/athens_roads.js) start 0.074, 0.082 or 0.088 above grade by road type. `buildDrapedRibbonGeometry` applies endpoint burial, verge skirts and a centre dish with a cross-slope limit. Koile, the western climb, Peripatos and workshop repairs adjust their own geometry. [Walkable surfaces](../../src/living/crowds.js) combine the baseline with eligible triangles, typically allowing lifts of 1.55 or 4.8 for flagged climbs, with individual overrides. Port decks, Parthenon and gateway stairs have special tests. Wheels use centre contact. Pedestrians also sample eight offsets and add at most 0.014. [The walker](../../src/core/walker_controller.js) takes the higher interior support and clamps buoyancy at sea level minus 1.31. [Solid collision](../../src/core/collision_world.js) is indexed separately. Check both the proposed support and clearance against the actual [scene assembly](../../src/athens_main.js).

[The irradiance exporter](../../pipeline/bake-irradiance.mjs) uses a ground proxy at `heightAt − 0.055`, sampled at 8 for city and 1.5 otherwise, with the other diagonal. It explicitly includes the south cliff for city and summit and uses the core geometry for Tripods support. The generic earth mesh omits the final domestic cuts and Eridanos vertex edits. A fresh bake alone cannot demonstrate contact at those transitions. Compare matching playable views there before accepting lighting.

## Reproduction and limits

Run in a fresh process with cached terrain. The four loader regions are disjoint in this revision. The diagnostic partitions the changed nodes by those regions. Revisit the partition if another cut is added. Mesh differences compare Float32 values at the same vertex index. The north patch compares against the old interpolated surface at each new node.

```sh
node --input-type=module <<'NODE'
import {readFileSync} from 'node:fs'
import {BufferAttribute} from 'three'
import {loadAthensTerrain,heightAt,getCoreGrid,getMacroGrid} from './src/world/athens_heightfield.js'
import {buildAtticaCoreGeometry,buildAtticaBasinGeometry,coreVertex,rimStart} from './src/world/athens_terrain_mesh.js'
import {terrainSurface} from './src/world/ground-dressing.js'
import {atticaGround} from './src/world/attica-ground.js'
import {terraceCut} from './src/world/house-terraces.js'
globalThis.fetch=async url=>new Response(readFileSync('.'+url))
const meta=await loadAthensTerrain(), stats={}, f=Math.fround
function diff(name,d,x,z){
  if(!Number.isFinite(d))throw Error(name)
  if(d===0)return
  const s=stats[name]??={down:0,up:0,min:[Infinity],max:[-Infinity]}
  if(d>0)s.up++
  else s.down++
  if(d<s.min[0])s.min=[d,x,z]
  if(d>s.max[0])s.max=[d,x,z]
}
for(const [grid,m] of [[getCoreGrid(),meta.core],[getMacroGrid(),meta.macro]]){
  const raw=new Float32Array(Uint8Array.from(readFileSync('.'+m.file)).buffer)
  if(raw.length!==grid.data.length)throw Error('grid size')
  grid.data.forEach((y,i)=>{
    const x=i%grid.gridN*m.pixelM-grid.halfExtent,z=Math.floor(i/grid.gridN)*m.pixelM-grid.halfExtent
    const area=z<0?'Erechtheion':Math.abs(x)<160&&z<150?(x<0?'Asklepieion':'Theatre'):'Ilissos'
    diff(m===meta.macro?'Basin':area,y-raw[i],x,z)
  })
}
const basin=buildAtticaBasinGeometry(),core=buildAtticaCoreGeometry()
const p=core.attributes.position,k=p.corePatch.offset
const old=terrainSurface(new BufferAttribute(p.array.subarray(0,3*k),3),heightAt)
for(let i=0;i<k;i++){
  const x=(i%513-256)*4.6875,z=(Math.floor(i/513)-256)*4.6875
  const y=coreVertex(x,z),cut=terraceCut(x,z,y)
  diff(Math.max(Math.abs(x),Math.abs(z))>rimStart?'Rim':'Eridanos',f(y)-f(heightAt(x,z)),x,z)
  diff('C and D',f(cut)-f(y),x,z)
  diff('Cliff',p.getY(i)-f(cut),x,z)
  diff('Horizontal',Math.hypot(p.getX(i)-x,p.getZ(i)-z),x,z)
}
for(let i=k;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)
  diff('North',p.getY(i)-f(old(x,z)),x,z)
}
console.log(stats,basin.userData.riverCutVertices,basin.index.count/3,core.index.count/3)
console.log(atticaGround(-327,-255,heightAt),atticaGround(-327,-255,terrainSurface(p,heightAt)))
NODE
node --test --test-concurrency=2 test/{terrain-provenance,attica-ground,gl-terrain-ranges,asclepieion,erechtheion-porches,dionysos-auditorium,south-cliff,industrial-houses,attic-coast,attic-waters,attic-hydrology,riverbank,eridanos-footbridge,ilissos-shore,ground-dressing,port-approach,long-wall-channels,kerameikos-courts}.test.mjs
node --test test/agora-quarters.test.mjs test/reconstruction.test.mjs
```

The two test runs passed 123 and 9 checks on the inspected checkout. The first includes the ray and seam checks in [attica-ground.test.mjs](../../test/attica-ground.test.mjs). The second checks the north patch boundaries, four floors and approaches. This is a measurement record. It leaves the period interpretation, on-foot acceptance, lighting and independent survey verdict open. Recheck the live sources, measured output and coordination board before submission.
