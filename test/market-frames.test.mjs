import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import * as T from 'three/webgpu';
import {merchantRoof,merchantFrame,rigStalls,guyPoints,dyerStand,dyerStock,produceBench,produceBaskets,potteryBench,skyphos,handledAmphora,potteryStock,potteryAmphorae,cupPositions,stripedStand,districtStand} from '../src/city/market-frames.js';
import {floristShade} from '../src/city/flower-dressing.js';
import {marketPitches,marketObstacles,stallBearings,stallDyes,separateAwnings,marketAnimals,wayMarkers,agoraCounters,counterObstacles,produceDisplays,stripedCounter,stripedStalls,stripedObstacles} from '../src/city/market-pitches.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {basketFill,harvest,marketLamp,onCounter,produceBasket,marketBalance,marketBread,foldedBolt} from '../src/city/market-wares.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const near=(a,b,tolerance=.0001)=>assert.ok(Math.abs(a-b)<tolerance,a+' should be near '+b);
const {stalls}=marketPitches();
const agora=stalls.filter(s=>s.x>-410&&s.x<-240);

test('neighbouring pitches avoid matching roofs and alternating bands while every trade retains its stock',()=>{
  const {stalls,rnd}=marketPitches();
  for(const s of stalls)s.tint=stallDyes[s.type][Math.floor(rnd()*4)];
  const stock=()=>stalls.map(s=>[s.type,s.tint].join('/')).sort();
  const before=stock();
  separateAwnings(stalls);
  assert.deepEqual(stock(),before);
  const market=stalls.filter(s=>s.x>-410&&s.x<-240);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  for(const a of market)for(const b of market){
    if(a!==b&&a.tint===b.tint)assert.ok(distance(a,b)>=6,'same cloth side by side'); // booths stand in rows
  }
  // Follow rows of four with at most an 18 degree turn per pitch.
  const forward=(a,b,c)=>distance(b,c)<8.2&&
    (b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z)>distance(a,b)*distance(b,c)*Math.cos(Math.PI/10);
  for(const a of market)for(const b of market.filter(t=>t!==a&&distance(a,t)<8.2)){
    for(const c of market.filter(t=>t.tint===a.tint&&forward(a,b,t)))
      for(const e of market.filter(t=>t.tint===b.tint&&forward(b,c,t)))assert.ok(!market.some(t=>t.tint===a.tint&&forward(c,e,t)),'five booths in two alternating cloths');
  }
});

test('striped roofs bear on their pitched beams and solid bounds follow the boards and posts',()=>{
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const world=new AthensCollisionWorld();
  world.populateStreetObstacles({marketStalls:stripedObstacles});
  for(const stall of stripedStalls){
    const {x,z,ry,w,d}=stall;
    const {frame,canopy}=stripedStand(stall);
    const timber=new T.Mesh(frame,mat),cloth=new T.Mesh(canopy,mat);
    const top=(g,u,v,y=3.2)=>{
      ray.ray.origin.set(u,y,v);
      return ray.intersectObject(g)[0].point.y;
    };
    for(const i of [-1,1])for(const t of [-.9,-.5,0,.5,.9]){
      for(const [u,v] of [[w*i/2,t*d/2],[w*t/2,i*d/2]]){
        const gap=top(cloth,u,v)-top(timber,u,v);
        assert.ok(gap>=0&&gap<.002,'hem above beam by '+gap);
      }
    }
    const [,v,width,depth,y]=stripedCounter(stall);
    const [board,...posts]=stripedObstacles.filter(b=>Math.hypot(x-b.x,z-b.z)<Math.hypot(w,d)/2+.01);
    near(width,board.w);near(depth,board.d);
    near(top(timber,-.72,.17,1.4),y);
    near(board.x,x+Math.sin(ry)*v);near(board.z,z+Math.cos(ry)*v);
    assert.equal(posts.length,4);
    for(const p of [board,...posts])assert.ok(world.resolveCapsule(p.x,p.z,0).hitTag);
    assert.equal(world.resolveCapsule(x-d*.44*Math.sin(ry),z-d*.44*Math.cos(ry),0).hitTag,null);
  }
});

test('wool bolts are flattened at both bearings and end in several wound layers',()=>{
  const bolt=foldedBolt(.62,.174,.355),p=bolt.attributes.position;
  bolt.computeBoundingBox();
  const sizes=bolt.boundingBox.getSize(new T.Vector3());
  near(sizes.x,.62);near(sizes.y,.174);near(sizes.z,.355);
  const endRadii=new Set();
  for(let i=0;i<p.count;i++){
    if(p.getX(i)>.309&&Math.abs(p.getY(i))<.001)endRadii.add(Math.round(Math.abs(p.getZ(i))*100));
  }
  assert.ok(endRadii.size>=5);
});

test('the grocer seats every basket, the balance and three loaves clear of adjacent displays',()=>{
  const frame=new T.Mesh(produceBench(),new T.MeshBasicMaterial({side:T.DoubleSide}));
  const wicker=produceBasket(),fill=basketFill('pomegranate',{compact:true});
  const scale=marketBalance(),bread=marketBread();
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function top(x,z){
    ray.ray.origin.set(x,2,z);
    return ray.intersectObject(frame)[0].point.y;
  }
  for(const g of [frame.geometry,wicker,fill,scale,bread]){
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    g.computeBoundingBox();
  }
  near(wicker.boundingBox.min.y,0);
  assert.ok(fill.boundingBox.max.y>wicker.boundingBox.max.y+.07);
  assert.ok(fill.index.count+wicker.index.count<10500);
  near(scale.boundingBox.min.y,top(1.01,.55));
  for(const [x,z] of [[-1.25,.34],[-.878,.39],[-1.098,.69]])near(bread.boundingBox.min.y,top(x,z));
  const boxes=[bread.boundingBox,scale.boundingBox];
  for(const [x,y,z,s] of produceBaskets){
    near(top(x,z),y);
    const b=wicker.boundingBox.clone();
    b.min.multiplyScalar(s);b.max.multiplyScalar(s);
    b.translate(new T.Vector3(x,y,z));
    for(const box of boxes)assert.ok(!b.intersectsBox(box),'overlap with other stock');
    for(const [u,v,w,d,h] of produceDisplays){
      if(h<=y)continue;
      const other=new T.Box3(new T.Vector3(u-w/2,0,v-d/2),new T.Vector3(u+w/2,h,v+d/2));
      assert.ok(!b.intersectsBox(other),'basket through the higher worktop');
    }
    boxes.push(b);
  }
  for(const [x,z,w,d,h] of produceDisplays){
    for(const side of [-1,1])for(const end of [-1,1]){
      ray.ray.origin.set(x+side*(w/2-.103),2,z+end*(d/2-.12));
      const levels=ray.intersectObject(frame).map(hit=>hit.point.y);
      near(levels[0],h);
      assert.ok(levels.at(-1)<-.41,'unsupported stand');
    }
  }
});

test('the five dyer panels turn over their rails and the cloth stacks rest on the worktop',()=>{
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide});
  const stock=[false,true].map(accent=>new T.Mesh(dyerStock(accent),mat));
  const rack=new T.Mesh(dyerStand(),mat);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function levels(meshes,x,z){
    ray.ray.origin.set(x,3,z);
    return ray.intersectObjects(meshes).map(h=>3-h.distance);
  }
  for(const [x,z] of [[-1.25,-1.25],[0,-1.25],[1.18,-1.25],[-2.4,.21],[2.4,.31]]){
    const gap=levels(stock,x,z)[0]-levels([rack],x,z)[0];
    assert.ok(gap>0&&gap<.003);
  }
  for(const x of [-1.3,-.85,-.4,.4,.85,1.3]){
    const levelsAtBar=levels(stock,x,-.52);
    assert.ok(levelsAtBar[0]>1.925&&levelsAtBar[1]<=1.925);
  }
  for(const x of [-.95,.88]){
    const surfaces=levels(stock,x,.68);
    assert.ok(Math.abs(surfaces.at(-1)-levels([rack],x,.68)[0])<.001);
    for(let i=1;i<surfaces.length-1;i+=2)assert.ok(Math.abs(surfaces[i]-surfaces[i+1])<.001);
  }
  // The ground rugs are separate, so the instance never bridges soil.
  for(const {geometry:g} of stock){
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y>.8&&g.boundingBox.max.z<.9);
    assert.equal(g.attributes.color.count,g.attributes.position.count);
  }
});

test('the roof cloth rests on the actual beams and has loose hems below them',()=>{
  const {convert}=createGLFinishes();
  for(const [i,[w,d,rear,front]] of stallBearings.entries()){
    const g=merchantRoof(i),p=g.getAttribute('position');
    const mat=new T.MeshStandardNodeMaterial({vertexColors:true,side:T.DoubleSide});
    mat.name='agora-woven-canopy-sss-tsl';
    const mesh=new T.InstancedMesh(g,mat,1);
    assert.ok(convert(mat,mesh).vertexColors);
    assert.ok(g.index.count/3<3300);
    for(const attribute of Object.values(g.attributes))assert.ok(attribute.array.every(Number.isFinite));
    const meshPoints=Array.from({length:p.count},(_,k)=>new T.Vector3().fromBufferAttribute(p,k));
    for(const sign of [-1,1])for(const [z,y] of [[d*.5,front],[-d*.5,rear]]){
      const joint=new T.Vector3(sign*w*.5,y+.004,z);
      assert.ok(meshPoints.some(q=>q.distanceTo(joint)<1e-5));
    }
    const hem=meshPoints.filter(q=>q.z>d/2+.06&&q.y<front-.15);
    assert.ok(hem.length>30&&Math.max(...hem.map(q=>q.z))-Math.min(...hem.map(q=>q.z))>.03);
    assert.ok(meshPoints.every(q=>q.y>1.93));
  }
});

test('all six fitted awnings cover the projecting beam ends and rest against the rails',()=>{
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const type of [...stallBearings.keys(),'florist']){
    const flowers=type==='florist';
    const [w,d]=flowers?[3.8,2.4]:stallBearings[type];
    const cloth=new T.Mesh(flowers?floristShade():merchantRoof(type),mat);
    const frame=merchantFrame(type).map(g=>new T.Mesh(g,mat));
    // A clear test must still fail if the cloth floats or leaves the
    // ends uncovered. Look down at the rails and their projecting tips.
    for(const s of [-1,1])for(const t of [-1,1]){
      for(const [x,z,limit] of [[w/2,d/2,.005],[.4*w,d/2,.005],[w/2,.4*d,.010],
        [w/2+(flowers ? .141 : .101),d/2,.040]]){
        ray.ray.origin.set(s*x,4,t*z);
        const gap=ray.intersectObjects(frame)[0].distance-ray.intersectObject(cloth)[0].distance;
        assert.ok(gap>0&&gap<limit,`type ${type} has a gap of ${gap} m`);
      }
    }
  }
});

test('market guys meet both the fitted posts and their own pegs on sloping ground',()=>{
  const ground=(x,z)=>55-.046*x+.07*z;
  const samples=agora.map(s=>({...s,y:ground(s.x,s.z)}));
  const rig=rigStalls(samples,ground,null);
  const lines=rig.getObjectByName('agora-canopy-guys'),stakes=rig.getObjectByName('agora-peg-timber');
  const matrix=new T.Matrix4();
  assert.equal(lines.count,4*samples.length);
  const gl=createGLFinishes({pbr:null});
  const rope=gl.convert(lines.material,lines);
  for(const tex of [rope.map,rope.normalMap]){
    assert.ok(tex.generateMipmaps);
    assert.equal(tex.wrapT,T.RepeatWrapping);
    assert.equal(tex.wrapS,T.RepeatWrapping);
    assert.ok(tex.repeat.y>15);
  }
  const {data}=rope.normalMap.image;
  let groove=0;
  for(let i=0;i<data.length;i+=4){
    const a=data[i]-128,b=data[i+1]-128,z=data[i+2]-128;
    near(Math.hypot(a,b,z),127,1);
    if(Math.abs(a)>40&&a*b<0)groove++;
  }
  assert.ok(groove>data.length/16);
  gl.dispose();
  for(const [i,{top,foot}] of samples.flatMap(s=>guyPoints(s,ground)).entries()){
    lines.getMatrixAt(i,matrix);
    const low=new T.Vector3(0,-.5,0).applyMatrix4(matrix);
    assert.ok(new T.Vector3(0,.5,0).applyMatrix4(matrix).distanceTo(top)<.0001);
    near(low.y,ground(low.x,low.z)+.078);
    stakes.getMatrixAt(i,matrix);
    const peg=new T.Vector3().setFromMatrixPosition(matrix);
    near(peg.x,foot.x); near(peg.z,foot.z);
    assert.ok(low.y<peg.y+.16&&foot.y>peg.y-.16);
  }
});

function sourceBounds(asset,height,radius){
  const url=new URL('../external_assets/pbr/models/props/'+asset+'.glb',import.meta.url);
  // Scans are local only. Use their measured extents in an asset-free checkout.
  if(!existsSync(url))return {height,radius};
  const bytes=readFileSync(url);
  const model=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const bounds=model.accessors[model.meshes[0].primitives[0].attributes.POSITION];
  return {height:bounds.max[1]-bounds.min[1],radius:Math.max(bounds.max[0],-bounds.min[0],bounds.max[2],-bounds.min[2])};
}

test('the pottery shelves and inspection table support every vessel with vertical clearance',()=>{
  const geo=potteryBench(),bench=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const above=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0));
  const below=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const vase=sourceBounds('ceramic_vase_02',.762,.281),planter=sourceBounds('planter_pot_clay',.421,.253);
  const inventory={ceramicVase2:vase,ceramicVase3:vase,antiqueVases:vase,amphora:{height:.936,radius:.228},
    smallVases:planter,ceramicVase4:planter,jugs:sourceBounds('brass_vase_04',.420,.102),
    ceramicPot:sourceBounds('ceramic_pot',.485,.424),cup:{height:.076,radius:.072}};
  const items=[...potteryStock,...potteryAmphorae.map(p=>['amphora',...p]),...cupPositions.map(p=>['cup',...p,1])];
  const front=items.filter(([name,,,z])=>name!=='cup'&&z>0);
  assert.equal(front.filter(([name])=>name==='antiqueVases'||name==='ceramicVase3').length,1);
  assert.ok(front.some(([name,,y])=>name==='amphora'&&y===.52));
  for(const [name,x,y,z,sc] of items){
    if(!y)continue;
    const {height,radius}=inventory[name];
    for(const u of [-.018,.018]){
      below.ray.origin.set(x+u,y+.012,z+.009);
      const face=below.intersectObject(bench)[0];
      assert.ok(face,'missing support at '+[x,y,z]);
      near(face.point.y,y,.005);
    }
    above.ray.origin.set(x,y+.002,z);
    const hit=above.intersectObject(bench)[0];
    if(hit)assert.ok(hit.distance>height*sc*1.08+.008,'insufficient headroom for '+name);
    if(y===.61||y===1.23)assert.ok(Math.min(Math.abs(x),1.85-Math.abs(x))>radius*sc*1.08+.05);
  }
  for(const g of [skyphos(),handledAmphora()]){
    g.computeBoundingBox();
    near(g.boundingBox.min.y,0);
    assert.ok(g.index.count/3<1600);
  }
  const cup=skyphos();
  cup.computeBoundingBox();
  near(cup.boundingBox.max.y,.076);
  near(cup.boundingBox.max.x-cup.boundingBox.min.x,.14,.004);
});

test('keep the eastern pottery shop solid with an open aisle and keep markers and livestock off the Way',()=>{
  const pot=agora.filter(s=>s.type===0).sort((a,b)=>b.x-a.x)[0];
  assert.equal(pot.type,0);
  const world=new AthensCollisionWorld();
  world.populateStreetObstacles({marketStalls:marketObstacles(agora)});
  const at=(u,v)=>{
    const c=Math.cos(pot.rotY),s=Math.sin(pot.rotY);
    return world.resolveCapsule(pot.x+c*u+s*v,pot.z-s*u+c*v,0).hitTag;
  };
  for(const [u,v] of [[.25,.65],[-1.78,.15],[0,-1.24],[-2.3,1.65]])assert.equal(at(u,v),'prop:market-stall');
  assert.equal(at(0,-.39),null);
  const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  for(const {x,z} of [...wayMarkers,...Object.values(marketAnimals)]){
    assert.ok(distToPolylineWithTangent(x,z,way.pts).dist>roadWidthAt(way,x,z)/2+.5);
  }
});


test('scaled district stands carry small wares above the board and leave the Way clear',()=>{
  const ground=(x,z)=>51+.025*x-.02*z;
  const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  for(const stand of agoraCounters){
    const {x,z,ry,sc}=stand;
    const item=onCounter(stand,ground,.42,.31,-.45,.9);
    near(item.y,ground(x,z)+sc*.91);
    near(item.sc,sc*.9);
    near((item.x-x)*Math.cos(ry)-(item.z-z)*Math.sin(ry),.42*sc);
    near((item.x-x)*Math.sin(ry)+(item.z-z)*Math.cos(ry),.31*sc);
  }
  assert.equal(counterObstacles.length,agoraCounters.length*5);
  for(const {x,z,w,d} of counterObstacles){
    assert.ok(distToPolylineWithTangent(x,z,way.pts).dist>roadWidthAt(way,x,z)/2+Math.hypot(w,d)/2);
  }
  const lamp=marketLamp();
  lamp.computeBoundingBox();
  near(lamp.boundingBox.min.y,0);
  const size=lamp.boundingBox.getSize(new T.Vector3());
  near(size.x,.09,.002); near(size.y,.023); near(size.z,.11,.002);
});

test('district awnings drape over all four projecting post ends and rest on the sloping rails',()=>{
  const {frame,canopy,joints}=districtStand();
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const wood=new T.Mesh(frame,mat),cloth=new T.Mesh(canopy,mat);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const clearance=(x,z)=>{
    ray.ray.origin.set(x,3.5,z);
    return ray.intersectObject(cloth)[0].point.y-ray.intersectObject(wood)[0].point.y;
  };
  for(const i of [-1,1]){
    for(const j of [-1,1])for(let k=0;k<16;k++){
      const a=k*Math.PI/8;
      const gap=clearance(i*1.55+.055*Math.cos(a),j*1.05+.055*Math.sin(a));
      assert.ok(gap>=0&&gap<.04,'post through canvas '+[i,j,k,gap]);
    }
    for(const t of [-.7,0,.7])for(const gap of [clearance(i*1.54,t),clearance(t,i*1.049)])
      assert.ok(gap>=0&&gap<.008,'loose cloth at the eaves '+gap);
  }
  const {position,uv,uv1}=frame.attributes;
  assert.equal(uv1.count,position.count);
  assert.equal(joints.channel,1);
  assert.ok(joints.image.data[0]<.35*joints.image.data[32]);
  for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)<-2);
  ray.ray.origin.set(0,1.6,.22);
  near(ray.intersectObject(wood)[0].point.y,.91);
});

test('market produce stays inside the wicker lip, with separate deterministic silhouettes',()=>{
  for(const food of Object.keys(harvest)){
    const g=basketFill(food),p=g.attributes.position;
    assert.deepEqual(basketFill(food).attributes.position.array,p.array);
    assert.ok(g.index.count/3<10500);
    let top=0;
    for(let i=0;i<p.count;i++){
      assert.ok(Math.hypot(p.getX(i),p.getZ(i))<.263);
      assert.ok(p.getY(i)>.41);
      top=Math.max(top,p.getY(i));
    }
    assert.ok(top>.57&&top<.72);
    assert.ok(g.getAttribute('color').array.every(Number.isFinite));
  }
});

test('merchant amphorae retain their original bearings and use fired clay across both handles',async()=>{
  const {jarTone}=await import('../src/city/market-frames.js');
  const {earthenware,storageJars}=await import('../src/city/storage-jars.js');
  const g=handledAmphora(true),stock=handledAmphora(),clay=earthenware();
  assert.deepEqual(g.index.array,stock.index.array);
  for(const a of ['position','normal'])assert.deepEqual(g.attributes[a].array,stock.attributes[a].array);
  const {position:p,color:c,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const radius=Math.hypot(p.getX(i),p.getZ(i)),h=p.getY(i);
    if(radius<.069&&h>.72&&h<.92)assert.ok(c.getX(i)<.60);
    if(radius>.21&&h>.4&&h<.64){
      near(uv.getY(i),h/.936);
      assert.ok(c.getX(i)>.76);
    }
  }
  const pottery=stalls.filter(s=>s.type===0),jars=new T.InstancedMesh(g,clay,pottery.length*2);
  const sides=new Set();
  for(const [i,{x,z}] of pottery.entries()){
    const a=jarTone(x,z),b=jarTone(x,z,true);
    assert.ok(Math.abs(a.g-b.g)>.05,'identical firing beside '+[x,z]);
    sides.add(a.g>b.g);
    jars.setColorAt(i*2,a);jars.setColorAt(i*2+1,b);
  }
  assert.equal(sides.size,2);
  const {convert}=createGLFinishes();
  const [store]=storageJars([{x:1,y:1,z:1,sc:1}],[],clay);
  const gl=convert(clay,jars);
  assert.equal(gl,convert(clay,store));
  assert.equal(gl.userData.glFinish,'pottery');
  assert.ok(gl.vertexColors&&gl.bumpMap&&gl.bumpScale>0);
  assert.equal(gl.color.getHex(),0xffffff);
});
