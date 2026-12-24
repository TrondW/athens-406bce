// Everything a visitor sees between opening the page and leaving the city:
// title, opening, arrivals, museum labels, guided walks, menu, photographs,
// settings and saved progress. The city itself knows nothing about it. The
// page calls update() each frame after the walker has moved, and key() and
// pad() for input that belongs to this layer.
import {goOn} from '../core/lost-picture.js';
import {session} from '../core/session.js';
import * as THREE from 'three/webgpu';
import {lookAway} from '../game/hero-fade.js';
import {places,visitable,placeById,walks} from '../data/places.js';
import {loadSettings,saveSettings,loadVisit,saveVisit,defaults} from './settings.js';
import {Wayfinder,Trail} from './wayfinder.js';
import {PhotoMode} from './photo.js';
import {TouchControls} from './touch.js';
import {controlsPage,keyName} from '../game/hero-controls.js';
import {Moments} from './moments.js';
import {openingWords} from './threshold.js';
import {ATTIC_WALK_LIMITS} from '../geo/attic-coast.js';
import {queryNearestRoad} from '../city/athens_master_plan.js';
import {load as loadGame} from '../game/save.js';

// Build an element: h('button.big',{onclick},'text',child…)
export function h(spec,props,...kids){
  const [tag,...cls]=spec.split('.'),el=document.createElement(tag||'div');
  if(cls.length)el.className=cls.join(' ');
  for(const [k,v] of Object.entries(props??{})){
    if(v==null||v===false)continue;
    if(k.startsWith('on')||k in el&&k!=='list'&&typeof v!=='string')el[k]=v;else el.setAttribute(k,v===true?'':v);
  }
  for(const c of kids.flat())if(c!=null&&c!==false)el.append(c);
  return el;
}
const mark=kind=>h('i.mark.'+kind,{role:'img','aria-label':kind});
const key=k=>h('kbd',null,keyName(k));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const smooth=t=>t<=0?0:t>=1?1:t*t*t*(t*(t*6-15)+10);
const clock=hour=>{const m=Math.round(hour*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const far=m=>m<950?Math.round(m/5)*5+' m':(m/1000).toFixed(1)+' km';
const storyPlace=g=>'Act '+['','One. Ashore','Two. Four things in a bag','Three','Four','Five','Six'][g.act||1];
export const partOfDay=x=>x<4.6?'Night':x<6.6?'Dawn':x<11?'Morning':x<14.5?'Midday':x<17.4?'Afternoon':x<19.6?'Evening':'Night';

// The title looks at the Dipylon from the tombs outside it. The loading
// picture is taken from the same place, so the city appears to wake up.
export const titleShot={eye:[-700,6,-820],target:[-560,12,-660],fov:50,hour:17.6};
export const landing=[-716,-820,Math.atan2(-44,-45),.045];

const hosts={'ascsa.edu.gr':'American School of Classical Studies at Athens','agathe.gr':'Athenian Agora Excavations','ysma.gr':'Acropolis Restoration Service',
  'theacropolismuseum.gr':'Acropolis Museum','parthenonalive.culture.gov.gr':'Greek Ministry of Culture, Parthenon Alive','topostext.org':'ToposText gazetteer',
  'atticinscriptions.com':'Attic Inscriptions Online','athens-agora.gr':'Ancient Agora of Athens, site guide','openstreetmap.org':'OpenStreetMap, outline of the remains',
  'perseus-aa.github.io':'Perseus, art and archaeology','odap.gr':'Hellenic Organization of Cultural Resources, site guide','visitgreece.gr':'Greek National Tourism Organisation',
  'en.unipress.dk':'Lovén, The Ancient Harbours of the Piraeus','ancientportsantiques.com':'Ancient Ports, collected papers','ime.gr':'Foundation of the Hellenic World','eprints.gla.ac.uk':'University of Glasgow'};
export function sourceName({title='',url=''}){
  let u;try{u=new URL(url)}catch{return title}
  const host=u.host.replace(/^www\./,'');
  if(!title.startsWith(host))return title;
  const doc=/(\d{5,})\.pdf/.exec(u.pathname)?.[1],page=/page=(\d+)/.exec(u.hash)?.[1];
  return (hosts[host]??host)+(doc?', document '+doc:'')+(page?', page '+page:'');
}

export class Experience{
  constructor({engine,walker,audio,story,map,weather,collision,visit,setTime,getHour,loadingEl,toggleTools}){
    Object.assign(this,{engine,walker,audio,story,map,weather,collision,visiting:visit,setTime,getHour,loadingEl,toggleTools});
    this.settings=loadSettings();
    this.saved=loadVisit(ATTIC_WALK_LIMITS);
    this.found=new Set(this.saved.found);this.read=new Set(this.saved.read);this.walked=new Set(this.saved.walked);
    this.mode=null;               // title · opening · menu · photo · view · game, or null while walking
    this.game=null;               // the story (src/game/story-mode.js), once somebody chooses it
    this.visible=true;this.here=null;this.near=null;this.tour=null;this.trail=null;
    this.lessons={};this.named=new Map();this.t=0;this.slow=0;this.saveIn=4;
    this._v=new THREE.Vector3();this._q=new THREE.Quaternion();this._m=new THREE.Matrix4();
    // A way is asked of what stands still. People, carts and beasts will have
    // moved on, and asking each of them at every step took most of a minute.
    // Door leaves are gathered once per search and looked up by place.
    let doors=new Map(),doorsAt=-1e9;const cellOf=(x,z)=>Math.floor(x/6)*8192+Math.floor(z/6);
    const gather=()=>{
      doors=new Map();doorsAt=performance.now();
      for(const p of collision.dynamicProviders??[])for(const c of p()??[]){if(!c.tag?.startsWith('door:'))continue;
        const r=Math.hypot(c.halfW??0,c.halfD??0)+1.2;for(const k of new Set([-r,r].flatMap(a=>[-r,r].map(b=>cellOf(c.cx+a,c.cz+b)))))doors.has(k)?doors.get(k).push(c):doors.set(k,[c])}
    };
    const stands=(x,z,y)=>{
      if(performance.now()-doorsAt>4000)gather();
      const all=collision.dynamicProviders,near=doors.get(cellOf(x,z));if(!all)return collision.resolveCapsule(x,z,y,walker.playerRadius+.1,walker.playerHeight,null).hitCount>0;
      collision.dynamicProviders=near?[()=>near]:[];
      try{return collision.resolveCapsule(x,z,y,walker.playerRadius+.1,walker.playerHeight,null).hitCount>0}finally{collision.dynamicProviders=all}
    };
    this.wayfinder=new Wayfinder({
      begin:gather,
      ground:(x,z)=>walker._groundYAt(x,z),
      // No guided way leads through the sea.
      // Nor up the rock south of the Nike bastion: the way onto the Acropolis
      // is the ramp and the Propylaia.
      blocked:(x,z,y)=>y<.12||x>-200&&x<-142&&z>3.5&&z<14||stands(x,z,y),
      favour:(x,z)=>{const r=queryNearestRoad(x,z);return r&&r.clearance<=.5?1:1.45},
    });
    this._build();
    this.photo=new PhotoMode(this);
    this.touch=new TouchControls(this);
    this.moments=new Moments(this);
    this.applySettings();
    // Drawn for the walk as well as the ordinary visit, so old links gain it.
    this.root.hidden=true;
    addEventListener('pointerdown',e=>{if(e.pointerType==='touch')this.touch.enable()},{capture:true});
    addEventListener('pointerdown',()=>{if(this.mode==='opening'&&this.t>.7)this.hurry();else if(this.mode==='view')this.moments.endView()});
    addEventListener('pagehide',()=>this.save());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.save()});
  }

  // Whether the walker should stand still and leave the keys alone.
  get modal(){return this.mode!==null}

  _build(){
    const q=this;
    this.compass=h('div.compass',{'aria-hidden':'true'});
    this.points=['N','NE','E','SE','S','SW','W','NW'].map((t,i)=>{const el=h('span'+(i%2?'.minor':''),null,t);this.compass.append(el);return {el,angle:i*Math.PI/4,shown:null}});
    this.compassGoal={el:h('b'),angle:0,shown:null};this.compass.append(this.compassGoal.el);
    this.goal=h('div.goal',{hidden:true,'aria-hidden':'true'},h('i'),this.goalText=h('span'));
    this.arrival=h('div.arrival',{hidden:true,role:'status'});
    this.card=h('section.stop-card',{hidden:true,'aria-label':'Guided walk'});
    this.label=h('aside.label',{hidden:true,'aria-label':'Museum label'});
    this.toastEl=h('div.toast',{hidden:true,role:'status'});
    this.hint=h('div.hint',{hidden:true,role:'status'});
    this.sound=h('div.sound-notes',{hidden:true,'aria-live':'polite'});
    this.veil=h('div.veil',{hidden:true});
    this.caption=h('div.opening',{hidden:true});
    this.menu=h('section.menu',{hidden:true,role:'dialog','aria-modal':'true','aria-label':'Menu'});
    this.title=h('section.title',{hidden:true,'aria-label':'Welcome'});
    this.nav=h('nav.bar',{'aria-label':'Exploration'},
      h('button',{onclick:()=>q.map.open?.(),title:'Map'},key('N'),'Map'),
      h('button.free-only',{onclick:()=>q.openMenu('walks'),title:'Guided walks'},key('O'),'Walks'),
      h('button.story-only',{onclick:()=>q.openMenu('journal'),title:'Journal'},key('J'),'Journal'),
      h('button',{onclick:()=>q.openMenu(),title:'Menu'},key('Esc'),'Menu'));
    this.root=h('div.xp',{id:'xp'},this.compass,this.goal,this.nav,this.arrival,this.card,this.hint,this.sound,this.label,this.toastEl,this.caption,this.veil,this.menu,this.title);
    document.body.append(this.root);
    this.root.addEventListener('keydown',e=>this._panelKey(e));
  }

  // ---- settings ----
  applySettings(){
    const s=this.settings,w=this.walker,e=this.engine,b=document.body;
    b.style.setProperty('--words',s.text);
    b.classList.toggle('strong',s.contrast);b.classList.toggle('still',s.motion==='off');
    if(this.visiting||localStorage.getItem('athens.settings.1')){
      w.reducedMotion=s.motion==='off'?true:null;
      w.headMotion=s.motion==='full'?1:.45;
      w.baseFov=s.fov;w.sprintFov=s.fov+2.5;w._currentFov=s.fov;
      w.lookScale=s.look;w.invertY=s.invertY;
    }
    this.audio.setMix?.({master:s.volume,ambience:s.ambience,voices:s.voices,steps:s.steps,music:s.music});
    this.sound.hidden=!s.captions;
    if(this._quality!==s.quality){
      this._quality=s.quality;
      const scale={high:1,balanced:.78,fast:.6}[s.quality],r=e.renderer;
      if(this.visiting&&(scale<1||this._scaled)){
        this._scaled=scale<1;
        this._fit=()=>{e.resize(innerWidth,innerHeight);if(scale<1){r.setPixelRatio(r.getPixelRatio()*scale);r.setSize(innerWidth,innerHeight,false);e.post?.reset()}};
        this._fit();
      }
    }
  }
  resized(){this._fit?.()}
  set(k,v){
    this.settings[k]=v;saveSettings(this.settings);
    if(k==='people'){this.save();location.reload();return}
    this.applySettings();
    if(k==='fov'&&this.mode!=='photo'){this.engine.camera.fov=v;this.engine.camera.updateProjectionMatrix()}
  }

  // ---- progress ----
  save(){
    const w=this.walker;if(!this.visiting||['title','opening','view','game'].includes(this.mode)||!w.active)return;
    saveVisit({found:[...this.found],read:[...this.read],walked:[...this.walked],
      walk:this.tour?{id:this.tour.walk.id,stop:this.tour.index}:null,
      at:this.game?.on?this.saved.at:{x:+w.worldPos.x.toFixed(2),z:+w.worldPos.z.toFixed(2),yaw:+wrap(w.yaw).toFixed(3),pitch:+w.pitch.toFixed(3),hour:+this.getHour().toFixed(2),place:(this.here??this.nearest(400))?.name??''}});
  }
  nearest(limit=Infinity){
    const {x,z}=this.walker.worldPos;let best=null,d=limit;
    for(const p of places){const e=Math.hypot(p.at[0]-x,p.at[1]-z);if(e<d){d=e;best=p}}
    return best;
  }

  /** Before the page has to open again: what the title should choose by itself. */
  keep(){
    if(!this.visiting||this.mode==='title')return '';
    if(this.game?.on){this.game.save();return 'story:continue'}
    this.save();return loadVisit(ATTIC_WALK_LIMITS).at?'resume':'';
  }

  // ---- title and opening ----
  start(){
    this.root.hidden=false;
    if(!this.visiting){this.loadingEl.style.display='none';return}
    this.mode='title';this.t=0;
    const game=loadGame(),s=this.saved,at=s.at,walk=s.walk&&walks.find(w=>w.id===s.walk.id);
    const begin=()=>this.begin();
    this.title.replaceChildren(h('div.title-actions',null,
      game.begun&&h('button.primary',{onclick:()=>this.playStory('continue')},...(game.done?.includes('bier')?['Walk on in the city',h('small',null,'The story is told. Myrto’s door is open')]:['Continue the story',h('small',null,storyPlace(game))])),
      h('button'+(game.begun?'':'.primary'),{onclick:()=>game.begun?this.playStory('acts'):this.playStory('begin')},'Story',h('small',null,game.begun?'Choose an act, or begin again':'The Meal Tub. A rower comes home from the battle')),
      h('button',{onclick:()=>at?this.resume():begin()},'Free roam',h('small',null,at?(at.place?'Near '+at.place:'Where you left off')+' · '+clock(at.hour)+(walk?' · '+walk.name:''):'Go where you like, from the Dipylon Gate')),
      h('div.title-row',null,h('button',{onclick:()=>this.openMenu('walks')},'Guided walks'),h('button',{onclick:()=>this.photoVisit()},'Photo')),
      h('div.title-row.minor',null,h('button',{onclick:()=>this.openMenu('settings')},'Settings'),h('button',{onclick:()=>this.openMenu('about')},'What is known, what is invented')),
    ),h('p.title-foot',null,'Sound on is best. Move with ',key('W'),key('A'),key('S'),key('D'),' and look with the mouse, a gamepad, or your thumbs.'));
    this.title.hidden=false;
    this.loadingEl.classList.add('ready');
    document.body.classList.add('at-title');
    this.title.querySelector('button').focus({preventScroll:true});
    // A choice made while the city was loading is carried out now.
    const early=window.__THRESHOLD,choice=goOn()??early?.choice;early?.remove();
    if(!choice)return;
    if(choice==='begin')this.begin(performance.now()-early.said);
    else if(choice==='resume'&&at)this.resume();
    else if(choice==='story')this.playStory('begin',performance.now()-early.said);
    else if(choice.startsWith('story:'))this.playStory(choice.slice(6));
    else if(choice==='photo')this.photoVisit();
    else if(choice.startsWith('walk:'))this.startWalk(walks.find(w=>w.id===choice.slice(5))??walks[0]);
    else this.openMenu(choice);
  }
  // The story's own code is fetched here and nowhere else.
  async playStory(how,read=0){
    document.body.classList.add('fetching');
    try{const {Story}=await import('../game/story-mode.js');this.game??=new Story(this)}
    catch(e){console.warn('[athens] the story could not be opened',e);this.toast('The story could not be opened. Check the connection and try again.');return}
    finally{document.body.classList.remove('fetching')}
    if(how==='acts')return this.openMenu('story');
    if(this.mode==='title')this._leaveTitle();
    this.mode=null;
    if(how==='continue')this.game.resume();else this.game.begin(1,{read});
  }
  photoVisit(){
    this._leaveTitle();this.mode=null;const at=this.saved.at;if(at)this.setTime(at.hour);
    this.travel(at?[at.x,at.z,at.yaw,at.pitch]:landing);this.photo.open();
  }
  // E, or X on a gamepad: the story's people come before doors.
  interact(){return !!this.game?.interact()}
  _leaveTitle(){
    this.title.hidden=true;document.body.classList.remove('at-title');
    this.loadingEl.classList.add('gone');
    setTimeout(()=>{this.loadingEl.style.display='none'},1300);
  }
  begin(read=0){
    this._leaveTitle();this.mode='opening';this.t=0;this.closed=null;
    this.audio.pluck?.(1);
    const still=this.settings.motion==='off';
    this.openingTime=read>5000?(still?1:5.6):still?3.2:8.5;
    this.caption.classList.toggle('said',read>1000);
    this.caption.replaceChildren(h('p',null,openingWords[0]),
      h('p.later',null,openingWords[1]),
      h('small',null,this.touch.on||matchMedia('(pointer:coarse)').matches?'Tap to go on':'Press any key to go on'));
    this.caption.hidden=false;
  }
  _endOpening(){
    this.mode=null;this.caption.hidden=true;
    const c=this.engine.camera;c.fov=this.walker.baseFov;c.updateProjectionMatrix();
    this.audio.pluck?.(4);
    this.walker.startView();
    this.here=null;this._teach('move');
  }
  resume(){
    const at=this.saved.at;this._leaveTitle();this.mode=null;
    this.setTime(at.hour);
    this.travel([at.x,at.z,at.yaw,at.pitch]);
    this.walker.startView();
    const w=this.saved.walk;if(w){const walk=walks.find(v=>v.id===w.id);if(walk&&walk.stops[w.stop])this.startWalk(walk,w.stop,false)}
    this._teach('map');
  }

  // Move at once behind a dark veil, and lift it when the new place is drawn.
  travel([x,z,yaw,pitch=-.02]){
    const w=this.walker;
    this.stopStroll();this.trail=null;this.closeLabel();
    this.veil.hidden=false;this.veil.classList.remove('lift');this.veilTime=0;this.steady=0;
    w.enterAt(x,z,yaw,pitch);
    this.here=null;this.bound=null;this.engine.camera.fov=w.baseFov;this.engine.camera.updateProjectionMatrix();
    if(this.tour?.state==='going')this._route();
  }
  visitPlace(p){this.closeMenu();this.travel(p.view);this.bound=p}

  // ---- each frame ----
  update(dt){
    this.t+=dt;
    const w=this.walker,c=this.engine.camera;
    if(this.hourGoal!=null)this._easeHour(dt);
    if(!this.veil.hidden){
      this.veilTime+=dt;this.steady=dt<.05?this.steady+1:0;
      // Far places may still be loading in the first seconds of a visit.
      if(this.veilTime>.3&&(session.ready||this.veilTime>9)&&(this.steady>7||this.veilTime>2.6))this.veil.classList.add('lift');
      if(this.veil.classList.contains('lift')&&(this.veilOut=(this.veilOut??0)+dt)>.7){this.veil.hidden=true;this.veilOut=0}
    }
    const shown=this.visible&&!['title','opening','photo'].includes(this.mode)&&this.under!=='title'&&w.active&&!this.modal&&!this.map.isOpen&&!this.story.open;
    if(this._shown!==shown){this._shown=shown;this.root.classList.toggle('quiet',!shown)}
    if(this.mode==='title'||this.under==='title')return this._titleCamera(dt);
    if(this.mode==='opening')return this._openingCamera(dt);
    if(this.mode==='photo')return this.photo.update(dt);
    if(this.mode==='view')return this.moments.update(dt);
    if(this.game?.on){this.game.update(dt);if(this.mode==='game')return;this.game.search()}
    this.touch.update(dt);
    this._search();
    if(this.strolling)this._stroll(dt);
    this.moments.update(dt);
    if(!shown)return;
    this._compass();this._marker();
    if((this.slow-=dt)<=0){this.slow=.25;this._notice();}
    if((this.saveIn-=dt)<=0){this.saveIn=5;this.save()}
    // Under pointer lock the buttons cannot be reached, so they step back.
    if(this._locked!==w.pointerLocked){this._locked=w.pointerLocked;this.nav.classList.toggle('faded',w.pointerLocked)}
  }

  _place(eye,target,fov){
    // A film's lens is not his own: nobody is thinned out for standing between it and him.
    lookAway();
    const c=this.engine.camera,o=this.engine.floatingOrigin,[x,z]=o.worldToLocalXZ(eye[0],eye[2]),[u,v]=o.worldToLocalXZ(target[0],target[2]);
    c.position.set(x,eye[1],z);this._v.set(u,target[1],v);c.lookAt(this._v);
    if(Math.abs(c.fov-fov)>.001){c.fov=fov;c.updateProjectionMatrix()}
  }
  _titleView(t){
    const g=this._titleGround??=[this.walker._groundYAt(titleShot.eye[0],titleShot.eye[2]),this.walker._groundYAt(titleShot.target[0],titleShot.target[2])];
    const {eye,target,fov}=titleShot,k=this.settings.motion==='off'?0:1;
    // Starts exactly where the loading picture was taken, then breathes.
    const a=k*1.6*(1-Math.cos(t*.07)),b=k*.5*(1-Math.cos(t*.11));
    return {eye:[eye[0]+a*.76,eye[1]+g[0]+b,eye[2]-a*.65],target:[target[0],target[1]+g[1],target[2]],fov};
  }
  _titleCamera(){const v=this._titleView(this.t);this._place(v.eye,v.target,v.fov);this.titleTime=this.t}
  _openingCamera(dt){
    const w=this.walker,n=this.openingTime,still=this.settings.motion==='off';
    const u=still?(this.t>.6?1:0):smooth((this.t-1.1)/(n-1.3));
    const a=this._titleView(this.titleTime??0),eye=[w.worldPos.x,w.worldPos.y,w.worldPos.z],d=w.lookDir;
    // Down past the tombs and out over the road, then to standing height.
    const mix=(p,q,k)=>p+(q-p)*k,side=Math.sin(u*Math.PI)*2.2;
    const at=[mix(a.eye[0],eye[0],u)+side*.7,mix(a.eye[1],eye[1],smooth(Math.min(1,u*1.12))),mix(a.eye[2],eye[2],u)+side*.7];
    const reach=Math.hypot(a.target[0]-a.eye[0],a.target[1]-a.eye[1],a.target[2]-a.eye[2]);
    const l=[(a.target[0]-a.eye[0])/reach,(a.target[1]-a.eye[1])/reach,(a.target[2]-a.eye[2])/reach],dir=[mix(l[0],d.x,u),mix(l[1],d.y,u),mix(l[2],d.z,u)];
    this._place(at,[at[0]+dir[0]*40,at[1]+dir[1]*40,at[2]+dir[2]*40],mix(a.fov,w.baseFov,u));
    if(this.t>=n)this._endOpening();
  }
  _easeHour(dt){
    const now=this.getHour(),gap=((this.hourGoal-now+36)%24)-12,step=Math.max(Math.abs(gap)*2.2,.8)*dt;
    if(this.settings.motion==='off'||Math.abs(gap)<=step){this.setTime(this.hourGoal);this.hourGoal=null}
    else this.setTime(now+Math.sign(gap)*step);
  }
  goHour(x){this.hourGoal=((x%24)+24)%24}

  _compass(){
    const {x,z}=this.walker.lookDir,heading=Math.atan2(x,-z),width=this._w??=this.compass.clientWidth||320;
    const put=(p,angle)=>{
      const off=wrap(angle-heading),at=Math.abs(off)<1?Math.round(off/1*width*5)/10:null;
      if(at===p.shown)return;p.shown=at;
      p.el.style.opacity=at===null?0:(1-Math.pow(Math.abs(off),3)).toFixed(2);
      if(at!==null)p.el.style.transform='translateX('+at+'px) translateX(-50%)';
    };
    for(const p of this.points)put(p,p.angle);
    const g=this.game?.on?this.game.way:this.target;
    if(g){const p=this.walker.worldPos;put(this.compassGoal,Math.atan2(g.x-p.x,-(g.z-p.z)))}
    else if(this.compassGoal.shown!==null){this.compassGoal.shown=null;this.compassGoal.el.style.opacity=0}
  }

  // The next point of the way, hung in the air at head height.
  _marker(){
    const g=this.game?.on?null:this.target,w=this.walker.worldPos;let on=false;
    if(g&&this.settings.markers){
      let at=g,left=Math.hypot(g.x-w.x,g.z-w.z);
      if(this.trail){const l=this.trail.locate(w.x,w.z,16);left=l.left+l.off;if(left>18)at=l;
        if(l.off>26&&this.t-(this.routedAt??0)>4)this._route()}
      this.left=left;
      const c=this.engine.camera,o=this.engine.floatingOrigin,[x,z]=o.worldToLocalXZ(at.x,at.z);
      if(this._gx!==at.x||this._gz!==at.z){this._gx=at.x;this._gz=at.z;this._gy=this.walker._groundYAt(at.x,at.z)+2.1}
      c.updateMatrixWorld();const n=this._v.set(x,this._gy,z).project(c);
      if(n.z<1&&Math.abs(n.x)<.94&&Math.abs(n.y)<.8&&left>7){
        on=true;this.goal.style.transform='translate('+((n.x+1)*50).toFixed(2)+'vw,'+((1-n.y)*50).toFixed(2)+'vh)';
        const text=far(left);if(this.goalText.textContent!==text)this.goalText.textContent=text;
      }
    }
    if(this.goal.hidden===on)this.goal.hidden=!on;
  }

  // ---- arriving, looking, learning ----
  _notice(){
    const {x,z}=this.walker.worldPos;let best=null,score=1;
    for(const p of places){if(!p.r)continue;const d=Math.hypot(p.at[0]-x,p.at[1]-z)/p.r;if(d<score){score=d;best=p}}
    // Where places crowd together, the one that was asked for is named.
    const b=this.tour?.state==='there'?this._stop():this.bound;if(b){if(Math.hypot(b.at[0]-x,b.at[1]-z)<=b.r)best=b;else this.bound=null}
    // Leaving takes a few steps more than arriving.
    const h=this.here;if(!best&&h&&Math.hypot(h.at[0]-x,h.at[1]-z)<h.r*1.15+4)best=h;
    this.near=best;
    this.game?.notice();this._voices(x,z);if(this.mode==='game')return;
    this.moments.notice();
    if(best!==this.here){
      this.here=best;
      if(best)this._arrive(best);
    }
    if(this.labelPlace&&Math.hypot(this.labelPlace.at[0]-x,this.labelPlace.at[1]-z)>this.labelPlace.r*1.4+22)this.closeLabel();
    if(this.tour)this._tourStep();
    this._lessons();
    if(!this.story.tracking&&this.story.storyEnabled&&this.visiting&&(this.story.stage!==0||Math.hypot(x-218,z-62)<70)&&!this._told){this._told=true;this.story.tracking=true}
    // Say when the city sounds are described in words.
    if(this.settings.captions){const t=this.audio.describe?.()??'';if(t!==this._heard){this._heard=t;this.sound.textContent=t;this.sound.classList.toggle('some',!!t)}}
  }
  // People say things to each other as he goes by (src/game/story-street.js).
  _voices(x,z){
    if(!this.street){
      if(this.t<20||!this.visiting||this._street)return;this._street=true;
      import('../game/story-street.js').then(({Street})=>{const el=h('p.voice',{hidden:true,'aria-live':'polite'});this.root.append(el);
        const free={seen:[],heard:new Map()},on=()=>this.game?.on;let played=0,last=this.t;
        const now=()=>{const d=Math.min(1,Math.max(0,this.t-last));last=this.t;if(on())return this.game.played(d);return played+=d};
        this.street=new Street({el,now,act:()=>on()?this.game.state.act:0,seen:()=>on()?this.game.state.seen:free.seen,keep:(v,t,late)=>on()?this.game.overheard(v,t,late):free.seen.push('voice:'+v.id,...(late?['late:'+v.id]:[]))});
      }).catch(e=>console.warn('[voices]',e));return;
    }
    const g=this.game,v=this.street,of=g?.on?g.state:null;
    // Another game, another clock.
    if(v.of!==of){v.of=of;v.free??=new Map();v.heard=of?g.heardBefore():v.free;v.times.clear();const t=v.now();v.rest=t+25;v.smallAt=t+100;if(v.until!==null){v.until=null;v.el.classList.add('out')}}
    this.street.notice({x,z,hour:this.getHour(),people:globalThis.__FOLK?.life?.people??[],quiet:!!(this.modal||this.mode||this.map.isOpen||this.tour||!this.walker.active||!this.arrival.hidden||g?.on&&(g.holds.size||g.asideFor>0||g.hush||g.chase))});
  }
  _arrive(p){
    const first=!this.found.has(p.id);
    if(this.game?.hush)return;
    // One thing at a time: the name waits until the story has said its line.
    if(this.game?.asideFor>0){clearTimeout(this._later);this._later=setTimeout(()=>{if(this.near===p&&this.visiting&&!this.modal&&!this.game?.holds.size)this._arrive(p)},(this.game.asideFor+.9)*1000);return}
    // The guide's card already names the stop.
    if(this.tour?.state==='there'&&this._stop()===p){this.found.add(p.id);return}
    if(!first&&this.t-(this.named.get(p.id)??-1e3)<150)return;
    this.named.set(p.id,this.t);
    this.arrival.replaceChildren(h('small',{lang:'el'},p.greek),h('strong',null,p.name),h('span',null,p.date),
      h('span.offer',null,this.touch.on?h('button',{onclick:()=>this.openLabel(p)},'Read the label'):[key(this.walker.activeInputDevice==='gamepad'?'▲':'L'),' Read the label']));
    this.arrival.hidden=false;this.arrival.classList.remove('out');void this.arrival.offsetWidth;this.arrival.classList.toggle('first',first);
    clearTimeout(this._arrivalTimer);
    this._arrivalTimer=setTimeout(()=>{this.arrival.classList.add('out');this._arrivalTimer=setTimeout(()=>{this.arrival.hidden=true},700)},first?6500:4200);
    if(first){this.found.add(p.id);this.audio.pluck?.(3);setTimeout(()=>this.audio.pluck?.(5),190);this.save()}
  }
  // The label for whatever is being looked at, or else for where we stand.
  labelFor(target){
    if(target?.record){const p=places.find(p=>p.record===target.record);if(p)return p}
    return target?null:this.near;
  }
  readLabel(){
    if(this.moments.closeObject())return true;
    if(this.labelPlace){this.closeLabel();return true}
    const t=this.walker.getLookTarget(),p=(t?.kind==='landmark'&&this.labelFor(t))||this.near;
    if(!p){this.toast('Nothing here has a label. The map shows places that do.');return false}
    this.openLabel(p);return true;
  }
  openLabel(p){
    this.closeMenu();this.moments.closeObject();this.labelPlace=p;this.read.add(p.id);this.found.add(p.id);
    const row=(kind,title,text)=>h('div.fact',null,mark(kind),h('div',null,h('h3',null,title),h('p',null,text)));
    const list=h('ul'),n=visitable.findIndex(v=>v.id===p.id);
    this.label.replaceChildren(
      h('header',null,h('small',{lang:'el'},p.greek),h('h2',null,p.name),h('p.date',null,p.date)),
      h('p.lead',null,p.line),
      row('known','Known',p.known),row('inferred','Inferred',p.inferred),row('invented','Invented',p.invented),
      h('details',null,h('summary',null,'Sources'),list),
      h('footer',null,h('button',{onclick:()=>this.closeLabel()},key('L'),'Close'),n>=0&&h('span',null,'Label '+(n+1)+' of '+visitable.length)));
    this.label.hidden=false;this.label.scrollTop=0;this.root.classList.add('reading-label');
    this.arrival.hidden=true;this.walker.releasePointerLock();
    for(const c of p.cite??[])list.append(h('li',null,c));
    this._register().then(({sites,sources,lost})=>{
      if(this.labelPlace!==p)return;
      const site=p.record&&sites.get(p.record),item=p.lost&&lost.get(p.lost);
      for(const id of site?.sources??[]){const s=sources.get(id);if(s)list.append(h('li',null,s.url?h('a',{href:s.url,target:'_blank',rel:'noopener'},sourceName(s)):s.title))}
      for(const s of item?.ancientSources??[])list.append(h('li',null,s));
      if(site?.limits)list.append(h('li.limit',null,'Limits noted in our register: '+site.limits.replace(/ The published point and scene centre.*$/,'').replace(/^The published point and scene centre.*$/,'the map position and the model centre are recorded separately.')));
      if(item)list.append(h('li.limit',null,'Mentioned by ancient writers; its exact position is not known. The spot shown is a guess.'));
    }).catch(()=>{if(this.labelPlace===p)list.append(h('li',null,'The register of sources could not be opened. Try again when you are online.'))});
    this.save();
  }
  closeLabel(){this.moments.closeObject();if(!this.labelPlace)return;this.labelPlace=null;this.label.hidden=true;this.root.classList.remove('reading-label');this.walker.keys.clear?.()}
  _register(){
    const get=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()};
    return this._records??=Promise.all([get('/data/history/athens.json'),get('/data/manifests/lost_places_406bce.json')]).then(([a,b])=>({
      sites:new Map(a.sites.map(s=>[s.id,s])),sources:new Map(a.sources.map(s=>[s.id,s])),lost:new Map(b.items.map(s=>[s.id,s]))}))
      .catch(e=>{this._records=null;throw e});
  }

  toast(text,seconds=4){
    this.toastEl.textContent=text;this.toastEl.hidden=false;
    clearTimeout(this._toastTimer);this._toastTimer=setTimeout(()=>{this.toastEl.hidden=true},seconds*1000);
  }

  // ---- teaching the controls, once, by doing ----
  _teach(id){if(this.settings.hints&&!this.lessons[id]&&this.visiting){this.lesson={id,since:this.t,x:this.walker.worldPos.x,z:this.walker.worldPos.z,yaw:this.walker.yaw};this._showLesson()}}
  _showLesson(){
    const l=this.lesson,pad=this.walker.activeInputDevice==='gamepad',touch=this.touch.on;
    const words={
      move:touch?['Slide your left thumb to walk']:pad?['Left stick to walk']:[key('W'),key('A'),key('S'),key('D'),' to walk'],
      look:touch?['Slide your right thumb to look around']:pad?['Right stick to look around']:['Click, then move the mouse to look. ',key('Esc'),' frees it'],
      run:touch?['Push further to run']:pad?['Hold ',key('LB'),' to run']:[key('Shift'),' to run, ',key('Space'),' to jump'],
      map:touch?['The map takes you anywhere']:pad?[key('Start'),' for the map']:[key('N'),' for the map, ',key('O'),' for guided walks'],
    }[l.id];
    this.hint.replaceChildren(...words);this.hint.hidden=false;
  }
  _lessons(){
    const l=this.lesson;if(!l)return;
    // One voice at a time: a hint waits until the narration or a prompt is gone.
    if(document.body.classList.contains('narrating')||this.modal){l.since=Math.max(l.since,this.t-1);return}
    const w=this.walker,moved=Math.hypot(w.worldPos.x-l.x,w.worldPos.z-l.z),turned=Math.abs(wrap(w.yaw-l.yaw)),age=this.t-l.since;
    const done={move:moved>4,look:turned>.7,run:Math.hypot(w.velocity.x,w.velocity.z)>5||age>9,map:this.map.isOpen||age>9}[l.id]||age>40;
    if(!done||age<1.6)return;
    this.lessons[l.id]=true;this.lesson=null;this.hint.hidden=true;
    const next={move:'look',look:'run',run:'map'}[l.id];
    if(next)setTimeout(()=>{if(!this.modal&&!this.lesson)this._teach(next)},1800);
  }

  // ---- guided walks ----
  startWalk(walk,index=0,go=true){
    this.walker.guided=true;this.walker.setThirdPerson(false);
    this.closeMenu();if(this.mode==='title'){this._leaveTitle();this.mode=null}
    this.tour={walk,index,state:'there'};this.trail=null;this.target=null;
    if(go){this.goHour(walk.hour);if(this.hourGoal!=null){this.setTime(this.hourGoal);this.hourGoal=null}this.travel(placeById.get(walk.stops[index][0]).view)}
    this._card();
  }
  _stop(i=this.tour.index){return placeById.get(this.tour.walk.stops[i][0])}
  _card(){
    const t=this.tour;if(!t){this.card.hidden=true;return}
    const p=this._stop(),last=t.index===t.walk.stops.length-1,pad=this.walker.activeInputDevice==='gamepad';
    const dots=h('div.dots',{'aria-hidden':'true'},t.walk.stops.map((_,i)=>h('i'+(i<t.index?'.past':i===t.index?'.now':''))));
    const there=t.state==='there';
    this.card.replaceChildren(h('small',null,t.walk.name,dots),h('h2',null,there?p.name:'Next: '+p.name),
      there?h('p',null,t.walk.stops[t.index][1]):h('p.quiet-line',null,this.distance=h('span',null,'')),
      h('div.row',null,
        there?h('button.primary',{onclick:()=>this.next()},!this.touch.on&&key(pad?'▲':'Enter'),last?'Finish the walk':'Next stop')
          :h('button.primary',{onclick:()=>this.toggleStroll()},!this.touch.on&&key('T'),this.strolling?'Stop':'Walk for me'),
        there?h('button',{onclick:()=>this.openLabel(p)},!this.touch.on&&key('L'),'Label'):h('button',{onclick:()=>this.skip()},!this.touch.on&&key('U'),'Skip ahead'),
        h('button',{onclick:()=>this.endWalk()},'End')));
    this.card.classList.toggle('going',!there);this.card.hidden=false;
  }
  next(){
    const t=this.tour;if(!t||t.state!=='there')return;
    if(t.index===t.walk.stops.length-1){
      this.walked.add(t.walk.id);this.endWalk();[1,3,4,5].forEach((n,i)=>setTimeout(()=>this.audio.pluck?.(n),i*210));
      this.moments.show(t.walk.finale,()=>this.toast('You have finished “'+t.walk.name+'”. '+(walks.length-this.walked.size?'There are '+(walks.length-this.walked.size)+' more walks in the menu.':'That was the last of the walks.'),7));
      this.save();return;
    }
    t.index++;t.state='going';this._route();this._card();
  }
  skip(){const t=this.tour;if(t?.state==='going'){this.travel(this._stop().view);t.state='there';this.trail=this.target=null;this._card()}}
  endWalk(){this.stopStroll();if(this.walker.guided)this.walker.startView();this.tour=this.trail=this.target=this.guide=null;this._card();this.save()}
  _tourStep(){
    const t=this.tour,p=this._stop(),w=this.walker.worldPos;
    if(t.state==='going'){
      const [x,z]=p.view,d=Math.hypot(x-w.x,z-w.z);
      if(this.distance){const s=this.trail||!this.searching?far(this.left??d)+' to go':'Finding the way…';if(this.distance.textContent!==s)this.distance.textContent=s}
      if(d<9||Math.hypot(p.at[0]-w.x,p.at[1]-w.z)<Math.min(p.r,14)){t.state='there';this.stopStroll(p);this.trail=this.target=null;this.audio.pluck?.(4);this._card();this.save()}
    }
  }
  // Show the way to one place without a walk around it.
  guideTo(p){
    this.closeMenu();this.endWalk();
    this.tour={walk:{id:'',name:'Your way',stops:[[p.id,p.line]]},index:0,state:'going'};this._route();this._card();
  }
  _route(){
    const [x,z]=this._stop().view,w=this.walker.worldPos;
    this.target={x,z};this.trail=null;this.left=null;this.routedAt=this.t;
    // Short ways lead through gates and yards, and need a finer look.
    this.wayfinder.cell=Math.hypot(x-w.x,z-w.z)<180?1:2;
    this.searching=this.wayfinder.search([w.x,w.z],[x,z]);
  }
  _search(){
    if(!this.searching)return;
    const until=performance.now()+3.5;
    try{do{const r=this.searching.next();
      if(r.done){this.searching=null;this.trail=r.value&&r.value.length>1?new Trail(r.value):null;this.map.route=this.trail?.points??null;
        if(!this.trail&&this.strolling){this.stopStroll();this.toast('I cannot find a way on foot from here. Follow the marker, or skip ahead.')}return}
    }while(performance.now()<until)}catch(e){console.warn('[athens] route search',e);this.searching=null}
  }
  toggleStroll(){if(this.strolling)this.stopStroll();else if(this.tour?.state==='going'){this.strolling={at:this.walker.worldPos.clone(),since:this.t,tries:0,yaw:this.walker.yaw};this._card()}}
  stopStroll(facing){
    if(facing){const w=this.walker.worldPos;this.turnTo=Math.atan2(w.x-facing.at[0],w.z-facing.at[1])}
    if(!this.strolling)return;
    this.strolling=null;this.walker.autoWalk=null;if(this.tour)this._card();
  }
  _stroll(dt){
    const w=this.walker,s=this.strolling,p=w.worldPos;
    if(['KeyW','KeyA','KeyS','KeyD'].some(c=>w._codes.has(c))||w.touchMove?.mag>.1||!w.active)return this.stopStroll();
    if(this.modal||this.map.isOpen||this.story.open||!this.trail){w.autoWalk=null;s.since=this.t;s.at.copy(p);return}
    // Look a few steps ahead, but never cut a corner that is not open.
    let l;for(const a of [3.4,1.9,.9]){l=this.trail.locate(p.x,p.z,a);if(this.wayfinder.clear([p.x,p.z],[l.x,l.z]))break}
    const d=Math.hypot(l.x-p.x,l.z-p.z)||1;
    w.autoWalk={x:(l.x-p.x)/d,z:(l.z-p.z)/d,pace:this.settings.motion==='off'?.5:.74};
    // The visitor may look about; the head comes back to the road afterwards.
    if(Math.abs(wrap(w.yaw-s.yaw))>.004||Math.abs(w.pitch-(s.pitch??w.pitch))>.004)s.free=this.t+2.2;
    if(this.t>(s.free??0)){
      const far=this.trail.locate(p.x,p.z,9),turn=wrap(Math.atan2(p.x-far.x,p.z-far.z)-w.yaw);
      w.yaw+=Math.max(-1.15,Math.min(1.15,turn*1.9))*dt;w.pitch+=(.025-w.pitch)*Math.min(1,dt*1.2);
    }
    s.yaw=w.yaw;s.pitch=w.pitch;
    if(this.t-s.since>2.5){
      if(p.distanceTo(s.at)<.8){if(++s.tries>2){this.stopStroll();this.toast('Something is in the way. Step round it, or skip ahead.');return}this._route()}
      else s.tries=0;
      s.at.copy(p);s.since=this.t;
    }
  }

  // ---- menu ----
  openMenu(page='walks'){
    if(this.mode==='opening')return;
    if(this.mode==='photo')this.photo.close();
    this.under=this.mode==='title'?'title':this.mode==='menu'?this.under:null;
    this.mode='menu';this.walker.suspendInput();this.closeLabel();
    this.map.isOpen&&this.map.setOpen(false);
    const story=this.game&&(this.under!=='title'||page==='story')?(this.game.on?{journal:'Journal'}:{story:'Story'}):{};
    const pages={...story,walks:'Guided walks',time:'Light and weather',settings:'Settings',controls:'Controls',about:'About this Athens'};
    const body=h('div.page',{id:'menu-page',tabindex:'-1'});
    const go=id=>{this.page=id;for(const b of tabs.children)if(b.dataset.page)b.setAttribute('aria-current',b.dataset.page===id?'page':'false');body.replaceChildren(h('h2',null,pages[id]),...this['_page_'+id]());body.scrollTop=0};
    const tabs=h('nav',{'aria-label':'Menu'},
      h('button.back',{onclick:()=>this.closeMenu()},this.under==='title'?'Back':'Return to the city'),
      !this.under&&h('button',{onclick:()=>{this.closeMenu();this.map.open?.()}},'Map'),
      Object.entries(pages).map(([id,name])=>{const b=h('button',{onclick:()=>go(id)},name);b.dataset.page=id;return b}),
      !this.under&&h('button',{onclick:()=>{this.closeMenu();this.photo.open()}},'Take a photograph'),
      !this.under&&!this.game?.on&&h('button',{onclick:()=>{this.closeMenu();this.story.journal()}},this.story.storyEnabled?'Journal: A Song for Two':'Field journal'));
    this.menu.replaceChildren(h('div.menu-side',null,h('p.menu-title',null,'Athens',h('small',null,'406 BCE')),tabs,h('p.tally',null,this.found.size?visitable.filter(p=>this.found.has(p.id)).length+' of '+visitable.length+' places found':'')),body);
    this.menu.hidden=false;document.body.classList.add('in-menu');go(page);
    (tabs.querySelector('[aria-current=page]')??tabs.firstChild).focus({preventScroll:true});
  }
  closeMenu(){
    if(this.mode!=='menu')return;
    this.menu.hidden=true;document.body.classList.remove('in-menu');this.mode=this.under;this.under=null;
    if(this.mode==='title')this.title.querySelector('button')?.focus();else document.activeElement?.blur?.();
  }
  _page_journal(){return this.game.page()}
  _page_story(){return [h('p.lead',null,'The Meal Tub. One of the men who came back from the sea has four things to deliver, and something to say.'),this.game.actsPage()]}
  _page_walks(){
    return [h('p.lead',null,'Set out with a guide. The way is marked, and you can ask to be walked there while you look around.'),
      h('div.walks',null,walks.map(w=>h('button.walk',{onclick:()=>{if(this.under==='title'){this.menu.hidden=true;document.body.classList.remove('in-menu');this.under=null;this.mode='title'}this.startWalk(w)}},
        h('strong',null,w.name,this.walked.has(w.id)&&h('em',null,'walked')),h('span',null,w.text),
        h('small',null,'From '+w.from+' to '+w.to+' · '+w.stops.length+' stops · about '+w.minutes+' minutes · starts '+partOfDay(w.hour).toLowerCase()))))];
  }
  _page_time(){
    const out=h('output',null,clock(this.getHour())+' · '+partOfDay(this.getHour()));
    const slider=h('input',{type:'range',min:'0',max:'24',step:'0.05','aria-label':'Time of day'});slider.value=this.getHour();
    slider.oninput=()=>{this.hourGoal=null;this.setTime(+slider.value);out.textContent=clock(+slider.value)+' · '+partOfDay(+slider.value)};
    const jump=(name,x)=>h('button',{onclick:()=>{this.goHour(x);slider.value=x;out.textContent=clock(x)+' · '+partOfDay(x)}},name);
    return [h('p.lead',null,'The sun, moon and stars stand where they stood over Athens in the late summer of 406 BCE.'),
      h('div.dial',null,out,slider,h('div.choices',null,jump('Dawn',5.7),jump('Morning',8.5),jump('Noon',12.2),jump('Afternoon',16.2),jump('Sunset',18.7),jump('Night',22.5))),
      h('h3',null,'Weather'),
      h('div.choices',null,[['clear','Clear'],['mist','Golden haze'],['rain','Rain']].map(([id,name])=>h('button',{onclick:()=>this.weather.setWeather(id)},name))),
      h('p.note',null,'The change shows behind this panel.')];
  }
  _page_settings(){
    const s=this.settings,q=this;
    const pick=(k,name,options,note)=>{
      const row=h('div.choices',{role:'radiogroup','aria-label':name});
      for(const [v,label] of options)row.append(h('button',{role:'radio','aria-checked':String(s[k]===v),onclick(){q.set(k,v);for(const b of row.children)b.setAttribute('aria-checked',String(b===this))}},label));
      return h('div.setting',null,h('span',null,name,note&&h('small',null,note)),row);
    };
    const slide=(k,name,min,max,step,show=v=>Math.round(v*100)+'%')=>{
      const out=h('output',null,show(s[k])),i=h('input',{type:'range',min:String(min),max:String(max),step:String(step),'aria-label':name});i.value=s[k];
      i.oninput=()=>{q.set(k,+i.value);out.textContent=show(+i.value)};
      return h('label.setting',null,h('span',null,name),h('span.slide',null,i,out));
    };
    const onoff=[[true,'On'],[false,'Off']];
    return [h('h3',null,'Picture'),
      pick('quality','Sharpness',[['high','High'],['balanced','Balanced'],['fast','Fast']],'Lower this if walking is not smooth'),
      slide('fov','Field of view',45,80,1,v=>v+'°'),
      pick('people','People and animals',onoff,'Opens the city again'),
      h('h3',null,'Comfort'),
      pick('motion','Head movement',[['off','None'],['subtle','Slight'],['full','Full']]),
      slide('look','Look speed',.3,2.5,.05),
      pick('invertY','Invert up and down',onoff),
      h('h3',null,'Reading'),
      pick('text','Text size',[[1,'Normal'],[1.2,'Large'],[1.45,'Largest']]),
      pick('contrast','Strong contrast',onoff),
      pick('captions','Describe sounds in words',onoff),
      pick('markers','Show the way on guided walks',onoff),
      pick('smallMap','Small round map',onoff),
      pick('hints','Show hints',onoff),
      h('h3',null,'Sound'),
      slide('volume','Everything',0,1,.02),slide('ambience','Wind, water and insects',0,1,.02),slide('voices','People and work',0,1,.02),slide('steps','Footsteps',0,1,.02),slide('music','Music',0,1,.02),
      h('p.note',null,h('button.plain',{onclick:()=>{const people=s.people;Object.assign(s,defaults,{people});saveSettings(s);this.applySettings();this.openMenu('settings')}},'Return to the original settings'),
        ' ',h('button.plain',{onclick:e=>{if(e.currentTarget.dataset.sure){this.found.clear();this.read.clear();this.walked.clear();this.endWalk();try{localStorage.removeItem('athens.visit.1')}catch{}this.saved=loadVisit();e.currentTarget.textContent='Progress forgotten'}else{e.currentTarget.dataset.sure='1';e.currentTarget.textContent='Press again to forget places and walks'}}},'Forget my progress')),
      h('p.note',null,'Settings and progress stay in this browser. Nothing is sent anywhere.')];
  }
  _page_controls(){return controlsPage(this,{h,key})}
  _page_about(){
    const row=(kind,title,text)=>h('div.fact',null,mark(kind),h('div',null,h('h3',null,title),h('p',null,text)));
    const link=(url,text)=>h('a',{href:url,target:'_blank',rel:'noopener'},text);
    return [h('p.lead',null,'This is a reconstruction of one summer. Some of it was dug from the ground, some is argued from evidence, and some had to be made up. Every label tells you which is which.'),
      row('known','Known','Excavated walls and streets, buildings that still stand, inscriptions, and what ancient writers report.'),
      row('inferred','Inferred','Missing parts restored from comparison: the height of a tower, the line of a street between two digs. Scholars may disagree.'),
      row('invented','Invented','Ordinary houses between the excavations, people and what they say, trees, goods, music. Plausible for the date, but not evidence.'),
      h('h3',null,'Look further'),
      h('ul.links',null,h('li',null,link('/docs/Reconstruction.html','Research atlas'),': every site, its evidence and its limits'),
        h('li',null,link('/tools/sounds.html','Every sound by name'),': hear each one alone'),h('li',null,link('/docs/HISTORICAL_BIBLE.md','Notes on the reconstruction')),h('li',null,link('/ATTRIBUTIONS.md','Credits and licences'))),
      h('p.note',null,'The sounds and music are generated in your browser. The melodies are new; no tune from Athens in 406 BCE survives.')];
  }

  // ---- input ----
  _focusables(){
    const root=this.mode==='menu'?this.menu:this.mode==='title'?this.title:this.mode==='photo'?this.photo.el:null;
    return root?[...root.querySelectorAll('button,a,input,summary')].filter(e=>e.getClientRects().length):[];
  }
  move(step){const f=this._focusables();if(f.length)f[(f.indexOf(document.activeElement)+step+f.length)%f.length].focus()}
  _panelKey(e){
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const range=e.target.type==='range';
    if(this.mode==='menu'||this.mode==='title'){
      if(e.code==='Escape'&&this.mode==='menu')this.closeMenu();
      else if(e.code==='Tab')this.move(e.shiftKey?-1:1);
      else if(e.code==='ArrowDown'||(e.code==='ArrowRight'&&!range))this.move(1);
      else if(e.code==='ArrowUp'||(e.code==='ArrowLeft'&&!range))this.move(-1);
      else if(['Enter','Space'].includes(e.code)||range){e.stopPropagation();return}
      else return;
    }else if(this.mode==='photo'&&range&&e.code!=='Escape'){e.stopPropagation();return}
    else if(!this.modal&&['Enter','Space'].includes(e.code)){e.stopPropagation();return}
    else return;
    e.preventDefault();e.stopPropagation();
  }
  key(e){
    const c=e.code;
    if(this.mode==='opening'){if(this.t>.7&&!e.repeat)this.hurry();return true}
    if(this.mode==='photo')return this.photo.key(e);
    if(this.mode==='view'){if(!e.repeat)this.moments.endView();return true}
    if(this.mode==='game')return this.game.key(e);
    if(this.mode==='title'||this.mode==='menu'){
      if(c==='Escape'&&this.mode==='menu')this.closeMenu();
      else if(['ArrowDown','ArrowRight','Tab'].includes(c)){e.preventDefault();this.move(e.shiftKey?-1:1)}
      else if(['ArrowUp','ArrowLeft'].includes(c)){e.preventDefault();this.move(-1)}
      return true;
    }
    if(e.repeat||this.map.isOpen)return false;
    if(this.game?.on&&this.walker.active){
      if(c==='KeyJ')return this.openMenu('journal'),true;
      if(c==='KeyZ')return this.game.ask(),true;
    }
    if(c==='KeyL')return this.readLabel(),true;
    if(c==='KeyX'&&!this.modal&&this.moments.act())return true;
    if(c==='Escape'&&(this.moments.closeObject()||this.moments.seat&&(this.moments.stand(),true)))return true;
    if(!this.walker.active)return false;
    if(c==='KeyO')return this.openMenu('walks'),true;
    if(c==='KeyH')return this.openMenu('controls'),true;
    if(c==='KeyK')return this.photo.open(),true;
    if(c==='Escape'){if(this.labelPlace)this.closeLabel();else if(!this.story.note.hidden||document.body.classList.contains('tools'))return false;else this.openMenu(this.game?.on?'journal':'walks');return true}
    if(this.tour){
      if(c==='Enter')return this.tour.state==='there'?this.next():this.toggleStroll(),true;
      if(c==='KeyT')return this.toggleStroll(),true;
      if(c==='KeyU')return this.skip(),true;
    }
    return false;
  }
  hurry(){this.t=Math.max(this.t,this.openingTime-.01)}
  pad(act){
    if(this.mode==='opening'){this.hurry();return true}
    if(this.mode==='photo')return this.photo.pad(act);
    if(this.mode==='view'){this.moments.endView();return true}
    if(this.mode==='game')return this.game.pad(act);
    if(act==='time_back'&&this.game?.on&&!this.modal&&!this.map.isOpen)return this.game.ask(),true;
    if(this.modal){
      if(act==='map_next')this.move(1);else if(act==='map_prev')this.move(-1);
      else if(act==='map_confirm'){const el=document.activeElement;if(el?.type==='range'){el.value=+el.value+(el.max-el.min)/10>=+el.max?el.min:+el.value+(el.max-el.min)/10;el.oninput()}else if(this.root.contains(el))el.click()}
      else if(act==='close_modal'||act==='map'||act==='menu')this.closeMenu();
      return true;
    }
    if(act==='menu'){if(!this.map.isOpen)this.openMenu(this.game?.on?'journal':'walks');return true}
    if(act==='weather'&&!this.map.isOpen){if((this.moments.near||this.moments.object)&&this.moments.act())return true;if(this.tour?.state==='there'&&!this.labelPlace)this.next();else if(this.tour?.state==='going')this.toggleStroll();else if(this.near||this.labelPlace)this.readLabel();else return false;return true}
    return false;
  }
  setVisible(on){this.visible=on;this.root.classList.toggle('off',!on)}
  afterRender(){this.photo.afterRender()}
}
