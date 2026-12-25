import {slopeSurface} from '../src/city/peripatos-stone.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Texture,TextureLoader,PerspectiveCamera,Mesh,Raycaster,Vector3,Matrix4,Box3,Triangle} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildAtticaFlora,waitForFloraModels} from '../src/world/athens_flora.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry,southCliffSurface} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {scanParts} from '../src/world/street-flora.js';
import {SKY_UNIFORMS} from '../src/core/webgpu_sky.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,
  classifyDeme,distToPolylineWithTangent,roadTrace,roadWidthAt} from '../src/city/athens_master_plan.js';
import {gateCarts} from '../src/city/barrow.js';
import {gateYard} from '../src/city/gate-shelter.js';
import {streetSegments} from '../src/city/house-approaches.js';
import {residentialPaths as traced,directPoints as traceEnds} from '../src/city/residential-paths.js';
import {stillWalked} from '../src/city/residential-reserves.js';
import {inQuarter} from '../src/city/city-plan.js';
// Trails to houses that gave way to the plan are no longer walked.
const residentialPaths=traced.filter(stillWalked),directPoints=traceEnds.filter(p=>!inQuarter(...p,12));
import {promenadeReserves} from '../src/city/road-sections.js';
import {curtainBases} from '../src/city/wall-margin.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {slopeReserve} from '../src/city/peripatos-route.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {residentialTreeReserve} from '../src/world/house-clearance.js';
import {courtTrees} from '../src/city/court-green.js';
import {SHOTS} from '../tools/city-views.mjs';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('secondary trees and shrubs have both levels of detail, including the far side of the walls',async t=>{
  // Keep the actual placement, bark, canopy and instance buffers. Only
  // decoding the pixels and drawing the procedural atlases need a browser.
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture());
  t.mock.method(GLTFLoader.prototype,'loadAsync',async url=>{
    const bytes=readFileSync(new URL('..'+url,import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  });
  t.mock.method(GLTFLoader.prototype,'load',function(url,ok,progress,fail){
    this.loadAsync(url).then(ok,fail);
  });
  const core=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  let cutBank;
  const soil=(x,z)=>{const y=atticaGround(x,z,core);return Number.isFinite(y)?y:(cutBank??=slopeSurface())(x,z)};
  const flora=offlineMonument(()=>buildAtticaFlora(core));
  await waitForFloraModels();
  await t.test('solid trunks clear the entire width of residential paths and direct entrances',t=>{
    // Test the final cylinders, including transplanted groves and new
    // saplings. Search by X independently of the planting grid.
    const trees=[...flora.userData.treeColliders].sort((a,b)=>a.x-b.x);
    const widest=Math.max(...trees.map(tree=>tree.r));
    let worst=Infinity,example,contacts=0,lanes=0,entrances=0;
    function clearance([x,z],[a,b]){
      const u=Math.min(x,a)-widest-2,v=Math.max(x,a)+widest+2;
      let lo=0,hi=trees.length;
      while(lo<hi){
        const mid=(lo+hi)>>1;
        if(trees[mid].x<u)lo=mid+1;
        else hi=mid;
      }
      const dx=a-x,dz=b-z,len=Math.hypot(dx,dz);
      let nearest=Infinity;
      for(let i=lo;i<trees.length&&trees[i].x<=v;i++){
        const tree=trees[i],px=tree.x-x,pz=tree.z-z;
        const s=len?Math.max(0,Math.min(len,(px*dx+pz*dz)/len)):0;
        const dist=s===0?Math.hypot(px,pz):Math.hypot(px-s*dx/len,pz-s*dz/len);
        nearest=Math.min(nearest,dist-tree.r);
      }
      return nearest;
    }
    for(const [id,{pts,width}] of residentialPaths.entries()){
      let margin=Infinity;
      for(let j=1;j<pts.length;j++)margin=Math.min(margin,clearance(pts[j-1],pts[j]));
      if(margin<.42)contacts++;
      if(margin<width*.5)lanes++;
      if(margin<worst){worst=margin;example=id;}
    }
    for(const p of directPoints)if(clearance(p,p)<.42)entrances++;
    const digest=value=>createHash('sha256').update(value).digest('hex').slice(0,16);
    const traces=readFileSync(new URL('../src/city/residential-paths.js',import.meta.url));
    t.diagnostic('SHA-256 · trunk array '+digest(JSON.stringify(flora.userData.treeColliders))+
      ', path export '+digest(traces));
    t.diagnostic(trees.length+' trunks across '+residentialPaths.length+' traces and '+directPoints.length+
      ' direct entrances. Blocked walks '+contacts+', worn strips '+lanes+', direct points '+entrances+
      '. Minimum centreline to bark '+worst.toFixed(3)+' m at trace '+example+'.');
    assert.deepEqual({contacts,lanes,entrances},{contacts:0,lanes:0,entrances:0});
  });
  await t.test('summer capers and river Vitex occupy distinct terrain and keep the ford open',()=>{
    const pose=new Matrix4(),v=new Vector3(),tri=new Triangle(),quarters=new Set();
    for(const name of ['caper','ilissos-vitex']){
      const mesh=flora.getObjectByName('meadow-'+name),caper=name==='caper';
      assert.ok(mesh.count>(caper?90:16)&&mesh.userData.filteredTrees);
      const {index,attributes:{position:p,color,normal}}=mesh.geometry;
      assert.ok(index.count<3000&&normal.array.every(Number.isFinite));
      assert.ok(color.array.every(Number.isFinite));
      const roots=[];
      for(let i=0;i<p.count;i++)if(p.getY(i)<0)roots.push(i);
      assert.ok(roots.length>12);
      if(caper){
        const sun=SKY_UNIFORMS.sunDir.value,saved=sun.clone();
        try{
          const count=(x,y)=>{
            sun.set(x,y,0);
            mesh.onBeforeRender();
            return mesh.geometry.drawRange.count;
          };
          const midday=count(0,.95),evening=count(-1,.19),night=count(-1,-.1);
          assert.ok(midday>0&&midday<evening&&evening<night);
          assert.equal(night,index.count);
          assert.ok(count(1,.33)>midday);
          assert.equal(count(0,.95),midday);
        }finally{sun.copy(saved);mesh.onBeforeRender()}
      }
      for(let i=0;i<index.count;i+=3){
        tri.setFromAttributeAndIndices(p,index.getX(i),index.getX(i+1),index.getX(i+2));
        assert.ok(tri.getArea()>1e-7);
      }
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,pose);
        const [x,,z]=pose.elements.slice(12,15);
        for(const j of roots){
          v.fromBufferAttribute(p,j).applyMatrix4(pose);
          assert.ok(v.y<soil(v.x,v.z),'exposed root at '+[x,z]);
        }
        if(caper)quarters.add(classifyDeme(x,z));
        else{
          const d=distToPolylineWithTangent(x,z,ANCIENT_STREAMS.ilissos.pts).dist;
          assert.ok(d>6.64&&d<10.1);
          assert.ok(x<475||x>667,'reserve the hand-planted bend, ford and Agrai');
        }
      }
    }
    // They want a face of rock or a wall, which not every quarter offers beside a street.
    const with_=['kollytos','melite_koile','skambonidai','inner_kerameikos',
      'industrial_district','kydathenaion'].filter(id=>quarters.has(id));
    assert.ok(with_.length>=4,with_.join());
  });
  await t.test('garden olives leave the near sightlines clear, including the Mouseion overlook',()=>{
    const {treeColliders,crowns}=flora.userData;
    for(const {id,posXZ:[x,z],targetXZ:[u,v],dy,tdy} of SHOTS){
      const length=Math.hypot(u-x,v-z),c=(u-x)/length,s=(v-z)/length;
      const eye=heightAt(x,z)+dy,grade=(heightAt(u,v)+tdy-eye)/length;
      for(let k=0;k<crowns.length;k+=7){
        // Some portraits deliberately frame mature trees. Check young
        // trunks everywhere and all crown sizes on the Mouseion skyline.
        if(id!==91&&treeColliders[k/7].r>.28)continue;
        const dx=crowns[k]-x,dz=crowns[k+2]-z,d=dx*c+dz*s;
        if(d<0||d>Math.min(length,20))continue;
        const width=Math.max(crowns[k+3],crowns[k+5]);
        if(Math.abs(dx*s-dz*c)>width+1.5)continue;
        const sightline=eye+grade*d;
        assert.ok(crowns[k+1]+crowns[k+4]<sightline||treeColliders[k/7].y>sightline,
          'canopy cuts across view '+[id,crowns[k],crowns[k+2]]);
      }
    }
  });
  await t.test('grove grass, caper, maquis and lavender root centres clear the worn strips and landings',t=>{
    const reserved=residentialTreeReserve(),counts=new Map();
    flora.traverse(m=>{
      if(!m.isInstancedMesh)return;
      const layer=m.name.match(/^(meadow-grove-|meadow-caper|attica-maquis-cards:|attica-lavender-cards:)/)?.[1];
      if(!layer)return;
      counts.set(layer,(counts.get(layer)??0)+m.count);
      const p=m.instanceMatrix.array;
      for(let i=0;i<m.count;i++){
        const x=p[16*i+12],z=p[16*i+14];
        if(reserved(x,z,false))assert.fail(layer+' on approach at '+[x,z]);
      }
    });
    assert.equal(counts.size,4);
    for(const [layer,total] of counts){
      assert.ok(total>0);
      t.diagnostic(layer+' '+total+' centres clear');
    }
  });
  await t.test('living understory reaches all six inner districts and leaves the trunk flares bare',t=>{
    const areas=new Map(['kollytos','melite_koile','skambonidai','inner_kerameikos',
      'industrial_district','kydathenaion'].map(id=>[id,{green:0,bushes:0,trees:0}]));
    for(const {x,z} of flora.userData.treeColliders){
      const area=areas.get(classifyDeme(x,z));
      if(area)area.trees++;
    }
    const roots=new Set(flora.userData.treeColliders.map(t=>[Math.fround(t.x),Math.fround(t.z)].join()));
    flora.traverse(m=>{
      const grass=m.name.startsWith('meadow-grove-');
      if(!grass&&!m.name.startsWith('attica-maquis-cards:'))return;
      const p=m.instanceMatrix.array,c=m.instanceColor.array;
      for(let i=0;i<m.count;i++){
        const x=p[16*i+12],z=p[16*i+14],area=areas.get(classifyDeme(x,z));
        if(!area)continue;
        assert.ok(!roots.has([x,z].join()),'growth at trunk centre '+[x,z]);
        if(!grass)area.bushes++;
        else if(c[i*3+1]>1.2*c[i*3])area.green++;
      }
    });
    for(const [id,area] of areas){
      t.diagnostic(id+' · '+area.trees+' trunks, '+area.green+' green grass clumps and '+area.bushes+' shrubs');
      assert.ok(area.trees>0,id+' lacks trees');
      assert.ok(area.green>2500,id+' lacks green grass');
      assert.ok(area.bushes>350,id+' lacks shrubs');
    }
  });
  await t.test('distant canopy proxies coincide with the final planted tree positions',()=>{
    const {crowns,treeColliders}=flora.userData;
    assert.equal(crowns.length,7*treeColliders.length);
    assert.ok(crowns.every(Number.isFinite));
    for(const [i,t] of treeColliders.entries()){
      const k=i*7;
      assert.ok(Math.hypot(crowns[k]-t.x,crowns[k+2]-t.z)<.001);
      assert.ok(crowns[k+1]>t.y&&crowns[k+3]>0&&crowns[k+4]>0&&crowns[k+5]>0);
    }
  });
  await t.test('both crowns of the Mouseion plane leave the white courtyard house clear',()=>{
    const {placements,archetypes}=prepareNeighborhoodPlan();
    const p=placements[16].find(p=>Math.hypot(p.x+414.666,p.z-341.789)<.02);
    if(!p)return t.diagnostic('the courtyard house gave way to a planned plot');
    const local=new Matrix4().makeRotationY(p.rotY)
      .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z).invert();
    const wall=archetypes[16].wall.boundingBox;
    const pose=new Matrix4(),point=new Vector3(),tiers=new Set();
    flora.traverse(mesh=>{
      if(!mesh.isInstancedMesh||!mesh.name.startsWith('attica-planes-b-foliage-'))return;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,pose);
        point.setFromMatrixPosition(pose);
        if(Math.hypot(point.x+431.6,point.z-345)>.02)continue;
        assert.ok(point.y<soil(point.x,point.z));
        pose.premultiply(local);
        const vertices=mesh.geometry.attributes.position;
        for(let j=0;j<vertices.count;j++){
          point.fromBufferAttribute(vertices,j).applyMatrix4(pose);
          assert.ok(point.z<wall.min.z-.6);
        }
        tiers.add(mesh.userData.treeTier);
      }
    });
    assert.deepEqual(tiers,new Set(['near','far']));
  });
  await t.test('groves and undergrowth clear the eaves, thresholds and terraces',()=>{
    const trees=[...flora.userData.treeColliders].sort((a,b)=>a.x-b.x);
    assert.ok(trees.length>7000);
    for(let i=0;i<trees.length;i++){
      const a=trees[i];
      for(let j=i+1;j<trees.length&&trees[j].x-a.x<3.4;j++){
        const b=trees[j];
        assert.ok(Math.hypot(b.x-a.x,b.z-a.z)>=3.4);
      }
    }
    // A fig in a court stands inside its house on purpose; court-green.test.mjs
    // holds those to the part that is open to the sky.
    const inCourt=new Set(courtTrees().map(t=>t.x+','+t.z)),roots=trees.filter(t=>!inCourt.has(t.x+','+t.z));
    flora.traverse(m=>{
      if(!m.isInstancedMesh||!/^meadow-|^attica-(grass-cards|hero-3d-grass|fern-|wildflower-stems|shrub-.*-bark|lavender-.*-bark)|^street-edge-(grass|stone|limestone|sand)|^ground-life:|^r47-citywide/.test(m.name))return;
      const a=m.instanceMatrix.array;
      for(let i=0;i<m.count;i++)roots.push({x:a[i*16+12],z:a[i*16+14],r:.03,name:m.name});
    });
    assert.ok(roots.length>27000);
    // Check the actual visible instances and trunk colliders. Both the
    // original seed and the replacement site must clear the same tread.
    const lanes=streetSegments(ANCIENT_ROADS.map(road=>({...road,pts:roadTrace(road)})));
    const aprons=streetSegments(promenadeReserves);
    const mature=new Set(trees);
    let shade=0;
    for(const t of roots){
      assert.ok(!slopeReserve(t.x,t.z,t.r),'planting through the Peripatos at '+[t.x,t.z]);
      for(const p of lanes){
        if(t.x<p.minX||t.x>p.maxX||t.z<p.minZ||t.z>p.maxZ)continue;
        const x=t.x-p.x,z=t.z-p.z,k=Math.max(0,Math.min(1,(x*p.dx+z*p.dz)*p.inv));
        const dist=Math.hypot(x-k*p.dx,z-k*p.dz);
        assert.ok(dist>=t.r+.5*roadWidthAt(p.road,t.x,t.z),
          'planting in '+p.road.id+' at '+[t.x,t.z,t.name]);
      }
      // The apron ends are squared off where they approach the river.
      // Trees already shading open earth stay, including in the Agora.
      for(const p of aprons){
        if(t.x<p.minX||t.x>p.maxX||t.z<p.minZ||t.z>p.maxZ)continue;
        const x=t.x-p.x,z=t.z-p.z,k=(x*p.dx+z*p.dz)*p.inv;
        if(k<0||k>1||Math.hypot(x-k*p.dx,z-k*p.dz)>=p.radius+t.r)continue;
        assert.ok(p.road.shade&&mature.has(t),'planting through a path at '+[t.x,t.z]);
        shade++;
      }
    }
    assert.ok(shade>=5);
    roots.sort((a,b)=>a.x-b.x);
    // Test in each part's local coordinates. The roof edge frequently
    // projects beyond both the wall collider and the foundation.
    function clear(x,z,angle,x0,x1,z0,z1){
      const c=Math.cos(angle),s=Math.sin(angle);
      const range=Math.max(Math.abs(x0),Math.abs(x1))+Math.max(Math.abs(z0),Math.abs(z1))+1;
      let lo=0,hi=roots.length;
      while(lo<hi){
        const mid=(lo+hi)>>1;
        if(roots[mid].x<x-range)lo=mid+1;
        else hi=mid;
      }
      for(let i=lo;i<roots.length&&roots[i].x<=x+range;i++){
        const t=roots[i],dx=t.x-x,dz=t.z-z;
        if(Math.abs(dz)>range)continue;
        const u=dx*c-dz*s,v=dx*s+dz*c;
        assert.ok(u<=x0-t.r||u>=x1+t.r||v<=z0-t.r||v>=z1+t.r,
          'planting through a structure at '+[t.x,t.z]);
      }
    }
    for(const {enu:[x,z],W,L,bearingDeg} of Object.values(MONUMENTS_406BCE)){
      if(W&&L)clear(x,z,bearingToRotY(bearingDeg),-W/2,W/2,-L/2,L/2);
    }
    for(const {id,idx,major} of HISTORIC_GATES){
      if(!major)continue;
      const [gx,gz]=THEMISTOCLEAN_WALL_RING[idx];
      const yard=gateYard(id,gx,gz);
      clear(yard.x,yard.z,yard.rotY,-4.2,4.2,-2.55,2.55);
      clear(yard.x,yard.z,yard.rotY,-1.06,1.06,2.64,3.52);
      for(const {x,z,rotY} of gateCarts(id,gx,gz)){
        clear(x,z,rotY,-1.117,1.117,-1.334,1.334);
        clear(x,z,rotY,-.55,.55,1.334,3.41);
      }
    }
    const plan=prepareNeighborhoodPlan();
    for(const [i,a] of plan.archetypes.entries()){
      for(const g of [a.roof,a.wood,a.cloth]){
        if(!g)continue;
        if(!g.boundingBox)g.computeBoundingBox();
        const {min,max}=g.boundingBox;
        for(const p of plan.placements[i])clear(p.x,p.z,p.rotY,
          min.x*p.scaleX,max.x*p.scaleX,min.z*p.scaleZ,max.z*p.scaleZ);
      }
    }
    for(const p of [...plan.houseColliders,...plan.stairBases,...plan.hillsideBases,...plan.yardBases,...curtainBases()])
      clear(p.cx,p.cz,p.rotY,-p.halfW,p.halfW,-p.halfD,p.halfD);
    for(const p of plan.basementSpots)
      clear(p.x,p.z,p.rotY,-p.scaleX/2,p.scaleX/2,-p.scaleZ/2,p.scaleZ/2);
    for(const p of [...plan.doorsteps,...plan.terraceItems]){
      const r=p.radius??.46;
      clear(p.x,p.z,p.rotY,-r,r,-r,r);
    }
  });
  await t.test('each stone in the verge scans touches soil even on the theatre slopes',()=>{
    const pose=new Matrix4(),v=new Vector3();
    let checked=0,exposed=0;
    flora.traverse(m=>{
      if(!m.isInstancedMesh||!/^street-edge-(stone|limestone|sand)/.test(m.name))return;
      const parts=[...scanParts(m.geometry)],p=m.geometry.attributes.position;
      // A scan holds many stones; the fieldstones are one solid block each.
      assert.ok(parts.length>=(/stone-01|limestone-boulder/.test(m.name)?1:9),m.name+' '+parts.length);
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,pose);
        for(const indices of parts){
          let low=Infinity,high=-Infinity;
          for(const j of indices){
            v.fromBufferAttribute(p,j).applyMatrix4(pose);
            const h=v.y-soil(v.x,v.z);
            low=Math.min(low,h);
            high=Math.max(high,h);
          }
          assert.ok(low<-.001,'unseated stone at '+[v.x,v.z]);
          if(high>.001)exposed++;
          checked++;
        }
      }
    });
    // Four in five: most of them are grit of a few centimetres, trodden in.
    assert.ok(checked>900&&exposed>checked*.8,checked+' stones, '+exposed+' of them seen');
  });
  await t.test('the flowering stems start in soil and carry a separately tinted corolla',()=>{
    const transform=new Matrix4(),p=new Vector3(),q=new Vector3();
    let checked=0;
    flora.traverse(m=>{
      if(!m.name.startsWith('attica-wildflower-stems:'))return;
      const petals=flora.getObjectByName(m.name.replace('stems','petals'));
      assert.deepEqual(m.instanceMatrix.array,petals.instanceMatrix.array);
      assert.ok(m.instanceColor.array.every(c=>c===1));
      assert.ok(petals.instanceColor.array.some(c=>c!==1));
      const body=m.geometry.attributes.position,bloom=petals.geometry.attributes.position;
      const stride=body.count/27,corolla=bloom.count/27;
      assert.ok(m.geometry.index.count+petals.geometry.index.count<4200);
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,transform);
        if(!Number.isFinite(soil(transform.elements[12],transform.elements[14])))continue;
        for(let j=0;j<27;j++){
          // The hub is also the vertex closing the top of each stem.
          p.fromBufferAttribute(body,stride*(j+1)-6);
          q.fromBufferAttribute(bloom,corolla*j);
          assert.ok(p.equals(q));
          p.fromBufferAttribute(body,stride*j).applyMatrix4(transform);
          q.applyMatrix4(transform);
          const root=soil(p.x,p.z),head=soil(q.x,q.z);
          if(!Number.isFinite(root)||!Number.isFinite(head))continue;
          assert.ok(p.y<root&&q.y>head,[p.x,p.z,p.y-root,q.y-head].join());
          checked++;
        }
      }
    });
    assert.ok(checked>27000);
  });
  await t.test('the two shrub scans are seated and replace their distant sprays at the same root',()=>{
    const patches=[],parts=new Map();
    const cliff=new Mesh(southCliffSurface());
    const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    let ledges=0;
    flora.traverse(m=>{
      const shrub=m.userData.shrubTier;
      if(!shrub||m.name.startsWith('attica-wildflower-'))return;
      assert.ok(shrub.ready&&m.userData.filteredTrees);
      patches.push(m);
      const mask=shrub.role==='far'?1:m.name.includes('-bark-')?2:4;
      const p=m.instanceMatrix.array;
      for(let i=0;i<m.count;i++){
        const x=p[i*16+12],y=p[i*16+13],z=p[i*16+14];
        const key=[x,y,z].join(',');
        const flags=parts.get(key)??0;
        assert.equal(flags&mask,0);
        parts.set(key,flags|mask);
        if(mask===2){
          const h=atticaGround(x,z,core);
          // A shelf on the sculpted cliff does not share the grid height.
          if(Number.isFinite(h))assert.ok(y<=h+.01);
          // The banks cut for the ring road are drawn off the grid too.
          else if(y>heightAt(x,z)+.01&&y>soil(x,z)+.01){
            down.ray.origin.set(x,y+.5,z);
            assert.ok(down.intersectObject(cliff).some(hit=>{
              const depth=hit.point.y-y;
              return hit.face.normal.y>.62&&Math.min(Math.abs(depth-.24),Math.abs(depth-.30))<.001;
            }));
            ledges++;
          }
        }
      }
    });
    assert.ok(parts.size>3400);
    assert.ok(ledges>12);
    for(const mask of parts.values())assert.equal(mask,7);
    const view=new PerspectiveCamera(60,16/9,.05,1000);
    // Follow the nearest root to the Eridanos approach. The revised
    // stream and Z2 reservation displace the old stem inside the plot.
    const anchor=([x,,z])=>Math.hypot(x+736.6723,z+708.8775);
    const root=Array.from(parts.keys(),key=>key.split(',').map(Number))
      .reduce((a,b)=>anchor(a)<anchor(b)?a:b);
    assert.ok(anchor(root)<36,'no shrub near the Eridanos approach');
    const [x,,z]=root,y=soil(x,z);
    for(const distance of [58,26,1.6,18,55,150]){
      view.position.set(x+distance,y+1.6,z);
      view.lookAt(x,y+.8,z);
      view.updateMatrixWorld();
      let woody=0,leaves=0,sprays=0;
      for(const m of patches){
        selectForGL(m,view,null);
        const p=m.instanceMatrix.array;
        for(let i=0;i<m.count;i++){
          if(Math.hypot(p[i*16+12]-x,p[i*16+14]-z)>.01)continue;
          if(m.userData.shrubTier.role==='far')sprays++;
          else if(m.name.includes('-bark-'))woody++;
          else leaves++;
        }
      }
      assert.deepEqual([woody,leaves,sprays],distance>140?[0,0,0]:distance>50?[0,0,1]:[1,1,0]);
    }
  });
  // Trees from plants/trees.js carry their own distant shape. The atlas
  // checks below are for the scans and the olive stands.
  const tiers=[],roots=new Map(),crowns=new Set(),species=new Map(),grown=new Map();
  flora.traverse(m=>{
    if(!m.userData.treeTier)return;
    tiers.push(m);
    const name=m.parent.name,list=/olives|cypresses/.test(name)?species:grown;
    if(list===species&&m.userData.treeTier==='near'&&m.name.includes('-foliage-'))crowns.add(m.geometry);
    if(!list.has(name))list.set(name,{stem:{}});
    const pair=list.get(name);
    const parts=m.name.includes('-foliage-')?pair:pair.stem;
    parts[m.userData.treeTier]=m.geometry;
    const mask=(m.name.includes('-foliage-')?1:2)*(m.userData.treeTier==='near'?1:4);
    for(let i=0;i<m.count;i++){
      const p=m.instanceMatrix.array;
      const key=p[i*16+12]+','+p[i*16+14];
      const value=roots.get(key)??0;
      assert.equal(value&mask,0,'multiple representations of '+key);
      roots.set(key,value|mask);
    }
  });
  assert.ok(roots.size>5000);
  assert.equal(crowns.size,3);
  assert.equal(species.size,3);
  assert.ok(grown.size>=12);
  for(const [name,{near,far,stem}] of grown){
    assert.ok(far.index.count/3<=(name==='attica-stone-pines'?300:220)&&near.index.count/3<=5200,name+' foliage budget');
    assert.ok(stem.far.index.count/3<=260&&stem.near.index.count/3<=4600,name+' wood budget');
    const a=near.boundingBox.getSize(new Vector3()),b=far.boundingBox.getSize(new Vector3());
    for(const k of ['x','y','z'])assert.ok(b[k]/a[k]>.72&&b[k]/a[k]<1.32,name+' crown changes size with distance');
    for(const g of [near,far,stem.near,stem.far])for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v));
    // The trunk stands on its root and reaches into the leaves.
    assert.ok(stem.near.boundingBox.min.y<-.8&&stem.far.boundingBox.min.y<-.8,name);
    assert.ok(stem.near.boundingBox.max.y>near.boundingBox.min.y+.4*a.y,name);
  }
  await t.test('the exposed trunk keeps its bend and girth at the detail change',()=>{
    function section({attributes:{position:p},index},height){
      const a=new Vector3(),b=new Vector3(),box=new Box3();
      for(let i=0;i<index.count;i++){
        a.fromBufferAttribute(p,index.getX(i));
        b.fromBufferAttribute(p,index.getX(i%3===2?i-2:i+1));
        if((a.y>height)===(b.y>height))continue;
        box.expandByPoint(a.lerp(b,(height-a.y)/(b.y-a.y)));
      }
      assert.ok(!box.isEmpty());
      return box;
    }
    for(const [name,{near,stem}] of species){
      for(const t of [.34,.47,.59]){
        const h=Math.max(.40,t*near.boundingBox.min.y);
        const a=section(stem.near,h),b=section(stem.far,h);
        const shift=a.getCenter(new Vector3()).distanceTo(b.getCenter(new Vector3()));
        assert.ok(shift<.12,name+' shifts '+shift+' m at height '+h);
        const ratio=b.getSize(new Vector3()).length()/a.getSize(new Vector3()).length();
        assert.ok(ratio>.58&&ratio<1.45,name+' trunk scale changed by '+ratio);
      }
    }
  });
  for(const {near,far} of species.values()){
    const {position,uv,aCanopy}=far.attributes;
    const average=(g,channel)=>{
      const s=g.attributes.aCanopy;
      let sum=0;
      for(let i=0;i<s.count;i++)sum+=s.getComponent(i,channel);
      return sum/s.count;
    };
    for(const channel of [0,1,2])assert.ok(Math.abs(average(near,channel)-average(far,channel))<.08);
    const aspect=g=>{
      const {min,max}=g.boundingBox;
      return (max.x-min.x)/(max.z-min.z);
    };
    assert.ok(Math.abs(Math.log(aspect(near)/aspect(far)))<.2);
    const ratio=far.boundingBox.getSize(new Vector3()).divide(near.boundingBox.getSize(new Vector3()));
    // Spray tips have transparent margins, so the full card extends
    // past the leaf silhouette. Keep the strongest growth to the sides.
    assert.ok(ratio.y>1&&ratio.y<1.43);
    assert.ok(ratio.x<1.72&&ratio.z<1.72);
    assert.ok(far.index.count/3<=30);
    // A glTF spray grows upward from the lower edge of one atlas
    // quadrant. V decreases towards the top, including after the swap.
    for(let i=0;i<position.count;i+=4){
      assert.ok(uv.getY(i)>uv.getY(i+2));
      for(let j=i+1;j<i+4;j++){
        assert.equal(Math.floor(2*uv.getX(i)),Math.floor(2*uv.getX(j)));
        assert.equal(Math.floor(2*uv.getY(i)),Math.floor(2*uv.getY(j)));
        assert.equal(aCanopy.getY(i),aCanopy.getY(j));
        assert.equal(aCanopy.getZ(i),aCanopy.getZ(j));
      }
    }
  }
  for(const {attributes:{position:p,aCanopy:colour},index} of crowns){
    // A UV split duplicates the point in the scan. Its other corner
    // still belongs to the same bough and must have the same pigment.
    const points=new Map(),hues=new Set();
    for(let i=0;i<p.count;i++){
      const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',');
      const hue=colour.getZ(i);
      hues.add(hue);
      if(points.has(key))assert.equal(hue,points.get(key));
      points.set(key,hue);
    }
    assert.ok(hues.size>900&&points.size<p.count);
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      for(const v of [b,c]){
        assert.equal(colour.getY(a),colour.getY(v));
        assert.equal(colour.getZ(a),colour.getZ(v));
      }
    }
  }
  for(const [key,value] of roots)assert.equal(value,15,'missing trunk or canopy at '+key);
  await t.test('outer groves meet the visible basin at both detail levels',()=>{
    const pose=new Matrix4(),p=new Vector3();
    let checked=0;
    for(const m of tiers){
      if(!m.name.includes('-bark-'))continue;
      const g=m.geometry,{position}=g.attributes;
      let toe=0,tip=0;
      for(const j of g.index.array){
        if(position.getY(j)<position.getY(toe))toe=j;
        if(position.getY(j)>position.getY(tip))tip=j;
      }
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,pose);
        const e=pose.elements;
        if(Math.max(Math.abs(e[12]),Math.abs(e[14]))<1171.875)continue;
        p.fromBufferAttribute(position,toe).applyMatrix4(pose);
        assert.ok(p.y<soil(p.x,p.z)-.05);
        p.fromBufferAttribute(position,tip).applyMatrix4(pose);
        // Scrub hides its stems at a distance.
        if(position.getY(tip)>2.2)assert.ok(p.y>soil(p.x,p.z)+.5);
        checked++;
      }
    }
    assert.ok(checked>3000);
  });
  for(const {x,z} of flora.userData.treeColliders){
    for(const stream of [ANCIENT_STREAMS.eridanos,ANCIENT_STREAMS.ilissos])
      assert.ok(distToPolylineWithTangent(x,z,stream.pts).dist>stream.width*.5+1.39);
  }
  for(const id of [89,90,93]){
    const {fov,posXZ:[x,z],targetXZ:[u,v],dy,tdy}=SHOTS.find(s=>s.id===id);
    const eye=new PerspectiveCamera(fov,16/9,.1,3500);
    eye.position.set(x,heightAt(x,z)+dy,z);
    eye.lookAt(u,heightAt(u,v)+tdy,v);
    eye.updateMatrixWorld();
    let visible=0;
    for(const mesh of tiers){
      if(mesh.userData.treeTier!=='near'||!mesh.name.includes('-foliage-'))continue;
      selectForGL(mesh,eye,null);
      for(let i=0;i<mesh.count;i++){
        const p=mesh.instanceMatrix.array;
        assert.ok(Math.hypot(p[16*i+12]-x,p[16*i+14]-z)<133);
        visible++;
      }
    }
    assert.ok(visible>=5,'close canopy missing at v0'+[id,visible]);
  }
  // Do this after all placement checks. Selection compacts the visible
  // prefix and changes mesh.count until the next camera update.
  await t.test('caper bloom preserves the non-GL camera filter',()=>{
    const mesh=flora.getObjectByName('meadow-caper');
    const eye=new PerspectiveCamera(75,1,.1,1000);
    const root=new Vector3().fromArray(mesh.instanceMatrix.array,12);
    for(const d of [500,5]){
      eye.position.copy(root).z+=d;
      eye.lookAt(root);
      eye.updateMatrixWorld();
      mesh.onBeforeRender({},null,eye);
      if(d===5)assert.ok(mesh.count>0);
      const p=mesh.instanceMatrix.array;
      for(let i=0;i<mesh.count;i++){
        const distance=eye.position.distanceTo(new Vector3().fromArray(p,16*i+12));
        assert.ok(distance<70,'remote caper after camera filter');
      }
    }
  });
});
