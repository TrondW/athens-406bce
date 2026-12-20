import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3} from 'three/webgpu';
import {roomShots,studyRooms} from '../pipeline/room-study.mjs';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {locations,roomCamera} from '../tools/city-scenes.mjs';

test('Blender shots match walk coordinates and lens on straight and return stairs',()=>{
  const rooms=locations.filter(scene=>scene.views[0].room);
  assert.equal(rooms.length,HERO_ENTERABLE_BUILDINGS.length);
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
  for(const scene of rooms){
    const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.id===scene.id);
    const shell={floorY:95.3,stairPlan:{landingDepth:spec.rotY>0?1.56:1.08}};
    const world=new Matrix4().makeRotationY(spec.rotY).setPosition(spec.x,shell.floorY,spec.z);
    const shots=roomShots(scene,spec,shell,world.clone().invert());
    assert.deepEqual(shots.map(({id})=>id),['threshold','inside','reverse']);
    for(const {id,eye,aim,vfov} of shots){
      near(eye[1],1.68);
      if(id==='reverse'){
        assert.ok(eye[2]<aim[2]&&Math.abs(eye[0])<spec.w/2-.9);
        continue;
      }
      const position=new Vector3(...eye).applyMatrix4(world);
      const dir=new Vector3(...aim).sub(new Vector3(...eye)).transformDirection(world);
      const [x,z,yaw,pitch]=roomCamera({...spec,depth:spec.d,landingDepth:shell.stairPlan.landingDepth},id);
      near(position.x,x);
      near(position.z,z);
      near(dir.x,-Math.sin(yaw)*Math.cos(pitch));
      near(dir.y,Math.sin(pitch));
      near(dir.z,-Math.cos(yaw)*Math.cos(pitch));
      assert.equal(vfov,56);
    }
  }
});

test('room previews cannot overwrite either receiver bake or target an arbitrary path',async()=>{
  for(const arg of ['--bake','--prize','../bad','parthenon']){
    await assert.rejects(studyRooms('','',['--rooms',arg]),/optional room ID/);
  }
});
