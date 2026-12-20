import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,DoubleSide,Group,Mesh,MeshBasicMaterial,MeshStandardNodeMaterial,Raycaster,RepeatWrapping,Vector3} from 'three/webgpu';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {laidHemp,ropeCharts} from '../src/streaming/hemp-rope.js';
import {sandals,wellRope} from '../src/streaming/andron.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {press,atelier,wheel,mill} from '../src/streaming/workshop-layout.js';
import {antefix,carvingBench,olivePress,pressWear,pottersWheel,hopperStone,mealScoop,lebes,whiskBroom} from '../src/streaming/workshop-craft.js';

const material=new MeshBasicMaterial({side:DoubleSide});
function bounds(...geometries){
  const result=new Box3();
  for(const g of geometries){
    g.computeBoundingBox();
    result.union(g.boundingBox);
  }
  return result;
}
function vertical(g,x,z,y=3,sign=-1){
  const ray=new Raycaster(new Vector3(x,y,z),new Vector3(0,sign,0));
  return ray.intersectObject(new Mesh(g,material))[0]?.point.y;
}
const close=(a,b,tolerance=.00001)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);

test('the flour scoop sits on the deck outside the millstone and the meal tray',()=>{
  const {bowl,handle}=mealScoop();
  const b=bounds(bowl,handle);
  close(b.min.y,0);
  assert.ok(b.min.x>-.58&&b.max.x<-.33&&b.min.z>-.34&&b.max.z<.38);
  assert.ok(bounds(handle).intersectsBox(bounds(bowl)));
  close(vertical(bowl,-.437,.113),.008);
});

test('each broom stands on its switches and touches its supporting wall',()=>{
  const pi=Math.PI;
  for(const [y,yaw,reach,lean] of [[0,0,.30,-.083],[0,0,.28,.072],[0,pi/2,.19,-.13],
    [0,-pi/2,.23,.14],[.02,0,.34,.137]]){
    const {handle,switches,bindings}=whiskBroom(0,y,0,yaw,reach,lean);
    const lever=bounds(handle.rotateY(-yaw));
    close(lever.min.z,-reach);
    close(bounds(...switches).min.y,y);
    const grip=bounds(...bindings);
    for(const g of switches)assert.ok(grip.intersectsBox(bounds(g)));
  }
});

test('bronze bowls rest on three feet and the raised cauldron has a single supporting collar',()=>{
  for(const [height,scale,yaw,raised] of [[.02,.92,.4,false],[2.11,.72,-.4,false],
    [0,1.12,.3,false],[0,.96,.45,true]]){
    const {bowl,handles,collar,legs}=lebes(0,height,0,scale,yaw,raised);
    assert.equal(legs.length,3);
    for(const leg of legs){
      close(bounds(leg).min.y,height);
      assert.ok(bounds(leg).intersectsBox(bounds(collar)));
    }
    for(const i of [0,2]){
      assert.ok(bounds(handles[i]).intersectsBox(bounds(bowl)));
      assert.ok(bounds(handles[i]).intersectsBox(bounds(handles[i+1])));
    }
    for(let i=0;i<30;i++){
      const a=i*2*Math.PI/30,r=.138*scale;
      const x=r*Math.cos(a),z=r*Math.sin(a);
      close(vertical(bowl,x,z,-1,1),vertical(collar,x,z),.0016);
    }
  }
});

test('the single hand wheel holds a continuous vessel and leaves the rim accessible',()=>{
  const {stone,timber,head,vase,curls}=pottersWheel();
  assert.ok(bounds(...curls).min.y>=wheel.top-.0001);
  const {x,z,top,radius,seatOffset}=wheel;
  close(bounds(head).max.y,top);
  close(bounds(head).max.x-x,radius);
  close(bounds(vase).min.y,top);
  assert.ok(bounds(...stone).max.y>=bounds(...timber).min.y);
  assert.ok(bounds(...timber).max.y>=bounds(head).min.y);
  assert.ok(seatOffset-.17>radius);
  assert.ok(vertical(vase,x+.002,z)<top+.03,'vessel mouth must be open');
});

test('grain reaches the bed through a narrow slit running along the upper stone',()=>{
  const {stone}=hopperStone();
  for(const x of [-.13,0,.13]){
    assert.equal(vertical(stone,x,0),undefined);
    for(const s of [-1,1]){
      const throat=vertical(stone,x,s*.011);
      const shoulder=vertical(stone,x,s*.112);
      assert.ok(throat>0&&throat<.025);
      assert.ok(shoulder>.115&&shoulder<.145);
    }
  }
  assert.ok(vertical(stone,.21,0)>.14);
});

test('the press beam, pressure roller, cover, seven packs and bed have a continuous load path',()=>{
  const {materials:m}=olivePress();
  const [roller,,,beam]=m.darkTimber;
  const [disc]=m.cedar;
  let y=bounds(m.wellheadWornRim[0]).max.y;
  assert.equal(m.linenSack.length,7);
  for(const part of [...m.linenSack,disc,roller]){
    const b=bounds(part);
    close(y,b.min.y);
    y=b.max.y;
  }
  const x=.0087;
  const below=vertical(roller,x,press.z);
  const above=vertical(beam,x,press.z,y-.03,1);
  close(above,below,.0013);
  assert.ok(vertical(beam,press.pivot,press.z)>vertical(beam,press.weight,press.z));
  const [stone,rim,spill]=m.wellheadWornRim;
  assert.equal(vertical(rim,0,press.z+.58),undefined);
  assert.ok(vertical(stone,0,press.z+.52)>vertical(stone,0,press.z+.584));
  assert.ok(vertical(spill,0,press.z+.62)>vertical(spill,0,press.z+.825));
});

test('fibres follow the pitched press beam and the vertical cheeks, including after placement',()=>{
  const {materials:{darkTimber:[,post,,beam]}}=olivePress();
  const sample=(g,x,y)=>new Raycaster(new Vector3(x,y,press.z+1),new Vector3(0,0,-1))
    .intersectObject(new Mesh(g,material))[0].uv;
  const mid=bounds(beam).getCenter(new Vector3());
  const a=sample(beam,mid.x-1,mid.y+.11),b=sample(beam,mid.x+1,mid.y-.11);
  assert.ok(a.x<-2&&b.x<-2);
  close(a.x,b.x);
  assert.ok(b.y-a.y>.4);
  for(const board of [post,beam]){
    const {uv}=board.attributes;
    for(let i=0;i<uv.count;i++){
      assert.ok(uv.getX(i)>-4&&uv.getX(i)<-3);
      assert.ok(uv.getY(i)>0&&uv.getY(i)<1);
    }
  }
  assert.ok(Math.abs(sample(beam,mid.x,mid.y+.08).x-a.x)>.02);
  const c=sample(post,press.pivot,.7),d=sample(post,press.pivot,1.8);
  close(c.x,d.x);
  assert.ok(d.y-c.y>.4);
});

test('the complete carving preserves the scale and thirteen ribs of Ακρ. 3392',()=>{
  const {stone,guide,leaves}=antefix('finished');
  const extents=bounds(...stone).getSize(new Vector3());
  close(extents.x,.34); close(extents.y,.49); close(extents.z,.24);
  assert.equal(guide.length,0);
  assert.equal(leaves.length,13);
  assert.equal(antefix('layout').leaves.length,0);
  const work=antefix('carving');
  assert.ok(work.guide.length&&work.leaves.length&&work.leaves.length<13);
});

test('all workshop solids clear their room floor and fit the static batch budget',()=>{
  for(const [build,floor] of [[carvingBench,atelier.floor],[olivePress,0]]){
    const {materials}=build();
    const geometries=Object.values(materials).flat();
    close(bounds(...geometries).min.y,floor);
    assert.ok(Object.keys(materials).length<=10);
    assert.ok(geometries.reduce((n,g)=>n+(g.index||g.attributes.position).count/3,0)<30000);
    for(const g of geometries){
      for(const attr of [g.attributes.position,g.attributes.normal])
        assert.ok(attr.array.every(Number.isFinite));
    }
  }
});

test('rotated fixtures block the walking capsule without blocking the doorway or the inside camera',()=>{
  const cases={
    pottery_workshop:[[wheel.x+.04,wheel.z]],
    bakery:[[mill.inset-4.9,mill.z]],
    olive_press:[[press.pivot,press.z],[press.weight,press.z],[0,press.z],[0,press.z+.88]],
    sculptor_atelier:[[.1,atelier.z],[-1.8,-3.5],[2.34,-1.98]],
  };
  for(const [name,probes] of Object.entries(cases)){
    const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.archetype===name);
    const world=new AthensCollisionWorld();
    world.populateEnterableBuildings([{spec,floorY:98,doorOpenT:1}]);
    function sample(x,z){
      const c=Math.cos(spec.rotY),s=Math.sin(spec.rotY);
      return world.resolveCapsule(spec.x+x*c+z*s,spec.z-x*s+z*c,98);
    }
    for(const [x,z] of probes)assert.equal(sample(x,z).hitTag,'interior-prop:'+spec.id);
    for(let i=0;i<=30;i++)assert.equal(sample(0,2.2+.1*i).hitCount,0);
  }
});

test('each dry olive mat has tucked binding ends and a raised edge between them',()=>{
  const {materials:m}=olivePress();
  const mats=m.linenSack.map(g=>new Mesh(g,material));
  const stitches=m.hempRope.filter(g=>g.type==='TubeGeometry'&&!g.parameters.closed);
  const boxes=mats.map(({geometry})=>bounds(geometry));
  const count=mats.map(()=>0);
  for(const g of stitches){
    const {position}=g.attributes;
    const {tubularSegments:n,radialSegments:s}=g.parameters;
    // Average each cross section, excluding the closing UV seam.
    const centre=t=>{
      const v=new Vector3();
      for(let j=0;j<s;j++)v.add(new Vector3().fromBufferAttribute(position,t*(s+1)+j));
      return v.divideScalar(s);
    };
    const start=centre(0);
    const pack=boxes.findIndex(box=>box.containsPoint(start));
    assert.ok(pack>=0);
    count[pack]++;
    const inset=t=>{
      const pt=centre(t);
      const origin=new Vector3(0,pt.y,press.z);
      const dir=pt.clone().sub(origin);
      const dist=dir.length();
      const wall=new Raycaster(origin,dir.normalize()).intersectObject(mats[pack])[0];
      return wall.distance-dist;
    };
    assert.ok(inset(0)>.004 && inset(n)>.004,'both cut ends lie inside the fibre');
    assert.ok(inset(Math.floor(n/2))<0,'the binding wraps over the exposed edge');
  }
  assert.ok(count.every(n=>n>=30));
});

test('the plumb frame hangs on two wall pins and its line clears the painted scale',async()=>{
  const {plumbFrame}=await import('../src/streaming/workshop-craft.js');
  for(const wall of [-4.19,-3.87]){
    const {timber,cedar,bronze,rope,red}=plumbFrame(wall);
    const p=bounds(rope[0]),wood=bounds(...timber,...cedar);
    assert.ok(wood.min.z>wall&&wood.min.y>1.4);
    const peg=[bronze[0],bronze[3]];
    for(const [i,g] of peg.entries()){
      const b=bounds(g);
      assert.ok(b.min.z<=wall&&b.max.z>bounds(cedar[i]).max.z);
      const centre=b.getCenter(new Vector3());
      const arm=new Mesh(cedar[i],material);
      const direction=new Vector3(i===0?-1:1,.568/1.044,0).normalize();
      const [hit]=new Raycaster(centre,direction).intersectObject(arm);
      close(hit.distance,.022);
    }
    assert.ok(bounds(...red).max.z<p.min.z);
    assert.ok(bounds(bronze.at(-1)).intersectsBox(p));
    assert.ok(bounds(rope[1]).intersectsBox(p));
  }
});

test('the press slings bear on the beam and on the flat underside of each hanging stone',()=>{
  const {materials:m}=olivePress();
  const weights=m.wellheadWornRim.slice(-2),cords=m.hempRope.slice(-10),beam=m.darkTimber[3];
  for(const [i,stone] of weights.entries()){
    const base=bounds(stone).min.y;
    for(const loop of cords.slice(i*5,i*5+2)){
      const {min,max}=bounds(loop);
      const x=(min.x+max.x)/2;
      close(vertical(beam,x,press.z),vertical(loop,x,press.z,1.17,1),.004);
      close(vertical(loop,x,press.z,base+.01,-1),base,.004);
      assert.ok(min.y>0);
    }
  }
});

test('hemp strands follow the slings and well coils with a smooth join at each loop',()=>{
  const ropes=[wellRope(0,0),...olivePress().materials.hempRope];
  const old=ropes.map(g=>g.attributes.position.array.slice());
  for(const [i,g] of ropeCharts(ropes).entries()){
    assert.deepEqual(g.attributes.position.array,old[i]);
    const {uv}=g.attributes,p=g.parameters;
    const ring=g.type==='TorusGeometry';
    const length=ring?p.radius*p.arc:p.path.getLength();
    const radius=ring?p.tube:p.radius;
    const turns=uv.getX(uv.count-1);
    // Three equal strands form one turn in about 6.6 diameters.
    assert.ok(Math.abs(length/(4.4*radius)-turns)<.501);
    if(ring||p.closed)assert.ok(Number.isInteger(turns));
    assert.equal(uv.getY(0),0);
    assert.equal(uv.getY(uv.count-1),1);
  }
  for(const strap of ropeCharts(sandals(0,0,0,0).straps)){
    const uv=strap.attributes.uv;
    for(let i=1;i<uv.count;i++){
      assert.equal(uv.getX(i),uv.getX(0));
      assert.equal(uv.getY(i),uv.getY(0));
    }
  }
});

test('the hemp relief follows the fibre colour with a stable average at distance',()=>{
  const source=laidHemp(),map=source.map;
  assert.equal(source.bumpMap,map);
  assert.ok(map.generateMipmaps);
  assert.equal(map.wrapS,RepeatWrapping);
  assert.equal(map.wrapT,RepeatWrapping);
  const mesh=new Mesh(wellRope(0,0),source);
  const gl=createGLFinishes().convert(source,mesh);
  assert.equal(gl.map,map);
  assert.equal(gl.bumpMap,map);
  assert.equal(gl.color.getHex(),0xffffff);
  const {data,width,height}=map.image,avg=[0,0,0];
  for(let j=0;j<width*height;j++)for(let i=0;i<3;i++)avg[i]+=data[4*j+i]/(width*height);
  [143,116,80].forEach((value,i)=>assert.ok(Math.abs(avg[i]-value)<2));
});

test('the dry press retains stains in the channels, settling bowl and packs alone',()=>{
  const group=new Group(),batch={},mats={};
  const source=olivePress().materials;
  for(const [key,parts] of Object.entries(source)){
    const m=mats[key]=new MeshStandardNodeMaterial({name:key,roughness:.93});
    batch[key]=parts.map(g=>new Mesh(g,m));
    group.add(...batch[key]);
  }
  const before=group.children.map(m=>[m.geometry,m.material]);
  pressWear(group,mats);
  assert.equal(group.children.length,before.length);
  for(const [i,m] of group.children.entries()){
    const [geometry,source]=before[i];
    assert.equal(m.geometry,geometry);
    assert.equal(source.vertexColors,false);
    assert.equal(m.material.roughness,source.roughness);
    const {color,position}=geometry.attributes;
    if(!color){assert.equal(source,m.material);continue}
    assert.ok(m.material.vertexColors);
    assert.equal(color.count,position.count);
    assert.ok(color.normalized);
    assert.ok(color.array.every(n=>n>32));
  }
  const [stone,rim,spill,...rest]=batch.wellheadWornRim;
  const [bowl,...handles]=batch.terracottaPot;
  assert.ok(stone.geometry.attributes.color.array.some(v=>v<134));
  assert.ok(rim.geometry.attributes.color.array.some(v=>v===255));
  assert.ok(spill.geometry.attributes.color.array.some(v=>v<141));
  const {position:p,color}=bowl.geometry.attributes;
  for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getZ(i)-press.z-.88);
    if(r<.119&&p.getY(i)>.05)assert.ok(color.getX(i)<.65);
    if(r>.22||p.getY(i)<.04)assert.equal(color.getX(i),1);
  }
  for(const m of [...handles,...rest.slice(-2),...batch.hempRope.slice(-10),...batch.cedar,...batch.darkTimber])
    assert.equal(m.geometry.attributes.color,undefined);
  assert.equal(new Set(batch.linenSack.map(m=>m.material)).size,1);
  const tones=batch.linenSack.map(({geometry:g})=>{
    const a=g.attributes.color.array;
    return a.reduce((n,v)=>n+v,0)/a.length;
  });
  assert.ok(tones[0]<tones.at(-1));
  assert.ok(Math.max(...tones)-Math.min(...tones)>12);
  assert.equal(batch.hempRope[0].material.vertexColors,true);
});

test('the carving tools lie flat and the flakes rest separately on wood and stone',()=>{
  const {marbleTrim:stone,darkTimber:boards,wroughtIron:iron,cedar,palePoros}=carvingBench().materials;
  const front=boards[2],top=bounds(front).max.y;
  const tools=[...iron,cedar[0]];
  for(const tool of tools)close(bounds(tool).min.y,top,.00005);
  const flakes=stone.filter(g=>g.type==='DodecahedronGeometry');
  assert.equal(flakes.length,126);
  const boxes=tools.concat(palePoros).map(g=>bounds(g));
  const placed=[];
  let onBench=0;
  for(const g of flakes){
    const b=bounds(g),p=g.attributes.position,center=b.getCenter(new Vector3());
    const bench=b.min.y>.5;
    if(bench)onBench++;
    close(b.min.y,bench?top:atelier.floor);
    for(const obstacle of boxes)assert.ok(!b.intersectsBox(obstacle));
    const support=new Set();
    let radius=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      radius=Math.max(radius,Math.hypot(x-center.x,z-center.z));
      if(p.getY(i)>b.min.y+.00001)continue;
      support.add([x,z].join(','));
      if(bench)close(vertical(front,x,z),top);
    }
    assert.equal(support.size,5);
    for(const prior of placed)if(prior.bench===bench)
      assert.ok(Math.hypot(prior.x-center.x,prior.z-center.z)>prior.radius+radius);
    placed.push({x:center.x,z:center.z,bench,radius});
  }
  assert.equal(onBench,32);
});
