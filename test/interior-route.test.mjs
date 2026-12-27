import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Matrix4,MeshBasicMaterial,Vector3,Raycaster} from 'three';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {AthensInteriorStreamer,HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';
import {firingChamber,floorStock,tavern,weave,court,drying,slipTray,clayBucket,isOpenCourt} from '../src/streaming/workshop-layout.js';
import {basketWool,hangingYarn} from '../src/streaming/loom.js';
import {poseDoor,swingDoor} from '../src/streaming/door-fittings.js';

function furnish(t){
  t.mock.method(globalThis,'fetch',async()=>new Response('{}'));
  const mats=new Proxy({}, {get(cache,key){
    return cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key});
  }});
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
    {cache:new Map(),maxCached:8,mats,people:false,root:new Group()});
  return {streamer,mats};
}

function walk(spec){
  const world=new AthensCollisionWorld();
  const entry={spec,floorY:97,doorOpenT:0};
  world.populateEnterableBuildings([entry]);
  const s=Math.sin(spec.rotY),c=Math.cos(spec.rotY);
  const sample=(x,z)=>world.resolveCapsule(spec.x+c*x+s*z,spec.z-s*x+c*z,97);
  assert.equal(sample(0,spec.d*.5).hitTag,'door:'+spec.id);
  entry.doorOpenT=1;
  return sample;
}

test('every doorway admits a walking capsule to its inside camera with fixtures loaded or streamed out',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const sample=walk(spec);
    for(let z=spec.d*.5+.8;z>=2.18;z-=.03)
      for(const x of [-.12,0,.12])assert.equal(sample(x,z).hitCount,0,spec.id);
    if(['andron_courtyard','weaver_oikia','sculptor_atelier'].includes(spec.archetype)){
      for(const x of [-.225,.225])for(const z of [-.21,.21]){
        assert.equal(sample(spec.w*x,spec.d*z).hitTag,'interior-prop:'+spec.id);
      }
    }
  }
});

test('loose floor stock bears on earth or paving and clears the moving doors and both sill edges',t=>{
  const {streamer,mats}=furnish(t);
  const matrix=new Matrix4(),point=new Vector3(),box=new Box3();
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const {group}=streamer._ensureCached({spec,floorY:shell.floorY},true);
    const hd=spec.d/2,level=isOpenCourt(spec.archetype)?.02:0;
    let leaves=0,stones=0,straw=0;
    for(const root of [shell.group,group])for(const mesh of root.children){
      if(!mesh.isInstancedMesh)continue;
      const outside=root===shell.group;
      if(!(outside?[mats.oliveLeafFallen,mats.ashGray]
        :[mats.strawDetritus,mats.darkTimber,mats.charredWood,mats.terracottaPot]).includes(mesh.material))continue;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        box.makeEmpty();
        for(let k=0;k<p.count;k++)box.expandByPoint(point.fromBufferAttribute(p,k).applyMatrix4(matrix));
        const {min,max}=box,label=spec.id+' '+mesh.material.name+' '+i;
        if(outside){
          assert.ok(min.z>hd&&Math.max(-min.x,max.x)<.96,label+' door sweep');
          assert.ok(max.z<hd+.20||min.z>hd+.25,label+' straddles lip');
          assert.ok(Math.abs(min.y-(max.z<hd+.20?.024:0))<1e-6,label);
          if(mesh.material===mats.oliveLeafFallen){
            assert.ok(max.y-min.y>.002,label+' leaf curl');
            leaves++;
          }else stones++;
        }else{
          assert.ok(Math.abs(min.y-level)<1e-6,label);
          if(mesh.material===mats.strawDetritus)straw++;
        }
      }
    }
    assert.equal(leaves,14);
    assert.equal(stones,12);
    if(['andron_courtyard','bakery','pottery_workshop','tavern'].includes(spec.archetype))
      assert.ok(straw>=16,spec.id);
  }
});

test('the inner wall finish follows all four faces and leaves every masonry opening clear',t=>{
  const {streamer,mats}=furnish(t);
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const {group}=streamer._ensureCached({spec,floorY:shell.floorY},true);
    const lining=group.children.find(o=>o.name.startsWith('interior-wall-lining:'));
    const [hw,hd]=lining.userData.roomFinish;
    group.position.set(0,0,0);
    group.rotation.set(0,0,0);
    group.updateMatrixWorld(true);
    const masonry=shell.group.children.find(o=>o.material===mats.limewash);
    for(const [dx,dz] of [[0,1],[0,-1],[-1,0],[1,0]]){
      const ray=new Raycaster(new Vector3(),new Vector3(dx,0,dz));
      const half=dx?hd:hw,depth=dx?hw:hd;
      for(let t=-half+.075;t<half;t+=.113){
        for(const y of [.43,1.11,1.96,2.14,2.47,2.61,2.82,3.14,3.30]){
          ray.ray.origin.set(dx?0:t,y,dx?t:0);
          const inner=ray.intersectObject(lining,false)[0];
          const outer=ray.intersectObject(masonry,false)[0];
          assert.equal(Boolean(inner),Boolean(outer),spec.id+' '+t+' '+y);
          if(inner)assert.ok(Math.abs(inner.distance-depth)<.00001,spec.id);
        }
      }
    }
  }
});

test('player and camera follow both swinging leaves during opening and closing',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const hd=spec.d*.5,c=Math.cos(spec.rotY),s=Math.sin(spec.rotY);
    const point=(x,z)=>[spec.x+c*x+s*z,spec.z-s*x+c*z];
    const world=new AthensCollisionWorld(),entry={spec,floorY:97,doorOpenT:0};
    world.populateEnterableBuildings([entry]);
    const cam=(x,z)=>{
      const [u,v]=point(x,z);
      return [u,98.65,v];
    };
    const arm=()=>world.raycastCameraArm(...cam(0,hd+.7),...cam(0,hd-1.64));
    const capsule=(x,z)=>world.resolveCapsule(...point(x,z),97);
    for(const t of [0,.48,1,.48,0]){
      entry.doorOpenT=t;
      const path=Array.from({length:41},(_,i)=>capsule(0,hd+.5-.05*i));
      if(t===1){
        assert.equal(arm(),1);
        assert.ok(path.every(v=>v.hitCount===0),spec.id);
        for(const x of [-.92,.76]){
          assert.equal(capsule(x,hd-.84).hitTag,'door:'+spec.id);
        }
      }else{
        assert.ok(arm()<1);
        assert.ok(path.some(v=>v.hitTag==='door:'+spec.id));
      }
    }
  }
});

test('door timing is independent of frame rate and a second press can reverse a closing leaf',()=>{
  const spec=HERO_ENTERABLE_BUILDINGS[0];
  const entry={spec,doorWorldX:0,doorWorldZ:0,shell:{leftDoor:new Group(),rightDoor:new Group()}};
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
    {entries:[entry],_ensureCached(){}});
  const walk={x:0,z:1};
  const angles=[];
  for(const n of [1,3,6,12]){
    streamer.setDoorOpen(spec.id,false,true);
    streamer.toggleNearestDoor(walk);
    for(let i=0;i<n;i++)swingDoor(entry,.1/n,0,1);
    angles.push(entry.doorOpenT);
    assert.ok(entry.doorOpenT>.18&&entry.doorOpenT<.20);
    for(let i=0;i<n*14;i++)swingDoor(entry,.1/n,0,1);
    assert.equal(entry.doorOpenT,1);
    streamer.toggleNearestDoor(walk);
    swingDoor(entry,.1,0,1);
    assert.ok(!streamer.getNearestDoorInfo(walk).isOpen);
    assert.ok(entry.doorOpenT>.80&&entry.doorOpenT<.90);
    const v=entry.doorVelocity;
    streamer.toggleNearestDoor(walk);
    assert.ok(streamer.getNearestDoorInfo(walk).isOpen);
    assert.equal(entry.doorVelocity,v);
    for(let i=0;i<14;i++)swingDoor(entry,.1,0,1);
    assert.equal(entry.doorOpenT,1);
  }
  assert.ok(Math.max(...angles)-Math.min(...angles)<1e-8);
});

test('closing waits for a crossing walker and resumes once both sides of the sill are clear',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const world=new AthensCollisionWorld(),s=Math.sin(spec.rotY),c=Math.cos(spec.rotY);
    const e={spec,floorY:97,forceOpen:false,shell:{leftDoor:new Group(),rightDoor:new Group()}};
    world.populateEnterableBuildings([e]);
    for(const inside of [true,false]){
      poseDoor(e,1);
      for(let i=0;i<=24;i++){
        const dz=inside?.25-.05*i:-.95+.05*i;
        swingDoor(e,.1,0,dz);
        assert.equal(e.doorOpenT,1,spec.id+' narrowed the crossing');
        const z=spec.d/2+dz;
        assert.equal(world.resolveCapsule(spec.x+s*z,spec.z+c*z,97,.42).hitCount,0);
      }
      for(let i=0;i<22;i++)swingDoor(e,.1,0,inside?-1.40:.80);
      assert.equal(e.doorOpenT,0);
    }
    // Intercept a leaf which is already moving. Neither the visual
    // angle nor the collision rectangle can move through a shoulder.
    poseDoor(e,1);
    swingDoor(e,.1,0,1);
    for(let i=0;i<20;i++)swingDoor(e,.1,0,-.49);
    assert.ok(e.doorOpenT>.7&&e.doorOpenT<.85);
    const z=spec.d/2-.49;
    assert.equal(world.resolveCapsule(spec.x+s*z,spec.z+c*z,97,.42).hitCount,0);
  }
});

test('bakery and tavern keep the former phantom obstacles clear and block the actual work areas',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const sample=walk(spec);
    const blocks=(x,z)=>assert.equal(sample(x,z).hitTag,'interior-prop:'+spec.id);
    const open=(x,z)=>assert.equal(sample(x,z).hitCount,0,spec.id+' '+x+','+z);
    const hd=spec.d*.5-.46;
    // The low empty tavern tray is below the step height of the capsule.
    for(const {pose,h} of floorStock(spec))if(h>.20)blocks(pose.x,pose.z);
    switch(spec.archetype){
      case 'andron_courtyard':blocks(...court.well);blocks(...court.altar);open(0,-1.6);break;
      case 'weaver_oikia':
        blocks(0,-hd+1.18);blocks(...weave.hearth);blocks(...weave.table);blocks(...weave.stool);
        open(0,-hd+1.75);open(0,0);break;
      case 'tavern':
        blocks(...tavern.hearth);blocks(0,-hd+tavern.counterInset);
        open(0,-.65);open(0,-1.36);break;
      case 'pottery_workshop':
      case 'bakery':{
        const {x,z,yaw}=firingChamber(spec);
        blocks(x,z);blocks(x+1.4*Math.sin(yaw),z+1.4*Math.cos(yaw));
        if(spec.archetype==='bakery')open(spec.w/2-1.85,-spec.d/2+1.95);
        else{
          for(const {x,z} of [drying,slipTray,clayBucket])blocks(x,z);
          for(let z=2.2;z> -2;z-=.03)open(0,z);
        }
        open(0,-.54);break;
      }
    }
  }
});

test('sunlit courts cast directional furniture shadows without adding decals or lights to the depth pass',t=>{
  const {streamer,mats}=furnish(t);
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {group}=streamer._ensureCached({spec,floorY:97},true);
    const open=isOpenCourt(spec.archetype);
    const casters=group.children.filter(m=>m.isMesh&&m.castShadow);
    const materials=new Set(casters.map(m=>m.material));
    for(const material of [mats.cedar,mats.darkTimber,mats.terracottaPot]){
      assert.equal(materials.has(material),open,spec.id);
    }
    for(const material of [mats.contactShadow,mats.emberGlow,mats.lampFlame,mats.oliveLeafFallen])
      assert.ok(!materials.has(material));
    if(spec.archetype==='sculptor_atelier')assert.ok(materials.has(mats.marbleTrim));
    if(spec.archetype==='andron_courtyard'){
      const sponsor=spec.id==='choragos-house-south';
      const floor=group.children.find(m=>m.userData.roomContact===spec.id+'/mosaic');
      assert.deepEqual(floor.userData.roomFinish.slice(2),sponsor?[2,6]:[0,8]);
      const panel=casters.find(m=>m.material===mats.atticRedFigure);
      const {uv}=panel.geometry.attributes;
      let garland=false;
      for(let i=0;i<uv.count;i++)if(uv.getY(i)<-.375)garland=true;
      assert.equal(garland,sponsor);
    }
    const triangles=casters.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
    assert.ok(triangles<40000,spec.id+' casts '+triangles+' triangles');
  }
});

test('the weaver’s hearth follows the coals in the open court and the loom is shaded at both feet',t=>{
  const {streamer,mats}=furnish(t);
  const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.id==='weavers-house');
  const {group,hearthWorld}=streamer._ensureCached({spec,floorY:97},true);
  const local=group.worldToLocal(hearthWorld.clone());
  assert.ok(local.distanceTo(new Vector3(weave.hearth[0],.67,weave.hearth[1]))<1e-5);
  const contact=group.children.find(m=>m.isInstancedMesh&&m.material===mats.contactShadow);
  assert.ok(contact.count>=12);
  assert.equal(group.children.filter(m=>m.userData.roomFinish).length,2);
  const leaves=group.children.find(m=>m.material===mats.oliveLeafFallen);
  const {position,normal}=leaves.geometry.attributes;
  const leaf=new Box3().setFromBufferAttribute(position);
  assert.ok(leaf.min.y>=.02&&leaf.max.y<.028);
  assert.ok(leaf.max.y-leaf.min.y>.003);
  for(let i=0;i<normal.count;i++)assert.ok(normal.getY(i)>.4);
  assert.ok(group.getObjectByName('weaver-loom-crimsonCloth'));
  assert.ok(!group.getObjectByName('weaver-loom-tapestryCloth'));
});

test('small lamps retain a warm centre without blowing out the unpainted worktables',t=>{
  const {streamer}=furnish(t);
  for(const spec of HERO_ENTERABLE_BUILDINGS.filter(s=>['olive_press','sculptor_atelier'].includes(s.archetype))){
    const {group,hearthWorld,hearthIntensity}=streamer._ensureCached({spec,floorY:97},true);
    const pos=group.worldToLocal(hearthWorld.clone());
    const lamp=group.children.find(m=>m.material?.name==='lampFlame');
    const flame=new Box3().setFromBufferAttribute(lamp.geometry.attributes.position).getCenter(new Vector3());
    assert.ok(pos.distanceTo(flame)<.05);
    const cedar=group.children.filter(m=>m.material?.name==='cedar');
    const hit=new Raycaster(pos,new Vector3(0,-1,0)).intersectObjects(cedar)[0];
    assert.ok(Math.abs(hit.distance-.095)<.001);
    const light=hearthIntensity/Math.max(hit.distance**2.3,.01);
    assert.ok(light>10&&light*(1+.135)<40);
  }
});

test('dyed wool hangs from each peg and the spindle is bedded in the basket',()=>{
  const {hanks,rack}=hangingYarn(0);
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  assert.equal(hanks.length,rack.length-1);
  for(const [i,hank] of hanks.entries()){
    const peg=box(rack[i+1]);
    assert.ok(peg.intersectsBox(box(rack[0])));
    for(const strand of hank){
      const bounds=box(strand);
      assert.ok(bounds.intersectsBox(peg));
      assert.ok(bounds.min.z>.06&&bounds.min.y>1.25);
    }
  }
  const {raw,whorl,spindle}=basketWool(false);
  assert.ok(box(spindle).intersectsBox(box(whorl)));
  assert.ok(raw.some(g=>box(g).intersectsBox(box(spindle))));
  assert.ok(raw.every(g=>box(g).min.y>0));
});

test('walking from the porch across the sill and court follows the levels both ways',t=>{
  const {streamer,mats}=furnish(t);
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const {floorY,stairPlan}=shell;
    streamer.entries=[{spec,floorY,stairPlan}];
    const c=Math.cos(spec.rotY),s=Math.sin(spec.rotY),hd=spec.d*.5;
    const target=(x,z)=>streamer.getInteriorFloorY(spec.x+c*x+s*z,spec.z-s*x+c*z)-floorY;
    const deck=['andron_courtyard','weaver_oikia'].includes(spec.archetype);
    const court=deck||spec.archetype==='sculptor_atelier';
    const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001,spec.id+' '+a+' vs '+b);
    close(target(0,hd+.6),0);
    close(target(0,hd),.024);
    close(target(0,hd-.54),court?.02:0);
    if(court){
      const room=streamer._ensureCached(streamer.entries[0],true).group;
      const all=[shell.group,room].flatMap(group=>{
        group.position.set(0,0,0);
        group.rotation.set(0,0,0);
        group.updateMatrixWorld();
        return group.children.filter(m=>m.material===mats.marbleTrim||
          m.material===mats.flagstone||m.userData?.roomFinish||
          m.name.startsWith(spec.id+':court:'));   // pebbles lie over the old floor (court-floors.js)
      });
      for(const [x,z] of [[0,spec.d*.21],[spec.w*.225,0],[0,0],[.28,-hd+1.9]]){
        const ray=new Raycaster(new Vector3(x,.22,z),new Vector3(0,-1,0));
        const [hit]=ray.intersectObjects(all);
        // Laid stones stand 4 mm out of their mortar bed (floor-work.js), and feet go on the stones.
        close(target(x,z),hit.point.y+(hit.object.name.endsWith(':mortar floors')?.004:0));
      }
    }
    // At walking speed the ground target changes by less than a
    // centimetre per centimetre of horizontal travel, including the exit.
    let prev=target(0,hd+.6);
    for(let i=0;i<=Math.floor((spec.d-.25)*100);i++){
      const next=target(0,hd+.6-i*.01);
      assert.ok(Math.abs(prev-next)<.009,spec.id+' step at '+i+' '+prev+' to '+next);
      prev=next;
    }
  }
});

test('each workshop light shaft extends down from an actual window to its pool of light',t=>{
  const {streamer,mats}=furnish(t);
  for(const spec of HERO_ENTERABLE_BUILDINGS.filter(s=>['pottery_workshop','bakery','tavern'].includes(s.archetype))){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const {group}=streamer._ensureCached({spec,floorY:shell.floorY},true);
    const shaft=group.children.find(m=>m.material===mats.windowLightShaft||m.material===mats.tavernWindowShaft);
    const patch=group.children.find(m=>m.material===mats.windowFloorSunPatch||m.material===mats.tavernFloorSunPool);
    assert.ok(shaft&&patch);
    shaft.updateMatrix();
    const end=s=>new Vector3(0,s*shaft.geometry.parameters.height/2,0).applyMatrix4(shaft.matrix);
    const top=end(1),base=end(-1);
    const win=top.x>0?shell.openings.right[0]:shell.openings.left[0];
    const opening=new Vector3(Math.sign(top.x)*(spec.w/2-.51),win.sill+win.h*.5,win.z);
    assert.ok(top.distanceTo(opening)<.001);
    assert.ok(base.distanceTo(patch.position)<.002);
  }
});

test('a hand starts its own leaf first and both collision boxes follow the visible timber through reversal',()=>{
  const spec=HERO_ENTERABLE_BUILDINGS[0];
  for(const side of [-1,1])for(const fps of [10,30,90]){
    const e={spec,floorY:97,forceOpen:true,pushedLeaf:side,shell:{leftDoor:new Group(),rightDoor:new Group()}};
    const world=new AthensCollisionWorld();
    world.populateEnterableBuildings([e]);
    poseDoor(e,0);
    const x=spec.x+Math.sin(spec.rotY)*spec.d/2,z=spec.z+Math.cos(spec.rotY)*spec.d/2;
    for(let i=0;i<fps*2;i++){
      if(i===Math.round(fps*.3))e.forceOpen=false;
      swingDoor(e,1/fps,0,1);
      const boxes=world._collect(x-2,x+2,z-2,z+2).filter(b=>b.tag==='door:'+spec.id);
      assert.equal(boxes.length,2);
      const angles=[e.shell.leftDoor.rotation.y,e.shell.rightDoor.rotation.y];
      for(const [j,a] of angles.entries()){
        assert.ok(Math.abs(boxes[j].cosR-Math.cos(spec.rotY+a))<1e-8);
        assert.ok(Math.abs(boxes[j].sinR-Math.sin(spec.rotY+a))<1e-8);
      }
      if(i===Math.round(fps*.1)-1){
        const [l,r]=angles.map(Math.abs);
        assert.ok(side===1?r>2*l:l>2*r);
      }
    }
    assert.equal(e.doorOpenT,0);
    assert.equal(e.pushedLeaf,0);
  }
});

test('cancelled approach leaves no bias and a returning leaf stops short of a shoulder',()=>{
  const spec=HERO_ENTERABLE_BUILDINGS[0];
  for(const side of [-1,1]){
    const e={spec,floorY:97,forceOpen:false,pushedLeaf:side,doorOpenT:0,shell:{leftDoor:new Group(),rightDoor:new Group()}};
    swingDoor(e,.1,0,1);
    assert.equal(e.pushedLeaf,0);
    const world=new AthensCollisionWorld();
    world.populateEnterableBuildings([e]);
    e.pushedLeaf=side;
    poseDoor(e,.96);
    for(let i=0;i<10;i++)swingDoor(e,.2,0,-.49);
    assert.ok(e.doorOpenT>.7&&e.doorOpenT<.96);
    const z=spec.d/2-.49;
    assert.equal(world.resolveCapsule(spec.x+Math.sin(spec.rotY)*z,spec.z+Math.cos(spec.rotY)*z,97,.42).hitCount,0);
  }
});
