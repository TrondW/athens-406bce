// Three uploads instance arrays while traversing the render list. Select
// them once per view at the scene hook, after world transforms have settled.
// A reflected camera must never supply the prefix for the following eye pass.
import {Frustum,Matrix4,Sphere} from 'three';
import {filterStaticInstances,selectForGL} from '../world/tree-batches.js';
import {distantHephaisteion} from './gl-distant-columns.js';

// A renderer-only alternative for an immutable batch. Use the full
// geometry for visibility bounds, collisions, exports and reflections.
const alternatives=new WeakMap();
export function registerDistantGeometry(mesh,geometry,{height,enterPixels,leavePixels}){
  if(!mesh.isInstancedMesh||!geometry||geometry===mesh.geometry||
     !(height>0&&enterPixels>0&&enterPixels<leavePixels))return false;
  if(!mesh.boundingSphere)mesh.computeBoundingSphere();
  const previous=alternatives.get(mesh);
  if(previous?.geometry===geometry)return true;
  if(previous)previous.dispose();
  function dispose(){
    mesh.removeEventListener('dispose',dispose);
    alternatives.delete(mesh);
    geometry.dispose();
  }
  alternatives.set(mesh,{mesh,source:mesh.geometry,geometry,height,enterPixels,leavePixels,far:false,dispose});
  mesh.addEventListener('dispose',dispose);
  return true;
}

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
  if(mesh.name==='Hephaisteion:columns'){
    const tier=distantHephaisteion(mesh);
    if(tier)registerDistantGeometry(mesh,tier.geometry,{height:tier.height,enterPixels:17,leavePixels:18});
  }
}

export function createBatchPass(sun,eye) {
  const batches=[],solids=[],hidden=[],clip=new Matrix4();
  const eyeView=new Frustum(),reflectionView=new Frustum();
  const switched=[],bound=new Sphere();
  const stats={hidden:0,triangles:0,instances:0};
  let pending=false,hasEye=false;
  const pass={
    batches,solids,stats,terrain:null,projection:eye.projectionMatrix.clone(),
    // The survey runs after temporal jitter and solid visibility have been
    // restored. Only it pays for a set of the last primary pass's meshes.
    profileEye(camera){
      if(camera===eye&&hasEye)return {
        frustum:eyeView.clone(),hidden:new Set(hidden),
        geometry:new Map(switched.map(t=>[t.mesh,t.geometry])),
      };
    },
    restore(){
      if(!pending)return;
      for(const m of hidden)m.visible=true;
      for(const t of switched)t.mesh.geometry=t.source;
      pending=false;
    },
    beforeRender(renderer,_scene,camera){
      const primary=camera===eye;
      const view=primary?eyeView:reflectionView;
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
      if(primary&&!pending){
        hidden.length=switched.length=0;
        pending=true;
      }
      const focal=primary&&camera.isPerspectiveCamera
        ? .5*camera.projectionMatrix.elements[5]*(renderer.getRenderTarget?.()?.height??renderer.domElement?.height??0)
        : 0;
      let submitted=0;
      for(let i=0;i<batches.length;i++){
        const m=batches[i];
        if(!m.visible||!camera.layers.test(m.layers))continue;
        if(m.frustumCulled&&!view.intersectsObject(m)&&
           !(shadow&&m.castShadow&&sun.shadow.getFrustum().intersectsObject(m)))continue;
        selectForGL(m,camera,shadow,projection,terrain?.forMesh?.(m)??terrain);
        submitted+=m.count;
        const t=focal>0&&m.count&&alternatives.get(m);
        if(!t||m.geometry!==t.source)continue;
        // Keep the full silhouette wherever the sun can see it, including
        // frames between shadow updates. Measure the nearest possible depth
        // so every placement in the group fits the selected pixel budget.
        if(m.castShadow&&sun.castShadow&&renderer.shadowMap.enabled&&
           sun.shadow.getFrustum().intersectsObject(m))continue;
        bound.copy(m.boundingSphere).applyMatrix4(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        const depth=-bound.center.z-bound.radius;
        const pixels=depth>0?focal*t.height*m.matrixWorld.getMaxScaleOnAxis()/depth:Infinity;
        t.far=pixels<(t.far?t.leavePixels:t.enterPixels);
        if(t.far){
          switched.push(t);
          m.geometry=t.geometry;
        }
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
      hasEye=true;
    }
  };
  return pass;
}
