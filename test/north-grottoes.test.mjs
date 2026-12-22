import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Matrix4,Raycaster,Triangle,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAtticaTerrainGroup} from '../src/world/athens_terrain_mesh.js';
import {buildAcropolisSacredCaves} from '../src/world/athens_acropolis_detail.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadTrace,roadWidthAt} from '../src/city/athens_master_plan.js';
import {klepsydraDistance} from '../src/arch/klepsydra-plan.js';
import {hollowAt} from '../src/arch/klepsydra-rock.js';
import {grottoes} from '../src/arch/north-grottoes.js';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}
const terrain=offlineMonument(buildAtticaTerrainGroup);
const crags=terrain.getObjectByName('attic-limestone-cliff-crags');
const caves=offlineMonument(buildAcropolisSacredCaves);
crags.updateMatrixWorld(true);
caves.updateMatrixWorld(true);
const ground=slopeSurface(),ray=new Raycaster();
const point=(obj,x,y,z)=>new Vector3(x,y,z).applyMatrix4(obj.matrixWorld);

test('natural rock covers every open edge of the four cave sanctuaries',()=>{
  assert.deepEqual(caves.children.map(m=>m.name),['cave-apollo','cave-zeus','cave-pan','cave-aglauros']);
  for(const obj of caves.children){
    const {position:p,normal:n}=obj.geometry.attributes;
    const idx=obj.geometry.index.array,edges=new Map();
    assert.ok(idx.length/3<5200);
    const verts=[];
    for(let i=0;i<p.count;i++){
      const q=new Vector3().fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld);
      verts.push(q);
      assert.ok(Math.abs(new Vector3().fromBufferAttribute(n,i).length()-1)<1e-5);
    }
    // The cut walls have sharp arrises. Match their duplicated
    // positions so every niche must have continuous sides and a back.
    for(let i=0;i<idx.length;i++){
      const a=verts[idx[i]],b=verts[idx[i%3===2?i-2:i+1]];
      const key=[a.toArray(),b.toArray()].sort().join('/');
      assert.ok(a.distanceTo(b)>.0001);
      if(edges.has(key)){
        const [aa,bb]=edges.get(key);
        assert.ok(aa.equals(b)&&bb.equals(a));
        edges.delete(key);
      }else edges.set(key,[a,b]);
    }
    assert.ok(edges.size>180);
    for(const [a,b] of edges.values())for(const t of [0,.5]){
      const {x,y,z}=a.clone().lerp(b,t);
      // At the Klepsydra the hill is opened, and the edge goes into its rock instead.
      assert.ok(y<ground(x,z)-.28||klepsydraDistance(x,z)===0&&hollowAt(x,y,z)===0,`${obj.name} exposed edge at ${x},${z}`);
    }
  }
});


test('the outcrop west of Apollo follows the bank without a suspended lip',()=>{
  const rock=crags.getObjectByName('acropolis-cliff-buttresses');
  const matrix=new Matrix4(),centre=new Vector3();
  let found=false;
  for(let i=0;i<rock.count;i++){
    rock.getMatrixAt(i,matrix);
    centre.setFromMatrixPosition(matrix);
    if(Math.hypot(centre.x+122,centre.z+72)<6){found=true;break}
  }
  assert.ok(found);
  const road=ANCIENT_ROADS.find(r=>r.id==='peripatos'),route=roadTrace(road);
  const {position}=rock.geometry.attributes;
  const visible=new Box3(),normal=new Vector3(),tri=new Triangle();
  let buried=0,shown=0;
  for(let i=0;i<position.count;i+=3){
    tri.setFromAttributeAndIndices(position,i,i+1,i+2);
    for(const p of [tri.a,tri.b,tri.c])p.applyMatrix4(matrix);
    tri.getNormal(normal);
    for(const p of [tri.a,tri.b,tri.c,tri.getMidpoint(centre)]){
      const rise=p.y-ground(p.x,p.z);
      if(rise<0){buried++;continue}
      visible.expandByPoint(p);
      shown++;
      assert.ok(rise<2.6&&normal.y>-.08,'lip '+[p.x,p.z,rise,normal.y]);
      const gap=distToPolylineWithTangent(p.x,p.z,route).dist-roadWidthAt(road,p.x,p.z)/2;
      assert.ok(gap>25,'road '+gap);
    }
  }
  assert.ok(shown>50&&buried>6*shown,`${shown} shown, ${buried} buried`);
  assert.ok(visible.max.x< -112&&visible.max.y-visible.min.y>8,JSON.stringify(visible));
});

test('each mouth clears the actual ledges and has a load-bearing stone roof',()=>{
  for(const obj of caves.children){
    for(const x of [-1,0,1])for(const z of [.58,1.3,1.92]){
      const start=point(obj,x,2.4,z);
      ray.set(start,new Vector3(0,-1,0));
      const [floor]=ray.intersectObjects([obj,crags]);
      assert.ok(floor&&floor.point.y>ground(start.x,start.z));
      ray.set(start,new Vector3(0,1,0));
      const [ceiling]=ray.intersectObject(obj);
      assert.ok(ceiling&&ceiling.point.y-floor.point.y>1.92,`${obj.name} at ${x},${z}`);
      ray.set(point(obj,x,10,z),new Vector3(0,-1,0));
      const [roof]=ray.intersectObject(obj);
      assert.ok(roof&&roof.point.y-ceiling.point.y>.21);
    }
  }
});

test('all eleven carved recesses remain visible above the north cliff from the apron',()=>{
  assert.deepEqual(grottoes.map(g=>g.cuts.length),[7,0,4,0]);
  for(const [i,obj] of caves.children.entries()){
    const spec=grottoes[i],inverse=obj.matrixWorld.clone().invert();
    const eyes=[4.1,4.5,5.5].map(z=>{
      ray.set(point(obj,0,4,z),new Vector3(0,-1,0));
      const [ledge]=ray.intersectObjects([obj,crags]);
      assert.ok(ledge);
      return ledge.point.clone().add(new Vector3(0,1.62,0));
    });
    for(const [a,b,w,h] of spec.cuts){
      const x=(a+w/2-11)*.174,y=(b+h/2-8)*.20+spec.shelf;
      ray.set(point(obj,x,y,1.2),new Vector3(0,0,-1).transformDirection(obj.matrixWorld));
      const [target]=ray.intersectObject(obj);
      assert.ok(target&&target.face.normal.z>.9999);
      const back=target.point.clone().applyMatrix4(inverse);
      for(const eye of eyes){
        ray.set(eye,target.point.clone().sub(eye).normalize());
        const [hit]=ray.intersectObjects([obj,crags]);
        assert.ok(hit&&hit.point.distanceTo(target.point)<.001,`${obj.name} blocked at ${x},${y}`);
      }
      for(const side of [-1,1]){
        ray.set(point(obj,x+side*(.087*w+.032),y,1.2),
          new Vector3(0,0,-1).transformDirection(obj.matrixWorld));
        const [edge]=ray.intersectObject(obj);
        assert.ok(edge);
        const thickness=edge.point.clone().applyMatrix4(inverse).z-back.z;
        assert.ok(thickness>(h>4?.18:.062),`${obj.name} cut ${a},${b} depth ${thickness}`);
      }
    }
  }
});
