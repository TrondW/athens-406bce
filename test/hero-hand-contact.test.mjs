import test from 'node:test';
import assert from 'node:assert/strict';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {feelRig} from './support/feel.mjs';

test('turning a shoulder past a citizen leaves the wall and the post solid',()=>{
  for(const post of [true,false]){
    const world=new AthensCollisionWorld();
    const base={cx:0,cz:0,minY:0,maxY:2};
    if(post)world.addCylinder({...base,radius:.1});
    else world.addOBB({...base,halfW:.1,halfD:1,rotY:0});
    world.addCylinder({...base,cx:.93,radius:.24,tag:'person'});
    // The gap will not take them both. Neighbour goes last in the list.
    const hit=world.resolveCapsule(.47,0,0,.29,1.7,null,.42);
    assert.ok(Math.abs(hit.x-.52)<1e-6);
    assert.equal(world.resolveCapsule(.42,0,0,.29,1.7).hitCount,1);
    assert.equal(world.resolveCapsule(.42,0,2.5,.29,1.7,null,.42).hitCount,0);
  }
});

// Measure the animated skin independently of the hand solver. A wrist can
// stay well outside the wall while the middle finger goes through it.
test('bracing and running by a wall keep the fingers outside, including in company',async()=>{
  const rig=await feelRig(),{walker:w,hero}=rig;
  const {root,parts}=hero.body,skin=root.getObjectByName('hero-hands')??parts.hands??parts.body;
  const index=skin.geometry.attributes.skinIndex,point=w.worldPos.clone(),vertices=[];
  for(let i=0;i<index.count;i++)if(/Hand|Finger/.test(skin.skeleton.bones[index.getX(i)].name))vertices.push(i);
  assert.ok(vertices.length>100);
  const x=-1500,z=-1900;
  for(const side of [0,-1,1]){
    const world=w.collisionWorld=hero.world=new rig.World();
    const edge=side?x+side*.42:z-5;
    world.addOBB({cx:side?edge+side*.2:x,cz:side?z-6:edge-.2,
      halfW:side?.2:10,halfD:side?14:.2,rotY:0,minY:-1,maxY:4,tag:'house'});
    if(side)world.addCylinder({cx:x-side*.59,cz:z-4.6,radius:.25,minY:0,maxY:1.7,tag:'person'});
    w.thirdPerson=true;w.enterAt(x,z,0,-.1);w.setThirdPerson(true);
    hero.camera.reset();hero.breath=1;hero.waits=99;
    hero.motion.phase=.61;hero.motion.time=0;
    let closest=Infinity,squeezed=false;
    for(let i=0;i<205;i++){
      if(i===36){rig.down('KeyW');if(side)rig.down('ShiftLeft')}
      w.update(1/60);
      if(i<36)continue;
      squeezed||=w.playerRadius<.37;
      if(side)assert.ok((edge-w.worldPos.x)*side>=.41999);
      if(!side&&i<105)continue;
      root.updateMatrixWorld(true);skin.skeleton.update();
      for(const j of vertices){
        skin.getVertexPosition(j,point).applyMatrix4(skin.matrixWorld);
        closest=Math.min(closest,side?(edge-point.x)*side:point.z-edge);
      }
    }
    rig.up('KeyW');rig.up('ShiftLeft');
    assert.ok(closest>=0&&closest<.10,'side '+side+' closest skin '+closest);
    if(side)assert.ok(squeezed&&w.worldPos.z<z-5);
  }
});
