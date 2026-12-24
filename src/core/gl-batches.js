// Three uploads instance arrays while traversing the render list. Select
// them once per view at the scene hook, after world transforms have settled.
// A reflected camera must never supply the prefix for the following eye pass.
import {Box3,BufferGeometry,DynamicDrawUsage,Frustum,Matrix4,Sphere,Vector3} from 'three';
import {distantHouseGeometry} from '../city/hewn-house.js';
import {filterStaticInstances,selectForGL} from '../world/tree-batches.js';
import {shaftSource} from '../arch/temple-distance.js';
import {distantDoric} from './gl-distant-columns.js';
import {prepareDoveBatch} from './gl-doves.js';
import {branchIndex} from './gl-olive.js';
import {actorSelector} from './gl-actors.js';
import {sparseRuns} from './gl-sparse-runs.js';
import {frontageRuns,pavingRuns,sectionBounds,streetRuns,terrainRuns} from './gl-sections.js';
import {reducedSheet} from '../living/surface-tier.js';
import {roleOf} from './roles.js';
import {viewRounds} from './view-rounds.js';

// A renderer-only alternative for an immutable batch. Use the full
// geometry for visibility bounds, collisions, exports and reflections.
const alternatives=new WeakMap(),solidBounds=new WeakMap(),flowers=new WeakMap();
const facades=new WeakMap();
export function registerDistantGeometry(mesh,geometry,{height,enterPixels,leavePixels,middle=false}){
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
  alternatives.set(mesh,{mesh,source:mesh.geometry,geometry,height,enterPixels,leavePixels,middle,far:false,dispose});
  mesh.addEventListener('dispose',dispose);
  return true;
}

// How a batch of fixed copies is thinned out for the eye. Only batches worth
// the test qualify: at least `min` copies and `indices` corners in all.
// `eye` also orders the copies for the eye pass while a shadow map is drawn.
const BATCH_RULES={
  standing:{},shaft:{eye:true},chamber:{margin:.08,eye:true},paving:{margin:.08},
  furniture:{indices:3600,margin:.08},
  // A single market cell often contains two or three counters separated
  // by hundreds of metres. Even a pair of full baskets can cost more than
  // a large grove. Cull those expensive cells per placement as well.
  counter:{min:1,indices:3600,margin:.08},stock:{min:1,indices:3600,margin:.08,reach:100},
  roadside:{min:1,indices:3600,margin:.08,eye:true},brazier:{min:1,indices:3600,margin:.08,eye:true},
};

// Animals are regrounded after loading. The summit casts also replace their
// geometry and move the bases when the scans arrive. Keep their slot numbers
// and arrays intact, even on frames when the entire batch is behind a wall.
function checkPlacements(mesh,role){
  const g=mesh.geometry;
  return role.cull==='placed'&&!mesh.morphTexture&&!mesh.morphTargetInfluences&&mesh.count<=mesh.instanceMatrix.count&&
    (g.index?.count??g.attributes.position?.count??0)*mesh.count>=9000;
}

function hasInstanceAttributes(g){
  for(const name in g.attributes){
    const attr=g.attributes[name];
    if(attr.isInstancedBufferAttribute||attr.data?.isInstancedInterleavedBuffer)return true;
  }
  return false;
}

export function prepareGLBatch(mesh){
  const role=roleOf(mesh);
  if(!mesh.isInstancedMesh){
    const branches=mesh.userData.branchEnds && mesh.geometry.index;
    const walls=mesh.userData.facadeSections && !mesh.geometry.index;
    const street=streetRuns(mesh.geometry)??terrainRuns(mesh)??pavingRuns(mesh)??(walls?frontageRuns(mesh):null);
    if((branches||walls||street)&&!facades.has(mesh)&&!mesh.geometry.groups.length){
      // The primary eye pass may narrow one draw without mutating the
      // original geometry used by reflections, shadows and picking.
      const source=mesh.geometry,geometry=new BufferGeometry();
      for(const [name,attr] of Object.entries(source.attributes))geometry.setAttribute(name,attr);
      const crown=branches?branchIndex(mesh):null;
      if(crown)geometry.setIndex(crown.index);
      else if(street)geometry.setIndex(street.eyeIndex??source.index);
      geometry.boundingSphere=source.boundingSphere;
      geometry.boundingBox=source.boundingBox;
      facades.set(mesh,{mesh,source,geometry,street,sparse:sparseRuns(mesh,street),
        sections:crown?.sections??street??mesh.userData.facadeSections});
      source.addEventListener('dispose',()=>{facades.delete(mesh);geometry.dispose()});
    }
    if(!flowers.has(mesh)&&role.thin){
      const source=mesh.geometry;
      if(!source.boundingSphere)source.computeBoundingSphere();
      const geometry=reducedSheet(source);
      if(geometry){
        flowers.set(mesh,{mesh,source,geometry,limit:role.thin,far:false});
        source.addEventListener('dispose',()=>{flowers.delete(mesh);geometry.dispose()});
      }
    }
    const span=mesh.userData.occlusionTriangles;
    if(span)solidBounds.set(mesh.geometry,sectionBounds(mesh.geometry,span));
    return;
  }
  const far=distantHouseGeometry(mesh.geometry);
  if(far&&!alternatives.has(mesh)){
    // Every tile of a given house shares both tiers. The full geometry
    // owns their lifetime and the material charts agree at either range.
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    if(!far.boundingSphere)far.computeBoundingSphere();
    // The two meshes of a stair differ only at the worn edge. Sills
    // and jambs lose a little more stone, plaster corners more again.
    const stair=mesh.geometry.hasAttribute('cheekChart');
    const stone=role.part==='socle';
    alternatives.set(mesh,{mesh,source:mesh.geometry,geometry:far,house:true,
      approach:stair?.014:stone?.024:.038,retreat:stair?.021:stone?.034:.052,
      far:false,dispose(){}});
  }
  if(mesh.userData.filteredTrees)return;
  // The promotion pools can start empty, then acquire their real material
  // slots asynchronously. Their instance attributes belong to the actors.
  if(mesh.geometry.attributes.aCitMotion&&!mesh.morphTexture){
    const sitting=role.moves==='sitter',walking=role.moves==='walker';
    if(sitting||walking||role.moves==='portrait'){
      mesh.userData.actorEnvelope=true;
      mesh.userData.actorCentre=sitting ? .68 : walking ? .96 : .94;
      mesh.userData.actorRadius=walking?1.72:1.34;
      mesh.userData.actorStanding=!!mesh.material.userData?.citizen?.rig&&!sitting&&!role.staff;
      return;
    }
  }
  if(checkPlacements(mesh,role)){
    mesh.userData.occludePlacements=true;
    if(role.moves==='animal')mesh.userData.keepSlots=true;
    return;
  }
  const rule=BATCH_RULES[role.cull],{min=4,indices=24000,margin=2,reach,eye=false}=rule??{};
  if(mesh.count<min)return;
  if(role.moves==='doves')return prepareDoveBatch(mesh);
  // Only immutable placements with per-instance matrices and optional colours.
  // Flocks, traffic, individual actors and particle systems own their buffers.
  const fixed=mesh.userData.staticPlacements===true;
  if(!fixed&&!rule)return;
  const g=mesh.geometry;
  // Campfire rings and tripods reserve more slots than are built. The
  // authored count is final only for an explicitly immutable pool.
  if(mesh.morphTexture||mesh.count>mesh.instanceMatrix.count||(!fixed&&mesh.instanceMatrix.count!==mesh.count)||
    hasInstanceAttributes(g))return;
  if((g.index?.count??g.attributes.position.count)*mesh.count<indices)return;
  // No wind deformation or LOD swaps in the inner colonnades. Keeping the
  // true shaft envelope makes the test at the narrow door much tighter.
  const distance=reach?mesh.userData.streetDetailMaxDist??reach:Infinity;
  filterStaticInstances(mesh,margin,true,distance,eye?'eye':!['onBeforeShadow','onAfterShadow'].some(key=>Object.hasOwn(mesh,key)));
  if(role.distant){
    const tier=distantDoric(mesh);
    if(tier)registerDistantGeometry(mesh,tier.geometry,{...tier,middle:role.distant==='parthenon'});
  }
}

// Three keeps the geometry of the eye's list before it draws the sun's map, so
// a caster can wear a lighter form for just that draw.
export function lightenShadows(renderer,pass,eye){
  const map=renderer.shadowMap,draw=map.render;
  map.render=(lights,scene,camera)=>{
    const back=camera===eye&&lights.length&&(map.needsUpdate||map.autoUpdate)?pass.farForms?.shade():null;
    try{draw.call(map,lights,scene,camera)}finally{back?.()}
  };
}

export function createBatchPass(sun,eye) {
  const batches=[],solids=[],others=[],hidden=[],clip=new Matrix4();
  const eyeView=new Frustum(),reflectionView=new Frustum();
  const switched=[],bound=new Sphere();
  const tileClip=new Matrix4(),tileView=new Frustum(),tileRoom=new Box3();
  const pose=new Matrix4(),partBound=new Sphere();
  const beforeCount=new Map(),eyeCount=new Map();
  // Only the roots explicitly registered by the city builder are outside
  // the two windowless halls. Streamed objects can change parents.
  const exterior=new Set();
  function outdoors(m){
    for(let a=m;a;a=a.parent)if(exterior.has(a))return true;
    return false;
  }
  const actorCount=actorSelector();
  let passId=0,roomLimit=null;
  function sectionInView(part,view,world,filter){
    if(part.box){
      if((roomLimit&&!roomLimit.intersectsBox(part.box))||!tileView.intersectsBox(part.box))return false;
      // A long, low run of masonry can be completely behind a wall
      // while the sphere around it reaches high above the roofline.
      if(filter?.occludedBox?.(part.box,world))return false;
      if(!part.bound)return true;
    }
    return view.intersectsSphere(bound.copy(part.bound).applyMatrix4(world))&&
      !filter?.occluded(part.bound,world);
  }
  // A scan can arrive between frames and replace both its geometry and
  // the support height of each cast. Compact only the draw's matrices,
  // keeping the original slots for the loader and the reflected scene.
  // Coloured and animated groups can have slot-dependent attributes.
  const drawings=new WeakMap();
  function placementCount(m,view,filter,shadowView){
    const source=m.instanceMatrix;
    let draw;
    if(m.count>1&&!m.instanceColor&&source.meshPerAttribute===1&&
       !m.userData.keepSlots&&!m.material.transparent&&!Array.isArray(m.material)&&
       !hasInstanceAttributes(m.geometry)){
      draw=drawings.get(m);
      if(draw?.previousMatrix!==source){
        draw={slots:new Uint32Array(source.count),previousMatrix:source};
        drawings.set(m,draw);
      }
    }
    let count=0,dirty=false;
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,pose);
      partBound.copy(m.geometry.boundingSphere);
      // Include head motion, breathing and the space around the coat.
      partBound.radius+=.10;
      partBound.applyMatrix4(pose);
      bound.copy(partBound).applyMatrix4(m.matrixWorld);
      // A dispersed flock can span the whole sunlight map without a
      // single animal in it. Retain any caster, even behind the camera.
      if(!shadowView?.intersectsSphere(bound)&&
         (!view.intersectsSphere(bound)||filter.occluded(partBound,m.matrixWorld)))continue;
      if(!draw)return m.count;
      if(draw.slots[count]!==i)dirty=true;
      draw.slots[count++]=i;
    }
    if(!count||count===m.count){
      if(draw)draw.count=0;
      return count;
    }
    const matrix=draw.matrix??=source.clone().setUsage(DynamicDrawUsage);
    if(dirty||draw.count!==count||draw.version!==source.version){
      for(let i=0;i<count;i++)matrix.copyAt(i,source,draw.slots[i]);
      matrix.needsUpdate=true;
      draw.count=count;
      draw.version=source.version;
    }
    draw.mesh=m;
    draw.source=draw.geometry=m.geometry;
    switched.push(draw);
    m.instanceMatrix=matrix;
    return count;
  }
  const stats={hidden:0,emptyBatches:0,triangles:0,instances:0,actorTrianglesSkipped:0};
  let pending=false,hasEye=false,byLand=false;const calm=viewRounds();
  // Lists that a reflection lent to its batches, and what it left out.
  const lent=[],unseen=[],MIRROR={mirror:true},EASE={};
  // Where the light's map stands. A batch holds the casters for one such place,
  // so that the map can be drawn anew without choosing for it. Before the map
  // follows the walker, the batches collect the casters of its next place, a
  // quarter of them in each frame (aim), and only then it moves.
  const light={place:1,seen:new Matrix4(),now:new Matrix4(),next:new Matrix4()},next={owner:null,projectionMatrix:new Matrix4(),matrixWorldInverse:new Matrix4(),coordinateSystem:0,reversedDepth:false,frustum:new Frustum(),position:new Vector3(),target:new Vector3(),step:0,ready:false};
  let aimed=null;
  function unmirror(){
    for(const s of lent)s.back();for(const m of unseen)m.visible=true;
    lent.length=unseen.length=0;
  }
  const pass={
    steady:globalThis.location?.search?.includes('steady=0')!==true,calm,
    firm:false,get aimed(){return aimed},
    /** Prepares the light's map for its next place, given the light and its target there. Without them: forget it. */
    aim(position,target){
      // Half of them may hold the casters of a place that is given up.
      if(aimed)light.place++;
      aimed=null;if(!position||!pass.steady)return null;
      const was=[sun.position.clone(),sun.target.position.clone()],place=(p,t)=>{sun.position.copy(p);sun.target.position.copy(t);sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun)};
      place(position,target);const c=sun.shadow.camera;
      next.owner=c;next.projectionMatrix.copy(c.projectionMatrix);next.matrixWorldInverse.copy(c.matrixWorldInverse);next.coordinateSystem=c.coordinateSystem;next.reversedDepth=c.reversedDepth;
      next.frustum.copy(sun.shadow.getFrustum());next.position.copy(position);next.target.copy(target);next.step=0;next.ready=false;light.next.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
      place(...was);light.place++;return aimed=next;
    },
    batches,solids,others,exterior,stats,terrain:null,projection:eye.projectionMatrix.clone(),
    // The survey runs after temporal jitter and solid visibility have been
    // restored. Only it pays for a set of the last primary pass's meshes.
    profileEye(camera){
      if(camera!==eye||!hasEye)return;
      const omitted=new Set(hidden);
      for(const root of hidden)if(exterior.has(root))root.traverse(o=>omitted.add(o));
      return {
        frustum:eyeView.clone(),hidden:omitted,counts:new Map(eyeCount),
        geometry:new Map(switched.map(t=>[t.mesh,t.geometry])),
      };
    },
    restore(){
      if(lent.length||unseen.length)unmirror();
      if(!pending)return;
      for(const m of hidden)m.visible=true;
      for(const [mesh,count] of beforeCount)mesh.count=count;
      beforeCount.clear();
      // Backwards, since one mesh can have been changed twice.
      for(let i=switched.length-1;i>=0;i--){
        const t=switched[i];
        t.mesh.geometry=t.previous??t.source;
        if(t.previousMatrix)t.mesh.instanceMatrix=t.previousMatrix;
      }
      pending=false;
    },
    beforeRender(renderer,scene,camera){for(const _ of pass.beforeSteps(renderer,scene,camera));},
    /** The same in pieces, see between.js. */
    *beforeSteps(renderer,_scene,camera){
      const primary=camera===eye;
      // A cancelled draw may not have reached the scene's after hook.
      // An empty draw from the previous angle must not mask the next one.
      if(lent.length||unseen.length)unmirror();
      if(primary&&pending)pass.restore();
      const view=primary?eyeView:reflectionView;
      const update=primary&&sun.castShadow&&renderer.shadowMap.enabled&&
        (renderer.shadowMap.needsUpdate||renderer.shadowMap.autoUpdate);
      if(update)sun.shadow.updateMatrices(sun);
      const shadow=update?sun.shadow.camera:null,shades=primary&&sun.castShadow&&renderer.shadowMap.enabled;
      if(update){
        light.now.multiplyMatrices(shadow.projectionMatrix,shadow.matrixWorldInverse);
        // Is this the place for which they prepared?
        if(aimed?!(aimed.ready&&light.now.equals(light.next)):!light.now.equals(light.seen))light.place++;
        light.seen.copy(light.now);aimed=null;
      }
      const lamp=shades?update||!aimed?sun.shadow.camera:aimed:null,lampView=lamp?lamp===aimed?aimed.frustum:sun.shadow.getFrustum():null;
      // The choice for the eye outlives small movements (steady-view.js).
      let hold=primary&&pass.steady&&calm.holds(camera,pass.projection);
      const terrain=primary&&pass.terrain?.begin(camera,hold)?pass.terrain:null;
      const land=!!terrain?.place,firm=primary&&pass.steady&&camera.isPerspectiveCamera&&(!terrain||terrain.steady!==false);
      // A reflection is no eye: it must not undo what the eye has chosen.
      if(!firm){if(primary){calm.drop();light.place++;aimed=null}}else{
        // Each choice was tested from where its own view was taken, so it lasts as long as that view. Only when the hills begin or cease to count do all choose anew.
        if(land!==byLand){calm.drop();byLand=land;hold=false}
        if(!hold)calm.take(camera,pass.projection);
      }
      const lens=firm?calm.lens:camera;
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
      // Use the unjittered view for padded instance bounds. Tiny temporal
      // subpixel offsets should not make a stationary view repack its buffers.
      const projection=firm?lens.projectionMatrix:primary?pass.projection:camera.projectionMatrix;
      if(primary){
        hidden.length=switched.length=0;
        eyeCount.clear();
        pending=true;
      }
      // Apply only after the entire near plane has entered a hall and
      // the padded lens misses its sole doorway. A shadow refresh shares
      // this traversal and can still need off-camera outdoor casters.
      const sealed=!update&&terrain?.templeEnclosed&&exterior.size>0;
      if(sealed)for(const root of exterior)if(root.visible){
        hidden.push(root);
        root.visible=false;
      }
      if(primary&&pass.sight&&camera.isPerspectiveCamera&&!sealed)pass.sight.choose(renderer,[batches,solids,others],
        sun.castShadow&&renderer.shadowMap.enabled?sun.shadow.getFrustum():null,hidden);
      const focal=primary&&camera.isPerspectiveCamera
        ? .5*camera.projectionMatrix.elements[5]*(renderer.getRenderTarget?.()?.height??renderer.domElement?.height??0)
        : 0;
      // Motion can cut target height by a third and restore it as the
      // eye comes to rest. Keep masonry thresholds in display pixels
      // so a turn in place does not repeatedly change the silhouette.
      const masonryFocal=focal&&renderer.domElement?.height
        ? .5*camera.projectionMatrix.elements[5]*renderer.domElement.height : focal;
      let submitted=0,emptyBatches=0;
      const step=firm&&aimed&&!update?aimed.step:-1;
      for(let i=0;i<batches.length;i++){
        if((i&7)===7)yield 'choose';
        const m=batches[i];
        if(!m.visible||!camera.layers.test(m.layers)||(sealed&&outdoors(m)))continue;
        const met=!m.frustumCulled||view.intersectsObject(m),casts=!!lamp&&m.castShadow&&(!m.frustumCulled||lampView.intersectsObject(m));
        // What moves chooses its casters whenever the map is drawn. What stands still holds them.
        const holds=firm&&m._stands===true,due=casts&&(update||holds&&step>=0&&(m._seat?.home??0)<=step);
        if(!met&&!due)continue;
        if(firm){EASE.keep=calm.keeps(m,!due?0:holds?light.place:NaN,met);if(!EASE.keep)m._seat.sun=holds&&m.castShadow?light.place:-1}
        const count=selectForGL(m,lens,holds?casts?lamp:null:shadow,projection,terrain?.forMesh?.(m)??terrain,primary?firm&&EASE:MIRROR);
        if(!met&&!update)continue;
        if(firm&&!update&&m._unseen&&!m.children.length){hidden.push(m);m.visible=false;emptyBatches++;continue}
        if(!primary){
          if(count===null){if(m.children.length){const n=m.count;lent.push({back(){m.count=n}});m.count=0}else{unseen.push(m);m.visible=false}}
          else if(count?.back)lent.push(count);
          continue;
        }
        // Three otherwise visits the material and binds its uniforms
        // before discovering that the instanced draw is empty. On light
        // updates m.count already includes the complete caster union.
        if(primary&&!m.count&&!m.children.length){
          hidden.push(m);
          m.visible=false;
          emptyBatches++;
          continue;
        }
        if(primary&&Number.isInteger(count)&&count<m.count)eyeCount.set(m,count);
        submitted+=Number.isInteger(count)?count:m.count;
        const t=focal>0&&m.count&&alternatives.get(m);
        if(!t)continue;
        // The shared temple controller can already have selected its
        // middle range. Restore exactly that range after the eye draw.
        if(m.geometry!==t.source&&(!t.middle||
           shaftSource(m.geometry)!==shaftSource(t.source)))continue;
        if(t.house){
          // Tile bounds can span dozens of streets. Test the compacted
          // matrices, including off-camera casters, in camera space.
          tileClip.multiplyMatrices(camera.matrixWorldInverse,m.matrixWorld);
          const range=masonryFocal*(t.far?t.approach:t.retreat);
          let usePlain=true;
          for(let j=0;j<m.count;j++){
            m.getMatrixAt(j,pose);
            pose.premultiply(tileClip);
            bound.copy(t.source.boundingSphere).applyMatrix4(pose);
            if(bound.center.lengthSq()<(range+bound.radius)**2){usePlain=false;break}
          }
          t.far=usePlain;
          if(usePlain){switched.push(t);m.geometry=t.geometry}
          continue;
        }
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
          t.previous=m.geometry;
          switched.push(t);
          m.geometry=t.geometry;
        }
      }
      if(!primary)return;
      pass.firm=firm;
      if(step>=0&&++aimed.step>=4)aimed.ready=true;
      passId++;
      stats.instances=submitted;
      stats.triangles=0;
      stats.actorTrianglesSkipped=0;
      const sunDensity=sun.castShadow&&renderer.shadowMap.enabled
        ? .5*sun.shadow.mapSize.y*sun.shadow.camera.projectionMatrix.elements[5] : 0;
      yield 'solids';
      if(terrain||focal>0)for(let i=0;i<solids.length;i++){
        if((i&63)===63)yield 'solids';
        const m=solids[i],g=m.geometry;
        if(!m.visible||!m.frustumCulled||(sealed&&outdoors(m)))continue;
        if(m.userData.actorEnvelope){
          if(!m.count||!m.boundingSphere||!view.intersectsObject(m)||m.morphTexture)continue;
          const count=actorCount(m,view,terrain,shadow&&m.castShadow?sun.shadow.getFrustum():null,passId,switched);
          if(count===m.count)continue;
          const skipped=(g.index?.count??g.attributes.position.count)/3*(m.count-count);
          stats.triangles+=skipped;
          stats.actorTrianglesSkipped+=skipped;
          if(count===0){hidden.push(m);m.visible=false}
          else{
            beforeCount.set(m,m.count);
            eyeCount.set(m,count);
            m.count=count;
          }
          continue;
        }
        if(!g.boundingSphere)continue;
        const t=focal>0&&flowers.get(m);
        // Preserve every stem, petal and reed. Allow at most half a pixel
        // of error in the eye and sunlight views at the nearest surface.
        if(t&&g===t.source&&view.intersectsObject(m)){
          bound.copy(g.boundingSphere).applyMatrix4(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
          const depth=-bound.center.z-bound.radius-.10;
          const density=depth>0?Math.max(focal/depth,m.castShadow?sunDensity:0)*m.matrixWorld.getMaxScaleOnAxis():Infinity;
          t.far=density<t.limit*(t.far?1:.84);
          if(t.far){
            switched.push(t);
            m.geometry=t.geometry;
          }
        }
        const facade=facades.get(m);
        const shadowView=shadow&&m.castShadow?sun.shadow.getFrustum():null;
        if((!terrain&&!facade)||(!m.isInstancedMesh&&shadowView?.intersectsObject(m)))continue;
        if(!view.intersectsObject(m))continue;
        const filter=terrain?.forMesh?.(m)??terrain;
        if(m.isInstancedMesh){
          if(!m.userData.occludePlacements||m.morphTexture||!filter)continue;
          const count=placementCount(m,view,filter,shadowView);
          if(count===m.count)continue;
          if(count){
            beforeCount.set(m,m.count);
            eyeCount.set(m,count);
            stats.triangles+=(g.index?.count??g.attributes.position.count)/3*(m.count-count);
            m.count=count;
            continue;
          }
        }else if(facade&&g===facade.source&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
            (!facade.street||streetRuns(g)===facade.street)&&
            (!facade.sections[0]?.box||(!m.material.displacementMap&&!Array.isArray(m.material)&&!g.groups.length))){
          // Work from both ends. A wholly visible street takes two tests.
          // Large summit strips can also contain long, hidden middle runs.
          const parts=facade.sections;
          let first=0,last=parts.length-1;
          if(facade.street&&filter?.occluded(g.boundingSphere,m.matrixWorld))first=parts.length;
          // Use the exact jittered projection in the tile's local frame.
          // Moving the floating origin must also move the clipping planes.
          else if(parts[0]?.box){
            tileView.setFromProjectionMatrix(tileClip.multiplyMatrices(clip,m.matrixWorld),
              camera.coordinateSystem,camera.reversedDepth);
            const area=!parts[0].bound&&filter?.terrainBounds;
            roomLimit=area?tileRoom.copy(area).applyMatrix4(tileClip.copy(m.matrixWorld).invert()):null;
          }
          while(first<=last&&!sectionInView(parts[first],view,m.matrixWorld,filter))first++;
          if(first<=last){
            while(last>first&&!sectionInView(parts[last],view,m.matrixWorld,filter))last--;
            const start=parts[first].start,end=parts[last].end;
            const count=g.index?.count??g.attributes.position.count;
            const sparse=facade.sparse?.(first,last,sectionInView,view,m.matrixWorld,filter);
            if(sparse){
              switched.push(sparse);
              m.geometry=sparse.geometry;
              stats.triangles+=(count-sparse.geometry.drawRange.count)/3;
            }else if(start>0||end<count){
              facade.geometry.setDrawRange(start,end-start);
              switched.push(facade);
              m.geometry=facade.geometry;
              stats.triangles+=(count-end+start)/3;
            }
            continue;
          }
        }else if(!filter)continue;
        else if(!filter.occluded(g.boundingSphere,m.matrixWorld)&&
            !(g.boundingBox&&!m.material.displacementMap&&!Array.isArray(m.material)&&
              !m.material.transparent&&filter.occludedBox?.(g.boundingBox,m.matrixWorld))){
          // A long bank can lie behind a ridge while its full sphere
          // reaches above it. Keep the draw if any section could show.
          const parts=m.userData.occlusionTriangles&&solidBounds.get(g);
          if(!parts?.length||parts.some(s=>
            view.intersectsSphere(bound.copy(s).applyMatrix4(m.matrixWorld))&&
            !filter.occluded(s,m.matrixWorld)))continue;
        }
        hidden.push(m);m.visible=false;
        stats.triangles+=(g.index?.count??g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
      }
      if(pass.farForms&&masonryFocal>0)pass.farForms.choose([batches,solids,others],camera,masonryFocal,renderer.shadowMap.enabled?sun:null,switched,hidden);
      // Keep empty submissions separate from rejected solid geometry.
      // Their instance count was already zero before material selection.
      stats.emptyBatches=emptyBatches;
      stats.hidden=hidden.length-emptyBatches;
      hasEye=true;
    }
  };
  return pass;
}
