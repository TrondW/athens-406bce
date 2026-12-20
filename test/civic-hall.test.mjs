import {aiakeionIvy,buildIvyCurtainGeometry} from '../src/world/athens_flora.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {roadsideSupplies} from '../src/city/street-supplies.js';
import {southeastFixtures} from '../src/city/civic-fixtures.js';
import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Raycaster,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildCivicHall,buildSoutheastFountain} from '../src/world/athens_monuments.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
});

test('the exposed returns under both courtyard platforms roll around all four corners',()=>{
  const up=new Vector3(0,1,0);
  for(const [id,H] of [['aiakeion',3.2],['zeus_polieus',3.4]]){
    const site=MONUMENTS_406BCE[id];
    const hall=offlineMonument(()=>buildCivicHall({...site,H,courtyard:true}));
    const steps=hall.getObjectByName('monument:stepped-crepidoma');
    const wall=hall.getObjectByName('Civic:precinct-wall');
    for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const face=new Vector3(x,0,z),along=new Vector3(z,0,-x);
      const edge=(x?site.W:site.L)/2;
      // Probe the projecting wall foot above the first tread, clear
      // of its outer chamfer, then the inner edge on the paving.
      for(const offset of [.041,.10,-1.1]){
        const point=face.clone().multiplyScalar(edge+offset).addScaledVector(along,3.12);
        point.y=-.08;
        const hit=new Raycaster(point,up,0,.09).intersectObject(wall)[0];
        assert.ok(hit&&Math.abs(hit.distance-.08)<.00001);
        const n=hit.normal.normalize();
        if(offset<0)assert.ok(n.y<-.99);
        else assert.ok(n.dot(face)>.9&&n.y<0);
      }
      for(let j=0;j<3;j++){
        const radius=edge+.33*j+.03;
        const half=(z?site.W:site.L)/2+.33*j+.03;
        for(const u of [-half+.07,.04,half-.07])for(const inset of [.001,.059]){
          const point=face.clone().multiplyScalar(radius-inset).addScaledVector(along,u);
          point.y=-.19*(j+.28)-.08;
          const hits=new Raycaster(point,up,0,.095).intersectObject(steps);
          assert.equal(hits.length,1);
          assert.ok(Math.abs(hits[0].distance-.08)<.00001);
          const n=hits[0].normal.normalize();
          assert.ok(n.y<-.14&&n.y>-.24&&n.dot(face)>.67);
          if(Math.abs(u)>1)assert.ok(n.dot(along)*Math.sign(u)>.67);
        }
      }
    }
  }
});

test('the Aiakeion belt and coping stay in shade when the sun is high behind them',()=>{
  const site=MONUMENTS_406BCE.aiakeion;
  const hall=offlineMonument(()=>buildCivicHall({...site,H:3.2,courtyard:true}));
  hall.updateMatrixWorld(true);
  const mesh=hall.getObjectByName('Civic:precinct-trim');
  const {position,normal}=mesh.geometry.attributes;
  const sun=new Vector3(.534,.798,.281).normalize(),n=new Vector3();
  const counts=[0,0];
  for(let i=0;i<position.count;i++){
    if(position.getZ(i)<site.L/2+.16||Math.abs(position.getX(i))>site.W/2)continue;
    n.fromBufferAttribute(normal,i);
    if(n.z<.6||n.y<=0||Math.abs(n.x)>.01)continue;
    assert.ok(n.transformDirection(mesh.matrixWorld).dot(sun)<0);
    counts[position.getY(i)<1.03?0:1]++;
  }
  assert.ok(counts.every(n=>n>50));
});

for(const [id,H] of [['mint',4.8],['aiakeion',3.2],['simon_shoemaker',3.6],
  ['arrephorion',4.8],['zeus_polieus',3.4]]){
  if(id!=='arrephorion')test(id+' keeps the paving open to sky and the wall cap continuous around all four returns',()=>{
    const site=MONUMENTS_406BCE[id],{W,L}=site;
    const hall=offlineMonument(()=>buildCivicHall({...site,H,courtyard:true}));
    hall.updateMatrixWorld(true);
    const at=(x,y,z)=>hall.localToWorld(new Vector3(x,y,z));
    const origin=hall.position.y,down=new Vector3(0,-1,0);
    const roof=hall.getObjectByName('Civic:precinct-clay');
    assert.equal(roof.userData.walkable,false);
    for(const i of [-1,0,1])for(const j of [-1,0,1]){
      const ray=new Raycaster(at(i*(W/2-1.52),H+2,j*(L/2-1.52)),down);
      const hit=ray.intersectObject(hall)[0];
      assert.equal(hit.object.name,'monument:stepped-crepidoma');
      assert.ok(Math.abs(hit.point.y-origin)<.001);
    }
    for(const sign of [-1,1])for(const f of [-.999,-.54,.315,.999]){
      const a=W/2-.55,b=L/2-.55;
      for(const [x,z] of [[a*sign,b*f],[a*f,b*sign]]){
        const ray=new Raycaster(at(x,H+2,z),down);
        const hit=ray.intersectObject(roof)[0];
        assert.ok(hit&&hit.point.y-origin>H+.534,'missing ridge at '+[x,z]);
      }
    }
    const toward=new Vector3(0,0,1).transformDirection(hall.matrixWorld);
    const view=new Raycaster(at(.32,.92,0),toward);
    assert.equal(view.intersectObject(hall)[0].object.name,'Civic:gateway:boards');
  });

  if(id!=='arrephorion')test(id+' stops at the actual court walls and closed door while keeping the stairs and paving clear',()=>{
    const site=MONUMENTS_406BCE[id],{W,L}=site;
    const hall=offlineMonument(()=>buildCivicHall({...site,H,courtyard:true}));
    hall.updateMatrixWorld(true);
    const walk=buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
    const world=new AthensCollisionWorld();
    world.populateMonumentsAndProps();
    const at=(x,z,y=.05)=>hall.localToWorld(new Vector3(x,y,z));
    const expected='monument:'+id;
    const tag=p=>world.resolveCapsule(p.x,p.z,p.y).hitTag;
    assert.equal(tag(at(0,0)),null);
    // The belt projects 17 cm beyond the wall. Check both sides of the
    // contact limit using the actual 38 cm player capsule.
    for(const sign of [-1,1]){
      assert.equal(tag(at(sign*(W/2+.54),0)),expected);
      assert.equal(tag(at(sign*(W/2+.56),0)),null);
      assert.equal(tag(at(W*.39,sign*(L/2+.54))),expected);
      assert.equal(tag(at(W*.39,sign*(L/2+.56))),null);
    }
    for(const u of [-.45,0,.45]){
      assert.equal(tag(at(u,L/2+.80)),expected);
      for(let i=0;i<188;i++){
        const v=L/2+.84+i*.045,p=at(u,v);
        p.y=walk(p.x,p.z);
        assert.notEqual(tag(p),expected,'blocked approach at '+[u,v]);
      }
    }
    const a=at(0,L/2+2,1.24),b=at(0,L/2-1,1.24);
    assert.ok(world.raycastCameraArm(...a.toArray(),...b.toArray())<.45);
    a.y=b.y=hall.position.y+H+1;
    assert.equal(world.raycastCameraArm(...a.toArray(),...b.toArray()),1);
  });

  test(id+' has no missing tread below its door sill',()=>{
    const site=MONUMENTS_406BCE[id];
    const hall=offlineMonument(()=>buildCivicHall({...site,H,courtyard:id!=='arrephorion'}));
    hall.updateMatrixWorld(true);
    const walk=buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
    const at=(x,z,y=0)=>hall.localToWorld(new Vector3(x,y,z+site.L/2));
    const meshes=[];
    hall.traverse(o=>{if(o.isMesh&&o.userData.walkable)meshes.push(o)});
    // Traverse the actual walking sampler along three lines. The old slot
    // exposed the hillside almost two metres below the Mint's top tread.
    for(const x of [-.6,0,.6]){
      let prev=hall.position.y+.18;
      for(let i=0;i<285;i++){
        const p=at(x,.38+.03*i);
        const y=walk(p.x,p.z);
        if(!i)assert.ok(Math.abs(y-prev)<.001);
        assert.ok(Math.abs(y-prev)<.195,'discontinuity '+[x,i,y-prev]);
        prev=y;
      }
    }
    for(let i=0;i<30;i++){
      const down=new Raycaster(at(.3,.49+i*.02,.4),new Vector3(0,-1,0),0,.60);
      assert.ok(down.intersectObjects(meshes).length,'gap below the threshold at '+i);
    }
    if(id!=='mint')return;
    // Sample the staggered joints of the four facing stones in v039.
    const toward=new Vector3(0,0,-1).transformDirection(hall.matrixWorld);
    for(let row=0;row<9;row++)for(const seam of [-1,0,1]){
      const x=1.4*(seam-(row%2)*.35**2);
      const z=.665+(row+1)*.33;
      for(const edge of [-.003,.003]){
        const ray=new Raycaster(at(x+edge,z+.1,-.19*row-.13),toward,0,.12);
        assert.ok(ray.intersectObjects(meshes).length,'daylight at '+[row,seam]);
      }
    }
  });
}

test('the two south Agora stairs meet the hillside without a missing tread or a competing landing',()=>{
  const group=new Group();
  const house=offlineMonument(buildSoutheastFountain);
  const mint=offlineMonument(()=>buildCivicHall({...MONUMENTS_406BCE.mint,H:4.8,courtyard:true}));
  group.add(house,mint);
  group.updateMatrixWorld(true);
  const walk=buildAthensCrowds(null,{monuments:group},{people:false}).walkableHeightAt;
  for(const building of [house,mint]){
    const fountain=building===house;
    const half=fountain?8.93:2.66;
    for(let i=-12;i<=12;i++){
      let last;
      for(let k=0;k<350;k++){
        const z=(fountain?3.18:7.26)+k*.04;
        const p=building.localToWorld(new Vector3(i/12*half,0,z));
        const h=walk(p.x,p.z);
        if(last!==undefined)assert.ok(Math.abs(h-last)<.195,
          building.name+' interrupted flight at '+[i,z,h-last]);
        last=h;
      }
    }
  }
  // The surveyed wall lines diverge. The old projecting podium and
  // pediment entered the Mint at the end nearest the street.
  const inv=mint.matrixWorld.clone().invert(),p=new Vector3();
  const {W,L}=MONUMENTS_406BCE.mint;
  house.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh)return;
    const t=m.matrixWorld.clone().premultiply(inv),a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(t);
      if(p.y>5.39)continue;
      const x=p.y<0 ? .152 : p.y>4.62 ? .25 : .17;
      const z=p.y<0 ? .66 : x;
      assert.ok(p.x>W/2+x||p.z>L/2+z,'Mint clips '+m.name+' at '+p.toArray());
    }
  });
});

test('all nine spouts sit in their sockets, land inside the continuous trough and leave a clear aisle',()=>{
  const house=offlineMonument(buildSoutheastFountain);
  house.updateMatrixWorld(true);
  const at=(x,y,z)=>house.localToWorld(new Vector3(x,y,z));
  const part=name=>house.getObjectByName(house.name+':'+name);
  const {columns,basinW,basinZ}=southeastFixtures(18.2,6.8);
  const curb=part('trough-curb'),water=part('trough-water'),lion=part('lion-spouts');
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const tag=(x,z)=>{
    const p=at(x,.325,z);
    return world.resolveCapsule(p.x,p.z,p.y).hitTag;
  };
  const down=new Vector3(0,-1,0);
  const ray=new Raycaster();
  for(let i=0;i<columns.length;i++){
    const [x,z]=columns[i];
    assert.equal(tag(x,z),'monument:se_fountain_house-column');
    assert.equal(tag(x,.98),null);
    if(i)assert.equal(tag((x+columns[i-1][0])/2,z),null);
    ray.set(at(x,1,z),down);
    const base=ray.intersectObject(house.getObjectByName('monument:stepped-crepidoma'))[0];
    assert.ok(Math.abs(base.distance-.7)<.0001);
  }
  for(const dir of [-1,1]){
    for(let i=-4;i<=4;i++){
      ray.set(at(dir*8.41,.895,basinZ+i*.20),new Vector3(-dir,0,0).transformDirection(house.matrixWorld));
      assert.equal(ray.intersectObjects([curb,water])[0].object,curb);
    }
  }
  const stream=part('water-streams').geometry.attributes.position;
  assert.equal(stream.count%9,0);
  for(let i=0;i<9;i++){
    const x=(i-4)*basinW*.11,hit=basinZ-.13;
    assert.equal(tag(x,-.21),'monument:se_fountain_house-basin');
    ray.set(at(x,1.35,hit),down);
    const wet=ray.intersectObject(water)[0];
    assert.ok(Math.abs(wet.distance-.445)<1e-5);
    const first=i*stream.count/9,last=(i+1)*stream.count/9;
    let low=Infinity,high=-Infinity;
    for(let k=first;k<last;k++){
      const v=new Vector3().fromBufferAttribute(stream,k);
      low=Math.min(low,v.y);
      high=Math.max(high,v.y);
      assert.ok(Math.abs(v.x-x)<.022);
    }
    assert.ok(low<.905&&Math.abs(high-1.838)<.003);
    // Shoot radially through the open bore, just behind the outlet.
    for(const side of [-1,1]){
      ray.set(at(x,1.818,-2.514),new Vector3(side,0,0).transformDirection(house.matrixWorld));
      const inside=ray.intersectObject(lion)[0];
      assert.ok(inside&&inside.distance>.025&&inside.distance<.03);
    }
  }
});

test('Aiakeion ivy emerges from the coping, hugs the masonry and leaves the entire stair open',()=>{
  const m=MONUMENTS_406BCE.aiakeion;
  const hall=offlineMonument(()=>buildCivicHall({...m,H:3.2,courtyard:true}));
  hall.updateMatrixWorld(true);
  const cards=buildIvyCurtainGeometry().attributes.position;
  for(const weight of [0,.51,1]){
    let front=0,back=0,samples=0;
    const rng={range:(a,b)=>{samples++;return a+weight*(b-a)}};
    aiakeionIvy(rng,(x,y,z,nx,nz,sx,sy,sz)=>{
      const anchor=hall.worldToLocal(new Vector3(x,y,z));
      const face=Math.sign(anchor.z);
      if(face>0)front++;else back++;
      for(let i=0;i<cards.count;i++){
        const point=hall.worldToLocal(new Vector3().fromBufferAttribute(cards,i)
          .multiply(new Vector3(sx,sy,sz)).applyAxisAngle(new Vector3(0,1,0),Math.atan2(nx,nz))
          .add(new Vector3(x,y,z)));
        assert.ok(Math.abs(point.x)<m.W/2-.2&&point.y>1.028);
        if(face>0)assert.ok(Math.abs(point.x)>3.65);
        const ray=new Raycaster(hall.localToWorld(new Vector3(point.x,point.y,face*(m.L/2+1))),
          new Vector3(-nx,0,-nz));
        const hit=ray.intersectObject(hall)[0];
        const gap=face*point.z-m.L/2+hit.distance-1;
        if(cards.getY(i)>0){
          assert.equal(hit.object.name,'Civic:precinct-trim');
          assert.ok(gap<0&&gap>-.09);
        }else{
          assert.equal(hit.object.name,'Civic:precinct-wall');
          assert.ok(gap>0&&gap<.1);
        }
      }
    });
    assert.deepEqual([front,back,samples],[5,4,27]);
  }
});

test("Simon’s retaining courses bear on the stepped outline clear of the three roadside baskets",()=>{
  const site=MONUMENTS_406BCE.simon_shoemaker;
  const shop=offlineMonument(()=>buildCivicHall({...site,H:3.6,courtyard:true}));
  shop.updateMatrixWorld(true);
  const bounds=name=>{
    const mesh=shop.getObjectByName(name);
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox;
  };
  const wall=bounds('podium:retaining-courses'),steps=bounds('monument:stepped-crepidoma');
  assert.ok(Math.abs(wall.max.y-steps.min.y)<.001);
  for(const side of ['min','max'])for(const axis of ['x','z'])
    assert.ok(Math.abs(wall[side][axis]-steps[side][axis])<.021);
  const stock=roadsideSupplies().baskets.filter(p=>Math.hypot(p.x+429,p.z+337)<3);
  assert.equal(stock.length,3);
  for(const {x,z,sc} of stock){
    const p=shop.worldToLocal(new Vector3(x,shop.position.y,z));
    p.y=wall.max.y;
    assert.ok(wall.distanceToPoint(p)>.33*sc+.20);
  }
});
