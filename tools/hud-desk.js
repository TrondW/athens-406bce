// The whole interface with nothing behind it. window.HUD:
//   xp, map, walker, story()      the real objects (src/ui, src/game/story-mode.js)
//   play(how)   start the story: 'begin', 'continue', or an act's number
//   at(x,z,yaw) stand somewhere; tick(s) let seconds pass; key(code), up(code), pad(act,way)
//   device('gamepad'|'keyboard'|'touch')
import * as THREE from 'three/webgpu';
import {Experience} from '../src/ui/experience.js';
import {Atlas} from '../src/ui/atlas.js';
import {tour} from './hud-tour.js';
import {session} from '../src/core/session.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
await loadAthensTerrain();
const yes=()=>{},none={hitCount:0,x:0,z:0};
const cam=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.1,9000);
const people=new Map();
globalThis.__CAST={people,life:{people:[]},
  has:id=>people.has(id),head:id=>{const p=people.get(id)?.p;return p?{x:p.x,z:p.z,y:1.6,yaw:p.yaw??0}:{x:null}},
  place(id,p){people.set(id,{p:{...p,y:0}})},remove(id){people.delete(id)},clear(){people.clear()},walk(id,pts,o){const p=people.get(id)?.p;if(p){[p.x,p.z]=pts.at(-1)}setTimeout(()=>o?.then?.(),0)},
  ground:()=>0,update:yes,clip:yes,look:yes,stay:yes,follow:yes,prepare:yes,showAll:yes,clearView:yes,say:yes,speak:yes};
let hour=9,device='keyboard';
const walker={active:true,worldPos:new THREE.Vector3(-616,1.6,-786),lookDir:new THREE.Vector3(0,0,-1),velocity:new THREE.Vector3(),yaw:0,pitch:0,_codes:new Set(),keys:new Set(),_prevPadButtons:{},playerRadius:.3,playerHeight:1.7,baseFov:56,thirdPerson:true,_shoulderSide:1,_feetY:0,
  get activeInputDevice(){return device},pointerLocked:false,hero:null,getLookTarget:()=>null,_groundYAt:()=>0,suspendInput(){this._codes.clear()},releasePointerLock:yes,startView:yes,setThirdPerson:yes,toggleThirdPerson:yes,toggle:yes,_setInputDevice:yes,onInputDeviceChange(f){this.dev=f},
  enterAt(x,z,yaw,pitch=0){this.worldPos.set(x,1.6,z);this.yaw=yaw;this.pitch=pitch;this.face()},face(){this.lookDir.set(-Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch))},_onInteract:()=>false,_actBufferTimer:0,_act(){return this._onInteract()!==false},interact(){this._actBufferTimer=this._act()?0:.12}};
const engine={camera:cam,worldRoot:new THREE.Group(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z],localToWorldXZ:(x,z)=>[x,z]},renderer:{domElement:document.querySelector('canvas.scene'),setPixelRatio:yes,getPixelRatio:()=>1,setSize:yes},resize:yes,addWorld:yes,removeWorld:yes,dateSpec:{month:8,day:12},post:null};
const story={open:false,storyEnabled:false,tracking:false,note:{hidden:true},journal:yes,stage:0};
const map=new Atlas({onFastTravel:yes,onClose:yes,houses:[]});
const xp=new Experience({engine,walker,audio:{pluck:yes,setMix:yes,describe:()=>'Cicadas. A cart, somewhere behind the wall.'},story,map,weather:{setWeather:yes},collision:{resolveCapsule:()=>none,dynamicProviders:[]},visit:true,setTime:h=>{hour=((h%24)+24)%24},getHour:()=>hour,loadingEl:document.getElementById('loading'),toggleTools:yes});
map.xp=xp;map.open=()=>map.setOpen(true);session.reach('ready');xp.start();
// What the page itself does with keys (src/athens_main.js), in short.
const send=e=>{if(e.code==='KeyE'&&!e.repeat&&!xp.modal&&!map.isOpen)walker.interact();if(xp.key(e))return true;if(map.isOpen){if(e.code==='Escape'||e.code==='KeyN')map.setOpen(false)}else if(e.code==='KeyN')map.setOpen(true)};
addEventListener('keydown',e=>{walker._codes.add(e.code);send(e)});addEventListener('keyup',e=>walker._codes.delete(e.code));
const step=dt=>{walker.face();cam.position.copy(walker.worldPos);cam.rotation.set(walker.pitch,walker.yaw,0,'YXZ');cam.updateMatrixWorld();xp.update(dt);map.updateGuide(walker.worldPos,walker.lookDir,true);if(map.isOpen)map.render(walker.worldPos,walker.lookDir)};
let live=true,last=performance.now();const loop=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(live)step(dt);requestAnimationFrame(loop)};requestAnimationFrame(loop);
const HUD=window.HUD={xp,map,walker,step,get story(){return xp.game},
  async play(how='begin'){await xp.playStory(typeof how==='number'?'begin':how);if(typeof how==='number')xp.game.begin(how);this.skip();return xp.game.state.act},
  // Through cards, talks and films to where he is free again.
  skip(n=400){for(let i=0;i<n;i++){step(.1);const g=xp.game;if(!g?.holds.size&&!xp.mode)break;if(!g.cardEl.hidden){g.cardT=9;g.nextCard();g.cardT=Math.max(g.cardT,9)}else if(g.film)g.film.t=99;else if(g.talk.open)xp.key({code:'KeyE',key:'e',preventDefault:yes,stopPropagation:yes,repeat:false,target:document.body})}return [...(xp.game?.holds??[])].join()},
  at(x,z,yaw=walker.yaw){walker.enterAt(x,z,yaw);xp.veil.hidden=true},hour(h){hour=h},tick(s=1){for(let t=0;t<s;t+=.05)step(.05)},
  key(code,repeat=false){const e=new KeyboardEvent('keydown',{code,key:code.replace('Key','').toLowerCase(),bubbles:true,cancelable:true,repeat});(document.activeElement??document.body).dispatchEvent(e)},
  up(code){(document.activeElement??document.body).dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))},
  pad:(a,w)=>xp.pad(a,w)||(a==='close_modal'&&map.setOpen(false)),device(d){device=d;xp.touch.on=d==='touch';walker.dev?.(d,'');document.body.classList.toggle('touch',d==='touch')},
  freeze(){live=false},go(){live=true},text:()=>document.querySelector('.xp').innerText.replace(/\s+/g,' ')};
Object.assign(HUD,tour(HUD));
window.__READY=true;
// The photographer marks the page with a class that means a framed picture here.
new MutationObserver(()=>document.body.classList.contains('photo')&&document.body.classList.remove('photo')).observe(document.body,{attributes:true,attributeFilter:['class']});
