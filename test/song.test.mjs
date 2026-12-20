import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { AthensCityStreamer } from '../src/streaming/city_streamer.js';
import { Song } from '../src/ui/song.js';
import { scenes, speaker, restoreStage, nextStage, endings } from '../src/living/song.js';
import { buildFestival } from '../src/living/festival.js';
import { sacredOlive } from '../src/world/sacred_olive.js';
import { readVisibility } from '../src/living/portrait.js';

test('save validation, invalid transitions and occlusion', () => {
  for (const key of [null,'-1','NaN','toString','99','3.5']) assert.equal(restoreStage(key),0);
  for (const key of ['1','2','3']) assert.equal(restoreStage(key),+key);
  assert.equal(nextStage(0,'thaleia'),0);
  assert.equal(nextStage(2,'thaleia','1'),2);
  assert.equal(nextStage(3,'philon','13435421','unknown'),3);
  const actors = new Map([['test',{x:0,y:0,z:-2,head:1.6}]]);
  const player = {x:0,y:1.6,z:0};
  const dir = {x:0,y:0,z:-1};
  assert.equal(speaker(actors,player,dir,{raycastCameraArm:()=>.5}),null);
  assert.equal(speaker(actors,player,{...dir,z:1},{raycastCameraArm:()=>1}),null);
  assert.equal(speaker(actors,player,dir,{raycastCameraArm:()=>1}),actors.get('test'));
});

// A small input surface for exercising the actual scene controller in Node.
// IDs come from the game page so missing controls fail the test.
function mount() {
  class Element {
    children=[];
    hidden=false;
    style={setProperty(){}};
    classList={toggle(){},add(){},remove(){}};
    get firstChild(){return this.children[0];}
    append(child){this.children.push(child);}
    replaceChildren(...children){this.children=children;}
    focus(){document.activeElement=this;}
    blur(){document.activeElement=null;}
    click(){this.onclick();}
    contains(child){return child!=null;}
  }
  const html = readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const controls = new Map([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  globalThis.document={getElementById:id=>controls.get(id),body:new Element(),createElement:()=>new Element()};
  globalThis.window={innerWidth:1440};
  controls.get('field-note').hidden=true;
  return id=>controls.get(id);
}

test('keyboard and gamepad playthrough, both endings, camera and sound cues', () => {
  const ui=mount();
  let saved;
  globalThis.localStorage={getItem:()=>saved,setItem:(_,val)=>{saved=val;}};
  const residents = new Map(scenes.map(({id,drop:[x,z]})=>[id,{id,x:x+1,z:z-2,y:0,head:1.6}]));
  const camera=new THREE.PerspectiveCamera(56,16/9,.05,1000);
  const walker={worldPos:new THREE.Vector3(),lookDir:new THREE.Vector3(),active:true,suspendInput(){}};
  const offset=new THREE.Vector3(512,0,512);
  const engine={camera,worldRoot:{position:offset},post:{uniforms:{focusDistance:{value:2},focusBlend:{value:0},inspectionLens:{value:0}}}};
  const notes=[];
  const travel=(x,z,yaw)=>{
    walker.worldPos.set(x,1.65,z);
    camera.position.copy(walker.worldPos).add(offset);
    walker.lookDir.set(-Math.sin(yaw),0,-Math.cos(yaw));
  };
  const festival=buildFestival(()=>0,{addCylinder(){}});
  const create=()=>new Song({engine,walker,residents,audio:{pluck:n=>notes.push(n)},collision:{raycastCameraArm:()=>1},festival,travel});
  let story=create();
  function press(code){story.key({code,preventDefault(){}});}
  function play(s) {
    story.journal();
    press('Enter');
    assert.equal(story.open,false);
    assert.ok(story.talk());
    assert.equal(story.actor.id,s.id);
    story.gamepad('map_confirm');
    if(!s.notes)return;
    const before=notes.length;
    press('Digit1');
    assert.equal(story.played,'');
    for(let i=0;i<90;i++)story.update(.08,true);
    assert.deepEqual(notes.slice(before),s.notes);
    assert.ok(camera.fov<56);
    assert.ok(engine.post.uniforms.focusBlend.value>.5);
    assert.ok(engine.post.uniforms.inspectionLens.value>.04);
    assert.ok(engine.post.uniforms.focusDistance.value<1.8);
    press('Digit2');
    assert.equal(story.played,'');
    for (const n of s.notes)press('Digit'+n);
    assert.equal(story.lesson,null);
  }
  for(let i=0;i<3;i++) {
    play(scenes[i]);
    if(i)press('Escape');
    assert.equal(camera.fov,56);
    assert.equal(engine.post.uniforms.focusBlend.value,0);
    assert.equal(engine.post.uniforms.inspectionLens.value,0);
    assert.equal(saved,String(i+1));
  }
  story=create();
  assert.equal(story.stage,3);
  for(const [i,id] of Object.keys(endings).entries()) {
    play(scenes[3]);
    ui('responses').children[i].click();
    assert.equal(story.stage,id);
    assert.equal(restoreStage(saved),id);
    assert.equal(festival.group.children.filter(c=>c.name.startsWith('Theatre:dedication') && c.visible).length,1);
    assert.ok(festival.group.getObjectByName('Theatre:dedication-'+id).visible);
    festival.update(0,.1);
    assert.ok(festival.group.getObjectByName('Theatre:petals').visible);
    story.gamepad('close_modal');
    assert.equal(story.open,false);
    if (i===0) {
      story.journal();
      ui('responses').children[1].click();
      assert.equal(story.stage,3);
      story.close();
    }
  }
  story.stop(2);
  press('Enter');
  assert.equal(story.note.hidden,false);
  assert.deepEqual([walker.worldPos.x,walker.worldPos.z],[-49.5,-63.41]);
});

test('finite geometry and vertex-aligned data', () => {
  const light = readVisibility(new Uint8Array(readFileSync(new URL('../src/data/portrait_light.bin',import.meta.url))).buffer);
  assert.equal(light.size,8);
  const festival=buildFestival((x,z)=>x*.02-z*.08,{addCylinder(){}});
  const meshes = [sacredOlive(0,0)];
  festival.group.traverse(obj => { if (obj.isMesh) meshes.push(obj); });
  for(const m of meshes) {
    const g=m.geometry;
    for(const attr of Object.values(g.attributes)){
      assert.equal(attr.count,g.attributes.position.count);
      assert.ok(attr.array.every(Number.isFinite),m.name);
    }
    if (g.index) assert.ok(g.index.array.every(x=>x<g.attributes.position.count));
  }
});

test('returning to the theatre preserves the chosen dedication', () => {
  const festival = buildFestival(() => 0, { addCylinder() {} });
  const worldRoot = new THREE.Group();
  worldRoot.add(festival.group);
  const city = new AthensCityStreamer({ worldRoot });
  const visit = (x, z) => {
    city.update(new THREE.Vector3(x, 1.65, z), new THREE.Vector3(), new THREE.Vector3(), 1, .016);
    const offerings = [];
    worldRoot.traverseVisible(obj => {
      if (obj.name.startsWith('Theatre:offering-')) offerings.push(obj.name);
    });
    return offerings;
  };
  assert.deepEqual(visit(94, 104), []);
  for (const id of Object.keys(endings)) {
    festival.finish(id, false);
    assert.deepEqual(visit(-357, -470), []);
    assert.deepEqual(visit(94, 104), ['Theatre:offering-' + id]);
  }
});

test('museum visit, inspection by sight, photograph and camera restoration', () => {
  const ui = mount();
  const camera = new THREE.PerspectiveCamera(62, 4/3, .05, 1000);
  const engine = { camera, worldRoot:new THREE.Group(), post:{uniforms:{focusDistance:{value:2},focusBlend:{value:0},inspectionLens:{value:0}}} };
  const walker = {active:true,worldPos:new THREE.Vector3(),lookDir:new THREE.Vector3(),suspendInput(){}};
  const festival = { group:new THREE.Group(), finish(){} };
  const jar = new THREE.Mesh();
  jar.material.map = { image: { src:'hydria-250552.jpg' } };
  jar.position.set(221.995,.91,59.99);
  festival.group.add(jar);
  let clear = true;
  const story = new Song({
    engine, walker, festival, residents:new Map(), collision:{raycastCameraArm:()=>clear?1:.55},
    travel(x,z,yaw,pitch) {
      walker.worldPos.set(x,1.65,z);
      walker.lookDir.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
      camera.position.copy(walker.worldPos);
    }
  });
  const visit = () => ui('responses').children.find(el=>el.textContent.includes('painted water jar'));
  story.journal();
  assert.equal(visit(),undefined);
  festival.group.userData.hydria=jar.uuid;
  story.journal();
  visit().click();
  story.update(1,true);
  assert.equal(story.inspecting,jar);
  assert.equal(camera.fov,53);
  assert.ok(engine.post.uniforms.inspectionLens.value>.02);
  assert.equal(engine.post.uniforms.focusDistance.value,.557);
  assert.ok(camera.position.distanceTo(jar.position)<.85);
  story.confirm();
  assert.equal(ui('jar-photo').src,'hydria-250552.jpg');
  assert.equal(ui('source-photo').hidden,false);
  story.confirm();
  assert.equal(ui('source-photo').hidden,true);
  story.close();
  assert.equal(camera.fov,62);
  assert.equal(engine.post.uniforms.inspectionLens.value,0);
  clear=false;
  assert.equal(story.talk(),false);
  clear=true;
  story.update(.05,true);
  assert.match(ui('speak').textContent,/Inspect/);
  assert.ok(story.talk());
  story.confirm();
  story.gamepad('close_modal');
  assert.equal(ui('source-photo').hidden,true);
  walker.lookDir.negate();
  assert.equal(story.talk(),false);
});
