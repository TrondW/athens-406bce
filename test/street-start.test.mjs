import test from 'node:test';
import assert from 'node:assert/strict';
import {DirectionalLight,PerspectiveCamera,Vector3} from 'three/webgpu';
import {AthensWebGPUEngine} from '../src/core/webgpu_engine.js';
import {AthensGLEngine} from '../src/core/gl-engine.js';

test('both renderers publish street and lookout transitions to the crowd manager',()=>{
  for(const Engine of [AthensGLEngine,AthensWebGPUEngine]){
    const engine=Object.assign(Object.create(Engine.prototype),{
      camera:new PerspectiveCamera(),sunLight:new DirectionalLight(),
    });
    for(const mode of ['lookout','street','street','lookout']){
      engine.setViewMode(mode);
      assert.equal(engine.viewMode,mode);
    }
  }
});

test('startup refreshes the crowd in each direction and restores the playable view',async()=>{
  for(const aspect of [16/9,9/19.5]){
    const camera=new PerspectiveCamera(56,aspect,.05,3500);
    camera.rotation.set(-.1,-.55,0,'YXZ');
    const rotation=camera.quaternion.clone(),projection=camera.projectionMatrix.clone();
    const views=[],draws=[];
    const wall={isMesh:true,frustumCulled:true,userData:{isNeighborhoodFull:true}};
    const flags=[];
    const scene={
      worldRoot:{traverseVisible(fn){fn(wall)}},
      camera,renderer:{},_initialized:true,_frameCount:3,
      _syncSunPosition(){},_updateInteriorAmbientMood(){},_updateShadowCadence(){},
      post:{render:()=>{draws.push(views.length);flags.push(wall.frustumCulled)}}
    };
    await AthensWebGPUEngine.prototype.precompileShaders.call(scene,()=>{
      const forward=camera.getWorldDirection(new Vector3());
      views.push({forward,fov:camera.fov,aspect:camera.aspect});
    });
    assert.deepEqual(flags,[false,true,true,true]);
    assert.deepEqual(draws,[1,2,3,4]);
    assert.equal(views.length,5);
    for(const [i,v] of views.slice(0,4).entries()){
      assert.ok(v.aspect>=1 && v.fov>=90);
      assert.ok(v.forward.dot(views[(i+1)%4].forward)<.02);
    }
    assert.ok(views[0].forward.distanceTo(views[4].forward)<1e-6);
    assert.ok(camera.quaternion.equals(rotation) && camera.projectionMatrix.equals(projection));
    assert.ok(scene._shadowsDirty && scene._frameCount===3);
  }
});

test('a failed precompile restores culling and the original street view',async()=>{
  const camera=new PerspectiveCamera(59,16/9,.05,3500);
  camera.rotation.set(-.1,-.55,0,'YXZ');
  const rotation=camera.quaternion.clone(),projection=camera.projectionMatrix.clone();
  const wall={isMesh:true,frustumCulled:true,userData:{},material:{name:'stone:ashlarWall'}};
  const scene={
    worldRoot:{traverseVisible(fn){fn(wall)}},
    camera,renderer:{},_initialized:true,_frameCount:7,
    _syncSunPosition(){},_updateInteriorAmbientMood(){},_updateShadowCadence(){},
    post:{render(){throw Error('No GPU')}}
  };
  let warning;
  const original=console.warn;
  try{
    console.warn=(msg,error)=>{warning=error};
    await AthensWebGPUEngine.prototype.precompileShaders.call(scene);
  }finally{console.warn=original}
  assert.equal(warning?.message,'No GPU');
  assert.equal(wall.frustumCulled,true);
  assert.ok(camera.quaternion.equals(rotation) && camera.projectionMatrix.equals(projection));
  assert.ok(scene._shadowsDirty && scene._frameCount===7);
});
