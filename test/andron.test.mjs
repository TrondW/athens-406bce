import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Color,Mesh,Raycaster,RepeatWrapping,Vector3} from 'three';
import {andronPlan,andronSeating,lampBracket,lampStand,sandal,sandals,votiveOwl,wallLyre,wallHanging,dyedWool,klineCovers,rehearsalMantle,wellhead,wellRope} from '../src/streaming/andron.js';
import {wallCupboard} from '../src/streaming/timber-fittings.js';
import {lebes} from '../src/streaming/workshop-craft.js';
import {courtOlive} from '../src/streaming/court-olive.js';
import {court,portico,workshopFixtures} from '../src/streaming/workshop-layout.js';
import {HERO_ENTERABLE_BUILDINGS,andronShelf} from '../src/streaming/interior_streamer.js';

const courts=HERO_ENTERABLE_BUILDINGS.filter(s=>s.archetype==='andron_courtyard');
const sponsor=courts.find(s=>s.id==='choragos-house-south');
const nikias=courts.find(s=>s.id==='house-of-nikias');

test('all sandal strap ends are seated through the upper face of each sole',()=>{
  for(const side of [-1,1]){
    const {sole,straps}=sandal(side),target=new Mesh(sole);
    for(const belt of straps){
      const p=belt.attributes.position;
      for(const offset of [0,p.count-9])for(let i=0;i<9;i++){
        const v=new Vector3().fromBufferAttribute(p,offset+i);
        const ray=new Raycaster(new Vector3(v.x,.1,v.z),new Vector3(0,-1,0));
        const hit=ray.intersectObject(target)[0];
        assert.ok(v.y>0&&hit&&v.y<hit.point.y);
      }
    }
  }
  for(const args of [[-2.10,0,1.58,.04],[-.56,.168,-3.36,.32],[-1.01,.168,-3.26,.32]]){
    const pair=sandals(...args);
    const [a,b]=pair.sole.map(g=>new Box3().setFromBufferAttribute(g.attributes.position));
    assert.ok(!a.intersectsBox(b));
    for(const sole of [a,b])assert.ok(Math.abs(sole.min.y-args[1])<.00001);
  }
});

test('the bronze tray and full-height stand support the complete foot of the oil lamp',()=>{
  const [plate,arm,tray,...studs]=lampBracket();
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  for(const part of [...studs,arm])assert.ok(box(plate).intersectsBox(box(part)));
  assert.ok(box(arm).intersectsBox(box(tray)));
  for(const [g,y,z,r] of [[tray,0,.179,.036*1.05],[lampStand(),1.5,0,.036*1.25]]){
    const holder=new Mesh(g);
    for(let i=0;i<24;i++){
      const angle=.021+i*Math.PI/12;
      const ray=new Raycaster(new Vector3(r*Math.cos(angle),y+.1,z+r*Math.sin(angle)),new Vector3(0,-1,0));
      assert.ok(Math.abs(ray.intersectObject(holder)[0].point.y-y)<.00001);
    }
  }
});

test('both household dedications stand inside their cupboard without piercing the back',()=>{
  const {wood,dark:[sill]}=wallCupboard(.62,.68);
  const {bowl,handles,collar,legs}=lebes(-.13,0,.149,.392,.22,true);
  const owl=votiveOwl().map(g=>g.rotateY(.16).translate(-.13,0,.149));
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  for(const parts of [owl,[bowl,...handles,collar,...legs]]){
    const bounds=parts.reduce((all,g)=>all.union(box(g)),new Box3());
    assert.ok(Math.abs(bounds.min.y-box(sill).max.y)<.00001);
    assert.ok(bounds.min.z>box(wood[0]).max.z&&bounds.max.z<box(sill).max.z);
    assert.ok(bounds.min.x>-.31&&bounds.max.x<0);
  }
});

test('the potted olive is rooted in the jar, with its canopy and cuttings clear of the masonry',()=>{
  const [ox,oz]=court.tree;
  for(const spec of courts){
    const wall=.46-spec.d/2+.05;
    const {rehearsal,hangings:[[x,w]]}=andronPlan(spec.id);
    const rod=rehearsal?null:{x,w,y:3.50,z:wall+.066};
    const {branches,foliage,earth}=courtOlive(ox,oz,spec.id,rod);
    const soil=new Box3().setFromBufferAttribute(earth.attributes.position);
    assert.ok(soil.max.y<.02+1.09*.54&&soil.max.y>.55);
    assert.ok(branches.boundingBox.min.y<soil.min.y);
    assert.ok(foliage.index.count/3<17000);
    assert.ok(foliage.attributes.color.array.every(v=>Number.isFinite(v)&&v>0));
    const {position:p}=foliage.attributes;
    let onWall=0;
    for(let i=0;i<p.count;i++){
      const px=p.getX(i),py=p.getY(i),pz=p.getZ(i);
      if(py>3){
        onWall++;
        assert.ok(pz>wall+.01&&Math.abs(px-x)<1.08);
      }else{
        assert.ok(Math.hypot(px-ox,pz-oz)<1);
        assert.ok(py>1&&py<2.4);
      }
    }
    assert.equal(onWall>0,!rehearsal);
  }
});

test('each hanging clears the plaster, meets all its rings and carries the fringe at the hem',()=>{
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  const hangings=courts.flatMap(s=>andronPlan(s.id).hangings);
  for(const [phase,w,h] of [...hangings,[-5.12,.86,1.66]]){
    const {cloth,rod,pins,rings,fringe}=wallHanging(w,h,phase);
    const p=cloth.attributes.position;
    const {widthSegments:cols,heightSegments:rows}=cloth.parameters;
    assert.ok(box(cloth).min.z>-.066);
    for(const i of [0,2]){
      assert.ok(box(pins[i]).intersectsBox(box(rod)));
      assert.ok(box(pins[i+1]).min.z<=-.0659);
    }
    for(const [i,ring] of rings.entries()){
      const support=new Vector3().fromBufferAttribute(p,cols*i/(rings.length-1));
      assert.ok(box(ring).distanceToPoint(support)<.0001);
      const {radius,tube}=ring.parameters;
      assert.ok(Math.abs(radius-tube-rod.parameters.radiusTop)<1e-6);
    }
    assert.equal(fringe.length,cols-1);
    for(const [i,tassel] of fringe.entries()){
      const point=new Vector3().fromBufferAttribute(p,rows*(cols+1)+1+i);
      assert.ok(box(tassel).distanceToPoint(point)<.001);
      assert.ok(box(tassel).min.y<point.y-.05);
    }
  }
});

test('all twenty well flutes stay open between the two collars without overlapping stone',()=>{
  const {bodyGeos,rimGeos}=wellhead(0,0);
  const stone=[...bodyGeos,...rimGeos].map(g=>new Mesh(g));
  const sample=(a,y)=>{
    const ray=new Raycaster(new Vector3(Math.sin(a),y,Math.cos(a)),new Vector3(-Math.sin(a),0,-Math.cos(a)),0,1);
    const hits=ray.intersectObjects(stone,false);
    assert.equal(hits.length,1,'angle '+a+' height '+y);
    return 1-hits[0].distance;
  };
  for(let i=0;i<20;i++){
    const crest=i*Math.PI/10+.0003;
    for(const y of [.25,.355,.456])
      assert.ok(sample(crest,y)-sample(crest+Math.PI/20,y)>.017);
    for(const y of [.2219,.2221,.4879,.4881,.6159,.6161])sample(crest+.072,y);
  }
});

test('the three turns of rope rest on the well lip and the free end reaches the water',()=>{
  const rope=wellRope(0,0);
  const path=rope.parameters.path;
  const turns=path.points.slice(0,96);
  for(const [i,p] of turns.entries()){
    const r=Math.hypot(p.x,p.z);
    assert.ok(r-.011>.38*.785&&r+.011<.38*1.105);
    if(i<26)assert.ok(Math.abs(p.y-.011-.642)<.0001);
    if(i>=32)assert.ok(Math.abs(p.distanceTo(turns[i-32])-.022)<.001);
  }
  const end=path.points.at(-1);
  assert.ok(Math.hypot(end.x,end.z)<.38*.75-.011&&end.y<.44);
});

test('the four pieces on the corbel shelf stand clear of one another and of the plaster',()=>{
  const span=gs=>gs.reduce((b,g)=>b.union(new Box3().setFromBufferAttribute(g.attributes.position)),new Box3());
  for(const spec of courts){
    const hd=spec.d*.5-.46;
    const {shelf,brackets,jar,cauldron,pitcher,cup}=andronShelf(hd);
    const deck=span([shelf]);
    for(const b of brackets)assert.ok(Math.abs(span([b]).max.y-deck.min.y)<.00001);
    let edge=deck.min.x;
    for(const group of [jar,cauldron,pitcher,cup]){
      const box=span(group);
      assert.ok(box.min.x>edge+.02&&box.max.x<deck.max.x);
      assert.ok(box.min.z> -hd+.05&&box.max.z<deck.max.z);
      assert.ok(Math.abs(box.min.y-deck.max.y)<.00001);
      edge=box.max.x;
    }
  }
});
test('the two courtyards use different wall treatments and keep lamp feet clear of the pillars and tables',()=>{
  const a=andronPlan(sponsor.id),b=andronPlan(nikias.id);
  assert.ok(a.rehearsal&&!b.rehearsal);
  assert.notEqual(a.wall,b.wall);
  assert.equal(a.hangings.length,2);
  assert.equal(b.hangings.length,1);
  for(const spec of [sponsor,nikias]){
    const plan=andronPlan(spec.id);
    const hd=spec.d/2-.46;
    const xgap=Math.abs(plan.lampX)-spec.w*.225;
    const zgap=plan.lampDepth-hd+spec.d*.21;
    assert.ok(Math.hypot(xgap,zgap)>.61);
    assert.ok(Math.abs(plan.tableX-plan.lampX)>.94);
    assert.ok(Math.abs(plan.couchX-plan.lampX)>1.39);
    for(const [x,width,height] of plan.hangings) {
      assert.ok(Math.abs(x)+width/2+.12<spec.w*.165-.15);
      assert.ok(3.48-height>1.25);
    }
  }
});

test('the seven strings meet the yoke and bridge, inside the opening between the blue hangings',()=>{
  const wallZ=-sponsor.d/2+.46+.05;
  const {strings,wood,bronze}=wallLyre(wallZ);
  const bounds=new Box3();
  let triangles=0;
  for(const g of [...wood,...bronze,...strings]){
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    g.computeBoundingBox();
    bounds.union(g.boundingBox);
    triangles+=g.index.count/3;
  }
  const [x,width]=andronPlan(sponsor.id).hangings[1];
  assert.ok(bounds.min.z>=wallZ-.004&&bounds.max.z<=wallZ+.24);
  assert.ok(Math.max(-bounds.min.x,bounds.max.x)<x-width/2);
  assert.ok(triangles<4200);
  assert.equal(strings.length,7);
  for(const string of strings){
    const {min,max}=string.boundingBox;
    assert.ok(Math.abs(min.y-2.089)<.001&&Math.abs(max.y-2.925)<.001);
    assert.ok(Math.abs(min.z-wallZ-.183)<.003&&Math.abs(max.z-wallZ-.232)<.003);
  }
});

async function furnishedCourts(t){
  const {AthensInteriorStreamer}=await import('../src/streaming/interior_streamer.js');
  const {Group,MeshBasicMaterial}=await import('three');
  // Run the procedural furniture path without requesting external GLBs.
  t.mock.method(globalThis,'fetch',async()=>new Response('{}'));
  const mats=new Proxy({}, {get(cache,key){
    return cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key});
  }});
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
    {cache:new Map(),maxCached:8,mats,people:false,root:new Group()});
  const group=spec=>streamer._ensureCached({spec,floorY:0},true).group;
  return {mats,group};
}

test('the ends of each couch headboard slope back equally between the mattress rail and bolster',async t=>{
  const {mats,group}=await furnishedCourts(t);
  for(const spec of courts){
    const timber=group(spec).children.filter(m=>m.material===mats.darkTimber);
    const floor=portico[spec.archetype].rise+.008;
    const {couches}=andronSeating(spec);
    assert.equal(couches.length,spec===sponsor?1:3);
    for(const {x,z,ry:yaw} of couches){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for(const across of [-.389,0,.389])for(const y of [.632,.76,.85]){
        const origin=new Vector3(x-1.24*c+across*s,floor+y,z+1.24*s+across*c);
        const [hit]=new Raycaster(origin,new Vector3(c,0,-s),0,.43).intersectObjects(timber);
        const depth=.26-(.055+(y-.76)*Math.sin(.34))/Math.cos(.34);
        assert.ok(hit&&Math.abs(hit.distance-depth)<.0001,spec.id+' at '+yaw);
      }
    }
  }
});

test('streaming the two unfurnished shells selects distinct wall and cloth batches',async t=>{
  const {mats,group}=await furnishedCourts(t);
  const materials=spec=>group(spec).children.map(m=>m.material?.name);
  const red=materials(nikias),blue=materials(sponsor);
  const cloth=group(sponsor).getObjectByName('Choragos folded mantle');
  assert.ok(cloth?.receiveShadow&&cloth.castShadow);
  assert.equal(cloth.material.name,'mantleBlue');
  assert.notEqual(cloth.material,mats.tapestryBlueCloth);
  assert.equal(group(nikias).getObjectByName('Choragos folded mantle'),undefined);
  const couch=group(sponsor).children.find(m=>m.material?.name==='saffronCloth');
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const pos=cloth.geometry.getAttribute('position');
  let min=1,max=0;
  for(let j=0;j<=12;j++)for(let i=3;i<=39;i++){
    ray.ray.origin.fromBufferAttribute(pos,43*j+i).y+=.1;
    const [hit]=ray.intersectObject(couch);
    assert.ok(hit);
    min=Math.min(min,hit.distance-.1);max=Math.max(max,hit.distance-.1);
  }
  // Millimetres of cloth at the contact points. The narrow raised
  // pleats elsewhere must stay within two centimetres of the cushion.
  assert.ok(min>=0&&min<.004&&max>.012&&max<.020,JSON.stringify({min,max}));
  assert.ok(red.includes('household weave')&&red.includes('halfWovenCloth'));
  assert.ok(blue.includes('household weave'));
  // One painted coat for both, each with a scheme of its own (city/wall-schemes.js).
  const scheme=spec=>group(spec).getObjectByName(`streamed-interior:${spec.id}:fittings:paint`).geometry.attributes.wall.getW(0);
  assert.notEqual(scheme(nikias),scheme(sponsor));
  assert.ok(!red.includes('tapestryCloth')&&!blue.includes('halfWovenCloth'));
});


test('the folded mantle clears the front rail and its knotted fringe is attached',()=>{
  const {blue,saffron,red,fringe}=rehearsalMantle();
  const pos=blue.getAttribute('position');
  for(const g of [blue,saffron,red]){
    assert.ok(g.getAttribute('normal').array.every(Number.isFinite));
    for(const i of g.index.array){
      assert.ok(Math.abs(pos.getX(i))<.86);
      if(pos.getY(i)<.63)assert.ok(pos.getZ(i)>.456);
    }
  }
  assert.equal(fringe.length,21);
  for(const [j,thread] of fringe.entries()){
    const hem=new Vector3().fromBufferAttribute(pos,pos.count-43+2*j+1);
    const ends=thread.getAttribute('position');
    const box=new Box3().setFromBufferAttribute(ends);
    assert.ok(box.min.y>.17&&box.max.y<.35);
    assert.ok(box.distanceToPoint(hem)<.002);
  }
});

test('every serving vessel has its own supported place and the fruit shares one plate',async()=>{
  const {supperTable:t,symposiumService}=await import('../src/streaming/andron.js');
  const {shadows,pomegranate,apple,plate,...service}=symposiumService(0,t.height*t.scale,0);
  const table=[...Object.values(service),plate];
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  assert.equal(shadows.length,table.length);
  for(const [i,item] of table.entries()){
    const p=new Vector3(item.x,0,item.z).applyAxisAngle(new Vector3(0,1,0),-t.yaw);
    assert.ok(Math.abs(p.x)+item.foot<1.2374*t.scale/2);
    assert.ok(Math.abs(p.z)+item.foot<.5942*t.scale/2);
    assert.ok(Math.abs(item.y-.5973)<.0001);
    for(const other of table.slice(i+1))assert.ok(distance(item,other)>item.foot+other.foot+.05);
  }
  for(const fruit of [apple,pomegranate]){
    assert.ok(distance(fruit,plate)+fruit.foot<.18*.76);
    assert.ok(fruit.y-plate.y<.01&&fruit.y-plate.y>.006);
  }
  assert.ok(distance(apple,pomegranate)>apple.foot+pomegranate.foot);
});

test('each couch cover sits on the frame, clears the inclined headboard and hangs from the five pins',()=>{
  for(const spec of courts){
    const hw=spec.w/2-.46,hd=spec.d/2-.46;
    const middle=andronPlan(spec.id).couchX-hd+.88;
    for(const phase of [middle, -hw+.96-hd+2.36, hw-.96-hd+2.42]){
      const {wool:[cushion,valance],trim:[seam,hem]}=klineCovers(phase);
      let triangles=0;
      for(const g of [cushion,seam,valance,hem]){
        triangles+=g.index.count/3;
        assert.ok(g.attributes.normal.array.every(Number.isFinite));
      }
      assert.ok(triangles<575);
      const p=cushion.getAttribute('position');
      const span=new Box3().setFromBufferAttribute(p);
      assert.equal(span.min.y,.625);
      for(let i=0;i<p.count;i++){
        const head=-.98+(.055-(p.getY(i)-.76)*Math.sin(.34))/Math.cos(.34);
        assert.ok(p.getX(i)>head);
      }
      const cloth=[valance,hem].map(g=>new Mesh(g));
      const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1));
      const frontZ=x=>{
        ray.ray.origin.set(x,.57,.46);
        return ray.intersectObjects(cloth)[0].point.z;
      };
      for(const x of [-.72,-.36,0,.36,.72]){
        // Pins extend from the front of the timber to z = .45.
        const z=frontZ(x);
        assert.ok(z>.43&&z<.45);
        assert.ok(frontZ(x>0?x-.18:x+.18)>z+.002);
      }
      const clothBounds=new Box3().setFromBufferAttribute(valance.attributes.position);
      assert.ok(clothBounds.min.z>.43&&clothBounds.max.z<.456);
    }
  }
});

test('the short hearth blankets bear on the same padded surface as the ceremonial mantle',()=>{
  const {wool:[cushion]}=klineCovers(1.89);
  const target=new Mesh(cushion),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const [offset,width] of [[.236,.537],[-.16,.411]]){
    const cloth=rehearsalMantle(offset,width).blue.attributes.position;
    let min=1,max=0;
    for(let j=0;j<=12;j+=2)for(let i=0;i<=42;i+=2){
      ray.ray.origin.fromBufferAttribute(cloth,43*j+i).y+=.1;
      const [hit]=ray.intersectObject(target);
      assert.ok(hit);
      min=Math.min(min,hit.distance-.1);
      max=Math.max(max,hit.distance-.1);
    }
    assert.ok(min>.001&&min<.004&&max>.012&&max<.020);
  }
});

test('the wool dyes share a single repeating weave and preserve their base reflectance at distance',()=>{
  const yarn=dyedWool(),red=yarn(0x7a2620,.94),gold=yarn(0xb68532,.92);
  assert.equal(red.map,gold.map);
  assert.equal(red.bumpMap,gold.bumpMap);
  for(const map of [red.map,red.bumpMap]){
    assert.equal(map.wrapS,RepeatWrapping);
    assert.equal(map.wrapT,RepeatWrapping);
    assert.equal(map.generateMipmaps,true);
  }
  const {data,width,height}=red.map.image;
  const fibre=red.bumpMap.image.data;
  let avg=0,uneven=0;
  for(let i=0;i<width*height;i++){
    avg+=data[4*i]/(width*height*255);
    uneven+=Math.abs(fibre[i]-128)/(width*height);
  }
  assert.ok(uneven>20&&uneven<65);
  for(const [cloth,tint] of [[red,0x7a2620],[gold,0xb68532]]){
    const actual=cloth.color.clone().multiplyScalar(avg),expected=new Color(tint);
    for(const channel of ['r','g','b'])assert.ok(Math.abs(actual[channel]-expected[channel])<.001);
  }
  const {wool,trim}=klineCovers(-3.92);
  for(const [i,g] of wool.entries()){
    const {uv,position:p}=g.attributes;
    assert.deepEqual(uv.array,trim[i].attributes.uv.array);
    for(let j=0;j<uv.count;j++){
      assert.ok(Number.isFinite(uv.getX(j)+uv.getY(j)));
      if(g.attributes.normal.getZ(j)>.8&&Math.abs(p.getX(j))<.8){
        assert.ok(Math.abs(uv.getX(j)+3.92-2.5*p.getX(j))<.00001);
        assert.ok(Math.abs(uv.getY(j)-2.5*p.getY(j))<.00001);
      }
    }
  }
});

test('the rehearsal court frees both side bays and seats the costumes and stool on the raised floor',async t=>{
  const {mats,group}=await furnishedCourts(t);
  const {couches,plants,stool,chest}=andronSeating(sponsor);
  const dinner=andronSeating(nikias);
  assert.equal(couches.length,1);
  assert.equal(dinner.couches.length,3);
  assert.equal(plants.length,0);
  assert.equal(dinner.plants.length,2);
  assert.notDeepEqual(stool,dinner.stool);
  const {boxes}=workshopFixtures(sponsor);
  for(const [x,z] of [stool,chest])assert.ok(boxes.some(([u,v])=>x===u&&z===v));
  assert.ok(!boxes.some(([x,z])=>Math.abs(x)>3.6&&z< -1.9));
  const deck=portico[sponsor.archetype].rise+.008;
  const [x,z,,,h]=chest;
  const top=new Raycaster(new Vector3(x,deck+1,z),new Vector3(0,-1,0));
  const timber=group(sponsor).children.filter(m=>m.material===mats.darkTimber);
  assert.ok(Math.abs(top.intersectObjects(timber)[0].distance-(1-h))<.001);
  const back=.46-sponsor.d/2;
  for(const [u,cloth] of [[2.539,mats.crimsonCloth],[3.109,mats.saffronCloth]]){
    const ray=new Raycaster(new Vector3(u,2,back+.47),new Vector3(0,0,-1),0,.42);
    assert.ok(ray.intersectObjects(group(sponsor).children.filter(m=>m.material===cloth)).length);
  }
});
