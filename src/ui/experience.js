// Everything a visitor sees between opening the page and leaving the city:
// title, opening, arrivals, museum labels, guided walks, menu, photographs,
// settings and saved progress. The city itself knows nothing about it. The
// page calls update() each frame after the walker has moved, and key() and
// pad() for input that belongs to this layer.
import {bring} from '../core/again.js';
import {hearthSmoke} from '../world/hearth-smoke.js';
import {goOn} from '../core/lost-picture.js';
import {session} from '../core/session.js';
import * as THREE from 'three/webgpu';
import {lookAway} from '../game/hero-fade.js';
import {places,visitable,placeById,walks} from '../data/places.js';
import {loadSettings,saveSettings,loadVisit,saveVisit,defaults} from './settings.js';
import {Wayfinder,Trail} from './wayfinder.js';
import {PhotoMode} from './photo.js';
import {TouchControls} from './touch.js';
import {controlsPage,keyName,hands,meaning} from '../game/hero-controls.js';
import {Moments} from './moments.js';
import {LookAbout} from './look-about.js';
import {Coach} from './coach.js';
import {Herms} from '../life/herms/core.js';
import * as saves from './saves.js';
import {book} from '../life/hud/pages.js';
import {dayLine} from '../life/hud/moon.js';
import {cue} from '../life/hud/cues.js';
import {may,stays,survey,screen,AIR,titleHere} from '../life/hud/priority.js';
import {onPlot} from '../world/home-site.js';
import {opening,seasons,tale,unbroken} from './threshold.js';
import {date,slot,yearLine} from '../life/calendar.js';
import {outdoors} from '../living/outdoors.js';
import {ATTIC_WALK_LIMITS} from '../geo/attic-coast.js';
import {queryNearestRoad} from '../city/athens_master_plan.js';
import {load as loadGame} from '../game/save.js';

import {h} from './h.js';
import {SoftLens} from './soft-lens.js';
export {h};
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
export const titleShot={eye:[-560,8,60],target:[-60,2,-142],fov:28,hour:18.55};
// The title looks over the roofs from the western hill, half a mile from the gate. A walk begins with a short drop at the gate itself.
const arrival={eye:[-727.5,7.5,-831.5],target:[-640,7,-745],fov:46};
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

// The days that stand for the seasons of the settings: bare vines, snow on Hymettos, the flowers of March.
const years={autumn:slot('Maimakterion',6),winter:slot('Gamelion',18),spring:slot('Elaphebolion',12)};
export class Experience{
  constructor({engine,walker,audio,story,map,weather,collision,visit,setTime,getHour,loadingEl,toggleTools}){
    Object.assign(this,{engine,walker,audio,story,map,weather,collision,visiting:visit,setTime,getHour,loadingEl,toggleTools});
    this.settings=loadSettings();
    this.saved=loadVisit(ATTIC_WALK_LIMITS);
    this.found=new Set(this.saved.found);this.read=new Set(this.saved.read);this.walked=new Set(this.saved.walked);
    this.mode=null;               // title · opening · menu · photo · view · game · choice, or null while walking
    this.game=null;               // the story (src/game/story-mode.js), once somebody chooses it
    this.visible=true;this.here=null;this.near=null;this.tour=null;this.trail=null;
    this.named=new Map();this.t=0;this.slow=0;this.saveIn=4;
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
    this.moments=new Moments(this);this.about=new LookAbout(this);this.coach=new Coach(this);this.herms=new Herms(this);
    addEventListener('mousemove',e=>{if(!walker.pointerLocked&&Math.abs(e.movementX)+Math.abs(e.movementY)>2)this.navTill=this.t+3.2});
    // ▼ on the gamepad opens the choice; the view from above is reached with the mouse.
    if(walker.toggle){const own=walker.toggle.bind(walker);walker.toggle=()=>{if(this.visiting&&walker.active&&walker.activeInputDevice==='gamepad'){this.moments.choosing?this.moments.endChoice():this.moments.choose();return}own()}}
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
    this.places=visitable;this.points=['N','NE','E','SE','S','SW','W','NW'].map((t,i)=>{const el=h('span'+(i%2?'.minor':''),null,t);this.compass.append(el);return {el,angle:i*Math.PI/4,shown:null}});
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
      h('button.story-only',{onclick:()=>q.game?.life.key('KeyI'),title:'What he has with him'},key('I'),'Satchel'),
      h('button.story-only',{onclick:()=>q.openMenu('book'),title:'Journal'},key('J'),'Journal'),
      h('button',{onclick:()=>q.openMenu(),title:'Menu'},key('Esc'),'Menu'));
    this.root=h('div.xp',{id:'xp'},this.compass,this.goal,this.nav,this.arrival,this.card,this.hint,this.sound,this.label,this.toastEl,this.caption,this.veil,this.menu,this.title);
    document.body.append(this.root);
    this.root.addEventListener('keydown',e=>this._panelKey(e));
  }

  // ---- settings ----
  applySettings(){
    const s=this.settings,w=this.walker,e=this.engine,b=document.body;
    b.style.setProperty('--words',s.text);b.style.setProperty('--said',s.said);b.classList.toggle('safe',s.safe);this.map.dirty=true;
    b.classList.toggle('strong',s.contrast);b.classList.toggle('large',s.text>1.3);b.classList.toggle('plain-font',s.font==='plain');b.classList.toggle('one-hand',s.hand!=='both');b.classList.toggle('left-hand',s.hand==='left');b.classList.toggle('still',s.motion==='off');
    if(this.visiting||localStorage.getItem('athens.settings.1')){
      w.reducedMotion=s.motion==='off'?true:null;
      w.headMotion=s.motion==='full'?1:.45;
      w.baseFov=s.fov;w.sprintFov=s.fov+2.5;w._currentFov=s.fov;
      w.invertY=s.invertY;if(s.arm&&Number.isFinite(w._desiredArmDist))w._desiredArmDist=Math.max(w._armMin??0,Math.min(w._armMax??9,s.arm));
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
  resized(){this._fit?.();this._w=null}
  set(k,v){
    this.settings[k]=v;saveSettings(this.settings);
    if(k==='people'||k==='light'){this.save();const to=new URL(location.href);to.searchParams.delete('light');if(to.href===location.href)location.reload();else location.replace(to);return}
    if(k==='year')return void this._year();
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
      game.begun&&h('button.primary',{onclick:()=>this.playStory('continue')},'Continue',h('small',null,saves.where(game))),
      h('button'+(game.begun?'':'.primary'),{onclick:()=>this.newStory()},'New story',h('small',null,'The Meal Tub. A rower comes home from the battle')),
      h('button',{onclick:()=>at?this.resume():begin()},'Walk freely',h('small',null,'Free roam. '+(at?(at.place?'Near '+at.place:'Where you left off')+(walk?', on “'+walk.name+'”':''):'The whole city, and nobody waiting'))),
      h('button',{onclick:()=>this.openMenu('settings')},'Settings'),
      h('div.title-row.minor',null,game.begun&&h('button',{onclick:()=>this.openMenu('saves')},'Saved stories'),h('button',{onclick:()=>this.openMenu('walks')},'Guided walks'),h('button',{onclick:()=>this.photoVisit()},'Photographs'),h('button',{onclick:()=>this.openMenu('about')},'What is known')),
    ),h('p.title-foot',null,'Sound on is best. Keys and mouse, a gamepad, or two thumbs.'));
    // A story chosen while the city was loading goes on from here. The title does not come back.
    const early=window.__THRESHOLD,choice=goOn()??early?.choice,on=/^story(:continue)?$/.test(choice??'');
    this.title.hidden=on;
    this.loadingEl.classList.add('ready');
    document.body.classList.add('at-title');session.leisure=true;
    if(!on)this.title.querySelector('button').focus({preventScroll:true});
    // A choice made while the city was loading is carried out now.
    if(on){this.cover=early;return void this._goOn(choice==='story'?'begin':'continue',early)}
    early?.remove();if(!choice)return;
    if(choice==='begin')this.begin(performance.now()-early.said);
    else if(choice==='resume'&&at)this.resume();
    else if(choice.startsWith('story:'))this.playStory(choice.slice(6));
    else if(choice==='photo')this.photoVisit();
    else if(choice.startsWith('walk:'))this.startWalk(walks.find(w=>w.id===choice.slice(5))??walks[0]);
    else this.openMenu(choice);
  }
  // The sentence that stands there is read to its end, and then the counting begins.
  async _goOn(how,early){
    const said=early?performance.now()-early.said:0,left=how==='begin'?4300-said:0;
    if(early&&left>0)await new Promise(r=>setTimeout(r,left));
    return this.playStory(how,early?Math.max(said,4300):0);
  }
  _uncover(){this.cover?.remove();this.cover=null}
  // The story's own code is fetched here and nowhere else.
  async playStory(how,read=0){
    document.body.classList.add('fetching');
    // From here on it is dark until the first card: the title is not seen again.
    if(how==='begin'&&this.mode==='title'&&!this.cover){const root=h('div.xp.early.dark',null,tale()),t0=performance.now();document.body.append(root);this.cover=root;read=()=>performance.now()-t0}
    try{const {Story}=await bring(()=>import('../game/story-mode.js'));this.game??=new Story(this)}
    catch(e){console.warn('[athens] the story could not be opened',e);this._uncover();if(this.mode==='title')this.title.hidden=false;this.toast('The story could not be opened. Check the connection and try again.');return}
    finally{document.body.classList.remove('fetching')}
    if(how==='acts')return this.openMenu('story');
    if(how==='begin')saves.keep();
    if(this.mode==='title')this._leaveTitle(true);
    this.mode=null;
    if(how==='continue')this._resumed();else this.game.begin(1,{read:typeof read==='function'?read():read});
    this._uncover();
  }
  // A story that is under way is not thrown away for a new one.
  newStory(){if(loadGame().begun&&saves.list().every(s=>!s.empty))return this.askFresh();return this.playStory('begin')}
  /** Nowhere to keep the last story: ask here on the title. The page of saved stories is one press away. */
  askFresh(){
    const b=[...this.title.querySelectorAll('button')].find(b=>b.firstChild?.textContent==='New story'||b.dataset.fresh);if(!b)return this.openMenu('saves');
    if(b.dataset.fresh)return this.playStory('begin');
    b.dataset.fresh='1';b.replaceChildren('New story, and give up the last one',h('small',null,'All three places are full. Press again, or make room under Saved stories'));
  }
  // After a break of a day: what happened last, in three sentences.
  _resumed(){
    const g=this.game;g.resume();const seen=g.state.life?.plug?.hud?.seen??0;
    if(!seen||Date.now()-seen<8*3600e3)return;
    const hud=g.life.byId.get('hud'),lines=hud?.lastTime?.(g.life)??[];
    if(lines.length){g.busy('card');g.cards([{small:'Last time',text:lines.join(' ')}],()=>g.showTask(true))}
  }
  photoVisit(){
    this._leaveTitle();this.mode=null;const at=this.saved.at;if(at)this.setTime(at.hour);
    this.travel(at?[at.x,at.z,at.yaw,at.pitch]:landing);this.photo.open();
  }
  // E, or X on a gamepad: the story's people come before doors.
  // What E does here is weighed in moments.js; only doors come back to the page.
  interact(){return false}
  // The time of year for whoever walks without a story, which has its own
  // calendar. Another sun and another land come only while the veil is down.
  async _year(){
    if(!this.visiting||this.game?.on)return;
    const {showDay,dayShown}=await bring(()=>import('../world/seasons.js')),at=years[this.settings.year];if(this.game?.on)return;
    const d=at===undefined?null:date(at);if(dayShown()===(d?.slot??-1))return;
    this.veil.hidden=false;this.veil.classList.remove('lift');this.veilTime=0;this.steady=0;
    showDay(this.engine,d);
  }
  _leaveTitle(story=false){
    if(!story)this._year();
    this.supper?.mesh.removeFromParent();this.supper=null;
    // A key pressed in the same moment must not press the button it stood on.
    if(this.title.contains(document.activeElement))document.activeElement.blur();
    this.title.hidden=true;document.body.classList.remove('at-title');session.leisure=false;
    this.loadingEl.classList.add('gone');
    setTimeout(()=>{this.loadingEl.style.display='none'},1300);
  }
  begin(read=0){
    this._leaveTitle();this.mode='opening';this.t=0;this.closed=null;this.veil.hidden=false;this.veil.classList.remove('lift');this.veilTime=0;this.steady=0;
    this.audio.pluck?.(1);
    const still=this.settings.motion==='off';
    this.openingTime=read>5000?(still?1:5.6):still?3.2:7;
    this.caption.classList.toggle('said',read>1000);
    this.caption.replaceChildren(h('p',null,...unbroken(opening(this.settings.year)[0])),
      h('p.later',null,...unbroken(opening()[1])),
      h('small',null,this.touch.on||matchMedia('(pointer:coarse)').matches?'Tap to go on':'Press any key to go on'));
    this.caption.hidden=false;
  }
  _endOpening(){
    this.mode=null;this.caption.hidden=true;
    const c=this.engine.camera;c.fov=this.walker.baseFov;c.updateProjectionMatrix();
    this.audio.pluck?.(4);
    this.walker.startView();
    this.here=null;this._teach();
  }
  resume(){
    const at=this.saved.at;this._leaveTitle();this.mode=null;
    this.setTime(at.hour);
    this.travel([at.x,at.z,at.yaw,at.pitch]);
    this.walker.startView();
    const w=this.saved.walk;if(w){const walk=walks.find(v=>v.id===w.id);if(walk&&walk.stops[w.stop])this.startWalk(walk,w.stop,false)}
    this._teach();
  }

  // Move at once behind a dark veil, and lift it when the new place is drawn.
  travel([x,z,yaw,pitch=-.02]){
    const w=this.walker;
    this.stopStroll();this.trail=null;this.closeLabel();
    this.veil.hidden=false;this.veil.classList.remove('lift');this.veilTime=0;this.steady=0;
    w.enterAt(x,z,yaw,pitch,true);
    this.here=null;this.bound=null;this.engine.camera.fov=w.baseFov;this.engine.camera.updateProjectionMatrix();
    if(this.tour?.state==='going')this._route();
  }
  visitPlace(p){this.closeMenu();this.travel(p.view);this.bound=p}

  // ---- each frame ----
  update(dt){
    this.placed=false;this._frame(dt);
    // Whoever holds the lens now, it goes there and does not jump.
    (this.lens??=new SoftLens(this.engine,{still:()=>this.settings.motion==='off',
      hidden:()=>!['game','view',null].includes(this.mode??null)||!this.veil.hidden||!!this.game?.cardEl&&!this.game.cardEl.hidden||!!this.herms.trip,
      open:(a,b)=>!(this.collision?.raycastCameraArm?.(a.x,a.y,a.z,b.x,b.y,b.z,.12)<.999)&&!this.game?.talk?.meets?.(a,b)})).update(dt,this.placed&&this.engine.camera.position.equals(this._held));
  }
  _frame(dt){
    this.t+=dt;
    const w=this.walker,c=this.engine.camera;
    if(this.hourGoal!=null)this._easeHour(dt);
    if(!this.veil.hidden){
      this.veilTime+=dt;this.steady=dt<.05?this.steady+1:0;
      // Far places may still be loading in the first seconds of a visit.
      if(this.veilTime>.3&&(session.near||this.veilTime>9)&&(this.steady>7||this.veilTime>2.6))this.veil.classList.add('lift');
      if(this.veil.classList.contains('lift')&&(this.veilOut=(this.veilOut??0)+dt)>.7){this.veil.hidden=true;this.veilOut=0}
    }
    this._mouse();survey(this);
    const shown=this.visible&&!['title','opening','photo'].includes(this.mode)&&this.under!=='title'&&w.active&&!this.modal&&!this.map.isOpen&&!this.story.open;
    if(this._shown!==shown){this._shown=shown;this.root.classList.toggle('quiet',!shown)}
    if(this.mode==='title'||this.under==='title')return this._titleCamera(dt);
    if(this.mode==='opening')return this._openingCamera(dt);
    if(this.mode==='photo')return this.photo.update(dt);
    if(this.mode==='view')return this.moments.update(dt);
    if(this.game?.on){this.game.update(dt);this.game.signs?.update(dt);if(this.mode==='game')return;this.game.search()}
    this.touch.update(dt);
    this._search();
    if(this.strolling)this._stroll(dt);
    this.moments.update(dt);this.about.update(dt);
    this.herms.update(dt);
    if(!shown)return;
    this._turning(dt);this._chrome();
    if(this.compassOn)this._compass();this._marker();this._line();
    if((this.lookIn=(this.lookIn??0)-dt)<=0){this.lookIn=.1;this.moments.notice()}
    if((this.slow-=dt)<=0){this.slow=.25;this._notice();}
    if((this.saveIn-=dt)<=0){this.saveIn=5;this.save();const a=w._desiredArmDist;if(w.thirdPerson&&Number.isFinite(a)&&Math.abs(a-(this.armWas??a))>.05){this.settings.arm=+a.toFixed(2);saveSettings(this.settings)}this.armWas=a}
  }
  // Whatever opens over the city gives the mouse back as it found it.
  _mouse(){
    const w=this.walker,open=this.modal||this.map.isOpen||this.story.open;
    if(open&&!this.wasOpen)this.hadMouse=!!this.lockedBefore;
    else if(!open&&this.wasOpen&&this.hadMouse){this.hadMouse=false;if(!w.pointerLocked&&document.hasFocus())try{this.engine.renderer.domElement.requestPointerLock?.()?.catch?.(()=>{})}catch{}}
    this.wasOpen=open;if(!open)this.lockedBefore=w.pointerLocked;
  }
  // The screen is empty as long as nothing is asked of it: the buttons come
  // with the mouse, the compass with a question.
  _chrome(){
    const s=this.settings,g=this.game?.on?this.game:null;
    const nav=this.touch.on||this.about.on||!this.walker.pointerLocked&&this.t<(this.navTill??0);
    if(nav!==this.navOn){this.navOn=nav;this.nav.classList.toggle('away',!nav);this.root.classList.toggle('shade',!!nav||!!this.compassOn)}
    const c=s.compass||this.about.on||!!this.tour||!!g?.way;
    if(c!==this.compassOn){this.compassOn=c;this.compass.classList.toggle('away',!c);this.root.classList.toggle('shade',!!nav||c)}
  }
  // One hand on the keys: sideways also turns him, since nobody holds the mouse.
  _turning(dt){
    const w=this.walker;if(this.settings.hand==='both'||!w._codes)return;
    const k=(w._codes.has('KeyA')?1:0)-(w._codes.has('KeyD')?1:0);if(k)w.yaw+=k*1.7*this.settings.look*dt;
  }
  // The guide line, for those who want one: a few marks on the ground ahead.
  _line(){
    const T=this.settings.guide?(this.game?.on?this.game.trail:this.trail):null,D=this.dots;
    if(!T){if(D&&!D.el.hidden)D.el.hidden=true;return}
    const d=D??(this.dots={el:this.root.appendChild(h('div.guide-line',{'aria-hidden':'true'})),all:null,at:[]});d.all??=Array.from({length:9},()=>d.el.appendChild(h('i')));d.el.hidden=false;
    const w=this.walker.worldPos,c=this.engine.camera,o=this.engine.floatingOrigin;
// The marks lie still on the ground, every 2.4 m of the way; he walks past them.
    const here=T.locate(w.x,w.z,0),first=here.left%2.4,k=Math.floor(here.left/2.4);
    if(k!==d.k||T!==d.of){d.k=k;d.of=T;for(let i=0;i<9;i++){const l=T.locate(w.x,w.z,first+i*2.4),p=d.at[i]??={x:0,y:0,z:0};p.x=l.x;p.z=l.z;p.y=this.walker._groundYAt(l.x,l.z)+.06}}
    c.updateMatrixWorld();
    for(let i=0;i<9;i++){
      const el=d.all[i],p=d.at[i],[x,z]=o.worldToLocalXZ(p.x,p.z),n=this._v.set(x,p.y,z).project(c),on=n.z<1&&Math.abs(n.x)<1&&Math.abs(n.y)<1,far=(first+i*2.4)/21.6;
      const seen=on?Math.max(0,Math.min(1,(1-far)*2.4,(first+i*2.4)/1.2)).toFixed(2):'0';if(el.seen!==seen)el.style.opacity=el.seen=seen;
      if(on){const put='translate3d('+((n.x+1)*innerWidth/2).toFixed(1)+'px,'+((1-n.y)*innerHeight/2).toFixed(1)+'px,0) scale('+(1.15-far*.6).toFixed(2)+')';if(el.put!==put)el.style.transform=el.put=put}
    }
  }

  _place(eye,target,fov){
    // A film's lens is not his own: nobody is thinned out for standing between it and him.
    lookAway();this.placed=true;
    const c=this.engine.camera,o=this.engine.floatingOrigin,[x,z]=o.worldToLocalXZ(eye[0],eye[2]),[u,v]=o.worldToLocalXZ(target[0],target[2]);
    c.position.set(x,eye[1],z);(this._held??=c.position.clone()).copy(c.position);this._v.set(u,target[1],v);c.lookAt(this._v);
    if(Math.abs(c.fov-fov)>.001){c.fov=fov;c.updateProjectionMatrix()}
  }
  _titleView(t){
    const g=this._titleGround??=[this.walker._groundYAt(titleShot.eye[0],titleShot.eye[2]),this.walker._groundYAt(titleShot.target[0],titleShot.target[2])];
    const {eye,target,fov}=titleShot,k=this.settings.motion==='off'?0:1;
    // Starts exactly where the loading picture was taken, then breathes.
    const a=k*1.6*(1-Math.cos(t*.07)),b=k*.5*(1-Math.cos(t*.11));
    return {eye:[eye[0]+a*.76,eye[1]+g[0]+b,eye[2]-a*.65],target:[target[0],target[1]+g[1],target[2]],fov};
  }
  // Supper is on: a dozen hearths between the lens and the rock. Gone with the title.
  _titleSmoke(t){
    if(!this.supper){
      const g=(x,z)=>this.walker._groundYAt(x,z),[ex,,ez]=titleShot.eye,[tx,,tz]=titleShot.target,r=Math.hypot(tx-ex,tz-ez),u=(tx-ex)/r,v=(tz-ez)/r;
      this.supper=hearthSmoke([[118,-22,.42],[150,6,.40],[176,-41,.38],[196,24,.36],[222,-12,.36],[236,48,.34],[262,-58,.32],[284,15,.32],[300,-30,.30],[322,42,.28],[346,-74,.28],[362,-6,.26]]
        .map(([d,side,k],i)=>{const x=ex+u*d-v*side,z=ez+v*d+u*side;return [x,g(x,z)+6.2,z,24+(i*7)%5*4,9+(i*3)%4*1.6,k*1.75]}),'title smoke');
      this.supper.u.tone.value.setRGB(.86,.74,.68);this.engine.addWorld(this.supper.mesh);
    }
    this.supper.update(t+40);
  }
  /** The lens as the walker has set it in this frame, behind him or in his eyes: where a film of an arrival has to end. */
  _ownLens(){
    const w=this.walker,c=this.engine.camera;
    // Behind him or in his eyes: that is settled before the film, not after it.
    if(!w._given&&!w.guided&&w.active)w.startView?.();w._atCut?.();const [x,z]=this.engine.floatingOrigin.localToWorldXZ(c.position.x,c.position.z),d=c.getWorldDirection(this._d??=this._v.clone());
    return {eye:[x,c.position.y,z],d,fov:w.hero?.leads?c.fov:w.baseFov};
  }
  _titleCamera(){
    // The story is fetched while the title stands, so that it begins at once.
    if(this.t>1.5&&!this.ahead)this.ahead=Promise.all([bring(()=>import('../game/story-mode.js')),bring(()=>import('../game/story-shore.js'))]).catch(()=>{});
    this._titleSmoke(this.t);const v=this._titleView(this.t);this._place(v.eye,v.target,v.fov)}
  _openingCamera(dt){
    const w=this.walker,n=this.openingTime,still=this.settings.motion==='off';
    // Nothing moves behind the veil.
    if(!this.veil.hidden&&!this.veil.classList.contains('lift')&&!still)this.t=Math.min(this.t,.9);
    const u=still?(this.t>.6?1:0):smooth((this.t-1.1)/(n-1.3)),g=this._arrivalGround??=[arrival.eye,arrival.target].map(p=>w._groundYAt(p[0],p[2]));
    const a={eye:[arrival.eye[0],arrival.eye[1]+g[0],arrival.eye[2]],target:[arrival.target[0],arrival.target[1]+g[1],arrival.target[2]],fov:arrival.fov},{eye,d,fov}=this._ownLens();
    // Down past the tombs and out over the road, then to standing height.
    const mix=(p,q,k)=>p+(q-p)*k,side=Math.sin(u*Math.PI)*2.2;
    const at=[mix(a.eye[0],eye[0],u)+side*.7,mix(a.eye[1],eye[1],smooth(Math.min(1,u*1.12))),mix(a.eye[2],eye[2],u)+side*.7];
    const reach=Math.hypot(a.target[0]-a.eye[0],a.target[1]-a.eye[1],a.target[2]-a.eye[2]);
    const l=[(a.target[0]-a.eye[0])/reach,(a.target[1]-a.eye[1])/reach,(a.target[2]-a.eye[2])/reach],dir=[mix(l[0],d.x,u),mix(l[1],d.y,u),mix(l[2],d.z,u)];
    this._place(at,[at[0]+dir[0]*40,at[1]+dir[1]*40,at[2]+dir[2]*40],mix(a.fov,fov,u));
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
    const m=this.game?.on&&!this.game.way?this.game.mark:null,g=m?(this._to??={x:0,z:0}):this.game?.on?this.game.way:this.target;if(m){g.x=m.at[0];g.z=m.at[1]}
    if(g){
      // Beside or behind him the mark waits at the end of the band, as an arrow to the side he has to turn to.
      const p=this.walker.worldPos,q=this.compassGoal,a=Math.atan2(g.x-p.x,-(g.z-p.z)),off=wrap(a-heading),side=Math.abs(off)<.94?0:q.side&&Math.abs(off)>2.8?q.side:Math.sign(off);
      if(side!==(q.side??0)){q.side=side;q.el.className=side?side<0?'left':'right':''}
      if(!side)put(q,a);else if(q.shown!=='end'+side){q.shown='end'+side;q.el.style.opacity=1;q.el.style.transform='translateX('+side*width*.49+'px) translateX(-50%)'}
    }
    else if(this.compassGoal.shown!==null){this.compassGoal.shown=null;this.compassGoal.el.style.opacity=0}
  }

  // The next point of the way, hung in the air at head height.
  _marker(){
    const g=this.game?.on?(this.settings.guide?this.game.way:null):this.target,w=this.walker.worldPos;let on=false;
    if(g&&(this.game?.on||this.settings.markers)){
      let at=g,left=Math.hypot(g.x-w.x,g.z-w.z);
      if(this.trail){const l=this.trail.locate(w.x,w.z,16);left=l.left+l.off;if(left>18)at=l;
        if(l.off>26&&this.t-(this.routedAt??0)>4)this._route()}
      this.left=left;
      const c=this.engine.camera,o=this.engine.floatingOrigin,[x,z]=o.worldToLocalXZ(at.x,at.z);
      if(this._gx!==at.x||this._gz!==at.z){this._gx=at.x;this._gz=at.z;this._gy=this.walker._groundYAt(at.x,at.z)+2.1}
      c.updateMatrixWorld();const n=this._v.set(x,this._gy,z).project(c);
      if(n.z<1&&Math.abs(n.x)<.94&&Math.abs(n.y)<.8&&left>7){
        on=true;const put='translate3d('+((n.x+1)*innerWidth/2).toFixed(1)+'px,'+((1-n.y)*innerHeight/2).toFixed(1)+'px,0)';if(put!==this._put){this._put=put;this.goal.style.transform=put}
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
    const title=this._title(best,x,z);
    if(title!==this.here){
      this.here=title;
      if(title)this._arrive(title);
    }
    if(this.labelPlace&&Math.hypot(this.labelPlace.at[0]-x,this.labelPlace.at[1]-z)>this.labelPlace.r*1.4+22)this.closeLabel();
    if(this.tour)this._tourStep();
    this.coach.notice();
    if(!this.story.tracking&&this.story.storyEnabled&&this.visiting&&(this.story.stage!==0||Math.hypot(x-218,z-62)<70)&&!this._told){this._told=true;this.story.tracking=true}
    // Say when the city sounds are described in words.
    if(this.settings.captions){const t=this.audio.describe?.()??'';if(t!==this._heard){this._heard=t;this.sound.textContent=t;this.sound.classList.toggle('some',!!t)}}
  }
  // People say things to each other as he goes by (src/game/story-street.js).
  _voices(x,z){
    if(!this.street){
      if(this.t<20||!this.visiting||this._street)return;this._street=true;
      bring(()=>import('../game/story-street.js')).then(({Street})=>{const el=h('p.voice',{hidden:true,'aria-live':'polite'});this.root.append(el);
        const free={seen:[],heard:new Map()},on=()=>this.game?.on;let played=0,last=this.t;
        const now=()=>{const d=Math.min(1,Math.max(0,this.t-last));last=this.t;if(on())return this.game.played(d);return played+=d};
        this.street=new Street({el,now,act:()=>on()?this.game.state.act:0,seen:()=>on()?this.game.state.seen:free.seen,keep:(v,t,late)=>on()?this.game.overheard(v,t,late):free.seen.push('voice:'+v.id,...(late?['late:'+v.id]:[]))});
      }).catch(e=>console.warn('[voices]',e));return;
    }
    const g=this.game,v=this.street,of=g?.on?g.state:null;
    // Another game, another clock.
    if(v.of!==of){v.of=of;v.free??=new Map();v.heard=of?g.heardBefore():v.free;v.times.clear();const t=v.now();v.rest=t+25;v.smallAt=t+100;if(v.until!==null){v.until=null;v.el.classList.add('out')}}
    this.street.notice({x,z,hour:this.getHour(),people:globalThis.__FOLK?.life?.people??[],quiet:!!(this.mode||this.tour||g?.on&&g.hush)||(survey(this).voice?!stays('note')||screen.arrival:!may('note'))});
  }
  /** Which name belongs on the screen here. In the great square first the square; what stands in it only when he stands at it. */
  _title(best,x,z){
    if(!best||this.tour||this.bound)return best;const sq=this._square??=visitable.find(p=>p.id==='agora');
    return titleHere(best,sq,x,z,this.here,this.t-(this.named.get(sq.id)??-1e3));
  }
  _arrive(p){
    const first=!this.found.has(p.id);
    if(this.game?.hush)return;
    // One thing at a time: the name waits until the story has said its line.
    if(this._own()){this.here=null;return}
    const air=AIR-(this.t-(this.titledAt??-1e3));
    if(air>0||!may('note',survey(this))){clearTimeout(this._later);this._later=setTimeout(()=>{if(this.here===p&&this.visiting)this._arrive(p)},Math.max(1,air,(this.game?.asideFor||0)+.9)*1000);return}
    // The guide's card already names the stop.
    if(this.tour?.state==='there'&&this._stop()===p){this.found.add(p.id);return}
    if(!first&&this.t-(this.named.get(p.id)??-1e3)<150)return;
    this.named.set(p.id,this.t);this.titledAt=this.t;
    this.arrival.replaceChildren(h('small',{lang:'el'},p.greek),h('strong',null,p.name),h('span',null,p.date));
    this.arrival.hidden=false;this.arrival.classList.remove('out');void this.arrival.offsetWidth;this.arrival.classList.toggle('first',first);
    clearTimeout(this._arrivalTimer);
    this._arrivalTimer=setTimeout(()=>{this.arrival.classList.add('out');this._arrivalTimer=setTimeout(()=>{this.arrival.hidden=true},700)},first?6500:4200);
    if(first){this.found.add(p.id);this.audio.pluck?.(3);setTimeout(()=>this.audio.pluck?.(5),190);this.save()}
  }
  /** On his own ground nothing is a museum. */
  _own(){const p=this.walker.worldPos;return !!this.game?.on&&onPlot(p.x,p.z,.4)}
  /** Could he see this place from here? A wall in front of him hides it; its own walls do not. Asked again after a step or a second. */
  sees(p){
    const w=this.walker,{x,y,z}=w.worldPos,s=this.seen??={p:null,x:0,z:0,t:-9,ok:true};if(s.p===p&&this.t-s.t<1&&Math.hypot(x-s.x,z-s.z)<1)return s.ok;
    const dx=p.at[0]-x,dz=p.at[1]-z,d=Math.hypot(dx,dz),far=Math.min(60,d-Math.max(12,(p.r??0)*.5));let ok=true;
    // Up to where the place itself begins, towards something eight metres high there.
    if(far>1&&this.collision?.raycastCameraArm){const k=far/d;ok=this.collision.raycastCameraArm(x,y,z,x+dx*k,y+(8-1.62)*k,z+dz*k,.04)>.985}
    s.p=p;s.x=x;s.z=z;s.t=this.t;return s.ok=ok;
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

  // Hints come only to somebody who does not do the thing by himself (coach.js).
  _teach(){this.coach.begin()}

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
  // Two books. The Journal is his: what he does, knows, owes. The menu is the
  // visitor's: settings, controls, light, the stories that are kept.
  get _book(){return this.game?.on?book(this.game.life):[]}
  openMenu(page){
    if(this.mode==='opening')return;
    if(this.mode==='photo')this.photo.close();this.moments.endChoice();this.about.hide();
    this.under=this.mode==='title'?'title':this.mode==='menu'?this.under:null;
    const mine=this.under==='title'?[]:this._book;page??=this.game?.on?'settings':'walks';
    if(page==='book'||page==='journal')page=mine.some(p=>p.id===this.lastPage)?this.lastPage:'now';
    const inBook=mine.find(p=>p.id===page),was=this.mode;
    this.mode='menu';this.walker.suspendInput();this.closeLabel();
    this.map.isOpen&&this.map.setOpen(false);
    const pages=inBook?Object.fromEntries(mine.map(p=>[p.id,p.name])):
      {...(this.game?.on?{}:{walks:'Guided walks'}),settings:'Settings',controls:'Controls',...(this.under?{}:{time:'Light and weather'}),saves:'Saved stories',...(this.game?{story:'Acts of the story'}:{}),about:'What is known'};
    if(page==='story'&&!pages.story)page='saves';
    const body=h('div.page'+(inBook?'.book':''),{id:'menu-page',tabindex:'-1'});
    const go=id=>{
      this.page=id;for(const b of tabs.querySelectorAll('[data-page]'))b.setAttribute('aria-current',b.dataset.page===id?'page':'false');
      let kids;try{const p=inBook&&mine.find(p=>p.id===id);kids=p?[p.make(this.game.life)].flat().filter(k=>k!=null&&k!==false):this['_page_'+id]()}catch(e){console.error('[page] '+id,e);kids=[h('p',null,'This page could not be opened.')]}
      body.replaceChildren(h('h2',null,pages[id]),...kids);body.scrollTop=0;if(inBook)this.lastPage=id;cue(this.audio,inBook?'papyrus':'cloth');
      tabs.querySelector('[aria-current=page]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
    };this.toPage=go;
    const tab=([id,name])=>{const b=h('button',{onclick:()=>go(id)},name);b.dataset.page=id;return b};
    const tabs=h('nav',{'aria-label':inBook?'Journal':'Menu'},
      h('button.back',{onclick:()=>this.closeMenu()},this.under==='title'?'Back':'Return to the city'),
      Object.entries(pages).map(tab),
      !this.under&&h('div.elsewhere',null,
        inBook?h('button',{onclick:()=>this.openMenu('settings')},'Settings and saves'):this.game?.on&&h('button',{onclick:()=>this.openMenu('book')},'Journal'),
        h('button',{onclick:()=>{this.closeMenu();this.map.open?.()}},'Map'),
        !inBook&&h('button',{onclick:()=>{this.closeMenu();this.photo.open()}},'Take a photograph'),
        !inBook&&this.game?.on&&h('button',{onclick:()=>{this.game.leave();this.closeMenu();this.toast('The story keeps its place. Continue it from the title.')}},'Leave the story, walk freely'),
        !inBook&&!this.game?.on&&h('button',{onclick:()=>{this.closeMenu();this.story.journal()}},this.story.storyEnabled?'Journal: A Song for Two':'Field journal'),
        !inBook&&h('button',{onclick:()=>{this.game?.on?this.game.save():this.save();location.reload()}},'Back to the title')));
    const life=inBook&&this.game.life;
    this.menu.replaceChildren(h('div.menu-side',null,h('p.menu-title',null,inBook?'Journal':'Athens',h('small',null,life?.open?dayLine(life.date)+'. '+yearLine(life.date):inBook?seasons.summer:this.game?.on&&this.game.life?.open?yearLine(this.game.life.date):this.game?.on?seasons.summer:seasons[this.settings.year])),tabs,
      h('p.tally',null,this.touch.on?'':this.walker.activeInputDevice==='gamepad'?'LB and RB turn the pages':inBook?[key('Tab'),'turns the pages ',key('J'),'closes']:[key('Esc'),'closes'])),body);
    this.menu.classList.toggle('is-book',!!inBook);this.menu.hidden=false;document.body.classList.add('in-menu');go(page);if(was!=='menu')this.navTill=0;
    (tabs.querySelector('[aria-current=page]')??tabs.firstChild).focus({preventScroll:true});
  }
  _turnPage(step){const all=[...this.menu.querySelectorAll('nav [data-page]')],i=all.findIndex(b=>b.dataset.page===this.page),b=all[(i+step+all.length)%all.length];if(b){this.toPage(b.dataset.page);b.focus({preventScroll:true})}}
  closeMenu(){
    if(this.mode!=='menu')return;
    this.menu.hidden=true;document.body.classList.remove('in-menu');this.mode=this.under;this.under=null;
    if(this.mode==='title')this.title.querySelector('button')?.focus();else document.activeElement?.blur?.();
  }
  _page_saves(){
    const g=this.game,on=g?.on,again=()=>this.openMenu('saves'),now=on?(g.save(),g.state):loadGame(),out=[];
    const when=t=>t?new Date(t).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
    const load=n=>{const leave=()=>{if(on)g.leave()};if(n===undefined)leave();else if(!saves.swap(n,leave))return this.toast('That place could not be read.');this.menu.hidden=true;document.body.classList.remove('in-menu');const from=this.under;this.under=null;this.mode=from;if(g)g.state=loadGame();this.playStory('continue')};
    const sure=(text,ask,f)=>h('button',{onclick:e=>{const b=e.currentTarget;if(b.dataset.sure)return f();b.dataset.sure='1';b.textContent=ask}},text);
    out.push(h('p.lead',null,'The story is written down by itself, every few seconds. Three more places are yours.'));
    out.push(h('div.save',null,h('div',null,h('strong',null,on?'This story':'The last story'),h('span',null,saves.where(now))),h('div.choices',null,now.begun&&!on&&h('button.primary',{onclick:()=>load()},'Continue'),now.begun&&h('button',{onclick:()=>this._saveFile(now)},'Save as a file'))));
    for(const s of saves.list())out.push(h('div.save'+(s.empty?'.empty':''),null,h('div',null,h('strong',null,['','First place','Second place','Third place'][s.n]),h('span',null,s.where),s.at?h('small',null,when(s.at)):''),
      h('div.choices',null,now.begun&&(s.empty?h('button',{onclick:()=>{saves.put(s.n,now);again()}},'Keep it here'):sure('Write over','Press again to write over it',()=>{saves.put(s.n,now);again()})),
        !s.empty&&(now.begun?sure('Go on from here','Press again. The present story is left',()=>load(s.n)):h('button',{onclick:()=>load(s.n)},'Go on from here')),
        !s.empty&&sure('Empty','Press again to empty it',()=>{saves.drop(s.n);again()}))));
    const was=saves.before();if(was)out.push(h('div.save',null,h('div',null,h('strong',null,'The story you left'),h('span',null,was.where),h('small',null,when(was.at))),h('div.choices',null,sure('Go back to it','Press again. The present story is left',()=>load(was.n)))));
    const pick=h('input',{type:'file',accept:'.json,application/json',hidden:true,'aria-label':'A saved story'});
    pick.onchange=async()=>{const f=pick.files?.[0];if(!f)return;const s=saves.parse(await f.text().catch(()=>''));if(!s)return this.toast('That file is not a story from here.');const free=saves.list().find(x=>x.empty);if(!free)return this.toast('All three places are full. Empty one first.');saves.put(free.n,s);this.toast('It is in the '+['','first','second','third'][free.n]+' place.');again()};
    out.push(h('h3',null,'From a file'),h('div.choices',null,h('button',{onclick:()=>pick.click()},'Open a saved story')),pick);
    // The page goes before the story begins: nothing stands in front of its first card.
    const fresh=()=>{this.menu.hidden=true;document.body.classList.remove('in-menu');this.under=null;this.mode='title';this.playStory('begin')};
    if(this.under==='title')out.push(h('h3',null,'From the beginning'),h('div.choices',null,saves.list().every(s=>!s.empty)&&now.begun?sure('New story','All places are full. Press again to give up the last story',fresh):h('button',{onclick:fresh},'New story'),h('button',{onclick:()=>this.playStory('acts')},'Choose an act')));
    out.push(h('p.note',null,'Everything stays in this browser. Nothing is sent anywhere.'));return out;
  }
  _saveFile(state){const u=URL.createObjectURL(new Blob([saves.text(state)],{type:'application/json'})),a=h('a',{href:u,download:'athens-406.json'});a.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}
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
    return [h('p.lead',null,'The sun, moon and stars stand where they stood over Athens in the '+(this.game?.on?yearLine(this.game.life?.open?this.game.life.date:date(8)):seasons[this.settings.year]).toLowerCase().replace(', ',' of ').replace('bce','BCE')+'.'),
      h('div.dial',null,out,slider,h('div.choices',null,jump('Dawn',5.7),jump('Morning',8.5),jump('Noon',12.2),jump('Afternoon',16.2),jump('Sunset',18.7),jump('Night',22.5))),
      ...(this.game?.on?[]:[h('h3',null,'Time of year'),this._years()]),
      h('h3',null,'Weather'),
      h('div.choices',null,[['clear','Clear'],['mist','Golden haze'],['rain','Rain']].map(([id,name])=>h('button',{onclick:()=>{this.weather.setWeather(id);if(!this.game?.on)outdoors.rain=id==='rain'?.7:0}},name))),
      h('p.note',null,'The change shows behind this panel.')];
  }
  _years(){
    const row=h('div.choices',{role:'radiogroup','aria-label':'Time of year'});
    for(const [id,name] of [['summer','Late summer'],['autumn','Late autumn'],['winter','Midwinter'],['spring','Early spring']])row.append(h('button',{role:'radio','aria-checked':String(this.settings.year===id),
      onclick:()=>{if(this.settings.year===id)return;this.set('year',id);this.openMenu('time')}},name));
    return row;
  }
  _page_settings(){
    const s=this.settings,q=this;
    const pick=(k,name,options,note)=>{
      const row=h('div.choices',{role:'radiogroup','aria-label':name});
      for(const [v,label] of options)row.append(h('button',{role:'radio','aria-checked':String(s[k]===v),onclick(){if(k==='hand')q.set('keys',{key:{...hands[v]},pad:q.settings.keys?.pad??{}});q.set(k,v);if(k==='hand'||k==='keys')q.walker.apply?.();for(const b of row.children)b.setAttribute('aria-checked',String(b===this))}},label));
      return h('div.setting',null,h('span',null,name,note&&h('small',null,note)),row);
    };
    const slide=(k,name,min,max,step,show=v=>Math.round(v*100)+'%')=>{
      const out=h('output',null,show(s[k])),i=h('input',{type:'range',min:String(min),max:String(max),step:String(step),'aria-label':name});i.value=k==='arm'&&!s.arm?this.walker._desiredArmDist??3:s[k];
      i.oninput=()=>{q.set(k,+i.value);out.textContent=show(+i.value)};
      return h('label.setting',null,h('span',null,name),h('span.slide',null,i,out));
    };
    const onoff=[[true,'On'],[false,'Off']];
    return [...(this.game||this.under==='title'?[h('h3',null,'The game'),
      pick('day','A day lasts',[['short','Short'],['normal','Normal'],['long','Long'],['still','The hour stands still']],'Normal is about half an hour of walking'),
      pick('pressure','What presses',[['full','As it was'],['gentle','Gentle'],['off','Nothing']],'Gates, debts and hunger'),
      pick('calm','Works of the hands',[[false,'As they are'],[true,'Calmer']],'More time and wider marks'),
      pick('signs','A sign over whoever he has to see',onoff,'And over what he has to put his hand to'),
      pick('guide','A line to the next errand',onoff,'Marks on the ground, all the way'),
      pick('compass','Compass always',onoff,'Otherwise it comes when he asks the way')]:[]),
      h('h3',null,'Hands'),
      pick('holds','Keys that are held',[['hold','Hold'],['toggle','Press on, press off']]),
      pick('run','Run',[['hold','Hold'],['toggle','Press on, press off']]),
      pick('hand','Hands',[['both','Both'],['left','Left only'],['right','Right only']],'One hand: sideways also turns him, and one thumb is enough'),
      h('h3',null,'Picture'),
      pick('quality','Sharpness',[['high','High'],['balanced','Balanced'],['fast','Fast']],'Lower this if walking is not smooth'),
      slide('fov','Field of view',45,80,1,v=>v+'°'),
      pick('people','People and animals',onoff,'Opens the city again'),
      pick('light','City',[[false,'Whole'],[true,'Light']],'Light: fewer people, no animals, softer pictures. For computers with little memory. Opens the city again'),
      h('h3',null,'Comfort'),
      pick('motion','Head movement',[['off','None'],['subtle','Slight'],['full','Full']]),
      slide('look','Mouse speed',.3,2.5,.05),
      slide('lookPad','Stick speed',.3,2.5,.05),
      slide('arm','Camera behind him',this.walker._armMin??1.6,this.walker._armMax??6,.1,v=>(v||this.walker._desiredArmDist||0).toFixed(1)+' m'),
      pick('invertY','Invert up and down',onoff),
      h('h3',null,'Reading'),
      pick('text','Text size',[[1,'100 %'],[1.25,'125 %'],[1.5,'150 %'],[2,'200 %']]),
      pick('said','What is said',[[1,'100 %'],[1.25,'125 %'],[1.5,'150 %']],'Speech and told lines, on top of the text size'),
      pick('safe','Marks',[[false,'In colour'],[true,'Dark and light']],'For eyes that do not tell red from green'),
      pick('font','Letters',[['book','Book'],['plain','Plain']]),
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
      if(this.mode==='menu'&&(e.code==='Escape'||meaning(e.code)==='KeyJ'&&this.menu.classList.contains('is-book')))this.closeMenu();
      else if(this.mode==='menu'&&e.code==='Tab')this._turnPage(e.shiftKey?-1:1);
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
    if(this.mode==='choice')return this.moments.choiceKey(e);
    if(this.mode==='title'||this.mode==='menu'){
      if(this.mode==='menu'&&(c==='Escape'||meaning(c)==='KeyJ'&&this.menu.classList.contains('is-book')))this.closeMenu();
      else if(this.mode==='menu'&&c==='Tab'){e.preventDefault();this._turnPage(e.shiftKey?-1:1)}
      else if(['ArrowDown','ArrowRight','Tab'].includes(c)){e.preventDefault();this.move(e.shiftKey?-1:1)}
      else if(['ArrowUp','ArrowLeft'].includes(c)){e.preventDefault();this.move(-1)}
      return true;
    }
    if(this.map.isOpen)return this.map.key?.(e)??false;
    if(e.repeat)return false;
    if(this.game?.on&&this.walker.active){
      if(c==='KeyJ')return this.openMenu('book'),true;
      if(c==='KeyZ')return this.coach.did('ask'),this.game.ask(),true;
      if(this.game.life.key(c))return true;
    }
    if(c==='KeyR'&&this.visiting&&this.walker.active)return this.coach.did('more'),this.moments.choose()||this.toast('Nothing else can be done here.',2),true;
    if(c==='KeyL')return this.readLabel(),true;
    if(c==='KeyX'&&!this.modal&&this.moments.act())return true;
    if(c==='Escape'&&(this.moments.closeObject()||this.moments.seat&&(this.moments.stand(),true)))return true;
    if(!this.walker.active)return false;
    if(c==='KeyO')return this.openMenu('walks'),true;
    if(c==='KeyH')return this.openMenu('controls'),true;
    if(c==='KeyK')return this.photo.open(),true;
    if(c==='Escape'){if(this.labelPlace)this.closeLabel();else if(!this.story.note.hidden||document.body.classList.contains('tools'))return false;else this.openMenu();return true}
    if(this.tour){
      if(c==='Enter')return this.tour.state==='there'?this.next():this.toggleStroll(),true;
      if(c==='KeyT')return this.toggleStroll(),true;
      if(c==='KeyU')return this.skip(),true;
    }
    return false;
  }
  hurry(){this.t=Math.max(this.t,this.openingTime-.01)}
  pad(act,way){
    if(this.mode==='opening'){this.hurry();return true}
    if(this.mode==='photo')return this.photo.pad(act);
    if(this.mode==='view'){this.moments.endView();return true}
    if(this.mode==='game')return this.game.pad(act,way);
    if(this.mode==='choice')return this.moments.choicePad(act,way);
    if(this.map.isOpen&&this.map.pad?.(act,way))return true;
    if(this.game?.on&&!this.modal&&!this.map.isOpen){
      if(act==='time_back')return this.game.life.key('KeyI')||this.openMenu('book'),true;
      if(act==='time_fwd')return this.openMenu('book'),true;
      if(act==='weather')return this.coach.did('ask'),this.game.ask(),true;
    }
    if(this.modal){
      if(act==='map_next')this.move(1);else if(act==='map_prev')this.move(-1);
      else if(act==='map_confirm'){const el=document.activeElement;if(el?.type==='range'){el.value=+el.value+(el.max-el.min)/10>=+el.max?el.min:+el.value+(el.max-el.min)/10;el.oninput()}else if(this.root.contains(el))el.click()}
      else if(act==='close_modal'||act==='map'||act==='menu')this.closeMenu();
      return true;
    }
    if(act==='menu'){if(!this.map.isOpen)this.openMenu();return true}
    if(act==='weather'&&!this.map.isOpen){if(this.tour?.state==='there'&&!this.labelPlace)this.next();else if(this.tour?.state==='going')this.toggleStroll();else if(this.near||this.labelPlace)this.readLabel();else return false;return true}
    return false;
  }
  setVisible(on){this.visible=on;this.root.classList.toggle('off',!on)}
  afterRender(){this.lens?.after();this.photo.afterRender()}
}
