import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildArtisanKilns,buildPottersYard,insideKiln,kilns,yardPoint} from '../src/city/kerameikos-yard.js';
import {kilnPlots} from '../src/city/kiln-plots.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

let group,floor;
const world=new AthensCollisionWorld();
before(async()=>{
  const {fetch}=globalThis;
  try {
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch;}
  const mat=new T.MeshBasicMaterial();
  group=buildPottersYard(heightAt,new Proxy({},{get:()=>mat}));
  group.updateMatrixWorld(true);
  world.populateMonumentsAndProps();
  const {walkableHeightAt,group:crowds}=buildAthensCrowds(null,{livingProps:group},{people:false});
  floor=walkableHeightAt;
  world.populateStreetObstacles(crowds.userData.streetObstacleColliders);
});

test('the clay floor and walk sampler track the grade all the way to the entrance',()=>{
  const m=group.getObjectByName('kerameikos-earth-apron'),p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const {x,y,z}=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
    assert.ok(Math.abs(y-heightAt(x,z)-.105)<.0001);
  }
  for(let i=-16;i<14;i+=.25){
    const [x,z]=yardPoint(i,2.35);
    if(i>-14)assert.ok(Math.abs(floor(x,z)-heightAt(x,z)-.105)<.04);
  }
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)+.16).hitTag;
  for(let u=-14;u<13;u+=.2)assert.equal(hit(...yardPoint(u,5)),null);
  assert.equal(hit(...yardPoint(-15,5)),'prop:potters-yard');
  for(let u=-17;u<=-14;u+=.1)assert.equal(hit(...yardPoint(u,0)),null);
  for(const [x,z] of [[0,-4.8],[-10.5,-4.6],[15,1]])assert.equal(hit(...yardPoint(x,z)),'prop:potters-yard');
  for(const {u,v} of kilns)assert.equal(hit(...yardPoint(u,v)),'prop:kiln');
});

test('the hearths and their stoking arches exclude growth without clearing the yard',()=>{
  assert.ok(insideKiln(-643.21,-820.64));
  for(const {u,v,angle,scale:k} of kilns){
    const firemouth=yardPoint(u+3.2*k*Math.sin(angle),v+3.2*k*Math.cos(angle));
    assert.ok(insideKiln(...yardPoint(u,v)));
    assert.ok(insideKiln(...firemouth));
  }
  for(const [x,z] of [[-641.96,-831.35],[-628.48,-827.17],[-636.76,-827.66],yardPoint(-8,4)])
    assert.equal(insideKiln(x,z),false);
});

test('the apron receives shadows from the drying racks, kiln, wheel and cut timber',()=>{
  const apron=group.getObjectByName('kerameikos-earth-apron');
  assert.ok(apron.receiveShadow);
  const {normal,position:p}=apron.geometry.attributes;
  for(let i=0;i<p.count;i++)assert.ok(normal.getY(i)>.97);
  for(const name of ['rack-timber','drying-ware','kiln-footing','kiln-brick','fuel-timber','fuel-ends']){
    const mesh=group.getObjectByName('kerameikos-'+name);
    assert.ok(mesh.castShadow&&mesh.userData.castShadow&&mesh.receiveShadow,name);
  }
  const tint=apron.geometry.attributes.color;
  for(const [x,z] of [[-6.12,-1.94],[-6.32,-1.02],[-4.48,-1.73],[-3.32,-3.92]]){
    let dark=1;
    for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i)-x,p.getZ(i)-z)<.15)dark=Math.min(dark,tint.getY(i));
    assert.ok(dark<.5,'contact at '+x+', '+z);
  }
});

test('the dome and flue have a continuous lighting normal over the stoking arch',()=>{
  function check({attributes:{position:p,normal:n}}){
    const seams=new Map();
    let matches=0;
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getX(i))>.0001||p.getY(i)<1.6||p.getZ(i)<.25)continue;
      const key=p.getY(i).toFixed(4);
      const v=new T.Vector3().fromBufferAttribute(n,i);
      if(seams.has(key)){
        assert.ok(seams.get(key).dot(v)>.99999,'lit seam at height '+key);
        matches++;
      }else seams.set(key,v);
    }
    assert.ok(matches>=10);
  }
  for(const [i,k] of kilns.entries())if(!k.uncovered)
    check(group.getObjectByName('kerameikos-kiln-'+i).getObjectByName('kerameikos-kiln-brick').geometry);
  check(buildArtisanKilns(heightAt).getObjectByName('neighborhoods:artisan-kilns').geometry);
});

test('the fitted kiln court walls keep the sky behind both masonry courses',()=>{
  const wall=new T.Mesh(group.getObjectByName('kerameikos-yard-wall').geometry);
  for(const side of [-1,1]){
    const z=8.2*side;
    const sight=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,side),0,1);
    for(let i=1;i<22;i++){
      const u=(i-11)*30.6/22;
      const floor=heightAt(...yardPoint(u,z))+.105-group.position.y;
      for(const rise of [.2,.94,1.04]){
        sight.ray.origin.set(u,floor+rise,z-.63*side);
        assert.ok(sight.intersectObject(wall).length,'open seam at '+[u,rise,z]);
      }
    }
  }
});

test('the chamber lining hides bright foundation faces and solid daub seals the arch joints',()=>{
  for(const [i] of kilns.entries()){
    const kg=group.getObjectByName('kerameikos-kiln-'+i);
    const brick=new T.Mesh(kg.getObjectByName('kerameikos-kiln-brick').geometry);
    const chamber=['charcoal','kiln-footing'].map(name=>{
      const part=new T.Mesh(kg.getObjectByName('kerameikos-'+name).geometry);
      part.name=name;
      return part;
    });
    const ray=new T.Raycaster(new T.Vector3(.65,.43,0),new T.Vector3(0,0,-1),0,2.3);
    assert.equal(ray.intersectObjects(chamber)[0]?.object.name,'charcoal');
    const {x,z}=kg.localToWorld(new T.Vector3(0,0,3.4));
    const rise=(heightAt(x,z)+.105-group.position.y-kg.position.y)/kg.scale.y;
    for(let k=1;k<13;k++){
      const a=k*Math.PI/13;
      ray.set(new T.Vector3(.545*Math.cos(a),.634+rise+.545*Math.sin(a),4),new T.Vector3(0,0,-1));
      assert.ok(ray.intersectObject(brick)[0]?.distance<.62,'joint '+k);
    }
  }
});

test('workshop collisions and planting clear both the firing chamber and the extended firebox',()=>{
  for(const {x,z,k,c,s} of kilnPlots){
    for(const d of [0,3.21]){
      const u=x+d*k*s,v=z+d*k*c;
      assert.ok(insideKiln(u,v));
      assert.equal(world.resolveCapsule(u,v,heightAt(u,v)+.16).hitTag,'prop:artisan-kiln');
    }
    assert.equal(insideKiln(x+4.37*k*s,z+4.37*k*c,.05),false);
  }
});

test('each stoking passage, vent and the perforations in the ware floor are open',()=>{
  for(const [i,k] of kilns.entries()){
    const kg=group.getObjectByName('kerameikos-kiln-'+i);
    const parts=kg.children.map(m=>new T.Mesh(m.geometry));
    function clear(start,dir,maxDistance){
      return !new T.Raycaster(new T.Vector3(...start),new T.Vector3(...dir),0,maxDistance)
        .intersectObjects(parts,false).length;
    }
    assert.ok(clear([0,.44,4],[0,0,-1],3.4));
    assert.ok(!clear([.54,.44,4],[0,0,-1],3.4));
    assert.ok(clear([0,4,0],[0,-1,0],2.8));
    assert.equal(clear([.86,4,0],[0,-1,0],2.8),!!k.uncovered);
    const r=(.425+.84)/2;
    for(const a of [0,.2*Math.PI,.4*Math.PI]){
      const through=t=>clear([r*Math.cos(t),1.1,-r*Math.sin(t)],[0,-1,0],.35);
      assert.ok(through(a+.1*Math.PI));
      assert.ok(!through(a+.03*Math.PI));
    }
  }
});

test('daub darkens around the flue and rake marks continue from each chamber into the yard',()=>{
  const apron=group.getObjectByName('kerameikos-earth-apron');
  const {position:floor,color:tint}=apron.geometry.attributes;
  assert.ok(apron.material.vertexColors&&floor.count===tint.count);
  for(const [i,{u,v,angle,scale:k,uncovered}] of kilns.entries()){
    const kg=group.getObjectByName('kerameikos-kiln-'+i);
    const brick=kg.getObjectByName('kerameikos-kiln-brick');
    assert.ok(brick.material.vertexColors);
    assert.match(brick.material.name,/pottery/);
    const embers=kg.getObjectByName('kerameikos-embers');
    if(uncovered)assert.ok(!embers);
    else{
      const {position:p,color}=brick.geometry.attributes;
      const flue=[],side=[];
      for(let j=0;j<p.count;j++){
        if(p.getY(j)>3.46)flue.push(color.getX(j));
        if(p.getY(j)>1.68&&p.getY(j)<2.15)side.push(color.getX(j));
      }
      assert.ok(flue.length>20&&side.length>20);
      assert.ok(Math.max(...flue)<Math.min(...side)*.4);
      const glow=embers.geometry.attributes.position;
      assert.ok(glow.count>100);
      for(let j=0;j<glow.count;j++){
        assert.ok(Math.abs(glow.getX(j))<.43);
        assert.ok(glow.getY(j)<.36&&glow.getZ(j)<3.08);
      }
    }
    let darkest=1;
    const x=u+3.52*k*Math.sin(angle),z=v+3.52*k*Math.cos(angle);
    for(let j=0;j<floor.count;j++)
      if(Math.hypot(floor.getX(j)-x,floor.getZ(j)-z)<.39)darkest=Math.min(darkest,tint.getX(j));
    assert.ok(darkest<.46);
  }
});

test('each billet bears on two supports and the cut ends close against the bark',()=>{
  const point=(attr,i)=>new T.Vector3().fromBufferAttribute(attr,i);
  const bounds=list=>new T.Box3().setFromPoints(list);
  for(const [i] of kilns.entries()){
    const g=group.getObjectByName('kerameikos-kiln-'+i);
    const wood=g.getObjectByName('kerameikos-fuel-timber').geometry.attributes.position;
    const cuts=g.getObjectByName('kerameikos-fuel-ends').geometry.attributes.position;
    const sleepers=[0,36].map(start=>bounds(Array.from({length:36},(_,j)=>point(wood,start+j))));
    const pieces=(wood.count-72)/18;
    const woodEnds=Array.from({length:cuts.count},(_,j)=>point(cuts,j));
    let lower=[],offset=72;
    for(let row=0;row<4;row++){
      const stack=[];
      for(let j=0;j<6-row;j++){
        const log=Array.from({length:pieces},(_,k)=>point(wood,offset+k));
        offset+=pieces;
        const box=bounds(log);
        for(const p of log){
          assert.ok(Math.hypot(p.x,p.z)>2.19,'bark enters kiln footing');
          assert.ok(woodEnds.some(v=>v.distanceToSquared(p)<1e-10),'unmatched end');
        }
        if(!row){
          for(const s of sleepers){
            assert.ok(Math.abs(box.min.y-s.max.y)<1e-5);
            assert.ok(box.min.z<s.min.z&&box.max.z>s.max.z);
          }
        }else for(const below of lower.slice(j,j+2)){
          // Test the cut polygons along each edge normal. Wood may
          // compress a few millimetres where the two surfaces meet.
          let gap=-Infinity;
          for(let k=0;k<log.length;k+=3){
            const a=log[k],b=log[k+1],c=log[k+2];
            const axis=new T.Vector3().subVectors(c,a).cross(b.clone().sub(a)).normalize();
            if(axis.y<0)axis.negate();
            const low=Math.min(...log.map(p=>p.dot(axis)));
            const high=Math.max(...below.map(p=>p.dot(axis)));
            gap=Math.max(gap,low-high);
          }
          assert.ok(gap<1e-5&&gap>-.005,'billet contact '+[i,row,j,gap]);
        }
        stack.push(log);
      }
      lower=stack;
    }
  }
});

test('the turntable, seat and drying boards have solid footprints outside the stoking aisles',async()=>{
  const {wheelSite,seatSite,workBoards}=await import('../src/city/kerameikos-wares.js');
  function hit(u,v){
    const [x,z]=yardPoint(u,v);
    return world.resolveCapsule(x,z,heightAt(x,z)+.16).hitTag;
  }
  for(const [u,v] of [wheelSite,seatSite,...workBoards])assert.equal(hit(u,v),'prop:potters-yard');
  for(const u of [-7.35,-3.04,2.84,6.95])for(let v=-3;v<.5;v+=.20)assert.equal(hit(u,v),null);
});

test('each piece of drying ware rests on timber below the next shelf and away from the braces',async()=>{
  const {dryingYard}=await import('../src/city/kerameikos-wares.js');
  const {ware,timber}=dryingYard((x,z)=>heightAt(...yardPoint(x,z))-group.position.y+.105);
  const boards=new T.Mesh(timber,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const batch=group.getObjectByName('kerameikos-drying-ware');
  assert.ok(batch.material.vertexColors&&batch.userData.streetDetailMaxDist<=65);
  const below=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.02);
  const timberFaces=[];
  const index=timber.index.array;
  for(let k=0;k<index.length;k+=3)timberFaces.push(new T.Triangle()
    .setFromAttributeAndIndices(timber.attributes.position,index[k],index[k+1],index[k+2]));
  const boxes=[],v=new T.Vector3();
  let vertices=0;
  for(const g of ware){
    g.computeBoundingBox();
    const b=g.boundingBox,p=g.attributes.position;
    let supported=0;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      if(v.y<b.min.y+.001){
        below.ray.origin.copy(v);
        below.ray.origin.y+=.012;
        const [hit]=below.intersectObject(boards);
        // A handful of points on a turned ring can overhang a joint.
        if(hit){
          assert.ok(Math.abs(v.y-hit.point.y)<.0021);
          supported++;
        }
      }
    }
    assert.ok(supported>=3,'missing support at '+b.min.toArray());
    const headroom=b.clone();
    headroom.min.y+=.003;
    headroom.max.y+=.025;
    assert.ok(!timberFaces.some(tri=>headroom.intersectsTriangle(tri)),'timber at '+b.min.toArray());
    // Exclude the wet rings on the wheel and soft lengths on the board.
    if(b.max.y-b.min.y>.08){
      for(const other of boxes)assert.ok(!other.intersectsBox(b));
      boxes.push(b);
    }
    vertices+=p.count;
  }
  assert.ok(boxes.length>55);
  assert.equal(vertices,batch.geometry.attributes.position.count);
  assert.ok((batch.geometry.index.count+timber.index.count)/3<49000);
});

test('light wraps around each drying vessel and the damp clay on the wheel and board',async()=>{
  const {dryingYard}=await import('../src/city/kerameikos-wares.js');
  const {ware}=dryingYard(()=>0),a=new T.Vector3(),b=new T.Vector3();
  let rings=0;
  for(const g of ware){
    if(g.type!=='LatheGeometry')continue;
    const rows=g.parameters.points.length;
    const {position,normal,color}=g.attributes;
    for(let i=0;i<rows;i++){
      const j=position.count-rows+i;
      for(const attr of [position,normal,color]){
        a.fromBufferAttribute(attr,i);
        b.fromBufferAttribute(attr,j);
        assert.ok(a.distanceTo(b)<1e-5,'seam on '+g.type+' at row '+i);
      }
      rings++;
    }
  }
  assert.ok(rings>400);
});

test('the firebox daub meets each jamb smoothly on both sides of the opening',()=>{
  function check(geometry,rise){
    const brick=new T.Mesh(geometry);
    for(const sign of [-1,1])for(const x of [.47,.543,.62]){
      const normals=[-.0001,.0001].map(dy=>{
        const start=new T.Vector3(sign*x,.634+rise+dy,4);
        const hit=new T.Raycaster(start,new T.Vector3(0,0,-1),0,.64).intersectObject(brick)[0];
        assert.ok(hit,'gap at the springing line');
        return hit.normal;
      });
      assert.ok(normals[0].angleTo(normals[1])<.001,'abrupt transition at the jamb');
    }
  }
  for(const i of kilns.keys()){
    const kg=group.getObjectByName('kerameikos-kiln-'+i);
    const {x,z}=kg.localToWorld(new T.Vector3(0,0,3.4));
    const rise=(heightAt(x,z)+.105-group.position.y-kg.position.y)/kg.scale.y;
    check(kg.getObjectByName('kerameikos-kiln-brick').geometry,rise);
  }
  check(buildArtisanKilns(heightAt).getObjectByName('neighborhoods:artisan-kilns').geometry,0);
});

test('the passage hides both bright stone beds at the edge of the dark chamber',()=>{
  for(const i of kilns.keys()){
    const kg=group.getObjectByName('kerameikos-kiln-'+i);
    const parts=['kiln-brick','kiln-footing','charcoal'].map(name=>{
      const part=new T.Mesh(kg.getObjectByName('kerameikos-'+name).geometry);
      part.name=name;
      return part;
    });
    for(const sign of [-1,1])for(const [y,z] of [[.31,1.666],[.612,1.659]]){
      const start=new T.Vector3(sign*.40,y+.009,1.96);
      const ray=new T.Raycaster(start,new T.Vector3(0,-.009,z-1.96).normalize(),0,4);
      assert.equal(ray.intersectObjects(parts)[0]?.object.name,'charcoal');
    }
  }
});
