import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group, PerspectiveCamera, Vector3} from 'three/webgpu';
import {AthensCityStreamer} from '../src/streaming/city_streamer.js';
import {cityPopulation} from '../src/living/population.js';
import {buildFestival} from '../src/living/festival.js';
import {endings} from '../src/living/song.js';
import {Song} from '../src/ui/song.js';

// The production controller uses this DOM surface; every session gets a new
// document, world, camera and festival. Only the test's storage persists.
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
  }
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const controls=new Map([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  globalThis.document={getElementById:id=>controls.get(id),body:new Element(),createElement:()=>new Element()};
  globalThis.window={innerWidth:1440};
  controls.get('field-note').hidden=true;
  return id=>controls.get(id);
}

function session(query) {
  const mode=cityPopulation(new URLSearchParams(query));
  const ui=mount(), notes=[];
  const worldRoot=new Group();
  const festival=buildFestival(()=>0,{addCylinder(){}},null,null,mode);
  worldRoot.add(festival.group);
  const streamer=new AthensCityStreamer({worldRoot});
  const walker={active:true,worldPos:new Vector3(),lookDir:new Vector3(0,0,-1),suspendInput(){}};
  const song=new Song({engine:{camera:new PerspectiveCamera(56,16/9,.05,1000),worldRoot},
    walker,residents:new Map(),audio:{pluck:n=>notes.push(n)},collision:{raycastCameraArm:()=>1},
    festival,storyEnabled:mode.people});
  const visit=(x,z)=>{
    walker.worldPos.set(x,1.65,z);
    streamer.update(walker.worldPos,new Vector3(),new Vector3(),1,.016);
    const names=[];
    worldRoot.traverseVisible(object=>{
      if(object.name.startsWith('Theatre:offering-')) names.push(object.name);
    });
    return names;
  };
  const journal=()=>{song.journal();return ui('responses').children;};
  const buttons=()=>journal().map(el=>el.textContent);
  return {mode,ui,notes,festival,song,visit,journal,buttons};
}

// Seed completed saves, which the existing song.test.mjs reaches by playing
// the actual controller. Here prove each ending survives an intervening empty
// visit, fresh construction, theatre streaming out/in, and journal playback.
// This has no live browser, resident model, audio output or real walking.
test('both completed dedications survive fresh architecture-only and populated sessions',t=>{
  const prior=Object.fromEntries(['document','window','localStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  t.after(()=>{for(const [key,desc] of Object.entries(prior)){if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];}});
  for(const [id,ending] of Object.entries(endings)) {
    const storage=new Map([['athens.song.1',id]]), writes=[];
    globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>{writes.push([key,value]);storage.set(key,value);}};
    const initial=session('people=1');
    assert.equal(initial.song.stage,id);
    assert.deepEqual(initial.visit(94,104),['Theatre:offering-'+id]);
    initial.festival.update(0,.016);
    assert.equal(initial.festival.group.getObjectByName('Theatre:petals').visible,false);

    const recess=session('');
    assert.deepEqual(recess.mode,{people:false,animals:false});
    assert.equal(recess.song.stage,id);
    assert.equal(recess.song.tracking,false);
    assert.equal(recess.ui('objective').hidden,true);
    assert.deepEqual(recess.visit(94,104),[]);
    assert.deepEqual(recess.buttons(),['Explore three historical stops','Return to Athens']);
    assert.equal(recess.ui('scene-title').textContent,'Field notes');
    recess.song.close();
    assert.deepEqual(writes,[]);
    assert.equal(storage.get('athens.song.1'),id);

    const restored=session('people=1');
    assert.notEqual(restored.festival.group,initial.festival.group);
    assert.deepEqual(restored.mode,{people:true,animals:true});
    assert.equal(restored.song.stage,id);
    const expected=['Theatre:offering-'+id];
    assert.deepEqual(restored.visit(94,104),expected);
    assert.deepEqual(restored.visit(-357,-470),[]);
    assert.deepEqual(restored.visit(94,104),expected);
    restored.festival.update(0,.016);
    assert.equal(restored.festival.group.getObjectByName('Theatre:petals').visible,false);
    const buttons=restored.journal();
    assert.equal(restored.ui('scene-title').textContent,'A Song for Two');
    assert.ok(restored.ui('scene-line').textContent.includes(ending.title));
    assert.equal(buttons[0].textContent,'Hear the dedication');
    buttons[0].click();
    for(let i=0;i<100;i++)restored.song.update(.08,true);
    assert.deepEqual(restored.notes,ending.notes);
    restored.song.close();
    assert.deepEqual(writes,[]);
    assert.equal(storage.get('athens.song.1'),id);
  }
});
