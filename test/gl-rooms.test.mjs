import {SWAY} from '../src/core/steady-view.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Sphere,Vector2,Vector3} from 'three';
import {buildEnterableShell,HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {roomVisibility} from '../src/core/gl-rooms.js';

function make(angle=0,shift=0){
  const root={position:new Vector3(shift,0,shift)};
  const spec={x:232,z:29,w:10,d:10,h:5,rotY:angle};
  const shell={openings:{left:[],right:[{z:0,w:1,sill:2,h:1}],inset:.2}};
  const pass=roomVisibility([{spec,floorY:97,shell}],root);
  const world=new Matrix4().makeRotationY(angle).setPosition(spec.x+shift,97,spec.z+shift);
  const camera=new PerspectiveCamera(55,1.78,.12,20000);
  const move=(x,y,z)=>{
    camera.position.set(x,y,z).applyMatrix4(world);
    camera.updateMatrixWorld();
    return pass.begin(camera);
  };
  const hidden=(x,y,z,r=.05)=>pass.occluded(new Sphere(new Vector3(x,y,z),r),world);
  return {move,hidden};
}

test('back wall and masonry occlude while windows, entrance, roof and room stay visible',()=>{
  for(const [angle,origin] of [[0,0],[1.87,-512],[-.482,1024]]){
    const {move,hidden}=make(angle,origin);
    assert.equal(move(0,1.5,2),true);
    assert.ok(hidden(0,1.5,-40,4));
    assert.ok(hidden(-48,11.5,-18));
    assert.equal(hidden(48,11.5,-18),false);
    assert.equal(hidden(48,5,-18,2.5),false);
    assert.equal(hidden(0,40,-19),false);
    assert.equal(hidden(0,1,20),false);
    assert.equal(hidden(1,2,-3.9),false);
    assert.equal(hidden(0,1.5,-6,1.5),false);
    assert.equal(move(0,1.5,5.7),true);
    assert.ok(hidden(0,1,-45,3));
    assert.equal(hidden(30,1,4),false);
    assert.equal(hidden(0,1.5,5.15),false);
    assert.equal(move(5,1.5,0),false);
    assert.equal(move(0,1.5,9),false);
  }
});

test('all rays through a side opening survive, including grazing rays at a landing',()=>{
  const {move,hidden}=make(1.2,-512);
  for(const x of [-2,0,3])for(const z of [.3,2,5.8]){
    move(x,1.63,z);
    for(const y of [2,2.5,3])for(const u of [-.5,0,.5])for(const t of [1.1,5,180]){
      assert.equal(hidden(x+(4.8-x)*t,1.63+(y-1.63)*t,z+(u-z)*t),false);
    }
  }
});

test('the reverse view keeps every front aperture in each actual street facade',()=>{
  const mats=new Proxy({}, {get(cache,key){
    return cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key});
  }});
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const face=new Mesh(shell.group.children.find(m=>m.material===mats.limewash).geometry);
    const root={position:new Vector3(-256,0,512)};
    const world=new Matrix4().makeRotationY(spec.rotY).setPosition(spec.x-256,97,spec.z+512);
    const pass=roomVisibility([{spec,floorY:97,shell}],root);
    const camera=new PerspectiveCamera(56,16/9,.12,2000);
    const hd=.5*spec.d-shell.openings.inset;
    const move=(x,z)=>{
      camera.position.set(x,1.68,z).applyMatrix4(world);
      camera.updateMatrixWorld();
      return pass.begin(camera);
    };
    const hidden=(x,y,z,r=.001)=>pass.occluded(new Sphere(new Vector3(x,y,z),r),world);
    const ray=new Raycaster(new Vector3(),new Vector3(0,0,1),0,1);
    assert.ok(move(0,0));
    let openings=0;
    for(let x=.5-spec.w/2;x<spec.w/2-.5;x+=.104)for(const y of [.3,1.5,2.2,2.92,3.55]){
      ray.ray.origin.set(x,y,hd-.5);
      if(ray.intersectObject(face).length)continue;
      openings++;
      assert.equal(hidden(12*x,1.68+12*(y-1.68),12*hd),false,spec.id);
    }
    assert.ok(openings>70);
    assert.ok(hidden(20,1.68,hd*10,1.2));
    assert.equal(hidden(2,1.68,hd+.22,.36),false);
    assert.equal(shell.openings.front.length,3);
    for(const [ex,ez] of [[0,-2],[-2.65,0],[1.4,hd-.5]]){
      assert.ok(move(ex,ez));
      for(const {x,w,sill,h} of shell.openings.front)
        for(const side of [-1,1])for(const y of [sill,sill+h])for(const t of [1.05,4,45]){
          assert.equal(hidden(ex+t*(x+side*w/2-ex),1.68+t*(y-1.68),ez+t*(hd-ez)),false,spec.id);
        }
    }
    for(const z of [hd-.24,hd+.7]){
      assert.ok(move(0,z));
      assert.equal(hidden(14,1.68,hd+9),false);
    }
    camera.fov=136;
    camera.updateProjectionMatrix();
    assert.equal(move(0,0),false);
  }
});

test('the loom, press and workbench hide distant stonework, and looking up restores the courtyard sky',()=>{
  const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name})});
  const root={position:new Vector3(-512,64,256)};
  const camera=new PerspectiveCamera(56,16/9,.12,20000);
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const pass=roomVisibility([{spec,shell,floorY:98}],root);
    const world=new Matrix4().makeRotationY(spec.rotY)
      .setPosition(spec.x+root.position.x,98+root.position.y,spec.z+root.position.z);
    const eye=new Vector3(0,1.68,2.2);
    const look=target=>{
      camera.position.copy(eye).applyMatrix4(world);
      camera.lookAt(target.clone().applyMatrix4(world));
      camera.updateMatrixWorld();
      assert.ok(pass.begin(camera));
    };
    const hidden=(p,r=.01)=>pass.occluded(new Sphere(p,r),world);
    look(new Vector3(0,.58,-7.8));
    // A sphere enclosing a hilltop temple reaches the roof plane but
    // no part of the skylight is visible over the back wall.
    assert.ok(hidden(new Vector3(6,65,-219),46),spec.id);
    assert.equal(hidden(new Vector3(1,spec.h+.2,-1)),false);
    const {court,left,right}=shell.openings;
    const check=aperture=>{
      look(aperture);
      const distant=aperture.clone().sub(eye).multiplyScalar(70).add(eye);
      assert.equal(hidden(distant),false,spec.id+' sight line through '+aperture.toArray());
    };
    if(court){
      for(const x of [-court.halfWidth,0,court.halfWidth])
        for(const z of [court.back,court.front])check(new Vector3(x,court.y,z));
    }else{
      look(new Vector3(0,10,0));
      assert.ok(hidden(new Vector3(0,50,0)),spec.id);
      eye.y=shell.openings.gable.clearEyeY+.02;
      look(new Vector3(0,10,0));
      assert.equal(hidden(new Vector3(0,50,0)),false);
      eye.y=1.68;
    }
    for(const side of [-1,1])for(const {z,w,sill,h} of (side<0?left:right))
      for(const d of [-.5,.5])for(const y of [sill,sill+h])
        check(new Vector3(side*(spec.w/2-shell.openings.inset),y,z+d*w));
  }
});

test('the workshop gables and projecting fascia block rays grazing each sloped wall head',()=>{
  const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name})});
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {group,openings}=buildEnterableShell(spec,mats,{geometryOnly:true});
    if(!openings.gable)continue;
    const {clearEyeY}=openings.gable;
    assert.ok(clearEyeY>1.72);
    group.rotation.set(0,0,0);
    group.position.set(0,0,0);
    group.updateMatrixWorld();
    const surfaces=group.children.filter(o=>o.isMesh&&
      [mats.limewash,mats.terracottaRoof,mats.darkTimber].includes(o.material));
    const hw=spec.w/2,hd=spec.d/2;
    const ray=new Raycaster();
    for(const side of [-1,1])for(const lateral of [-1,1]){
      const eye=new Vector3(lateral*(hw-.71),clearEyeY,-side*(hd+(side<0?1.77:-.71)));
      for(let i=0;i<=10;i++){
        const x=lateral*(hw-.03)*i/10;
        const y=spec.h+(hw-Math.abs(x))*1.68/(hw+.68);
        for(const rise of [-.02,.004,.045,.112,.19]){
          const edge=new Vector3(x,y+rise,side*hd);
          ray.set(eye,edge.clone().sub(eye).normalize());
          ray.near=eye.distanceTo(edge)-.55;
          ray.far=eye.distanceTo(edge)+1.6;
          assert.ok(ray.intersectObjects(surfaces,false).length,spec.id+' eave '+edge.toArray());
        }
      }
    }
  }
});

test('terrain stays unrestricted at the door, side lights and open courts of every house',()=>{
  const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name})});
  const root={position:new Vector3(-512,16,512)};
  const camera=new PerspectiveCamera(56,16/9,.12,20000),ray=new Raycaster(),uv=new Vector2();
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const {group,openings,floorY}=shell;
    const filter=roomVisibility([{spec,shell,floorY}],root);
    group.position.add(root.position);
    group.updateMatrixWorld(true);
    const at=(x,y,z)=>new Vector3(x,y,z).applyMatrix4(group.matrixWorld);
    const eye=new Vector3(0,1.68,2.2);
    function look(x,y,z){
      camera.position.copy(at(eye.x,eye.y,eye.z));
      camera.lookAt(at(x,y,z));
      camera.updateMatrixWorld();
      assert.ok(filter.begin(camera));
      return filter.terrainBounds;
    }
    const bounds=look(0,.58,-7.8);
    assert.ok(bounds,spec.id);
    // Each ray in the closed view should strike real, opaque parts of
    // the workshop before it can reach any discarded terrain.
    const surfaces=group.children.filter(o=>o.isMesh&&[mats.limewash,mats.terracottaRoof,
      mats.darkTimber,mats.limestone,mats.flagstone,mats.beatenEarthBakery,
      mats.beatenEarthTavern,mats.beatenEarthPottery].includes(o.material));
    for(let j=-3;j<=3;j++)for(let i=-5;i<=5;i++){
      ray.setFromCamera(uv.set(i/5,j/3),camera);
      const hit=ray.intersectObjects(surfaces,false)[0];
      assert.ok(hit&&bounds.containsPoint(hit.point),spec.id+' '+i+','+j);
    }
    const {court,front,left,right,inset}=openings;
    for(const {x,w,h,sill} of front)
      assert.equal(look(x+w/2,sill+h,spec.d/2-inset),null);
    for(const side of [-1,1])for(const {z,h,w,sill} of side<0?left:right)
      assert.equal(look(side*(spec.w/2-inset),sill+h,z-w/2),null);
    if(court)assert.equal(look(court.halfWidth,court.y,court.back),null);
    else{
      eye.y=openings.gable.clearEyeY+.01;
      assert.equal(look(0,.58,-7.8),null);
    }
    eye.set(0,1.68,spec.d/2);
    assert.equal(look(0,.58,-7.8),null);
  }
});

test('street-facing wall cones retain every clear ray through the eight real shells',()=>{
  const mats=new Proxy({}, {get(cache,key){
    return cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key});
  }});
  let discarded=0,open=0,moved=0;
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
    const face=new Mesh(shell.group.children.find(m=>m.material===mats.limewash).geometry);
    const root={position:new Vector3(-512,0,512)};
    const world=new Matrix4().makeRotationY(spec.rotY).setPosition(spec.x-512,97,spec.z+512);
    const pass=roomVisibility([{spec,floorY:97,shell}],root);
    const camera=new PerspectiveCamera(58,16/9,.12,2000);
    const ray=new Raycaster(),sample=new Sphere(new Vector3(),.02);
    for(const side of [-1,0,1,2]){
      const view=(side===1||side===-1),sign=side===-1||side===2?-1:1;
      const reach=(view?spec.w:spec.d)*.5;
      const eye=new Vector3(view?sign*(reach+4):.3,1.62,view?.28:sign*(reach+4));
      camera.position.copy(eye).applyMatrix4(world);camera.updateMatrixWorld();
      assert.ok(pass.begin(camera),spec.id);
      for(let i=-22;i<=22;i++)for(let j=-2;j<=15;j++){
        const end=new Vector3(view?sign*reach:i*.25,j*.37,view?i*.25:sign*reach);
        sample.center.copy(end).sub(eye).multiplyScalar(1.4).add(eye);
        ray.set(eye,sample.center.clone().sub(eye).normalize());
        ray.far=sample.center.distanceTo(eye);
        const hidden=pass.occluded(sample,world);
        if(hidden){
          discarded++;
          assert.ok(ray.intersectObject(face,false).length,spec.id+' '+side+' '+end.toArray());
          // The choice holds while the eye goes a hand's breadth further (steady-view.js).
          if(discarded%5===0&&pass.steady){
            const turn=discarded*2.4,to=new Vector3(Math.cos(turn)*SWAY*.99,0,Math.sin(turn)*SWAY*.99).add(eye);
            ray.set(to,sample.center.clone().sub(to).normalize());ray.far=sample.center.distanceTo(to);
            assert.ok(ray.intersectObject(face,false).length,'seen a step on: '+spec.id+' '+side+' '+end.toArray());moved++;
          }
        }else if(!ray.intersectObject(face,false).length)open++;
      }
    }
    camera.position.set(spec.x-512,98.62,spec.z+512+30);
    camera.updateMatrixWorld();
    assert.equal(pass.begin(camera),false);
  }
  assert.ok(open>2000&&discarded>3000&&moved>500,open+' '+discarded+' '+moved);
});

test('the temple far off does not keep the choice from holding; near it, indoors and at a wall it does',()=>{
  const spec=HERO_ENTERABLE_BUILDINGS[0],mats=new Proxy({}, {get:(c,k)=>c[k]??=String(k).startsWith('get')?n=>new MeshBasicMaterial({name:String(n)}):new MeshBasicMaterial({name:k})});
  const shell=buildEnterableShell(spec,mats,{geometryOnly:true}),root={position:new Vector3(),getObjectByName(){}};
  const temple=new Group();temple.name='Parthenon';temple.updateMatrixWorld();
  const pass=roomVisibility([{spec,floorY:0,shell}],root,null,temple),camera=new PerspectiveCamera(58,16/9,.12,2000);
  const steady=(x,y,z)=>{camera.position.set(x,y,z);camera.updateMatrixWorld();pass.begin(camera);return pass.steady};
  assert.equal(steady(-356,-90,-386),true);
  assert.equal(steady(0,1.6,60),false);
  const out=new Vector3(0,1.6,spec.d/2+4).applyAxisAngle(new Vector3(0,1,0),spec.rotY),at=new Vector3(0,1.6,spec.d/2+.6).applyAxisAngle(new Vector3(0,1,0),spec.rotY);
  assert.equal(steady(spec.x+out.x,1.6,spec.z+out.z),true);
  assert.equal(steady(spec.x+at.x,1.6,spec.z+at.z),false);
});
