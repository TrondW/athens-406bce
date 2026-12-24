import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Texture,TextureLoader,Vector3,Matrix4} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildAtticaFlora,waitForFloraModels} from '../src/world/athens_flora.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {residentialPaths as traced,directPoints as traceEnds} from '../src/city/residential-paths.js';
import {stillWalked} from '../src/city/residential-reserves.js';
import {inQuarter} from '../src/city/city-plan.js';
// Trails to houses that gave way to the plan are no longer walked.
const residentialPaths=traced.filter(stillWalked),directPoints=traceEnds.filter(p=>!inQuarter(...p,12));
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {fitOliveWalks} from '../src/world/olive-stand-access.js';

test('only threatened trees change pose and a blocked turn keeps the old yaw',()=>{
  const edge={x:0,y:-.4,z:0,yaw:0,sx:1,sy:1,sz:1,scale:1};
  const clear={...edge,x:14},before={...clear};
  const result=fitOliveWalks([['attica-olives-searsia',[edge,clear]]],()=>0,
    ()=>false,[{pts:[[-1.7,-4],[-1.7,4]]}],[]);
  assert.equal(result.blocked,0);
  assert.equal(result.turned,0);
  assert.equal(result.narrowed,1);
  assert.deepEqual([edge.x,edge.y,edge.z,edge.scale,edge.yaw],[0,-.4,0,1,0]);
  assert.deepEqual(clear,before);
});

test('primary and secondary olive wood clear the walking envelope above the actual terrain',async t=>{
  // Match the offline scene fixture in tree-coverage. Replace image
  // decoding only, retaining all placements and both sets of geometry.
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
  const flora=offlineMonument(()=>buildAtticaFlora(core));
  await waitForFloraModels();
  const {oliveAccess}=flora.userData;
  assert.equal(oliveAccess.blocked,0);
  // Independent sweep by easting over the emitted triangles. Include
  // simplification results even when their geometry drops the bark tag.
  const rows=[],crowns=new Map(),matrix=new Matrix4(),patterns=new Map();
  function painted(mesh){
    const image=mesh.material.map.image;
    if(patterns.has(image))return patterns.get(image);
    const {position:p,uv}=mesh.geometry.attributes,points=[];
    const side=new Vector3(),tip=new Vector3();
    for(let i=0;i<p.count;i+=4){
      const start=new Vector3().fromBufferAttribute(p,i);
      side.fromBufferAttribute(p,i+1).sub(start);
      tip.fromBufferAttribute(p,i+3).sub(start);
      for(const [a,b] of [[.5,.1],[.5,.45],[.5,.85],[.25,.6],[.75,.6]]){
        const x=Math.floor(image.width*(uv.getX(i)*(1-a)+uv.getX(i+1)*a));
        const y=Math.floor(image.height*(uv.getY(i)*(1-b)+uv.getY(i+3)*b));
        if(image.data[4*(x+image.width*y)+3]>=178)
          points.push(start.clone().addScaledVector(side,a).addScaledVector(tip,b));
      }
    }
    patterns.set(image,points);
    return points;
  }
  flora.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.name.startsWith('attica-olives-')||mesh.userData.treeTier==='far')return;
    const used=[...new Set(mesh.geometry.index.array)];
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const [x,,z]=matrix.elements.slice(12),key=x+','+z;
      if(mesh.name.includes('-foliage-'))crowns.set(key,{pose:matrix.clone(),points:painted(mesh)});
      else rows.push({x,z,key,used,pose:matrix.clone(),position:mesh.geometry.attributes.position,
        primary:mesh.name.includes('-hero')});
    }
  });
  assert.ok(rows.length>5000&&rows.some(r=>r.primary)&&rows.some(r=>!r.primary));
  assert.equal(rows.length,crowns.size);
  for(const row of rows)assert.ok(row.pose.equals(crowns.get(row.key).pose));
  rows.sort((a,b)=>a.x-b.x);
  const q=new Vector3(),seen=new Set();
  function check([x,z],[a,b],id){
    const dx=a-x,dz=b-z,d2=dx*dx+dz*dz;
    const low=Math.min(x,a)-8,high=Math.max(x,a)+8;
    let lo=0,hi=rows.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(rows[mid].x<low)lo=mid+1;
      else hi=mid;
    }
    function nearest(u,v){
      return d2===0?0:Math.min(1,Math.max(0,((u-x)*dx+(v-z)*dz)/d2));
    }
    for(let i=lo;i<rows.length&&rows[i].x<=high;i++){
      const row=rows[i],u=nearest(row.x,row.z);
      if((row.x-x-u*dx)**2+(row.z-z-u*dz)**2>(5.2*row.pose.getMaxScaleOnAxis()+.42)**2)continue;
      seen.add(row);
      for(const j of row.used){
        q.fromBufferAttribute(row.position,j).applyMatrix4(row.pose);
        const s=nearest(q.x,q.z),px=x+s*dx,pz=z+s*dz;
        if((px-q.x)**2+(pz-q.z)**2>=.42**2)continue;
        const h=q.y-atticaGround(px,pz,core);
        assert.ok(h<.55||h>1.9,'branch at '+h+' m on '+id+' from '+row.key);
      }
      for(const leaf of crowns.get(row.key).points){
        q.copy(leaf).applyMatrix4(row.pose);
        const s=nearest(q.x,q.z),px=x+s*dx,pz=z+s*dz;
        if((px-q.x)**2+(pz-q.z)**2>=.10**2)continue;
        const h=q.y-atticaGround(px,pz,core);
        assert.ok(h<1.50||h>1.80,'opaque spray at '+h+' m on '+id+' from '+row.key);
      }
    }
  }
  for(const [id,{pts}] of residentialPaths.entries()){
    for(let j=1;j<pts.length;j++)check(pts[j-1],pts[j],id);
  }
  for(const p of directPoints)check(p,p,'entrance');
  t.diagnostic(rows.length+' olives, '+seen.size+' near paths, '+JSON.stringify(oliveAccess));
});
