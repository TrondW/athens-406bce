import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Texture,TextureLoader} from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensLivingProps} from '../src/city/athens_living_props.js';
import {marketAnimals,wayMarkers} from '../src/city/market-pitches.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {AthensAudioEngine} from '../src/core/athens_audio.js';
import {buildFestival} from '../src/living/festival.js';
import {cityPopulation} from '../src/living/population.js';
import {packDonkey,handbarrow} from '../src/living/market-stock.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {Song} from '../src/ui/song.js';

test('a people-free visit with animals keeps their grounding and the solid market',()=>{
  const livingProps=new Group();
  let floor;
  livingProps.userData.regroundAnimals=height=>{floor=height};
  const quiet=buildAthensCrowds(null,{livingProps},{people:false,animals:true});
  assert.equal(quiet.citizenCount,0);
  assert.equal(quiet.group.children.length,0);
  assert.equal(quiet.residents.size,0);
  assert.equal(quiet.walkableHeightAt,floor);
  assert.equal(typeof floor,'function');
  const {marketStalls,herms}=quiet.group.userData.streetObstacleColliders;
  assert.ok(marketStalls.length>0 && herms.length>0);
  quiet.stepResidents();
  quiet.prepareCrowdView();
});

test('the pulled-back camera needs no character model in architecture mode',()=>{
  const walker=Object.create(StreetWalkerController.prototype);
  Object.assign(walker,{showAvatar:false,thirdPerson:false,_avatarGroup:null,yaw:0,active:false,
    _buildProtagonistAvatar(){throw Error('Unexpected avatar')}});
  assert.equal(walker.setThirdPerson(true),true);
  assert.equal(walker._avatarGroup,null);
  assert.equal(walker.setThirdPerson(false),false);
});

test('the field journal leaves every saved story stage alone',()=>{
  for(const stage of [0,1,2,3,'sisters','patron']){
    const story=Object.create(Song.prototype);
    let actions;
    Object.assign(story,{stage,storyEnabled:false,festival:{},residents:new Map(),
      page(_label,title,_line,buttons){
        assert.equal(title,'Field notes');
        actions=buttons.map(([name])=>name);
      }});
    story.journal();
    assert.deepEqual(actions,['Explore three historical stops','Return to Athens']);
    assert.equal(story.stage,stage);
  }
});

test('story restores both layers and either can be selected independently',()=>{
  const mode=query=>cityPopulation(new URLSearchParams(query));
  assert.deepEqual(mode(''),{people:false,animals:false});
  assert.deepEqual(mode('people=0'),{people:false,animals:false});
  assert.deepEqual(mode('animals=1'),{people:false,animals:true});
  assert.deepEqual(mode('people=1'),{people:true,animals:true});
  assert.deepEqual(mode('people=1&animals=0'),{people:true,animals:false});
});

test('quiet streets keep pottery, pasture, the jar visit and solid carts without animal loads or blockers',async t=>{
  const population=cityPopulation(new URLSearchParams());
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(
    url instanceof URL?url:new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const requests=[];
  t.mock.method(GLTFLoader.prototype,'load',(url,ready)=>{
    requests.push(url);
    ready({scene:new Group()});
  });
  const props=offlineMonument(()=>buildAthensLivingProps(buildAthensRoadsAndWaterworks(),population));
  assert.equal(props.userData.regroundAnimals,undefined);
  assert.ok(requests.some(url=>url.endsWith('/grass_medium_02.glb')));
  const names=[];
  props.traverse(o=>names.push(o.name));
  for(const name of ['tripods:broken-amphora-and-sherds','tripods:clustered-street-straw','athens-supply-cart-timber'])
    assert.ok(names.some(key=>key.startsWith(name)),name);
  assert.ok(!names.some(key=>/^animals:|soaring-mediterranean-birds/.test(key)));

  const city=new AthensCollisionWorld();
  city.populateMonumentsAndProps(population);
  const {group}=buildAthensCrowds(null,{livingProps:props},population);
  const obstacles=group.userData.streetObstacleColliders;
  city.populateStreetObstacles(obstacles);
  const marker=({x,z})=>obstacles.herms.some(([cx,cz])=>cx===x&&cz===z);
  assert.ok(wayMarkers.every(marker));
  assert.ok(!Object.values(marketAnimals).some(marker));
  const hit=({x,z})=>city.resolveCapsule(x,z,heightAt(x,z)+.09,.1).hitTag;
  assert.equal(hit(packDonkey),null);
  assert.equal(hit(handbarrow),'prop:cart');

  const {window}=globalThis;
  try{
    globalThis.window={Image:class {}};
    t.mock.method(TextureLoader.prototype,'load',(_url,ready)=>{
      const texture=new Texture();
      ready?.(texture);
      return texture;
    });
    const festival=buildFestival(heightAt,city,null,props.userData.tripodsGround,population);
    await festival.ready;
    festival.update(0,.016);
    assert.ok(festival.group.getObjectByName('Orpheus Painter:hydria'));
    assert.ok(festival.group.getObjectByName('Tripods:street-olive'));
    assert.equal(festival.group.getObjectByName('Market:goat'),undefined);
    assert.deepEqual(requests.filter(url=>/\/animals\/|kid\.glb/.test(url)),[]);
  }finally{
    if(window===undefined)delete globalThis.window;
    else globalThis.window=window;
  }
});

test('a city without people or animals has no voices, barks or cicadas',()=>{
  // The full engine on a stand-in for the browser's audio.
  const {window}=globalThis;
  try{
    globalThis.window={};const asked=new Set();
    const param=()=>({value:0,setTargetAtTime(){},cancelScheduledValues(){},setValueCurveAtTime(){}});
    const node=()=>({gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),positionX:param(),positionY:param(),positionZ:param(),connect(){},disconnect(){},start(){},stop(){}});
    for(const mode of ['','animals=1','people=1','people=1&animals=0']){
      const options=cityPopulation(new URLSearchParams(mode));asked.clear();
      const context={sampleRate:1000,state:'running',currentTime:0,createBuffer:(_,n)=>({duration:n/1000,getChannelData:()=>new Float32Array(n)})};
      for(const k of ['Gain','BiquadFilter','BufferSource','Convolver','Panner','StereoPanner','DynamicsCompressor'])context['create'+k]=node;
      const audio=new AthensAudioEngine(options);
      audio.supported=true;audio.offline=true;audio.ground=()=>0;audio.sync=(id,_i,room)=>{if(id)asked.add(id);return {sr:1000,chans:[new Float32Array(3000)],loud:-23}};
      audio._initGraph({context});assert.ok(audio.initialized);
      for(let i=0;i<120;i++){context.currentTime+=.1;audio.update({x:-340,y:1.7,z:-440},{x:0,z:-1},{solarHour:10})}
      const has=(...ids)=>ids.some(id=>asked.has(id));
      assert.ok(asked.has('wind'));
      assert.equal(has('market','talk-man','bronze','hawker','chisel'),Boolean(options.people),mode);
      assert.equal(has('cicadas','sparrows','bell','swallows'),Boolean(options.animals),mode);
      audio._scape.close();audio.music.close();
    }
  }finally{
    if(window===undefined)delete globalThis.window;
    else globalThis.window=window;
  }
});
