import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,DoubleSide,Group,Mesh,MeshBasicMaterial,Raycaster,RepeatWrapping,SRGBColorSpace,Vector3} from 'three';
import {openHearth,breadOvenBase,stokingArch,coalBed,altarFire,breadPeel,flueCollar,firewoodStack,cinderMaps} from '../src/streaming/hearth-masonry.js';
import {ovenBench} from '../src/city/oven-bench.js';
import {bakery} from '../src/city/street-supplies.js';
import {HERO_ENTERABLE_BUILDINGS,AthensInteriorStreamer} from '../src/streaming/interior_streamer.js';
import {firingChamber} from '../src/streaming/workshop-layout.js';
import {lebes} from '../src/streaming/workshop-craft.js';
import {endGrain} from '../src/streaming/timber-fittings.js';

const both=new MeshBasicMaterial({side:DoubleSide});
const mesh=g=>new Mesh(g,both);
const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' != '+b);
function bounds(g){
  g.computeBoundingBox();
  return g.boundingBox;
}

// On crossing logs the first contact can fall on two edges rather than
// a vertex. Cast along each edge, clipping the ray at its far endpoint.
function crosses(g,object){
  const p=g.attributes.position,idx=g.index?.array??Array.from({length:p.count},(_,i)=>i);
  const ray=new Raycaster();
  if(!bounds(g).intersectsBox(bounds(object.geometry)))return false;
  for(let i=0;i<idx.length;i++){
    const {origin,direction}=ray.ray;
    origin.fromBufferAttribute(p,idx[i]);
    direction.fromBufferAttribute(p,idx[i%3===2?i-2:i+1]).sub(origin);
    ray.far=direction.length();
    direction.normalize();
    if(ray.intersectObject(object,false).length)return true;
  }
  return false;
}

test('the ash chart stays continuous over each mound and individual coals expose different hot seams',()=>{
  const {dust,glow}=cinderMaps();
  assert.equal(glow.wrapS,RepeatWrapping);
  for(const map of [dust,glow]){
    assert.equal(map.colorSpace,SRGBColorSpace);
    assert.ok(map.generateMipmaps);
  }
  const {width:w,height:h,data}=dust.image;
  let rim=0,centre=0,nRim=0,nCentre=0,bright=0,dark=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const r=Math.hypot((x+.5)/w-.5,(y+.5)/h-.5),i=(y*w+x)*4;
    if(r<.23){centre+=data[i];nCentre++;}
    if(r>.45&&r<.50){rim+=data[i];nRim++;}
    const red=glow.image.data[i];
    if(red>240)bright++;
    if(red<110)dark++;
  }
  assert.ok(centre/nCentre<.6*rim/nRim&&rim/nRim<75);
  assert.ok(bright>w*h*.13&&dark>w*h*.12);
  for(const {ash,embers} of [altarFire(),openHearth(false),openHearth(true),
    coalBed(stokingArch(1.1,1.18,false)),coalBed(stokingArch(1.02,1.44,true))]){
    const {min,max}=bounds(ash);
    const {uv,position}=ash.attributes;
    for(let i=0;i<position.count;i++){
      close(uv.getX(i),(position.getX(i)-min.x)/(max.x-min.x));
      close(uv.getY(i),(position.getZ(i)-min.z)/(max.z-min.z));
    }
    assert.equal(new Set(embers.map(g=>g.attributes.uv.getX(0))).size,embers.length);
  }
});

test('both open fires sit in continuous ash and the crossed fuel clears the tripod',()=>{
  for(const stew of [true,false]){
    const {ash,embers,charcoal,fuel}=openHearth(stew);
    close(bounds(ash).min.y,0);
    const mound=mesh(ash);
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for(const g of [...embers,...charcoal,...fuel.slice(0,2)]){
      const p=g.attributes.position;
      let contact=false;
      for(let i=0;i<p.count&&!contact;i++){
        ray.ray.origin.fromBufferAttribute(p,i).setY(.3);
        contact=ray.intersectObject(mound,false)[0]?.point.y>=p.getY(i);
      }
      assert.ok(contact);
    }
    for(const log of fuel.slice(2)){
      for(const lower of fuel.slice(0,2)){
        assert.ok(crosses(log,mesh(lower))||crosses(lower,mesh(log)));
        const lifted=log.clone().translate(0,.001,0);
        assert.ok(!crosses(lifted,mesh(lower))&&!crosses(lower,mesh(lifted)));
      }
    }
    if(stew){
      const {legs,bowl}=lebes(.02,0,-.02,.96,.45,true);
      for(const log of fuel){
        assert.ok(bounds(log).max.y<bounds(bowl).min.y);
        for(const leg of legs)assert.ok(!crosses(leg,mesh(log))&&!crosses(log,mesh(leg)));
      }
    }
  }
});

test('both bronze vessels sit flat on the altar and the fuel rests in the ash bed',()=>{
  const {pan,dish,ash,embers,charcoal,fuel}=altarFire();
  close(bounds(pan).min.y,0);
  close(bounds(dish).min.y,0);
  assert.ok(bounds(pan).max.z<bounds(dish).min.z);
  assert.ok(bounds(pan).max.x<.221&&bounds(dish).min.x>-.221);
  const below=(object,x,z)=>new Raycaster(new Vector3(x,.30,z),new Vector3(0,-1,0))
    .intersectObject(object)[0]?.point.y;
  close(below(mesh(pan),0,-.044),bounds(ash).min.y);
  close(below(mesh(dish),-.116,.233),.022);
  for(const g of [...embers,...charcoal,...fuel]){
    const b=bounds(g);
    assert.ok(bounds(pan).min.x<b.min.x&&bounds(pan).max.x>b.max.x);
    assert.ok(bounds(pan).min.z<b.min.z&&bounds(pan).max.z>b.max.z);
    assert.ok(b.min.y>bounds(ash).min.y);
  }
  const supports=[mesh(ash),...embers.map(mesh),...charcoal.map(mesh)];
  for(const stick of fuel){
    const p=stick.attributes.position;
    let hits=0;
    for(let i=0;i<p.count;i++){
      if(supports.some(m=>below(m,p.getX(i),p.getZ(i))>=p.getY(i)))hits++;
    }
    assert.ok(hits>1);
    supports.push(mesh(stick));
  }
});

test('every oak round rests on the floor or two rounds beneath it',()=>{
  for(const [cols,tiers,len,seed] of [[4,2,.46,31],[3,2,.48,53],[2,1,.416,71]]){
    const {bark,wood}=firewoodStack(cols,tiers,len,seed);
    assert.equal(bark.length,wood.length);
    const logs=bark.map(bounds);
    for(const base of logs.slice(0,cols))close(base.min.y,0);
    for(const [i,top] of logs.slice(cols).entries()){
      for(const support of [logs[i],logs[i+1]]){
        const c=b=>b.getCenter(new Vector3()).setZ(0);
        close(c(top).distanceTo(c(support)),top.max.y-top.min.y);
        assert.ok(top.intersectsBox(support));
      }
    }
  }
});

test('each log carries the cut grain into its split and the bark runs along its length',()=>{
  const map=endGrain();
  assert.ok(map.generateMipmaps);
  const {data,width}=map.image;
  let check=0,adjacent=0;
  for(let j=width*.75;j<width;j++){
    const offset=4*(j*width+width/2);
    check+=Math.min(...[-1,0,1].map(i=>data[offset+i*4]));
    adjacent+=data[offset+8*4];
  }
  assert.ok(adjacent>check*1.2);
  for(const {bark,wood} of [breadOvenBase(1.1,.92),firewoodStack(4,2,.46,31)]){
    const cuts=new Set();
    for(const [i,g] of wood.entries()){
      const {position:p,uv}=g.attributes;
      const mid=bounds(g).getCenter(new Vector3());
      let min=Infinity,tip;
      for(let k=0;k<p.count;k++){
        const r=Math.hypot(p.getX(k)-mid.x,p.getY(k)-mid.y);
        if(r<min){min=r;tip=k;}
      }
      assert.ok(uv.array.every(v=>v>0&&v<1));
      close(uv.getX(tip),.5);
      assert.ok(uv.getY(tip)>.57);
      cuts.add(uv.getY(tip));
      const side=bark[i].attributes;
      const v=k=>side.uv.getY(k)-.55*side.position.getZ(k);
      for(let k=0;k<side.uv.count;k++){
        close(v(0),v(k));
        assert.ok(side.uv.getX(k)<-2);
      }
    }
    assert.equal(cuts.size,wood.length);
  }
});

test('the peel rests on its leading edge and bears against the oven slab',()=>{
  const base=breadOvenBase(1.1,.92);
  const {blade,handle,z}=breadPeel(1.1,.92);
  close(bounds(blade).min.y,0);
  assert.ok(bounds(blade).intersectsBox(bounds(handle)));
  const support=mesh(base.stone.at(-1)),shaft=mesh(handle);
  let gap=Infinity;
  for(let i=1;i<91;i++){
    const y=.92+i*.001;
    const corner=new Raycaster(new Vector3(2,y,z),new Vector3(-1,0,0)).intersectObject(support)[0];
    const side=new Raycaster(new Vector3(1,y,z),new Vector3(1,0,0)).intersectObject(shaft)[0];
    gap=Math.min(gap,side.point.x-corner.point.x);
  }
  assert.ok(gap>-.002&&gap<.002,'contact gap '+gap+' m');
});

test('ovenBench seats the rotated bread peel clear of the slab and flush on flat ground',()=>{
  const {frame}=ovenBench(()=>0);
  const pos=frame.attributes.position;
  let minY=Infinity,maxX=-Infinity;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(Math.abs(z-bakery.peel.z)<.28&&x>1.10){
      if(y<minY)minY=y;
      if(x>maxX)maxX=x;
    }
  }
  assert.ok(minY>-.005&&minY<.005,'peel foot y '+minY+' m should sit flush on ground');
  assert.ok(maxX>1.60&&maxX<1.76,'peel outer x '+maxX+' m should clear 1.04 m hearth slab');
  // Raycast the rotated handle shaft directly at the 0.991 m hearth arris height.
  const hit=new Raycaster(new Vector3(.5,.991,bakery.peel.z),new Vector3(1,0,0)).intersectObject(mesh(frame))[0];
  assert.ok(hit,'expected ray to hit rotated peel handle at y=0.991 m');
  assert.ok(hit.point.x>1.03&&hit.point.x<1.055,'handle inner contact x '+hit.point.x+' m should meet 1.04 m arris');
});

test('stacked fuel clears the lintel and each round seats on the sill or two other logs',()=>{
  const base=breadOvenBase(1.1,.92);
  const boxes=base.bark.map(bounds);
  assert.equal(base.wood.length,boxes.length);
  for(const [i,b] of boxes.entries()){
    const cap=bounds(base.wood[i]);
    assert.ok(b.min.z>base.front-.85&&b.max.z<base.front);
    assert.ok(b.max.y<base.rise&&b.min.y>base.sill-.0001);
    assert.ok(Math.max(b.max.x,-b.min.x)<base.span*.5);
    close(b.max.z,cap.max.z);
    const centre=b.getCenter(new Vector3());
    if(Math.abs(b.min.y-base.sill)<.0001)continue;
    const bearing=boxes.filter(neighbour=>{
      const c=neighbour.getCenter(new Vector3());
      return c.y<centre.y-.01&&Math.abs(Math.hypot(c.x-centre.x,c.y-centre.y)-.142)<.0001;
    });
    assert.equal(bearing.length,2);
  }
});

test('both arch rings close the radial joints around an unobstructed opening',()=>{
  for(const arch of [stokingArch(1.1,1.18,false),stokingArch(1.02,1.44,true)]){
    const masonry=[...arch.bricks,...arch.lining].map(mesh);
    const probe=(x,y)=>new Raycaster(new Vector3(x,y,arch.front+.1),new Vector3(0,0,-1))
      .intersectObjects(masonry)[0].point.z;
    for(let i=0;i<89;i++){
      const a=Math.PI*(i+.5)/89;
      const testAt=r=>probe(r*Math.cos(a),arch.spring+.82*r*Math.sin(a));
      assert.ok(testAt(arch.inner+.105)>arch.front-.03);
      close(testAt(arch.inner*.84),arch.back);
    }
    const slab=arch.stone.map(bounds).reduce((b,p)=>b.union(p),new Box3());
    assert.ok(slab.max.z>=arch.front&&slab.max.x>arch.outer&&slab.min.x< -arch.outer);
  }
});

test('both flues are open through the clay rim down to the sooted neck',()=>{
  for(const [radius,kiln] of [[1.1,false],[1.02,true]]){
    const flue=flueCollar(radius,kiln);
    const clay=mesh(flue.clay),lining=mesh(flue.lining);
    for(let i=0;i<21;i++){
      const a=.083+i*Math.PI*2/21;
      const probe=r=>new Raycaster(new Vector3(Math.cos(a)*r*radius,.5,Math.sin(a)*r*radius),
        new Vector3(0,-1,0)).intersectObjects([clay,lining])[0];
      assert.equal(probe(.10).object,lining);
      assert.ok(probe(.10).point.y<-.20);
      assert.equal(probe(.25).object,clay);
      assert.ok(probe(.25).point.y>.14);
    }
  }
});

test('both tunnel fires rest on the ash bed, with two contacts per log and cool split ends',()=>{
  const touching=(g,b)=>crosses(g,mesh(b))||crosses(b,mesh(g));
  for(const arch of [stokingArch(1.1,1.18,false),stokingArch(1.02,1.44,true)]){
    const {ash,embers,charcoal,fuel}=coalBed(arch);
    const pieces=[...embers,...charcoal];
    for(const g of pieces)assert.ok(touching(g,ash));
    for(const [i,g] of fuel.entries()){
      const below=i<2?pieces:fuel.slice(0,2);
      assert.ok(below.filter(b=>touching(g,b)).length>=2);
      const raised=g.clone().translate(0,.0012,0);
      for(const b of below)assert.ok(!touching(raised,b));
      const box=bounds(g);
      assert.ok(box.min.z>arch.back&&box.max.z<arch.front);
      for(const cap of g.groups.slice(1))for(let j=cap.start;j<cap.start+cap.count;j++){
        const v=g.attributes.uv.getY(g.index.getX(j));
        assert.ok(v<.17||v>.83);
      }
    }
    assert.ok(!touching(fuel[2],fuel[3]));
    assert.ok(!touching(fuel[0],fuel[1]));
  }
});

test('the heated coals and point light sit inside both lined tunnels without an emissive card',t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('{}'));
  const mats=new Proxy({}, {get(cache,key){
    return cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key});
  }});
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
    {cache:new Map(),maxCached:8,mats,people:false,root:new Group()});
  for(const spec of HERO_ENTERABLE_BUILDINGS.filter(s=>['pottery_workshop','bakery'].includes(s.archetype))){
    const {group,hearthWorld,hearthIntensity}=streamer._ensureCached({spec,floorY:24},true);
    const {x,z,yaw,r}=firingChamber(spec),kiln=spec.archetype==='pottery_workshop';
    const arch=stokingArch(r,kiln?1.44:1.18,kiln);
    const key=hearthWorld.clone().sub(new Vector3(spec.x,24,spec.z)).applyAxisAngle(new Vector3(0,1,0),-spec.rotY);
    assert.ok(!group.children.some(m=>m.material===mats.fireboxCoreGlow));
    assert.equal(group.children.filter(m=>m.material===mats.hearthAsh).length,1);
    assert.equal(group.children.filter(m=>m.material===mats.emberGlow).length,1);
    const {position,normal,color}=group.children.find(m=>m.material===mats.kilnBrick).geometry.attributes;
    assert.equal(color.count,position.count);
    const axis=new Vector3(0,1,0),origin=new Vector3(x,kiln?.30:1,z),local=new Vector3();
    let lip=0,face=0,crown=0;
    for(let i=0;i<position.count;i++){
      local.fromBufferAttribute(position,i).sub(origin).applyAxisAngle(axis,-yaw);
      if(local.z>arch.front-.026){
        const radius=Math.hypot(local.x,Math.max(0,local.y-arch.spring)/.82);
        const forward=normal.getX(i)*Math.sin(yaw)+normal.getZ(i)*Math.cos(yaw);
        if(forward>.99&&radius>arch.outer-.013){
          assert.ok(color.getX(i)>.83);
          face++;
        }else if(forward<.75&&radius<arch.inner+.025){
          assert.ok(color.getX(i)<.08);
          lip++;
        }
      }else if(local.z>.39&&Math.abs(local.x)<.074&&
        local.y>arch.spring+.82*arch.outer+.01&&local.y<arch.spring+.82*arch.outer+.16){
        assert.ok(color.getX(i)<.66);
        crown++;
      }
    }
    assert.ok(lip>150&&face>35&&crown>0);
    const fuel=group.children.find(o=>o.material===mats.charredEmberLog);
    const p=fuel.geometry.attributes.position,v=new Vector3();
    let distance=Infinity;
    for(let i=0;i<p.count;i++)distance=Math.min(distance,v.fromBufferAttribute(p,i).distanceTo(key));
    // Three clamps inverse falloff at 100. Keep the surface clear of
    // that region even when the lamp flicker reaches its maximum.
    assert.ok(distance**2.3>.01);
    assert.ok(hearthIntensity*1.135/distance**2.3<200);
    const bed=coalBed(arch);
    assert.ok(bed.embers.length>=10);
    for(const geo of [bed.ash,...bed.embers,...bed.charcoal]){
      const b=bounds(geo);
      assert.ok(b.min.z>arch.back&&b.max.z<arch.front);
      assert.ok(b.min.x> -arch.inner&&b.max.x<arch.inner);
      assert.ok(b.min.y>=0&&b.max.y<arch.spring);
    }
    key.sub(new Vector3(x,kiln?.30:1.0,z)).applyAxisAngle(new Vector3(0,1,0),-yaw);
    close(key.x,0);
    assert.ok(key.z>arch.back&&key.z<arch.front&&key.y>0&&key.y<arch.spring);
  }
});
