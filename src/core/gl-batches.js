// Three uploads instance arrays while traversing the render list. Select
// them once per view at the scene hook, after world transforms have settled.
// A reflected camera must never supply the prefix for the following eye pass.
import {Frustum,Matrix4} from 'three';
import {filterStaticInstances,selectForGL} from '../world/tree-batches.js';

// Both the hand-built furniture and the asynchronously loaded scans can
// be split into grid cells (e.g. ':c0_1'). Only solid, stationary props
// qualify. Keep the light frustum even for a stool just behind the eye.
export function castsStreetShadow(name){
  if(/^(?:athens-streetfront-awning|athens-wooden-handbarrows|athens-handbarrows-iron-strapping|athens-supply-cart-|agora-cart-timber-rests)/.test(name))return true;
  return /^(?:athens-wicker-baskets-|polyhaven-(?:wooden-(?:tables|crates|stools|buckets)|diphros-stools|attic-(?:clay-pots|(?:red|black)-figure-vases)|terracotta-cooking-pots)|agora:(?:storage-pithoi-|timber-drying-racks)|r46:district-(?:stall-frames|stone-troughs|produce-baskets|roadside-herms)|r38:(?:market-produce-baskets|tripods-burlap-sacks|dyed-cloth-bolts-))/.test(name);
}

export function prepareGLBatch(mesh){
  if(!mesh.isInstancedMesh||mesh.userData.filteredTrees||mesh.count<4)return;
  // Only immutable placements with per-instance matrices and optional colours.
  // Flocks, traffic, individual actors and particle systems own their buffers.
  const chamber=/^Parthenon:(?:eastLower|eastUpper|westIonic)$/.test(mesh.name);
  const furniture=castsStreetShadow(mesh.name);
  // A cemetery tile can extend past the far gate, and a single flight
  // type occurs on several streets. Keep the streamed distance intact.
  const masonry=/^neighborhoods:(?:kerameikos-[^:]+|entry-stairs-(?:contour|\d+step)):/.test(mesh.name);
  const colonnade=/^(?:(?:Hephaisteion|TempleOfAthenaNike|IlissosTemple):columns|propylaea:ionic-aisles|[^:]+:(?:exterior|interior)-columns)$/.test(mesh.name);
  const dedications=/^(?:votive-columns:gilded-tripods|tripodes:choregic-bronze-tripods|agora-black-glazed-skyphoi|acropolis:photogrammetry-)/.test(mesh.name);
  const fixed=mesh.userData.staticPlacements===true;
  if(!fixed&&!dedications&&!furniture&&!colonnade&&!masonry&&!chamber&&!/^(?:neighborhoods:arch\d+-(?:roof|wall|wood|socle):|attica-.*-(?:bark|foliage)-|Parthenon:(?:columns|porchColumns)$)/.test(mesh.name))return;
  const g=mesh.geometry;
  // Campfire rings and tripods reserve more slots than are built. The
  // authored count is final only for an explicitly immutable pool.
  if(mesh.morphTexture||mesh.count>mesh.instanceMatrix.count||(!fixed&&mesh.instanceMatrix.count!==mesh.count)||
    Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer))return;
  if((g.index?.count??g.attributes.position.count)*mesh.count<(furniture?3600:24000))return;
  // No wind deformation or LOD swaps in the inner colonnades. Keeping the
  // true shaft envelope makes the test at the narrow door much tighter.
  filterStaticInstances(mesh,(chamber||furniture) ? .08 : 2,true);
}

export function createBatchPass(sun,eye) {
  const batches=[],solids=[],hidden=[],clip=new Matrix4(),view=new Frustum();
  const stats={hidden:0,triangles:0,instances:0};
  const pass={
    batches,solids,stats,terrain:null,projection:eye.projectionMatrix.clone(),
    restore(){
      for(const m of hidden)m.visible=true;
      hidden.length=0;
    },
    beforeRender(renderer,_scene,camera){
      const primary=camera===eye;
      const update=primary&&sun.castShadow&&renderer.shadowMap.enabled&&
        (renderer.shadowMap.needsUpdate||renderer.shadowMap.autoUpdate);
      if(update)sun.shadow.updateMatrices(sun);
      const shadow=update?sun.shadow.camera:null;
      const terrain=primary&&pass.terrain?.begin(camera)?pass.terrain:null;
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
      // Use the unjittered view for padded instance bounds. Tiny temporal
      // subpixel offsets should not make a stationary view repack its buffers.
      const projection=primary?pass.projection:camera.projectionMatrix;
      let submitted=0;
      for(let i=0;i<batches.length;i++){
        const m=batches[i];
        if(!m.visible||!camera.layers.test(m.layers))continue;
        if(m.frustumCulled&&!view.intersectsObject(m)&&
           !(shadow&&m.castShadow&&sun.shadow.getFrustum().intersectsObject(m)))continue;
        selectForGL(m,camera,shadow,projection,terrain?.forMesh?.(m)??terrain);
        submitted+=m.count;
      }
      if(!primary)return;
      stats.instances=submitted;
      stats.triangles=0;
      if(terrain)for(let i=0;i<solids.length;i++){
        const m=solids[i],g=m.geometry;
        if(!m.visible||!m.frustumCulled||!g.boundingSphere||
          (shadow&&m.castShadow&&sun.shadow.getFrustum().intersectsObject(m)))continue;
        if(!view.intersectsObject(m))continue;
        const filter=terrain.forMesh?.(m)??terrain;
        if(!filter.occluded(g.boundingSphere,m.matrixWorld))continue;
        hidden.push(m);m.visible=false;
        stats.triangles+=(g.index?.count??g.attributes.position.count)/3;
      }
      stats.hidden=hidden.length;
    }
  };
  return pass;
}
