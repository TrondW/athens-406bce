import test from 'node:test';
import assert from 'node:assert/strict';
import {voices} from '../src/sound/voices.js';
import {recordings} from '../src/sound/recordings.js';
import {take,PEAK} from '../src/sound/render.js';
import {room,rooms} from '../src/sound/rooms.js';
import {emitters} from '../src/sound/places.js';
import {enclosure,lost} from '../src/core/soundscape.js';
import {acts} from '../src/game/music.js';
import {lykos} from '../src/sound/music-voices.js';
import {Bank} from '../src/sound/bank.js';

test('every voice is sound: finite, never clipped, no clicks at the ends, takes differ',()=>{
  for(const v of Object.values(voices)){
    const a=take(v.id,0),x=a.chans[0];let p=0;for(const s of x){assert.ok(Number.isFinite(s),v.id);p=Math.max(p,Math.abs(s))}
    assert.ok(p<=PEAK+1e-6&&p>.02,v.id+' peak '+p);assert.ok(a.loud>-32&&a.loud<=-22.9,v.id+' loudness '+a.loud);
    if(v.loop){let near=0;for(let i=1;i<x.length;i++)near=Math.max(near,Math.abs(x[i]-x[i-1]));assert.ok(Math.abs(x[0]-x.at(-1))<=near+1e-6,v.id+' has a seam')}
    else assert.ok(Math.abs(x.at(-1))<.02,v.id+' ends in a click');
    if(v.n>1){const y=take(v.id,1).chans[0];let same=0,e=0,f=0;for(let i=0;i<Math.min(x.length,y.length);i++){same+=x[i]*y[i];e+=x[i]**2;f+=y[i]**2}assert.ok(same/Math.sqrt(e*f)<.97,v.id+' repeats itself')}
  }
});
test('places, scenes and recordings only name voices that exist',()=>{
  const all=emitters();for(const e of all){assert.ok(e.at.every(Number.isFinite)&&e.reach>0&&e.text,e.id);for(const id of e.say)assert.ok(voices[id],e.id+' '+id)}
  for(const [id] of Object.values(acts))assert.ok(voices[id]);for(const id of Object.keys(recordings))assert.ok(voices[id],id);assert.equal(lykos.length,5);
});
test('rooms: the lane, the court and the open are told apart',()=>{
  assert.equal(enclosure(Array(10).fill(99)),'open');assert.equal(enclosure([99,2,2,2,99,99,3,2,3,99]),'lane');assert.equal(enclosure(Array(10).fill(6)),'court');
  assert.equal(enclosure([99,20,24,25,99,20,99,99,99,99]),'square');assert.equal(enclosure([],{temple:true}),'temple');
  assert.ok(Math.abs(lost(6)-lost(3)+6)<.1);
  for(const id of Object.keys(rooms)){const r=room(id,16000);let e=0;for(const c of r.chans)for(const v of c)e+=v*v;assert.ok(Math.abs(e/2-1)<.01,id)}
});
test('the bank stays within its budget and lets old sounds go',()=>{
  const ctx={createBuffer:(c,n,sr)=>({duration:n/sr,getChannelData:()=>new Float32Array(n)})},bank=new Bank(ctx,{budget:4e6,sync:take});
  for(const v of Object.values(voices).slice(0,60))assert.ok(bank.get(v.id),v.id);
  assert.ok(bank.bytes<=4e6,String(bank.bytes));assert.ok(bank.stats.freed>0);assert.equal(bank.stats.errors.length,0);
});

test('one step, reported by the hero twice, is heard once; mute and unready are silent',async()=>{
  const {window}=globalThis;
  try{
    globalThis.window={};const {AthensAudioEngine}=await import('../src/core/athens_audio.js'),{emit}=await import('../src/game/bus.js');
    const audio=new AthensAudioEngine(),heard=[];emit('step',{surface:'stone',foot:'left',speed:1.4});          // before any gesture: nothing, no error
    audio.initialized=true;audio.offline=true;audio.ctx={currentTime:5};audio._scape={pos:{x:0,y:1.7,z:0},step:(x,y,z,o)=>heard.push(o.kind),shot(){},surface:k=>k};
    emit('step',{surface:'stone',foot:'left',speed:1.4});audio.playFootstep('stone',false,false);assert.deepEqual(heard,['stone']);
    audio.ctx.currentTime=6;audio.playFootstep('wood',false,false);assert.deepEqual(heard,['stone','wood']);
    audio.muted=true;audio.ctx.currentTime=7;emit('step',{surface:'stone',foot:'right',speed:1.4});assert.equal(heard.length,2);
  }finally{if(window===undefined)delete globalThis.window;else globalThis.window=window}
});

test('each fire of the city is heard once, soft and only near by; the oven behind a door gives way to a real one',async()=>{
  const {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshBasicMaterial}=await import('three');
  const {findFires}=await import('../src/core/night-lights.js'),{declareRole}=await import('../src/core/roles.js');
  const {Soundscape,FIRES}=await import('../src/core/soundscape.js');
  const root=new Group(),flame=(x,z,h,parent=root)=>{const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
    g.setAttribute('fireSeat',new Float32BufferAttribute([0,1,0,h,0,1,0,h,0,1,0,h],4));const m=new Mesh(g,new MeshBasicMaterial());m.position.set(x,10,z);parent.add(m)};
  const temple=declareRole(new Group(),{fires:'apart'}),cart=declareRole(new Group(),{fires:'apart'});root.position.set(-300,0,70);root.add(temple,cart);
  const door=emitters().find(e=>e.fire);                       // an oven only imagined
  flame(0,0,1);flame(1.4,0,.8);flame(40,0,.1);flame(80,0,.8,temple);flame(120,0,.8,cart);flame(door.at[0]+1,door.at[1],.8);
  for(let i=0;i<9;i++)flame(500+4*i,3000,.8);
  const all=(rooms,skip=[])=>{const g=findFires(root,{rooms,skip});let r;while(!(r=g.next()).done);return r.value};
  assert.equal(all(false).length,13);assert.equal(all(true,[cart]).length,14);
  const s=Object.assign(Object.create(Soundscape.prototype),{audio:{people:true,animals:true,world:{fires:{root,skip:[cart]}}}}),filing=s._file();while(!filing.next().done);
  assert.equal(s.fires.length,12);assert.equal(new Set(s.fires.map(e=>e.id)).size,12);    // one altar, one lamp left out, one cart left out
  for(const e of s.fires)assert.ok(e.reach>=11&&e.reach<=15.5&&e.db<=-31&&e.db>=-40&&e.say[0]==='fire'&&voices.fire.loop,e.id);
  const heard=new Set([...s.cells.values()].flat());assert.ok(!heard.has(door));assert.equal([...heard].filter(e=>e.id===s.fires[0].id).length,1);
  assert.ok(FIRES<=5);
});
test('the great halls have their own echo, the temples are indoors and the stoas are not',async()=>{
  const {hallAt,buildings}=await import('../src/sound/halls.js');
  const at=(id,u,v)=>{const b=buildings().find(b=>b.id===id);return hallAt(b.x+u*b.cos+v*b.sin,b.z-u*b.sin+v*b.cos)};
  for(const [id,u,v,kind,shut] of [['hephaisteion',0,0,'temple',true],['hephaisteion',0,8,'stoa',false],['erechtheion',0,2,'temple',true],['artemis_agrotera',0,-1,'temple',true],
    ['stoa_zeus',0,0,'stoa',false],['stoa_zeus',-16,8,'stoa',false],['royal_stoa',0,0,'stoa',false],['stoa_poikile',10,0,'stoa',false],['south_stoa_i',0,4,'stoa',false],['south_stoa_i',-21,-4,'room',true],
    ['new_bouleuterion',0,0,'hall',true],['old_bouleuterion_metroon',0,8,'hall',true],['tholos',3,3,'hall',true],['propylaea',-19,14,'room',true],['propylaea',0,0,'stoa',false],['odeion_pericles',0,31,'stoa',false],['brauroneion',5,0,'stoa',false]]){
    const r=at(id,u,v);assert.equal(r?.kind,kind,id);assert.equal(r.shut,shut,id);assert.ok(rooms[r.kind]);
  }
  assert.equal(at('hephaisteion',6,0),null);assert.equal(at('tholos',7,7),null);assert.equal(at('stoa_zeus',0,9),null);assert.equal(hallAt(-345,-425),null);
});
test('a floor is heard for what it is made of',async()=>{
  const {BoxGeometry,Mesh,MeshBasicMaterial}=await import('three'),{Ground,standable}=await import('../src/world/ground.js'),{declareFinish}=await import('../src/materials/finish.js');
  const g=new Ground({terrain:()=>10}),lay=(x,kind,tread)=>{const m=new Mesh(new BoxGeometry(4,.4,4),declareFinish(new MeshBasicMaterial(),{kind}));m.position.set(x,10.2,0);m.updateMatrixWorld();standable(m);if(tread)m.userData.tread=tread;g.addMesh(m)};
  lay(0,'marble');lay(10,'earth');lay(20,'wood');lay(30,'street');lay(40,'plaster','clay');g.add('deck','mole',x=>x>100?x>110?10:12:null);
  assert.deepEqual([0,10,20,30,40,50,105,120].map(x=>g.underfoot(x,0)),['stone','clay','wood',null,'clay',null,'stone',null]);
  const {Soundscape}=await import('../src/core/soundscape.js'),s=Object.assign(Object.create(Soundscape.prototype),{audio:{},water:99});
  // On the clay of the stoas a step is dull, though the square round them is gravel.
  assert.deepEqual(['clay','stone','wood','dirt','interior'].map(k=>s.surface(k,-345,-425)),['dirt','stone','wood','gravel','dirt']);
  s.temple=true;assert.equal(s.surface('interior',0,0),'stone');
});
test('muted or hidden, the sound stands still, and only a visible page with sound on wakes it',async()=>{
  const {window}=globalThis,own=Object.getOwnPropertyDescriptor(globalThis,'document');
  try{
    globalThis.window={addEventListener(){},removeEventListener(){}};let change;const page={hidden:false,addEventListener:(n,f)=>{change=f}};
    Object.defineProperty(globalThis,'document',{value:page,configurable:true});
    const {AthensAudioEngine}=await import('../src/core/athens_audio.js'),audio=new AthensAudioEngine();audio.supported=true;audio._bindUnlockGestures();
    const g={value:1,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}},ctx=audio.ctx={currentTime:1,state:'running',suspend:async()=>{ctx.state='suspended'},resume:async()=>{ctx.state='running'}};
    audio.initialized=true;audio._masterGain={gain:g};let ticks=0;audio._scape={update(){ticks++}};audio.music={update(){}};audio.bank={ask(){}};
    const step=()=>{audio._lastUpdateMs=-1e9;audio.update({x:0,y:0,z:0},{x:0,z:-1})};
    step();assert.equal(ticks,1);
    page.hidden=true;change();assert.equal(ctx.state,'suspended');step();assert.equal(ticks,1);
    audio.setMuted(true);assert.equal(g.value,0);audio.setMuted(false);assert.equal(ctx.state,'suspended');       // switched on behind the visitor's back: still nothing
    page.hidden=false;change();assert.equal(ctx.state,'running');step();assert.equal(ticks,2);
    audio.setMuted(true);step();assert.equal(ticks,2);await new Promise(r=>setTimeout(r,560));assert.equal(ctx.state,'suspended');
    page.hidden=true;change();page.hidden=false;change();assert.equal(ctx.state,'suspended');
    audio.setMuted(false);assert.equal(ctx.state,'running');
  }finally{if(window===undefined)delete globalThis.window;else globalThis.window=window;if(own)Object.defineProperty(globalThis,'document',own);else delete globalThis.document}
});
test('beside a fire it crackles, a street away it does not; a cella rings and its marble floor is stone',async()=>{
  const {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshBasicMaterial}=await import('three'),{Soundscape,FIRES}=await import('../src/core/soundscape.js');
  const root=new Group(),flame=(x,z)=>{const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));g.setAttribute('fireSeat',new Float32BufferAttribute([0,1,0,.8,0,1,0,.8,0,1,0,.8],4));const m=new Mesh(g,new MeshBasicMaterial());m.position.set(x,0,z);root.add(m)};
  flame(-464,-454);for(let i=0;i<8;i++)flame(3000+4*i,-3000);
  const param=()=>({value:0,setTargetAtTime(v){this.value=v}}),made=[],node=()=>{const n={gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),positionX:param(),positionY:param(),positionZ:param(),connect(){},disconnect(){},start(){n.on=true},stop(){n.on=false}};made.push(n);return n};
  const ctx={currentTime:0};for(const k of ['Gain','BiquadFilter','Panner','BufferSource','Convolver'])ctx['create'+k]=node;
  const buffer={duration:8},steps=[],audio={ctx,people:false,animals:false,offline:true,bank:{get:id=>({buffer,loud:-25,id}),room:(id,go)=>go(buffer)},_bus:node,_masterGain:node(),_createPanner:node,surfaceAt:()=>'stone',
    world:{fires:{root,skip:[]},rooms:()=>[{spec:{name:'smithy'},fire:{x:3500,y:1,z:-3000}},{spec:{name:'dark'},fire:null}]}};
  const s=new Soundscape(audio,()=>0),stand=(x,z)=>{for(let i=0;i<40;i++){ctx.currentTime+=.1;s.update({x,y:1.7,z},{x:0,z:-1},{hour:17})}return [...s.live.values()].filter(c=>c.e.fire)};
  let f=stand(-464.7,-457);assert.equal(f.length,1);assert.equal(f[0].source.loop,true);assert.ok(f[0].source.on);assert.equal(f[0].wall,0);assert.equal(s.kind,'temple');assert.equal(s.surface('interior',0,0),'stone');
  const close=f[0].gain.gain.value;assert.ok(close>.005&&close<.2,String(close));
  f=stand(-464.7,-425);assert.equal(f.length,0);assert.equal(s.fading.length,0);assert.notEqual(s.kind,'temple');
  for(let i=0;i<20;i++){ctx.currentTime+=.1;s.update({x:-464.7,y:40,z:-457},{x:0,z:-1},{hour:17,high:35})}assert.equal(s.temple,false,'over the roof is not indoors');
  assert.equal(stand(3014,-3003).length,FIRES);assert.deepEqual(stand(3502,-3001).map(c=>c.e.id),['room-hearth/smithy']);
  s.shot=id=>steps.push(id);s.step(0,0,0,{});assert.match(steps[0],/^step-stone/);s.close();
});
