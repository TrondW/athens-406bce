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
  const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueCurveAtTime(c){this.value=Math.max(...c)}}),made=[],node=()=>{const n={gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),positionX:param(),positionY:param(),positionZ:param(),connect(){},disconnect(){},start(){n.on=true},stop(t){if(!(t>ctx.currentTime))n.on=false}};made.push(n);return n};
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

// ---- the desk, the player, the cues ----
const param=(v=0)=>({value:v,setTargetAtTime(x){this.value=x},setValueAtTime(x){this.value=x},setValueCurveAtTime(c){this.curve=c}});
function studio(){
  const made=[],node=kind=>()=>{const n={kind,gain:param(1),frequency:param(),Q:param(),pan:param(),playbackRate:param(1),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),to:[],connect(x){this.to.push(x);return x},disconnect(){},start(t,o){n.at=t;n.from=o},stop(t){n.end=t},addEventListener(){}};made.push(n);return n};
  const ctx={currentTime:10,state:'running',destination:{}};for(const k of ['Gain','BiquadFilter','StereoPanner','BufferSource','DynamicsCompressor','WaveShaper'])ctx['create'+k]=node(k);return {ctx,made};
}
test('the desk: each slider moves its group and that group\'s echo; under talk the city steps back; nothing clips at the end',async()=>{
  const {Desk,DUCK,ceiling}=await import('../src/sound/desk.js'),{ctx,made}=studio(),mix={ambience:1,voices:1,steps:1,music:1},d=new Desk(ctx,{},mix),v=n=>[d.bus(n).gain.value,d.send(n).gain.value];
  for(const n of ['ambience','voices','steps','things','music','interface'])assert.deepEqual(v(n),[1,1],n);
  d.duck('talk',true);const db=n=>20*Math.log10(v(n)[0]);for(const n of ['ambience','voices','steps','things'])assert.ok(Math.abs(db(n)-DUCK.talk[n])<.01,n);assert.ok(db('voices')<=-6&&db('ambience')<=-4,'the crowd makes room for words');assert.deepEqual(v('interface'),[1,1]);
  d.duck('talk',false);assert.deepEqual(v('voices'),[1,1]);mix.voices=0;mix.ambience=.5;d.set();assert.deepEqual(v('voices'),[0,0]);assert.deepEqual(v('things'),[0,0]);assert.deepEqual(v('ambience'),[.5,.5]);assert.deepEqual(v('steps'),[1,1]);assert.deepEqual(v('interface'),[1,1]);
  ceiling(ctx,ctx.createGain(),ctx.destination);const curve=made.find(n=>n.kind==='WaveShaper').curve;assert.ok(Math.max(...curve)<=.931&&Math.min(...curve)>=-.931);for(let i=1;i<curve.length;i++)assert.ok(curve[i]>=curve[i-1]);
});
test('every cue, every scene sound and every sound of the trades exists; an unknown name is silence',async()=>{
  const {cue,names,count}=await import('../src/life/hud/cues.js'),story=await import('../src/game/story-sounds.js'),works=await import('../src/life/trades/works/sound.js'),sets=await import('../src/life/sets/sound.js'),{readFileSync}=await import('node:fs');
  const heard=[],on=[],audio={ready:true,ctx:{currentTime:0},thing(id,o){heard.push([id,o]);return true},sustain(id,o){on.push(id);return {set(){},stop(){}}},again(id){on.push(id);return {stop(){}}}};
  const all=(f,list,what)=>{for(const n of list){heard.length=0;f(n);assert.ok(heard.length>0,what+' '+n+' is silent');for(const [id,o] of heard){assert.ok(voices[id],what+' '+n+' wants '+id);assert.ok(Number.isFinite(o.db)&&o.db<=-19&&o.db>=-60,what+' '+n+' '+o.db)}}};
  all(n=>assert.equal(cue(audio,n),true),names,'cue');
  for(const n of ['splash','wade','stroke','jostle','jar-rock','jar-fall','jar-break-small','jar-break-large','jar-roll','coin-found','touch','coin','cloth','papyrus','pen','wood','clay','metal','bell','water','leaves','pebble','creak','door','fire'])assert.ok(names.includes(n),n);
  heard.length=0;for(const n of ['nothing','constructor','__proto__',undefined])assert.equal(cue(audio,n),false);assert.equal(heard.length,0);assert.equal(cue(null,'touch'),false);assert.equal(cue({},'touch'),false);
  cue(audio,'splash',{at:[1,2,3],hard:.5});assert.deepEqual(heard.at(-1)[1].at,[1,2,3]);cue(audio,'coin',{at:.3,big:2.4});assert.equal(heard.at(-1)[0],'coin-big');assert.equal(heard.at(-1)[1].delay,.3);
  const used=(file,re)=>[...new Set([...readFileSync(new URL('../src/'+file,import.meta.url),'utf8').matchAll(re)].map(m=>m[1]))];
  all(n=>story.play(audio,n),used('game/story-sounds.js',/^\s+(?:.*,)?([a-z0-9]+):\['[a-z0-9-]+',-/gm).concat(['oar','breath','knock','hinge0','hinge1','hinge2','hand','handdeep','wood','toss','gust','dip','pourin','slop','squelch','snap','vent']),'scene');
  all(n=>works.play(audio,n,.4),['tick','chip','bronze','dull','hiss','oar','off','step','sack','pebble','spill','wood','green','vent','crack','creak','drip','dip','cut','brush','loaf','peel','good','end'],'work');all(n=>works.play(audio,n,3),['pipe','shed'],'work');
  all(n=>sets.sound(audio,n,{hz:220}),['pipe','voice','stamp','clap','drink','trumpet'],'set');for(const id of ['pipe-note','sung-note','salpinx','warp-note'])assert.ok(voices[id].note>0,id);
  story.sea(audio);story.crowd(audio).level(.5);story.singing(audio);for(const o of [{low:420,q:.8},{low:240},{low:190},{low:1500,q:2.4,pink:false},{low:900},{low:1300,q:2.3,pink:false}])works.going(audio,o);const l=story.firstLight(audio);heard.length=0;for(let t=0;t<40;t+=.1)l.update(.1,.7);for(const [id] of heard)assert.ok(voices[id],id);for(const n of ['wave','gull','axe','caller'])assert.ok(heard.some(h=>h[0]===n),n);for(const id of on)assert.ok(voices[id],id);
  assert.equal(count(audio,{owl:1,obol:3},()=>{},()=>{}).length,4);
});
test('nothing in the game goes past the mixing desk',async()=>{
  const {readdirSync,readFileSync}=await import('node:fs'),root=new URL('../src/',import.meta.url),bad=[];
  const walk=d=>{for(const e of readdirSync(new URL(d,root),{withFileTypes:true})){const f=d+e.name;if(e.isDirectory())walk(f+'/');else if(/\.js$/.test(e.name)&&!/^(core\/(athens_audio|soundscape)|game\/music|sound\/)/.test(f)&&/createOscillator|createBufferSource|_masterGain/.test(readFileSync(new URL(f,root),'utf8')))bad.push(f)}};
  walk('');assert.deepEqual(bad,[]);
});
test('a small sound plays its own voice at the asked loudness, and one that comes too late is dropped',async()=>{
  const {window}=globalThis;try{globalThis.window={};
    const {AthensAudioEngine}=await import('../src/core/athens_audio.js'),{Desk}=await import('../src/sound/desk.js'),{ctx,made}=studio(),a=new AthensAudioEngine();
    let have=true;const late=[];Object.assign(a,{initialized:true,ctx,desk:new Desk(ctx,{},a.mix),bank:{get:id=>have?{buffer:{duration:1},loud:-23}:null,when:(id,go)=>late.push(go)}});
    const sources=()=>made.filter(n=>n.kind==='BufferSource');assert.equal(a.thing('no-such-thing'),false);assert.equal(a.thing('constructor'),false);assert.equal(sources().length,0);
    assert.equal(a.thing('clay',{db:-29}),true);assert.equal(sources().length,1);const g=sources()[0].to[0];assert.ok(Math.abs(20*Math.log10(g.gain.value)+6)<.01);
    a.thing('pipe-note',{hz:392*1.5,long:.3});assert.equal(sources()[1].playbackRate.value,1.5);assert.ok(sources()[1].end>10.3);
    for(let i=0;i<60;i++)a.thing('coin');assert.ok(sources().length<=24,'no pile-up: '+sources().length);
    have=false;a._small=0;assert.equal(a.thing('wood'),true);assert.equal(late.length,1);a.muted=true;assert.equal(a.thing('wood'),false);
  }finally{if(window===undefined)delete globalThis.window;else globalThis.window=window}
});
test('what goes on for minutes is woven, not looped: no second returns within two minutes, and the seams keep the loudness',async()=>{
  const {Weave}=await import('../src/sound/weave.js'),HZ=50,LONG=130;
  // The loudness of the sound in three bands, fifty times a second.
  const bands=id=>{const {chans,sr}=take(id,0),x=chans[0],n=Math.floor(x.length/sr*HZ),out=[];for(const [a,b] of [[.02,.12],[.2,.5]]){let p=0,q=0;const e=new Float32Array(n);for(let i=0;i<x.length;i++){p+=(x[i]-p)*b;q+=(x[i]-q)*a;const j=Math.floor(i/sr*HZ);if(j<n)e[j]+=(p-q)**2}out.push(e.map(v=>v/(sr/HZ)))}return out};
  const again=e=>{const m=e.reduce((a,b)=>a+b)/e.length,x=e.map(v=>v-m),v=x.reduce((a,b)=>a+b*b,0)/x.length;let top=0,at=0;for(let lag=2*HZ;lag<75*HZ;lag+=2){let c=0;const k=x.length-lag;for(let i=0;i<k;i++)c+=x[i]*x[i+lag];c/=k*v;if(c>top){top=c;at=lag/HZ}}return [top,at]};
  let seed=7;const random=Math.random;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  try{for(const id of ['wind','market','cicadas','rain-earth','surf','assembly']){
    const b=bands(id),dur=b[0].length/HZ,{ctx,made}=studio(),w=new Weave({get:()=>({buffer:{duration:dur},loud:-23})},ctx,id,{});ctx.currentTime=0;for(let t=0;t<LONG;t+=.1){ctx.currentTime=t;w.tick(t)}
    const pieces=made.filter(n=>n.kind==='BufferSource');assert.ok(pieces.length>12,id);let sum=new Float32Array(LONG*HZ),power=new Float32Array(LONG*HZ),loop=new Float32Array(LONG*HZ);
    for(const n of pieces){assert.ok(n.loop);const g=n.to[0].gain;void g}
    // Play the plan: each piece with its ends, over each other.
    for(const n of pieces){const {at,from,end}=n,long=end-at-.03,x=Math.min(2,long*.4),r=n.playbackRate.value;for(let i=Math.ceil(at*HZ);i<Math.min(sum.length,(at+long)*HZ);i++){const t=i/HZ-at,k=Math.min(1,t/x,(long-t)/x),amp=Math.sin(Math.max(0,k)*Math.PI/2)**2,j=Math.floor(((from+t*r)%dur)*HZ);sum[i]+=amp*(b[0][j]+b[1][j]);power[i]+=amp}}
    for(let i=0;i<loop.length;i++){const j=i%b[0].length;loop[i]=b[0][j]+b[1][j]}
    const cut=sum.slice(3*HZ,-3*HZ),[plain]=again(loop),[top,at]=again(cut);assert.ok(plain>.95,id+': the test would find a loop '+plain);assert.ok(top<.6,id+' returns after '+at+' s: '+top.toFixed(2));
    const p=power.slice(3*HZ,-12*HZ);assert.ok(Math.min(...p)>.6&&Math.max(...p)<1.5,id+' has holes or lumps '+Math.min(...p).toFixed(2)+' '+Math.max(...p).toFixed(2));
  }}finally{Math.random=random}
});
test('a lane is a lane though its ends are not far; the sound of a step begins with the foot',()=>{
  assert.equal(enclosure([1.6,1.98,5.2,5.2,1.98,1.6,1.98,5.2,5.2,1.98]),'lane');assert.equal(enclosure([2.5,3.1,8.1,8.1,3.1,2.5,3.1,8.1,8.1,3.1]),'lane');
  for(const v of Object.values(voices))if(/^step-/.test(v.id))for(let i=0;i<v.n;i++){const {chans,sr}=take(v.id,i),x=chans[0];let p=0;for(const s of x)p=Math.max(p,Math.abs(s));let at=0;while(Math.abs(x[at])<p*.2)at++;assert.ok(at/sr<.03,v.id+'/'+i+' comes '+(at/sr*1000).toFixed(0)+' ms late')}
});
test('in a crowd, one who falls silent does not drag the others with him: the square never goes quiet',async()=>{
  const {Soundscape,LIMIT}=await import('../src/core/soundscape.js');
  const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},setValueCurveAtTime(){}}),node=()=>({gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),positionX:param(),positionY:param(),positionZ:param(),connect(){},disconnect(){},start(){},stop(){}});
  const ctx={currentTime:0};for(const k of ['Gain','BiquadFilter','Panner','BufferSource','Convolver'])ctx['create'+k]=node;
  const buffer={duration:3},audio={ctx,people:false,animals:false,offline:true,bank:{get:id=>({buffer,loud:-25,id}),room:(id,go)=>go(buffer)},_bus:node,_masterGain:node(),_createPanner:node,surfaceAt:()=>'stone'};
  const s=new Soundscape(audio,()=>0),crowd=Array.from({length:60},(_,i)=>({id:'p'+i,text:'A man',group:'voices',at:[0,0,1.6],reach:60,db:-26,way:'once',say:['talk-man'],every:[1,3]}));
  // Sixty people wander, so that now this one and now that one is among the nearest.
  s._moving=(pos,t)=>{crowd.forEach((e,i)=>{const r=6+5*Math.sin(t*.5+i*2.4),u=i*.7;e.at[0]=Math.cos(u)*r;e.at[1]=Math.sin(u)*r});return crowd};
  let least=99,most=0;for(let i=0;i<600;i++){ctx.currentTime+=.1;s.update({x:0,y:1.7,z:0},{x:0,z:-1},{hour:11});if(i>30){least=Math.min(least,s.live.size);most=Math.max(most,s.count())}}
  assert.ok(least>=8,'only '+least+' are left at the worst moment');assert.ok(most<=LIMIT,'channels '+most);s.close();
});
test('music: silence under talk, one piece at a time, moments that ask for their own piece, nightfall once',async()=>{
  const {Music}=await import('../src/game/music.js'),{emit}=await import('../src/game/bus.js'),{ctx,made}=studio(),played=[];ctx.currentTime=0;
  const node=()=>ctx.createGain(),a={ctx,bank:{ask(){},get:id=>(played.push(id),{buffer:{duration:9},loud:-23})},_bus:node,_send:node,desk:{duck(){}}},m=new Music(a),go=(t0,t1,hour)=>{for(let t=t0;t<t1;t+=.5){ctx.currentTime=t;m.update(t,{hour:typeof hour==='function'?hour(t):hour})}};
  try{
    emit('quest',{id:'bier',state:'begin'});go(0,12,10);assert.deepEqual(played,['sorrow']);m.stop();emit('life:home',{kind:'stands'});go(12,20,10);assert.equal(played.at(-1),'house');m.stop();
    emit('quest',{id:'h-ruin',state:'done'});emit('talk',{on:true});go(20,40,10);assert.equal(played.length,2,'not under talk');emit('talk',{on:false});
    go(100,160,t=>20.4+(t-100)/100);assert.equal(played.at(-1),'night');const n=played.length;m.stop();go(160,200,t=>20.4+(t-160)/100);assert.equal(played.length,n,'once a night');
    m.rare=1e9;go(200,230,12);go(230,260,23);assert.equal(played.length,n,'not when the clock is only set');for(const id of played)assert.ok(voices[id]);
    const gaps=[];for(let i=0;i<40;i++){m.rare=null;m.playing=m.due=null;m.update(1000,{hour:12});gaps.push(m.rare-1000)}assert.ok(Math.min(...gaps)>=240,'long silences');
  }finally{m.close()}
});
