import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {atticaGround} from '../src/world/attica-ground.js';
import {buildAtticaBasinGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {ANCIENT_ROADS,LONG_WALLS,roadWidthAt,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAtticRivers} from '../src/world/attic-rivers.js';
import {ATTIC_PORTS,PORT_GATES,PORT_WALL_ENDS,coastDistance} from '../src/geo/attic-coast.js';
import {ATTIC_RIVERS} from '../src/geo/attic-waters.js';
import {portSurface,PORT_STREETS} from '../src/geo/port-layout.js';
import {buildPortModel,PORT_FEATURES} from '../src/world/port-model.js';

const {world}=await prepareWorld();
const port=buildPortModel(atticaGround);
port.updateMatrixWorld(true);
const distance=(x,z,pts)=>distToPolylineWithTangent(x,z,pts).dist;
const approaches={piraeus_highway:'middle',peiraic_road:'asty'};
const roads=ANCIENT_ROADS.filter(r=>approaches[r.id]);
function walk(pts,fn){
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],len=Math.hypot(u-x,v-z);
    const tx=(u-x)/len,tz=(v-z)/len,n=Math.ceil(len*2);
    for(let j=0;j<=n;j++)fn(x+(u-x)*j/n,z+(v-z)*j/n,tx,tz);
  }
}

test('both Piraeus roads remain dry, pass their own gate and clear the walls and occupied plots',()=>{
  assert.equal(roads.length,2);
  for(const road of roads){
    const id=approaches[road.id],gate=PORT_FEATURES.find(f=>f.id===id+'-gate');
    const [gx,gz]=PORT_GATES[id],end=road.pts.at(-1);
    assert.deepEqual(end,[gx,gz]);
    assert.deepEqual(end,gate.shore);
    if(id==='middle'){
      assert.equal(gate.span*gate.width,780);
      assert.equal(gate.court*gate.length,297);
    }
    const tx=Math.sin(gate.yaw),tz=Math.cos(gate.yaw);
    // Continue through the court and inner threshold past the road end.
    const steps=[...road.pts,[gx+19*tx,gz+19*tz]];
    walk(steps,(x,z,dx,dz)=>{
      const r=roadWidthAt(road,x,z)/2-.41;
      for(const k of [0,.8,-.8,r,-r]){
        const a=x-k*dz,b=z+k*dx,y=portSurface(a,b,atticaGround)??atticaGround(a,b);
        assert.ok(y>0&&coastDistance(a,b)>0);
        const hit=world.resolveCapsule(a,b,y+.1,.4);
        if(hit.hitTag)assert.fail([road.id,a,b,hit.hitTag].join(' '));
      }
    });
    // A capsule registered by hand could miss the low end of a lintel.
    // Also cast through the rendered masonry at head height.
    for(const off of [0,road.width/2-.45,.45-road.width/2]){
      const point=v=>{
        const x=gx+tx*v+off*tz,z=gz+tz*v-off*tx;
        return new Vector3(x,atticaGround(x,z)+1.68,z);
      };
      const a=point(-20),b=point(20);
      const ray=new Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b));
      assert.equal(ray.intersectObject(port,true).length,0,id+' gate');
    }
  }
});

test('the Long Walls reach their landward returns and the Phaleric line stays above the beach',()=>{
  const {document,Image}=globalThis;
  let walls;
  try{
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    walls=buildAthensFortifications();
  }finally{
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
  for(const [id,pts] of Object.entries(LONG_WALLS)){
    walk(pts,(x,z,tx,tz)=>{
      for(const k of [0,-2,2]){
        const u=x+tz*k,v=z-tx*k;
        assert.ok(atticaGround(u,v)>0&&coastDistance(u,v)>0);
      }
    });
    const [x,z]=PORT_WALL_ENDS[id],grade=atticaGround(x,z);
    assert.deepEqual(pts.at(-1),[x,z]);
    let base=Infinity,top=-Infinity;
    walls.getObjectByName('long-wall-'+id).traverse(mesh=>{
      if(!mesh.isMesh||mesh.isInstancedMesh)return;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        if((p.getX(i)-x)**2+(p.getZ(i)-z)**2>25)continue;
        base=Math.min(base,p.getY(i));
        top=Math.max(top,p.getY(i));
      }
    });
    assert.ok(base<grade&&top>grade+7,id+' end');
    if(id!=='phaleric')assert.ok(PORT_FEATURES.some(f=>f.kind==='curtain'&&distance(x,z,f.pts)<.01));
  }
});

test('seasonal river traces intersect the corridors but rendered pools stop short of the crossings',()=>{
  const corridors=[...roads,...Object.entries(LONG_WALLS).map(([id,pts])=>({id,pts,width:4}))];
  for(const {pts,id} of corridors){
    const cuts=new Set();
    walk(pts,(x,z)=>{
      for(const r of Object.values(ATTIC_RIVERS))if(distance(x,z,r.pts)<.4)cuts.add(r.id);
    });
    assert.deepEqual([...cuts].sort(),id==='phaleric'?['ilissos']:['eridanos','kephisos']);
  }
  const water=new MeshBasicMaterial(),rivers=buildAtticRivers(buildAtticaBasinGeometry(),water);
  let samples=0;
  for(const mesh of rivers.children)if(mesh.material===water){
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      samples++;
      const x=p.getX(i),z=p.getZ(i);
      for(const line of corridors)assert.ok(distance(x,z,line.pts)>line.width/2+1,line.id);
    }
  }
  assert.ok(samples>0);
});

test('harbour travel starts on a clear sightline, with the same bearing after origin rebasing',()=>{
  for(const [id,{center:[u,v],viewpoint:[x,z]}] of Object.entries(ATTIC_PORTS)){
    const y=portSurface(x,z,atticaGround)??atticaGround(x,z);
    assert.equal(world.resolveCapsule(x,z,y,.42).hitTag,null,id);
    const yaw=Math.atan2(x-u,z-v),heading=new Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    const eye=new Vector3(x,y+1.66,z);
    assert.equal(new Raycaster(eye,heading,0,12).intersectObject(port,true).length,0,id);
    for(const shift of [0,4096]){
      const camera=new PerspectiveCamera(50,16/9,.12,20000);
      camera.rotation.y=yaw;
      camera.position.copy(eye).add(new Vector3(shift,0,-shift));
      camera.updateMatrixWorld();
      const target=new Vector3(u+shift,0,v-shift).project(camera);
      assert.ok(Math.abs(target.x)<1e-5&&Math.abs(target.y)<1&&target.z<1,id);
    }
  }
});


test('the inferred port network connects each gate, exchange apron and naval approach on land',()=>{
  const linked=new Set(PORT_STREETS.filter(f=>f.id.endsWith('-mouth')));
  assert.equal(linked.size,2);
  // Crossroads can sit in the middle of a long frontage. Check the
  // whole centreline, including all four ways at such an intersection.
  const neighbors=new Map(PORT_STREETS.map(f=>[f,new Set()]));
  for(const f of PORT_STREETS)walk(f.pts,(x,z,tx,tz)=>{
    for(const g of PORT_STREETS)if(g!==f&&distance(x,z,g.pts)<.3){
      neighbors.get(f).add(g);
      neighbors.get(g).add(f);
    }
    const r=f.width/2-.45;
    for(const side of [0,r,-r]){
      const a=x+tz*side,b=z-tx*side,y=portSurface(a,b,atticaGround);
      if(y===null)assert.fail('missing support at '+[f.id,a,b]);
      assert.ok(coastDistance(a,b)>5&&atticaGround(a,b)>0);
      const hit=world.resolveCapsule(a,b,y,.4);
      if(hit.hitTag)assert.fail([f.id,a,b,hit.hitTag].join(' '));
    }
  });
  for(const entry of linked){
    const reached=new Set([entry]);
    for(const road of reached)for(const other of neighbors.get(road))reached.add(other);
    assert.equal(reached.size,PORT_STREETS.length,entry.id);
  }
  assert.equal(PORT_STREETS.filter(f=>f.apron).length,3);
  for(const road of PORT_STREETS.filter(f=>f.apron)){
    const [x,z]=road.pts.at(-1);
    assert.ok(Math.abs(portSurface(x,z,atticaGround)-1.6)<.001);
  }
  let exposed=0;
  port.traverse(mesh=>{
    if(!mesh.name.endsWith('-road-earth'))return;
    const {index,attributes:{position:p}}=mesh.geometry;
    const point=new Vector3();
    for(let i=0;i<index.count;i+=3){
      // Skip deliberately buried shoulder triangles only.
      point.set(0,0,0);
      let shoulder=false;
      for(let j=0;j<3;j++){
        const k=index.getX(i+j),x=p.getX(k),y=p.getY(k),z=p.getZ(k);
        if(y<atticaGround(x,z))shoulder=true;
        point.x+=x/3;point.y+=y/3;point.z+=z/3;
      }
      if(shoulder)continue;
      assert.ok(point.y>atticaGround(point.x,point.z)+.025);
      exposed++;
    }
  });
  assert.ok(exposed>20000);
});
