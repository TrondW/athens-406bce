import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, PerspectiveCamera, Vector3, MathUtils} from 'three/webgpu';
import {Song} from '../src/ui/song.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {hydriaView} from '../src/living/market-arrival.js';

const dt=1/60;
const step=(song,n)=>{for(let i=0;i<n;i++)song.frameJar(dt);};
const close=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);

function rig(t,{reducedMotion=null,width=1440,height=900}={}) {
  const previous=Object.getOwnPropertyDescriptor(globalThis,'window');
  globalThis.window={innerWidth:width,innerHeight:height};
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'window',previous);else delete globalThis.window;});
  const song=Object.create(Song.prototype);
  const camera=new PerspectiveCamera(56,width/height,.05,1000);
  const worldRoot=new Group();
  worldRoot.position.set(512,0,512);
  camera.position.copy(worldRoot.position).add(new Vector3(2,1.6,2));
  const walker=Object.create(StreetWalkerController.prototype);
  walker._motionPreference={matches:false};
  walker.reducedMotion=reducedMotion;
  const uniforms={focusDistance:{value:2},focusBlend:{value:0},inspectionLens:{value:0}};
  Object.assign(song,{engine:{camera,worldRoot,post:{uniforms}},walker,
    inspecting:{position:new Vector3(0,0,0)},orbit:0});
  song.startCloseup();
  return {song,camera,walker,worldRoot,uniforms};
}

function measure(song,camera,frames) {
  const pos=camera.position.clone(), rot=camera.quaternion.clone();
  let distance=0, angle=0;
  for(let i=0;i<frames;i++) {
    song.frameJar(dt);
    distance=Math.max(distance,pos.distanceTo(camera.position));
    angle=Math.max(angle,rot.angleTo(camera.quaternion));
  }
  return {distance,angle:MathUtils.radToDeg(angle)};
}

for(const {width,height} of [{width:1440,height:900},{width:390,height:844}]) {
  test(`jar inspection retains framing and suppresses automatic orbit with reduced motion (${width}x${height})`,t=>{
    const {song,camera,walker,worldRoot,uniforms}=rig(t,{width,height,reducedMotion:true});
    const entrance=camera.position.clone();
    step(song,1);
    assert.ok(camera.position.distanceTo(entrance)>0);
    assert.ok(song.cameraStart.time>0 && song.cameraStart.time<1);
    step(song,59); // Smooth explicit entrance completes without advancing orbit.
    assert.equal(song.cameraStart.time,1);
    assert.equal(song.orbit,0);
    const view=hydriaView(0,camera.aspect,width>880);
    const expected=new Vector3(...view.eye).add(worldRoot.position);
    assert.ok(camera.position.distanceTo(expected)<1e-8);
    close(camera.fov,view.vfov);
    close(uniforms.focusDistance.value,view.focus);
    close(uniforms.focusBlend.value,.97);
    assert.ok(uniforms.inspectionLens.value>0);
    const reduced=measure(song,camera,720);
    close(reduced.distance,0);
    assert.ok(reduced.angle<1e-5);
    assert.equal(song.orbit,0);

    // A fresh normal-mode entrance retains the original phase path and lens.
    walker.reducedMotion=false;
    camera.position.copy(entrance);
    camera.fov=56;
    song.startCloseup();
    step(song,60);
    close(song.orbit,1);
    const normal=measure(song,camera,720);
    assert.ok(normal.distance>.10 && normal.angle>5);
    close(song.orbit,13);
    const movingView=hydriaView(song.orbit,camera.aspect,width>880);
    assert.ok(camera.position.distanceTo(new Vector3(...movingView.eye).add(worldRoot.position))<1e-8);
    close(camera.fov,movingView.vfov);
    close(uniforms.focusDistance.value,movingView.focus);
    t.diagnostic(JSON.stringify({width,height,normal,reduced,fov:camera.fov,settledSeconds:1,spanSeconds:12}));
  });
}

test('live motion preference freezes the current jar viewpoint without resetting phase and resumes without a jump',t=>{
  const {song,camera,walker}=rig(t);
  step(song,100);
  const phase=song.orbit;
  const position=camera.position.clone(), rotation=camera.quaternion.clone();
  walker._motionPreference.matches=true;
  assert.equal(walker.reducedMotion,true);
  for(let i=0;i<300;i++) {
    song.frameJar(dt);
    assert.equal(song.orbit,phase);
    assert.ok(camera.position.distanceTo(position)<1e-8);
    assert.ok(camera.quaternion.angleTo(rotation)<1e-7);
  }
  walker._motionPreference.matches=false;
  assert.equal(walker.reducedMotion,false);
  song.frameJar(dt);
  close(song.orbit,phase+dt);
  const resumed=camera.position.distanceTo(position);
  assert.ok(resumed>0 && resumed<.002);
  t.diagnostic(JSON.stringify({frozenSeconds:5,phaseBefore:phase,phaseAfterResume:song.orbit,firstResumedStepMetres:resumed}));
});
