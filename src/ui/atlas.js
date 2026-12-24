// The visitor's map: the hills in relief, the town as it is built in the
// model, and every place that has a label. It keeps the old overlay's
// interface, and opens the research atlas from there when asked.
import {AthensMapOverlay} from './athens_map_overlay.js';
import {visitable,AREAS} from '../data/places.js';
import {h} from './experience.js';
import {MapMemory,minutes,inWords,signs} from './map-memory.js';
import {meaning,keyName} from '../game/hero-controls.js';
import {green} from '../life/calendar.js';
import {dusk,shut} from '../life/hud/gates.js';
import {cityside} from '../city/gate-leaves.js';
import {say} from '../life/money.js';
import {cue} from '../life/hud/cues.js';
import {papyrus,signMark} from './papyrus.js';
import {session} from '../core/session.js';
import {hermSign,walkerSign} from '../life/herms/sign.js';
import {called} from '../life/herms/found.js';
import {SmallMap} from './small-map.js';
import {heightAt,SEA_LEVEL} from '../world/athens_heightfield.js';
import {THEMISTOCLEAN_WALL_RING,HISTORIC_GATES,LONG_WALLS,ANCIENT_ROADS,roadTrace,ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {districtStreets} from '../city/district-streets.js';
import {residentialPaths} from '../city/residential-paths.js';
import {stillWalked} from '../city/residential-reserves.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {ATTIC_WALK_LIMITS,ATTIC_MOLES} from '../geo/attic-coast.js';
import {PORT_CIRCUIT,portTown} from '../geo/port-town.js';
import {PORT_FEATURES,PORT_STREETS} from '../geo/port-layout.js';
import {cityPlan} from '../city/city-plan.js';
import {bearingToRotY} from '../geo/enu.js';

// Named first when the map is crowded.
const chief=['parthenon','agora','hephaisteion','dipylon','propylaea','pnyx','theatre','erechtheion','kantharos','zea','academy','lyceum','phaleron','mounichia','stoa-poikile','theseion','bendis'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const city={x:-200,z:-190,span:1750},whole={x:-3650,z:1150,span:10400},port={x:-6980,z:3330,span:3300};
// Water and walls, named where there is room: [name, x, z, angle, least and most pixels a metre].
const waters=[['Kantharos',-7700,3120,-.38,.09,1.4],['Zea',-6890,3840,1.25,.13,1.4],['Mounichia',-5850,3780,.75,.13,1.4],['Bay of Phaleron',-3650,4700,.35,.05,.6],['Saronic Gulf',-5600,5500,0,.03,.5],['Kantharos',-7560,3120,0,.05,.09]];
const wallNames=[['North Long Wall',-4700,1893,.4,.07],['South Long Wall',-4600,2055,.4,.07],['Phaleric Wall',-1500,2610,1.28,.07]];
const region=[-10600,-4900,5200,7000];
const mix=(a,b,t)=>a+(b-a)*t;
// The plain with its fields, dry grass, thyme, bare grey rock. Light enough that the marks can be read on it.
const stops=[[0,[226,221,184]],[40,[214,213,164]],[80,[219,204,152]],[130,[207,181,128]],[220,[186,154,112]],[420,[170,146,120]],[900,[190,182,168]]];
function tint(y,out){
  let i=1;while(i<stops.length-1&&y>stops[i][0])i++;
  const [a,p]=stops[i-1],[b,q]=stops[i],t=clamp((y-a)/(b-a),0,1);
  for(let k=0;k<3;k++)out[k]=mix(p[k],q[k],t);
}
// One relief picture. Light falls from the north-west, as on printed maps.
function* relief([x0,z0,x1,z1],cell){
  const W=Math.round((x1-x0)/cell),H=Math.round((z1-z0)/cell),y=new Float32Array((W+2)*(H+2));
  for(let j=0;j<H+2;j++){for(let i=0;i<W+2;i++)y[j*(W+2)+i]=heightAt(x0+(i-.5)*cell,z0+(j-.5)*cell);yield}
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),d=g.createImageData(W,H),rgb=[0,0,0];
  for(let j=0;j<H;j++){if(j%6===0)yield;for(let i=0;i<W;i++){
    const k=(j+1)*(W+2)+i+1,v=y[k],o=(j*W+i)*4;
    if(v<SEA_LEVEL-.05){const t=clamp((SEA_LEVEL-v)/26,0,1);rgb[0]=mix(166,122,t);rgb[1]=mix(196,163,t);rgb[2]=mix(201,178,t)}
    else{
      tint(v,rgb);const dx=(y[k+1]-y[k-1])/(2*cell),dz=(y[k+W+2]-y[k-W-2])/(2*cell);
      // The low hills of the city are drawn steeper than they are; a painter would do the same.
      const q=cell<8?2.3:4,l=clamp((1+q*(dx*.62+dz*.62))/Math.sqrt(1+q*q*(dx*dx+dz*dz)),.58,1.12);
      // A thin line round the hill at every so many metres.
      const step=cell<8?10:50,n0=Math.floor(v/step),edge=n0>0&&(Math.floor(y[k+1]/step)!==n0||Math.floor(y[k+W+2]/step)!==n0)?(cell<8?.91:.88):1;
      // Shadow is brown and cool, light is warm.
      rgb[0]*=l*edge;rgb[1]*=(l*.97+.03)*edge;rgb[2]*=(l*.9+.1)*edge;
    }
    d.data[o]=rgb[0];d.data[o+1]=rgb[1];d.data[o+2]=rgb[2];d.data[o+3]=255;
  }}
  g.putImageData(d,0,0);return {c,box:[x0,z0,x1,z1]};
}
/** Does a line cross ground that is known? Asked every fifty metres. */
function touches(pts,near){for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],n=Math.ceil(Math.hypot(c-a,d-b)/50)||1;for(let k=0;k<=n;k++)if(near(a+(c-a)*k/n,b+(d-b)*k/n))return true}return false}
// The land alone, for the green of a wet month.
function land(r){
  const c=document.createElement('canvas');c.width=r.c.width;c.height=r.c.height;const g=c.getContext('2d'),d=g.createImageData(c.width,c.height),from=r.c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  for(let i=0;i<d.data.length;i+=4)if(from[i+2]<=from[i]){d.data[i]=122;d.data[i+1]=150;d.data[i+2]=84;d.data[i+3]=255}
  g.putImageData(d,0,0);return {c,box:r.box};
}
// The big map is drawn a little at a time while he walks, so that it opens at once.
function* pictures(out){for(const [box,cell] of [[region,20],[[-1700,-1700,1500,1100],4],[[-8700,2200,-5200,4500],6]])out.push(yield* relief(box,cell))}
/** What anybody in the harbour could have told him. */
const common=new Set(['parthenon','agora','dipylon','kantharos','zea','phaleron','theatre']);
const harbours=['zea','kantharos','mounichia','phaleron'];
const short=n=>n.replace(/^The /,'');
// Every gate in the city wall, a few steps inside it.
const gates=Object.values(HISTORIC_GATES).map(k=>{
  const [x,z]=THEMISTOCLEAN_WALL_RING[k.idx],[cx,cz]=[-150,-190],d=Math.hypot(cx-x,cz-z),at=[x+(cx-x)/d*15,z+(cz-z)/d*15];
  return {id:'gate-'+k.id,kind:'gate',name:k.name.replace(/ *\(.*\)/,''),at:[x,z],r:40,line:'A gate in the city wall.',view:[...at,Math.atan2(at[0]-x,at[1]-z),.02]};
});

const CROWD=30;
export class Atlas extends AthensMapOverlay{
  constructor(options){super(options);this.xp=null;this.houses=options.houses??[];this.memory=new MapMemory()}
  get game(){return this.xp?.game?.on?this.xp.game:null}

  _buildDom(){
    super._buildDom();
    this.study=this._el;this.view={...city};this.selected=null;this.dirty=true;
    const showStudy=this.showAtlas;
    this.showAtlas=on=>{showStudy(on);this.study.style.display=on?'grid':'none';this.sheet.hidden=on||!this.isOpen;this.dirty=true};
    this.board=document.createElement('canvas');this.board.className='map-board';
    this.board.setAttribute('role','img');this.board.setAttribute('aria-label','Map of Athens. The list beside it has the same places.');
    this.list=h('div.map-list');this.card=h('div.map-card',{hidden:true,'aria-live':'polite'});
    const zoom=k=>()=>this._zoom(k,innerWidth/2,innerHeight/2);
    this.sheet=h('section.map',{hidden:true,role:'dialog','aria-modal':'true','aria-label':'Map'},this.board,
      h('div.map-side',null,h('header',null,h('h2',null,'Athens',h('small',null,'406 BCE')),h('button.close',{onclick:()=>this.setOpen(false)},'Close')),
        h('div.map-views',null,h('button',{onclick:()=>this._show(city)},'City'),h('button',{onclick:()=>this._show(port)},'Piraeus'),h('button',{onclick:()=>this._show(whole)},'City and sea'),h('button',{onclick:()=>this._here()},'Where I am')),
        this.card,this.list,
        this.keys=h('p.map-keys',null),h('footer',null,h('button.plain',{onclick:()=>this.showAtlas(true)},'Research atlas'),this.smallButton=h('button.plain',{onclick:()=>{this.xp?.set('smallMap',!this.xp.settings.smallMap);this._small()}},'Small map'))),
      this.zoomEl=h('div.map-zoom',null,h('button',{'aria-label':'Closer',onclick:zoom(.66)},'+'),h('button',{'aria-label':'Further away',onclick:zoom(1.5)},'−')));
    document.body.append(this.sheet);
    this._pointer();
    this.held=new Set();
    this.sheet.addEventListener('keydown',e=>{
      if(e.target.tagName==='INPUT'){if(e.code==='Escape'){this._chosen();e.stopPropagation()}else if(e.code!=='Tab')return e.stopPropagation()}
      if(['Enter','Space'].includes(e.code)&&e.target.tagName==='BUTTON')e.stopPropagation();
      else if(e.code==='Tab'){
        // Through the list, a row that has the focus is shown on the map.
        const f=[...this.sheet.querySelectorAll('button,input')].filter(b=>b.getClientRects().length),i=f.indexOf(document.activeElement),to=f[(i+(e.shiftKey?-1:1)+f.length)%f.length];
        to?.focus();const p=this.items.find(p=>this.rows.get(p.id)===to);if(p)this.select(p,true);e.preventDefault();e.stopPropagation();
      }
    });
    addEventListener('keyup',e=>this.held.delete(meaning(e.code)));addEventListener('blur',()=>this.held.clear());
    addEventListener('resize',()=>{this.dirty=true});
  }

  // All that a first look would have to wait for, a little at a time.
  *_prepare(all){
    papyrus();yield;yield* pictures(all);portTown();yield;cityPlan();yield;this.trails??=residentialPaths.filter(stillWalked);yield;for(const p of ANCIENT_ROADS){this._trace(p);yield}
    this.lands??=[];for(let i=0;i<all.length;i++){this.lands[i]??=land(all[i]);yield}
    const g=document.createElement('canvas').getContext('2d');for(const f of ['500','600','italic 500']){g.font=f+' 17px "Iowan Old Style",Palatino,Georgia,serif';g.fillText('Ἀθῆναι Athens',0,9);yield}
  }
  // Draws the ground in small portions; finish: all that is left, now.
  _ready(finish=false,ms=2){
    if(this.pictures)return true;const all=this.making??=[],work=this.work??=this._prepare(all),end=performance.now()+ms;
    do{if(work.next().done){this.pictures=all;this.work=null;return true}}while(finish||performance.now()<end);return false;
  }
  setOpen(open){
    if(!open&&this.xp?.herms?.trip)return;
    const was=this.isOpen;this.isOpen=!!open;
    if(!this.isOpen&&this.inAtlas)this.showAtlas(false);
    this.study.style.display='none';this.sheet.hidden=!this.isOpen;
    if(this.isOpen&&!was){
      this.dirty=true;this.sheet.classList.toggle('his',!!this.game);this._small();this.hermWord=this.xp?.herms?.lesson()??'';this._list();if(this._lastPlayerPos)this._frame();
      const now=this.items.find(p=>p.now);if(this.game&&now&&!this.selected){this.select(now,false)}else if(!this.selected)this.card.hidden=true;
      this._foot();cue(this.xp?.audio,'papyrus');this.xp?.walker.releasePointerLock?.();
    }
    if(was&&!this.isOpen){document.activeElement?.blur?.();this.onClose?.()}
  }
  showErrand(quest){const p=this.items?.find(p=>p.quest===quest);if(p)this.select(p,true)}
  /** A mark somebody asked for: it lies on the sheet even if he has never been there. */
  showMark(m){this.sought=m;this._list();const p=this.items?.find(p=>p.id==='own-'+m.id);if(p)this.select(p,true)}
  _foot(){
    this.corner=null;
    const w=this.xp?.walker,dev=this.xp?.touch.on?'touch':w?.activeInputDevice==='gamepad'?'pad':'key',k=t=>h('kbd',null,t);
    this.keys.replaceChildren(...(dev==='touch'?['Drag to move, two fingers to come closer. A tap chooses.']:dev==='pad'?[k('L'),'move ',k('LT'),k('RT'),'closer ',k(keyName('A')),'go ',k(keyName('Y')),'the way ',k(keyName('X')),'mark']:
      [k('↑'),k('↓'),k('←'),k('→'),'move ',k('+'),k('−'),'closer ',k('Tab'),'next place ',k('Enter'),'choose ',k('P'),'mark']));
  }
  /** Keys while the map is open. True when the key was meant for it. */
  key(e){
    if(this.xp?.herms?.trip){e.preventDefault?.();return true}
    if(this.inAtlas||e.metaKey||e.ctrlKey||e.target?.tagName==='INPUT')return false;const c=meaning(e.code);
    if(/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(c)){this.held.add(c);this.goal=null;e.preventDefault?.();return true}
    const k={Equal:.75,NumpadAdd:.75,Minus:1.33,NumpadSubtract:1.33}[c];if(k){this._zoom(k,this._cx(),this._cy());e.preventDefault?.();return true}
    if(e.repeat)return false;
    if(e.code==='KeyM'&&c==='KeyN'){this.setOpen(false);e.preventDefault?.();return true}
    if(e.code==='KeyP'){this._write(this.view.x,this.view.z);e.preventDefault?.();return true}
    if(c==='KeyH'){this._here();return true}
    if(c==='Enter'&&this.selected){(this.card.querySelector('button.primary')??this.card.querySelector('button'))?.focus();return true}
    if(c==='Tab'){this.stepSelection(e.shiftKey?-1:1);this.rows.get(this.selected?.id)?.focus({preventScroll:true});e.preventDefault?.();return true}
    return false;
  }
  pad(act){
    if(this.xp?.herms?.trip)return true;
    if(this.inAtlas)return false;
    // While the stick moves the sheet it does not also turn the list.
    if((act==='map_next'||act==='map_prev')&&this.stick)return true;
    return false;
  }
  // Held keys and the sticks move the sheet, every frame.
  _steer(dt){
    if(this.xp?.herms?.trip)return;
    const H=this.held,on=(a,b)=>(H.has(a)||H.has(b)?1:0);let x=on('ArrowRight','KeyD')-on('ArrowLeft','KeyA'),z=on('ArrowDown','KeyS')-on('ArrowUp','KeyW'),k=0;this.stick=false;
    if(this.xp?.walker.activeInputDevice==='gamepad')for(const p of navigator.getGamepads?.()??[]){
      if(!p?.connected)continue;const a=p.axes[0]??0,b=p.axes[1]??0;if(Math.hypot(a,b)>.22){x+=a;z+=b;this.stick=true}
      k=(p.buttons[7]?.value??0)-(p.buttons[6]?.value??0);
      const mark=!!p.buttons[2]?.pressed,way=!!p.buttons[3]?.pressed;if(mark&&!this.markWas)this._mark(0);if(way&&!this.wayWas&&this.selected){this.wayWas=true;this._way(this.selected);return}this.markWas=mark;this.wayWas=way;break;
    }
    if(k)this._zoom(Math.exp(-k*1.5*dt),this._cx(),this._cy());
    if(!x&&!z){this.speed=0;return}
    this.goal=null;this.speed=Math.min(1,(this.speed??0)+dt*4);const v=this.view.span*.85*this.speed*dt;this.view.x=clamp(this.view.x+x*v,region[0],region[2]);this.view.z=clamp(this.view.z+z*v,region[1],region[3]);this.dirty=true;
    // On a gamepad the middle of the sheet points.
    if(this.stick){const cx=this._cx(),cy=this._cy();let best=null,d=30;for(const m of this.marks??[]){const r=Math.hypot(m.u-cx,m.v-cy);if(r<d){d=r;best=m.p}}if(best&&best.id!==this.selected?.id)this.select(best,false)}
  }
  // Open on whatever part of Attica the visitor is in.
  _frame(){const {x,z}=this._lastPlayerPos;if(this.game){this.view={x,z,span:x<-5200?1700:1500};return}
    this.view=x<-5200?{...port}:Math.hypot(x+200,z+190)>1100?{x,z,span:2600}:{...city}}
  _here(){const p=this._lastPlayerPos;if(p)this._show({x:p.x,z:p.z,span:620})}
  /** Several herms in one place on the sheet: come so close that each stands alone. */
  _closer(m){
    const all=[m.p,...m.more];let d=1e9;for(const a of all)for(const b of all)if(a!==b)d=Math.min(d,Math.hypot(a.at[0]-b.at[0],a.at[1]-b.at[1]));
    const mid=i=>all.reduce((t,p)=>t+p.at[i],0)/all.length;this._show({x:mid(0),z:mid(1),span:clamp(Math.min(this.view.span*.6,this._w()*d/(CROWD+16)),160,16000)});cue(this.xp?.audio,'papyrus');
  }
  _show(v){this.goal={...v};this.dirty=true}

  _list(){
    this.rows=new Map();this.items=[];this.order=null;const G=this.game;if(G)this._forget();
    const part=(title,all,mark)=>all.length?[h('h3',null,title),...all.map(p=>{
      const b=h('button',{onclick:()=>this.select(p,true)},mark(p),h('span',null,p.name));
      this.rows.set(p.id,b);this.items.push(p);return b;
    })]:[],been=p=>h('i'+(this._known(p)?'.found':''),{role:'img','aria-label':this._known(p)?'Visited':'Not yet visited'});
    const known=visitable.filter(p=>this.heard(p)),ways=G?this.memory.routes:[];
    this.list.replaceChildren(...part('What there is to do',this._errands(),p=>h('i.errand'+(p.now?'.now':''),{'aria-hidden':'true'})),
      ...part('His own',this._life(),p=>h('i.'+(p.kind==='home'?'home':'who'),{'aria-hidden':'true'})),
      ...(this.hermWord?[h('p.told',{role:'status'},this.hermWord)]:[]),
      ...part(G?'Herms he knows':'Herms you know',this.xp?.herms?.signs()??[],p=>h('i.herm'+(p.told?'.told':''),{role:'img','aria-label':p.told?'Said to be here':'Greeted'})),
      ...part(G?'His marks':'Your marks',this._notes(),()=>h('i.slip',{'aria-hidden':'true'})),
      h('button.plain.write',{onclick:()=>{const p=this._lastPlayerPos;if(p)this._write(p.x,p.z)}},'Make a mark where '+(G?'he stands':'you stand')),
      ...(ways.length?[h('h3',null,'As it was told to him'),...ways.slice().reverse().map(r=>h('p.told',null,h('strong',null,r.name),r.past.length?'Past '+r.past.join(', then ')+'.':'No turning worth a name.'))]:[]),
      ...AREAS.flatMap(area=>part(area,known.filter(p=>p.area===area),been)),...part('Gates of the city',gates.filter(p=>!G||this._known(p)),been),
      G&&known.length<visitable.length?h('p.told',null,'Other places appear when he finds them or hears of them.'):'');
    if(this.selected){const p=this.items.find(p=>p.id===this.selected.id);if(p)this.select(p,false);else{this.selected=null;this.card.hidden=true}}
  }
  /** Has he heard of it? Outside the story everything is on the map. */
  heard(p){return !this.game||common.has(p.id)||this.memory.heard.has(p.id)||this._known(p)}
  wellKnown(p){return chief.includes(p.id)}
  /** Names that somebody has just spoken are places he now knows of. */
  hearOf(text){
    if(!text||!this.game)return;
    this.names??=visitable.map(p=>({id:p.id,name:short(p.name)})).filter(p=>p.name.length>3);
    for(const p of this.names)if(!this.memory.heard.has(p.id)&&text.includes(p.name))this.memory.hear(p.id);
  }
  /** What is done needs no way any more: its line and its words leave the sheet. */
  _forget(){
const G=this.game,Q=G.quests,now=new Set(Q.active().map(q=>Q.step(q)?.task));this.memory.forget(r=>!now.has(r.name));
  }
  /** Somebody described a way: remembered as the places it goes past. */
  told(name,pts){
    const past=[];for(let i=2;i<pts.length-2;i++){const p=visitable.find(v=>this.heard(v)&&Math.hypot(v.at[0]-pts[i][0],v.at[1]-pts[i][1])<Math.min(55,(v.r??30)+18));if(p&&!past.includes(p.name))past.push(p.name)}
    this.memory.told(name,past.slice(0,4).map(short),pts);
  }
  // Home, sellers, people: other parts of his life bring them (plugin field
  // marks(life): [{id,kind:'home'|'seller'|'person',name,at,line}]).
  _life(){
    const G=this.game;if(!G)return [];const out=[];
    if(this.sought?.at)out.push({...this.sought,id:'own-'+this.sought.id});
    for(const p of G.life.plugins)if(p.marks)for(const m of G.life._safe(p,'marks',G.life,this.memory)??[])if(m?.at&&m.id!==this.sought?.id)out.push({...m,id:'own-'+(m.id??m.name),kind:m.kind??'person'});
    const area=at=>visitable.reduce((a,p)=>{const d=Math.hypot(p.at[0]-at[0],p.at[1]-at[1]);return d<a[0]?[d,p]:a},[1e9,null])[1];
    for(const id of G.state.met){const at=G.at?.get(id)?.at;if(!at||G._boy&&id==='mikon'||out.some(o=>o.id==='own-'+id))continue;const n=G._called(id),near=area(at);if(n[0]!==n[0].toUpperCase())continue;out.push({id:'own-'+id,kind:'person',name:n[0].toUpperCase()+n.slice(1),at,line:near?'By '+near.name.replace(/^The /,'the ')+'.':''})}
    return out.slice(0,24);
  }
  _small(){this.smallButton.textContent='Small map: '+(this.xp?.settings.smallMap?'on':'off');this.smallButton.setAttribute('aria-pressed',String(!!this.xp?.settings.smallMap))}
  _known(p){return !!this.xp?.found.has(p.id)||this.memory.knows(...p.at)}
  // Where the story can go on. The one being followed comes first.
  _errands(){
    const G=this.game;if(!G)return [];const first=G.quests.tracked,rest=!first&&G.resting;
    if(rest?.at)return [{id:'errand-rest',kind:'errand',name:rest.task,title:rest.title,at:rest.at,line:rest.where,now:true}];
    return G.quests.active().sort((a,b)=>(b===first)-(a===first)).map(q=>{
      const s=G.quests.step(q),at=s.among?[0,1].map(i=>s.among.reduce((t,a)=>t+a[i],0)/s.among.length):s.at;
      return at&&{id:'errand-'+q.id,kind:'errand',quest:q.id,step:s,name:s.task,title:q.title,at,line:s.where??q.tale,now:q===G.quests.tracked};
    }).filter(Boolean).slice(0,3);
  }
  _notes(){return this.memory.notes.map((n,i)=>({id:'note-'+i,kind:'note',note:n,name:n.text,at:[n.x,n.z],sign:n.sign,line:this.game?'He made this mark himself.':'You made this mark.'}))}
  // Where a walk to an errand or a note ends: the nearest place he knows.
  _landing(p){
    if(p.view)return this._known(p)?p:null;
    return [...visitable,...gates].filter(q=>q.view&&this._known(q)).map(q=>({q,d:Math.hypot(q.at[0]-p.at[0],q.at[1]-p.at[1])})).filter(o=>o.d<170).sort((a,b)=>a.d-b.d)[0]?.q??null;
  }
  select(p,centre){
    this.selected=p;this.point=null;this.dirty=true;this.order=null;
    for(const [id,b] of this.rows??[])b.setAttribute('aria-current',String(id===p.id));
    this.rows?.get(p.id)?.scrollIntoView({block:'nearest'});
    if(centre){const v=this.goal??this.view;this._show({x:p.at[0],z:p.at[1],span:Math.min(v.span,p.at[0]<-1600?2200:900)})}
    this._chosen();
  }
  // The ways there are to a place he has been to: on foot, on a cart, in a boat.
  _ways(p){
    const G=this.game,me=this._lastPlayerPos,to=G&&me&&this._landing(p);if(!to)return [];
    const here=[me.x,me.z],foot=minutes(here,to.view),hour=this.xp.getHour(),slot=G.life.s.slot,open=G.life.open,out=[];
    if(Math.hypot(p.at[0]-me.x,p.at[1]-me.z)<45)return [];
    if(G.life.pressure==='full'&&shut(hour,slot)&&open&&cityside(...here)!==cityside(to.view[0],to.view[1]))return [{no:'The gates are shut until first light.'}];
    out.push({by:'foot',to,m:foot,cost:0,text:'On foot',note:inWords(foot)});
    if(open&&foot>25&&hour>6&&hour<18)out.push({by:'cart',to,m:foot*.75,cost:2,text:'On a cart',note:'two obols'});
    const at=q=>visitable.find(v=>v.id===q),from=harbours.find(q=>{const v=at(q);return v&&Math.hypot(v.at[0]-me.x,v.at[1]-me.z)<330});
    if(open&&from&&harbours.includes(to.id)&&to.id!==from&&hour>5.5&&hour<18)out.push({by:'boat',to,m:Math.max(12,Math.hypot(to.at[0]-me.x,to.at[1]-me.z)*1.5/85),cost:1,text:'By boat',note:'one obol'});
    return out;
  }
  _go(p,w){
    const G=this.game;this.setOpen(false);if(p.quest)G.quests.track(p.quest);
    G.walkTo(w.to,w.m,{by:w.by,cost:w.cost});
  }
  _chosen(){
    const p=this.selected;if(!p){this.card.hidden=true;return}
    if(p.kind==='herm')return this._herm(p);
    const G=this.game,me=this._lastPlayerPos,near=me&&Math.hypot(p.at[0]-me.x,p.at[1]-me.z)<45,ways=this._ways(p),no=ways[0]?.no,slot=G?.life.s.slot??0;
    const landing=ways[0]?.to,way=!near&&(G||p.view&&p.greek),hours=p.kind==='gate'?(G&&G.life.open&&G.life.pressure!=='off'&&shut(this.xp.getHour(),slot)?'Shut now. It opens at first light.':'Open from first light until dark.'):'';
    this.card.replaceChildren(p.greek?h('small',{lang:'el'},p.greek):p.title?h('small',null,p.title):'',h('h2',null,p.name),h('p',null,p.line??''),hours?h('p',null,hours):'',
      G&&p.kind!=='note'?h('p.far',null,near?'He is there now.':no??(landing?(landing===p?'':'As far as '+landing.name+'. ')+(ways.length>1?'':ways[0].note):'He has not been there yet. He can ask the way.')):'',
      h('div.row',null,!G&&p.view&&h('button.primary',{onclick:()=>this.confirmSelection()},'Go there'),
        !no&&ways.map((w,i)=>h('button'+(i?'':'.primary'),{disabled:w.cost>(G.life.purse.obols),onclick:()=>this._go(p,w)},w.text,h('small',null,i||ways.length>1?w.note.replace(/^About /,'about ').replace(/ on foot\.$/,''):''))),
        way&&this.xp&&h('button'+(ways.length&&!no||!G?'':'.primary'),{onclick:()=>this._way(p)},G?'Ask the way':'Show me the way'),
        p.kind==='note'&&h('button',{onclick:()=>{this.memory.strike(p.note);this.selected=null;this._list();this.dirty=true}},'Rub it out')));
    this.card.hidden=false;
  }
  // A herm he has greeted: from here he can go back to it. What it costs is said first.
  _herm(p){
    const H=this.xp.herms,o=p.herm,no=!p.told&&H.why(o),far=h('p.far',null,p.told?'':no||'Which way, then? Let me see.');
    const go=!p.told&&h('button.primary',{'aria-disabled':no?'true':null,onclick:()=>{const w=H.why(o);if(w){far.textContent=w;cue(this.xp.audio,'touch')}else H.go(o)}},'Go to '+called(o));
    this.card.replaceChildren(h('small',{lang:'el'},p.greek),h('h2',null,p.name),h(p.told?'p':'p.cut',null,p.line),far,h('div.row',null,go,this.game&&h('button'+(p.told?'.primary':''),{onclick:()=>this._way({at:p.at})},'Ask the way')));
    this.card.hidden=false;if(p.told||no)return;
    const say=()=>{const w=H.plan(o);if(!w||this.selected?.id!==p.id)return;const all=H.words(w);far.textContent=all[0];if(all[1])far.after(h('p.late',null,all[1]));if(w.here)go.setAttribute('aria-disabled','true');else go.textContent=w.to===o?'Go to '+called(o):'Go as far as '+(w.bar.herm?.name??w.bar.name);this.dirty=true};
    H.onplan=say;say();
  }
  _way(p){
    const G=this.game;this.setOpen(false);if(!G)return this.xp.guideTo(p);
    if(p.quest){G.quests.track(p.quest);G.fresh=true}
    G.wayTo(p.at,p.line);
  }
  // One of the five signs at the middle of the sheet, without a word.
  _mark(sign){const n=this.memory.write(this.view.x,this.view.z,signs[sign][1],sign);if(n){this._list();this.select(this.items.find(p=>p.note===n),false);cue(this.xp?.audio,'pen')}}
  _write(x,z,said=''){
    this.selected=null;this.point=[x,z];this.dirty=true;for(const b of this.rows.values())b.setAttribute('aria-current','false');let sign=0;
    const input=h('input',{type:'text',maxlength:'60','aria-label':'Words, if you like',placeholder:'Words, if you like',autocomplete:'off'}),done=()=>{const n=this.memory.write(x,z,input.value.trim()||signs[sign][1],sign);if(!n)return;this.point=null;cue(this.xp?.audio,'pen');this._list();this.select(this.items.find(p=>p.note===n),false)};
    const row=h('div.signs',{role:'radiogroup','aria-label':'The sign'},signs.map(([id,name],i)=>{const c=h('canvas',{width:'56',height:'56'}),b=h('button',{role:'radio','aria-checked':String(!i),'aria-label':name,title:name,onclick:()=>{sign=i;for(const o of row.children)o.setAttribute('aria-checked',String(o===b));says.textContent=name}},c);signMark(c.getContext('2d'),i,28,28,1.9);return b})),says=h('p.far',null,signs[0][1]);
    input.value=said;input.addEventListener('keydown',e=>{if(e.code==='Enter'){e.preventDefault();done()}});
    this.card.replaceChildren(h('h2',null,'A mark'),row,says,input,h('div.row',null,h('button.primary',{onclick:done},'Draw it'),h('button',{onclick:()=>{this.point=null;this.card.hidden=true;this.dirty=true}},'Leave it')));
    this.card.hidden=false;(this.xp?.touch.on?row.firstChild:input).focus();
  }
  _choosePoint(x,z){
    x=clamp(x,ATTIC_WALK_LIMITS.west,ATTIC_WALK_LIMITS.east);z=clamp(z,ATTIC_WALK_LIMITS.north,ATTIC_WALK_LIMITS.south);
    if(heightAt(x,z)<SEA_LEVEL-.4)return;
    this.selected=null;this.point=[x,z];this.dirty=true;
    for(const b of this.rows.values())b.setAttribute('aria-current','false');
    this.card.replaceChildren(h('h2',null,'This spot'),h('p',null,this.game?'Not one of the marked places.':'Not one of the marked places. You will stand on the nearest open ground.'),
      h('div.row',null,this.game?h('button.primary',{onclick:()=>this._way({at:[x,z]})},'Ask the way'):h('button.primary',{onclick:()=>{this.setOpen(false);this.onFastTravel?.(x,z,this.xp?.walker.yaw??0)}},'Go there'),
        h('button',{onclick:()=>this._write(x,z)},'Make a mark')));
    this.card.hidden=false;
  }
  stepSelection(delta){
    if(this.inAtlas)return;
    const all=this.items,i=this.selected?all.findIndex(p=>p.id===this.selected.id):-1,n=all.length;
    const p=all[i<0?(delta>0?0:n-1):(i+delta+n)%n];this.select(p,true);return p;
  }
  confirmSelection(){
    if(this.inAtlas)return;
    const p=this.selected;if(!p)return null;
    if(p.kind==='herm'){if(p.told)this._way({at:p.at});else this.card.querySelector('button.primary')?.click();return p}
    if(this.game){
      const w=this._ways(p)[0];if(!w)this._way(p);else if(!w.no)this._go(p,w);return p;
    }
    if(!p.view)return null;
    this.setOpen(false);const [x,z,yaw,pitch]=p.view;this.onFastTravel?.(x,z,yaw,pitch);return p;
  }

  // ---- moving about ----
  _toWorld(u,v){const s=this.view.span/this._w();return [this.view.x+(u-this._cx())*s,this.view.z+(v-this._cy())*s]}
  // The list covers part of the map, so its middle is the middle of the rest.
  _side(){return innerWidth>820?Math.min(380,innerWidth*.34):0}
  _w(){return Math.min(innerWidth-this._side(),innerHeight*1.35)}
  _cx(){return this._side()+(innerWidth-this._side())/2}
  _cy(){return innerWidth>820?innerHeight/2:innerHeight*.27}
  _zoom(k,u,v){
    this.goal=null;const [x,z]=this._toWorld(u,v),span=clamp(this.view.span*k,160,16000),r=span/this.view.span;
    this.view={x:x+(this.view.x-x)*r,z:z+(this.view.z-z)*r,span};this.dirty=true;
  }
  _pointer(){
    const b=this.board,on=new Map();let moved=0;
    b.addEventListener('pointerdown',e=>{on.set(e.pointerId,[e.clientX,e.clientY]);moved=on.size>1?99:0;b.setPointerCapture(e.pointerId)});
    b.addEventListener('pointermove',e=>{
      const p=on.get(e.pointerId);if(!p)return;
      const s=this.view.span/this._w(),dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);
      if(on.size===2){
        const o=[...on].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),c=Math.hypot(e.clientX-o[0],e.clientY-o[1]);
        if(a>8&&c>8)this._zoom(a/c,(e.clientX+o[0])/2,(e.clientY+o[1])/2);
      }else if(moved>5){this.goal=null;this.view.x-=dx*s;this.view.z-=dy*s;this.dirty=true}
      on.set(e.pointerId,[e.clientX,e.clientY]);
    });
    const up=e=>{
      if(!on.delete(e.pointerId)||moved>5||on.size)return;
      const hit=this.marks?.map(m=>({m,d:Math.hypot(m.u-e.clientX,m.v-e.clientY)})).sort((a,c)=>a.d-c.d)[0];
      const label=this.boxes?.find(k=>k.p&&e.clientX>=k.a&&e.clientX<=k.b&&e.clientY>=k.c&&e.clientY<=k.d);
      const group=label?this.marks.find(m=>m.p===label.p):hit?.d<22?hit.m:null;
      if(group?.more)return this._closer(group);
      if(label||hit?.d<22)this.select((label??hit.m).p,false);else this._choosePoint(...this._toWorld(e.clientX,e.clientY));
    };
    b.addEventListener('pointerup',up);b.addEventListener('pointercancel',e=>on.delete(e.pointerId));
    b.addEventListener('wheel',e=>{e.preventDefault();this._zoom(Math.exp(clamp(e.deltaY*.0016,-.35,.35)),e.clientX,e.clientY)},{passive:false});
  }

  updateGuide(pos,dir,visible){
    super.updateGuide(pos,dir,visible);
    if(!this.pictures&&session.ready&&visible)this._ready();
    if(!this.xp||!pos)return;
    if(visible&&this.xp.visible!==false)this.memory.step(pos.x,pos.z);
    const on=visible&&this.xp.settings.smallMap&&!this.isOpen&&!this.xp.modal&&!this.game?.holds.size&&!['title','opening','photo'].includes(this.xp.mode);
    if(on||this.small)(this.small??=new SmallMap(this,this.xp.root)).update(pos,dir,!!on);
  }

  // ---- drawing ----
  render(pos,dir){
    this._lastPlayerPos=pos;this._lastLookDir=dir;
    if(!this.isOpen||this.inAtlas||!pos)return;
    const now=performance.now(),dt=Math.min(.05,(now-(this.drawnAt??now))/1000);this.drawnAt=now;this._steer(dt);
    if(!this.framed){this.framed=true;this._frame();this.dirty=true}
    if(this.goal){
      const v=this.view,g=this.goal,k=document.body.classList.contains('still')?1:.17;
      v.x+=(g.x-v.x)*k;v.z+=(g.z-v.z)*k;v.span*=Math.pow(g.span/v.span,k);
      if(Math.abs(Math.log(g.span/v.span))<.002&&Math.hypot(g.x-v.x,g.z-v.z)<v.span*.0006)this.goal=null;
      this.dirty=true;
    }
    if(this.soft)this.dirty=true;
    if(this.dirty){this.dirty=false;this._draw(pos,dir)}
  }
  // The port town, its walls and moles, and the ship sheds.
  *_port(g,s,X,Y,seen,line,there,many,flush){
    if(!seen(-6980,3330,1900*s+40))return;
    const town=portTown();
    if(s>.12)for(const t of town.streets)many(t.line??=[t.from,t.to],'#f1e8cf',clamp(t.width*s,.6,14));
    for(const t of PORT_STREETS)many(t.pts,'#fbf4de',clamp(t.width*s,1,18));yield;yield* flush();
    const box=(x,z,yaw,w,d)=>{const a=Math.cos(yaw),c=Math.sin(yaw);for(const [i,[u,v]] of [[-w,-d],[w,-d],[w,d],[-w,d]].entries())g[i?'lineTo':'moveTo'](X(x+u*a+v*c),Y(z-u*c+v*a));g.closePath()};
    let n=0;g.beginPath();g.fillStyle='#c0a786';g.globalAlpha=clamp((s-.08)/.25,.45,.85);for(const t of town.plots)if(there(...t.at)){if(++n%60===0){g.fill();yield;g.beginPath()}box(...t.at,t.yaw,t.width/2,t.depth/2)}
    g.fill();g.globalAlpha=1;
    g.beginPath();for(const f of PORT_FEATURES){
      if(!['shipsheds','quay'].includes(f.kind))continue;
      const [[a,b],[c,d]]=f.pts;box((a+c)/2,(b+d)/2,f.yaw,f.span/2,f.width/2);
    }
    g.fillStyle='#8f3f2a';g.globalAlpha=.75;g.fill();g.globalAlpha=1;
    for(const w of PORT_CIRCUIT)line(w.pts,'#6b5a48',clamp(4*s,1.4,6));
    for(const side of Object.values(ATTIC_MOLES))for(const m of side)line(m,'#6b5a48',clamp(8*s,1.6,8));
    for(const f of PORT_FEATURES)if(f.kind==='gate'||f.kind==='curtain')line(f.pts,'#6b5a48',clamp((f.kind==='gate'?9:5)*s,2,10));
  }
  // Names that follow the water and the walls rather than mark a point.
  /** Everything that has a place on the sheet, the most wanted first. */
  _order(){
    const me=this.selected?.id,rank=p=>p.id===me?99:p.now?60:p.kind==='home'?55:p.kind==='person'||p.kind==='seller'?-1:p.kind==='herm'?(p.told?2:30):p.kind?40:chief.includes(p.id)?20-chief.indexOf(p.id):0;
    return this.items.filter(p=>p.kind!=='gate').sort((a,b)=>rank(b)-rank(a));
  }
  // The width of a name, measured once for each size.
  _wide(g,t,size){const m=this.widths??=new Map(),k=t+size;let w=m.get(k);if(w==null){g.font='600 '+size+'px "Iowan Old Style",Palatino,Georgia,serif';w=g.measureText(t).width;if(m.size>600)m.clear();m.set(k,w)}return w}
  _names(g,s,X,Y,words,boxes){
    const put=(t,x,z,turn,size,colour)=>{for(let k=-2;k<3&&boxes;k++){const l=t.length*size*.115*k,u=X(x)+Math.cos(turn)*l,w=Y(z)+Math.sin(turn)*l,e=t.length*size*.07;boxes.push({a:u-e,b:u+e,c:w-size*.6,d:w+size*.6})}g.save();g.translate(X(x),Y(z));g.rotate(turn);g.font='italic 500 '+size+'px "Iowan Old Style",Palatino,Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='rgba(247,240,222,.55)';g.strokeText(t,0,0);g.fillStyle=colour;g.fillText(t,0,0);g.restore()};
    for(const [t,x,z,turn,from,to] of waters)if(s>=from&&s<to)put(t,x,z,turn,clamp(s*90,14,21)*words,'#2f6470');
    if(s<1.2)for(const [t,x,z,turn,from] of wallNames)if(s>from)put(t,x,z+(t[0]==='S'?95:t[0]==='N'?-40:0),-turn,13*words,'#5d4e3f');
  }
  // Everything that does not depend on who is looking.
  _land(g,o){for(const _ of this._inked(g,o));}
  *_inked(g,{s,X,Y,W,H,plain=false,his=false,near=null}){
    if(plain){g.fillStyle='#ddd2ad';g.fillRect(0,0,W,H);for(const {c,box} of this.pictures??[])g.drawImage(c,X(box[0]),Y(box[1]),(box[2]-box[0])*s,(box[3]-box[1])*s)}
    const seen=(x,z,m=40)=>{const u=X(x),w=Y(z);return u>-m&&u<W+m&&w>-m&&w<H+m},there=near?(x,z)=>seen(x,z)&&near(x,z):seen;
    const line=(pts,colour,width,close)=>{g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));if(close)g.closePath();g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
    g.lineJoin=g.lineCap='round';
    line(ANCIENT_STREAMS.eridanos.pts,'#7ba3ad',clamp(5*s,1.2,7));line(ANCIENT_STREAMS.ilissos.pts,'#7ba3ad',clamp(9*s,1.6,12));
    // Streets of one width are one stroke, and only those that can be seen.
    const same=new Map(),many=(pts,colour,width)=>{
      const m=this.bounds??=new WeakMap();let k=m.get(pts);if(!k){k=[1e9,1e9,-1e9,-1e9];for(const [x,z] of pts){k[0]=Math.min(k[0],x);k[1]=Math.min(k[1],z);k[2]=Math.max(k[2],x);k[3]=Math.max(k[3],z)}m.set(pts,k)}
      if(X(k[2])<-20||X(k[0])>W+20||Y(k[3])<-20||Y(k[1])>H+20)return;
      if(near){if(this.nearOf!==near){this.nearOf=near;this.met=new WeakMap()}let on=this.met.get(pts);if(on==null){on=touches(pts,near);this.met.set(pts,on)}if(!on)return}
      const w=Math.round(width*4)/4,key=colour+w;let e=same.get(key);if(!e)same.set(key,e={colour,w,all:[]});e.all.push(pts);
    },flush=function*(){for(const {colour,w,all} of same.values()){g.beginPath();let n=0;for(const pts of all){if(++n%160===0){g.strokeStyle=colour;g.lineWidth=w;g.stroke();yield;g.beginPath()}for(let i=0;i<pts.length;i++)i?g.lineTo(X(pts[i][0]),Y(pts[i][1])):g.moveTo(X(pts[i][0]),Y(pts[i][1]))}g.strokeStyle=colour;g.lineWidth=w;g.stroke();yield}same.clear()};
    // His own hand: every street has two lines of ink, and the sheet between them.
    const ways=his?[[1,'#6d4f31'],[0,'#f0e4c2']]:[[0,null]];
    for(const [rim,tone] of ways){const wide=w=>w+(rim?clamp(1.7*Math.sqrt(s),1.1,2.6):0);
    let turn=0;if(s>.7)for(const p of this.trails??=residentialPaths.filter(stillWalked)){if(++turn%250===0)yield;many(p.pts,tone??'#eee4c8',wide(clamp(p.width*s,.7,8)))}yield;
    for(const p of districtStreets)if(s>.25)many(p.pts,tone??'#f1e8cf',wide(clamp((p.width??3)*s,.8,14)));yield;
    for(const p of ANCIENT_ROADS)many(this._trace(p),tone??(p.style==='ceremonial'?'#fbf4de':'#f1e8cf'),wide(clamp((p.width??5)*s,p.style==='ceremonial'?2.4:1.3,24)));yield;yield* flush();}
    if(s>.42){
      let n=0,look=0;g.beginPath();g.fillStyle='#c0a786';g.globalAlpha=clamp((s-.42)/.3,.25,.85);g.strokeStyle='#6d4f31';g.lineWidth=.9;
      for(const k of this.houses){
        if((++look&255)===0)yield;if(!there(k.cx,k.cz))continue;if(++n%60===0){g.fill();if(his&&s>.8)g.stroke();yield;g.beginPath()}
        const a=Math.cos(k.rotY),c=Math.sin(k.rotY),p=(x,z)=>[X(k.cx+x*a+z*c),Y(k.cz-x*c+z*a)];
        g.moveTo(...p(-k.halfW,-k.halfD));g.lineTo(...p(k.halfW,-k.halfD));g.lineTo(...p(k.halfW,k.halfD));g.lineTo(...p(-k.halfW,k.halfD));g.closePath();
      }
      g.fill();if(his&&s>.8)g.stroke();g.globalAlpha=1;
    }
    yield;yield* this._port(g,s,X,Y,seen,line,there,many,flush);yield;
    line(THEMISTOCLEAN_WALL_RING,'#6b5a48',clamp(4*s,1.8,6),true);
    for(const k of ['north','south','phaleric'])line(LONG_WALLS[k],'#6b5a48',clamp(4*s,1.2,6));
    g.fillStyle='#8f3f2a';
    for(const m of Object.values(MONUMENTS_406BCE)){
      if(!m.enu||!seen(m.enu[0],m.enu[1],90)||!(m.W||m.radius))continue;
      const [x,z]=m.enu;g.beginPath();
      if(m.radius)g.arc(X(x),Y(z),Math.max(1.6,m.radius*s),0,7);
      else{const t=bearingToRotY(m.bearingDeg??0),a=Math.cos(t),c=Math.sin(t),w=m.W/2,l=(m.L??m.D??m.W)/2;
        for(const [i,j] of [[-w,-l],[w,-l],[w,l],[-w,l]])g.lineTo(X(x+i*a+j*c),Y(z-i*c+j*a));g.closePath()}
      g.fill();
    }
    yield;
    // Walled yards of the sanctuaries and courts, in outline.
    if(s>.2)for(const k of cityPlan().sites){
      if(!seen(k.x,k.z))continue;const a=Math.cos(k.yaw),c=Math.sin(k.yaw);
      line([[-k.w,-k.d],[k.w,-k.d],[k.w,k.d],[-k.w,k.d]].map(([u,w])=>[k.x+a*u+c*w,k.z-c*u+a*w]),'#8f3f2a',clamp(1.2*s,1,2.4),true);
    }
  }
  // The sheet: papyrus, the hills washed over it, green after the rains.
  *_sheet(g,{s,X,Y,W,H}){
    const p=this.paper??=g.createPattern(papyrus(),'repeat'),ox=X(0)%512,oy=Y(0)%512;
    g.save();g.translate(ox,oy);g.fillStyle=p;g.fillRect(-ox,-oy,W,H);g.restore();
    g.save();g.imageSmoothingQuality='high';g.globalCompositeOperation='multiply';
    for(const [i,{c,box}] of (this.pictures??this.making??[]).entries()){
      yield;
      const a=X(box[0]),b=Y(box[1]),w=(box[2]-box[0])*s,h=(box[3]-box[1])*s;if(a>W||b>H||a+w<0||b+h<0)continue;
      // The finer pictures replace the coarse one where they lie: paper first.
      if(i){g.globalCompositeOperation='source-over';g.save();g.beginPath();g.rect(a,b,w,h);g.clip();g.translate(ox,oy);g.fillStyle=p;g.fillRect(-ox,-oy,W,H);g.restore();g.globalCompositeOperation='multiply'}
      g.globalAlpha=.94;g.drawImage(c,a,b,w,h);
      const k=(green(this.game?.life.s.slot??8)-1)/.7;const l=this.lands?.[i];if(k>0&&l){g.globalAlpha=.42*k;g.drawImage(l.c,a,b,w,h)}
    }
    g.restore();
    // What everybody knows: the water, the line of the walls.
    const line=(pts,colour,width,close)=>{g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));if(close)g.closePath();g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
    g.save();g.globalAlpha=.62;g.lineJoin=g.lineCap='round';line(THEMISTOCLEAN_WALL_RING,'#5a4430',clamp(3*s,1.6,4),true);for(const k of ['north','south','phaleric'])line(LONG_WALLS[k],'#5a4430',clamp(3*s,1.2,4));for(const w of PORT_CIRCUIT)line(w.pts,'#5a4430',clamp(3*s,1.2,4));g.restore();
  }
  // The edge of the sheet darkens, as old papyrus does.
  _edge(g,W,H){const a=this._side(),key=W+'/'+H+'/'+a;if(this.edged===key){g.fillStyle=this.edge;g.fillRect(0,0,W,H);return}const e=this.edge=g.createRadialGradient(this._cx(),H/2,Math.min(W-a,H)*.42,this._cx(),H/2,Math.hypot(W-a,H)*.62);e.addColorStop(0,'rgba(92,58,24,0)');e.addColorStop(1,'rgba(92,58,24,.34)');this.edged=key;g.fillStyle=e;g.fillRect(0,0,W,H)}
  _trace(p){const m=this.traces??=new Map();let t=m.get(p);if(!t)m.set(p,t=roadTrace(p));return t}
  // Ground and ink lie on one large sheet that slides under the frame. It is
  // drawn again when he moves past its edge, and sharply once the hand rests.
  // Two such sheets: while one is on the table the next is drawn, a few
  // milliseconds in every frame, and then they change places.
  _layer(s,r,W,H){
    const v=this.view,now=performance.now(),dx=(W/2-this._cx())/s,dz=(H/2-this._cy())/s,x=v.x+dx,z=v.z+dz,G=this.game,PAD=260;
    const all=this.pictures??this.making??[],k=this.k??={};
    // What is drawn on it, in numbers: when one of them changes the sheet is out of date.
    const slot=G?.life.s.slot??-1,trod=this.memory.trod.size,found=this.xp?.found.size??0,done=this.pictures?9:all.length;
    if(k.W!==W||k.H!==H||k.r!==r||k.G!==!!G||k.slot!==slot||k.trod!==trod||k.found!==found||k.done!==done){Object.assign(k,{W,H,r,G:!!G,slot,trod,found,done});this.edition=(this.edition??0)+1}
    if(v.span!==this.spanWas){this.spanWas=v.span;this.zoomedAt=now}
    const rest=now-(this.zoomedAt??0)>140,L=this.under,N=this.next;this.soft=false;
    // How far the view is from the middle of a sheet, in pixels of slack that is left at its edge.
    const slack=l=>{const q=s/l.s;return Math.min(l.W/2*q-W/2-Math.abs(x-l.x)*s,l.H/2*q-H/2-Math.abs(z-l.z)*s)};
    const good=l=>l&&l.of===this.edition&&(l.s===s?slack(l)>PAD*.62:!rest&&s/l.s<1.7&&slack(l)>0);
    if(N&&(N.of!==this.edition||N.s!==s&&rest||N.s===s&&slack(N)<0)){this.next=null;this.spare=N.c}
    if(!good(L)&&!this.next){
      const lead=q=>clamp(q*s,-PAD*.6,PAD*.6)/s,go=L&&L.s===s&&L.of===this.edition;
      this.next=this._begin({s,r,of:this.edition,W:W+PAD*2,H:H+PAD*2,x:x+(go?lead((x-L.x)*1.6):0),z:z+(go?lead((z-L.z)*1.6):0),ink:this.pictures},L);
    }
    const M=this.next;if(M){
      // Without any sheet he sees the papyrus and the hills at once, and the ink runs after.
      const end=now+(L?3.5:6);let over=false;do over=!!M.work.next().done;while(!over&&(performance.now()<end));
      if(over){this.spare=L?.c;this.under=M;this.next=null}this.soft=true;
    }
    if(!this.pictures)this.soft=true;else if(this.under&&this.under.s!==s)this.soft=true;
    return this.under??(M.ground?M:null);
  }
  _begin(to,L){
    const G=this.game,{s,r}=to,w=Math.round(to.W*r),h=Math.round(to.H*r),paint=c=>{if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);return g};
    to.c=this.spare&&this.spare!==L?.c?this.spare:document.createElement('canvas');this.spare=null;const at={s,W:to.W,H:to.H,X:x=>to.W/2+(x-to.x)*s,Y:z=>to.H/2+(z-to.z)*s},self=this;
    to.work=(function*(){
      const g=paint(to.c);yield* self._sheet(g,at);to.ground=true;yield;if(!to.ink)return;
      // Streets and houses are in his own ink: only where he has been.
      const found=G?visitable.filter(p=>self.xp?.found.has(p.id)):[],k=paint(self.inkSheet??=document.createElement('canvas'));
      k.clearRect(0,0,to.W,to.H);const near=G?self.memory.ground(found):null;yield;
      // A canvas only notes down what it is told and does it all at the end. Looked at in
      // between, it does it in portions (one pixel is enough to look at).
      const eye=self.eye??=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d'),look=c=>eye.drawImage(c,0,0,1,1,0,0,1,1);
      look(to.c);yield;let n=0;for(const _ of self._inked(k,{...at,his:!!G,near})){if(++n%4===0)look(self.inkSheet);yield}look(self.inkSheet);yield;
      if(G){for(const _ of self.memory.masking(k,{...at,r,found}))yield;look(self.inkSheet);yield}
      g.drawImage(self.inkSheet,0,0,to.W,to.H);look(to.c);
    })();
    return to;
  }
  _draw(pos,dir){
    const W=innerWidth,H=innerHeight,r=Math.min(2,devicePixelRatio||1),b=this.board;
    if(b.width!==Math.round(W*r)||b.height!==Math.round(H*r)){b.width=Math.round(W*r);b.height=Math.round(H*r)}
    const g=b.getContext('2d'),v=this.view,s=this._w()/v.span,cx=this._cx(),cy=this._cy();
    const X=x=>cx+(x-v.x)*s,Y=z=>cy+(z-v.z)*s,words=this.xp?.settings.text??1;
    if(!this.pictures)this._ready(false,3);
    g.setTransform(r,0,0,r,0,0);const L=this._layer(s,r,W,H),q=L?s/L.s:1,u0=L?X(L.x)-L.W/2*q:0,w0=L?Y(L.z)-L.H/2*q:0;
    // Beyond the sheet that is ready lies bare papyrus, never a hole.
    if(!L||u0>0||w0>0||u0+L.W*q<W||w0+L.H*q<H){const p=this.bare??=g.createPattern(papyrus(),'repeat'),ox=X(0)%512,oy=Y(0)%512;g.save();g.translate(ox,oy);g.fillStyle=p;g.fillRect(-ox,-oy,W,H);g.restore()}
    if(L){g.imageSmoothingQuality='medium';g.drawImage(L.c,u0,w0,L.W*q,L.H*q)}this._edge(g,W,H);g.lineCap=g.lineJoin='round';
    const seen=(x,z,m=40)=>{const u=X(x),w=Y(z);return u>-m&&u<W+m&&w>-m&&w<H+m},line=(pts,colour,width)=>{g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
    if(this.game)for(const t of this.memory.routes){g.setLineDash([2,9]);line(t.pts,'#5a4430',2.4);g.setLineDash([])}
    const tour=(this.game?.trail??this.xp?.trail)?.points;if(tour){g.setLineDash([1,7]);line(tour,'#1f5a63',4);g.setLineDash([])}
    // The way back to a herm: thin while he thinks about it, and drawn out as he goes.
    const trip=this.xp?.herms?.trip,back=trip?.p??(this.selected?.kind==='herm'&&!this.selected.told?this.xp.herms.found:null);
    if(back){g.setLineDash([2,6]);line(back.pts,'#fff8e6',5);line(back.pts,'#7a2b16',2);g.setLineDash([])}
    if(trip?.jumped){const i=trip.p.line.p.i,gone=[...back.pts.slice(0,i),[trip.at.x,trip.at.z]];line(gone,'#fff8e6',6);line(gone,'#b4492f',3)}
    // Names: the chosen one first, then the rest wherever there is room.
    // The zoom buttons keep their corner.
    const z=this.corner??=this.zoomEl.getBoundingClientRect(),boxes=this.boxes=[{a:z.left-8,b:W,c:z.top-8,d:z.bottom+30},...(innerWidth>820?[{a:W-260,b:W,c:H-58,d:H}]:[])];this.marks=[];
    // The best-known names may cover a lesser place's dot.
    const clash=(k,bold)=>boxes.some(o=>!(bold&&o.dot&&!o.firm)&&k.a<o.b&&k.b>o.a&&k.c<o.d&&k.d>o.c);
    const text=(t,u,w,size,colour,weight='500')=>{g.font=weight+' '+size+'px "Iowan Old Style",Palatino,Georgia,serif';g.lineWidth=3.5;g.strokeStyle='rgba(247,240,222,.88)';g.textBaseline='middle';g.strokeText(t,u,w);g.fillStyle=colour;g.fillText(t,u,w)};
    // He himself, and the names of waters and walls, keep their room.
    {const u=X(pos.x),w=Y(pos.z);boxes.push({a:u-15,b:u+15,c:w-15,d:w+15,firm:true})}
    this._names(g,s,X,Y,words,boxes);
    const order=this.order??=this._order();
    for(const p of order){
      if(!seen(...p.at))continue;const u=X(p.at[0]),w=Y(p.at[1]);
      // Herms that would stand on each other's feet stand as one, until he comes closer.
      if(p.kind==='herm'){const m=this.marks.find(m=>m.p.kind==='herm'&&Math.hypot(m.u-u,m.v-w)<CROWD);if(m){m.more||boxes.push({firm:true,a:m.u+8,b:m.u+18,c:m.v-15,d:m.v+10});(m.more??=[]).push(p);continue}}
      this.marks.push({p,u,v:w});const tall=p.kind==='herm';boxes.push({dot:true,firm:p.kind==='errand'||p.kind==='home'||tall,a:u-8,b:u+8,c:w-(tall?13:8),d:w+(tall?12:8)});
    }
    // For eyes that do not tell red from green: ink and paper, and one blue.
    const safe=!!this.xp?.settings.safe,red=safe?'#111':'#b4492f',sea=safe?'#1d4f91':'#1f5a63',pale=safe?'#fff':'#e9cfa6';
    for(const {p,u,v:w,more} of this.marks){
      const me=p.id===this.selected?.id;
      if(p.kind&&p.kind!=='gate'){
        g.save();g.translate(u,w);g.lineWidth=2;
        if(p.kind==='errand'){const q=me||p.now?9:6.5;g.rotate(Math.PI/4);g.fillStyle=p.now||me?red:pale;g.strokeStyle='#fff8e6';g.fillRect(-q/1.4,-q/1.4,q*1.43,q*1.43);g.strokeStyle='#5a2413';g.strokeRect(-q/1.4,-q/1.4,q*1.43,q*1.43)}
        else if(p.kind==='home'){g.fillStyle=red;g.strokeStyle='#fff8e6';g.beginPath();g.moveTo(-9,0);g.lineTo(0,-9);g.lineTo(9,0);g.lineTo(6,0);g.lineTo(6,8);g.lineTo(-6,8);g.lineTo(-6,0);g.closePath();g.stroke();g.fill()}
        else if(p.kind==='herm'){if(more)hermSign(g,8,-2,{told:false,k:.95});hermSign(g,0,0,{on:me,told:p.told,fill:red,k:me?1.25:1.05})}
        else if(p.kind==='person'||p.kind==='seller'){g.lineWidth=1.6;g.strokeStyle=g.fillStyle='#3b2a1c';g.beginPath();g.arc(0,-4,2.8,0,7);g.moveTo(-5,6);g.quadraticCurveTo(0,-4,5,6);me?g.fill():0;g.stroke()}
        else if(p.sign!=null)signMark(g,p.sign,0,0,me?1.2:1);
        else{g.rotate(-.1);g.fillStyle='#fffaf0';g.strokeStyle='#5d4e3f';g.lineWidth=1.4;g.beginPath();g.rect(-6,-7.5,12,15);g.fill();g.stroke();g.beginPath();for(const y of [-3.5,0,3.5]){g.moveTo(-3.5,y);g.lineTo(3.5,y)}g.stroke()}
        g.restore();continue;
      }
      g.beginPath();g.arc(u,w,me?8:5,0,7);g.fillStyle=this._known(p)||me?sea:'#f7f0de';g.fill();g.lineWidth=2;g.strokeStyle=sea;g.stroke();
    }
    for(const {p,u,v:w,more} of this.marks){
      const me=p.id===this.selected?.id;if((p.kind==='person'||p.kind==='seller')&&!me&&s<.8)continue;
      const size=(me?17:15)*words,name=(p.kind==='errand'&&!me?p.title??p.name:p.name)+(more&&!me?' and '+more.length+' more':''),bold=!!p.kind&&p.kind!=='herm'||chief.includes(p.id),wide=this._wide(g,name,size),half=wide/2;let put=null;
      // First where it covers nothing at all; the better known may then lie on the dot of a lesser place.
      for(let turn=0;turn<(bold||me?2:1)&&!put;turn++)for(let n=0;n<8&&!put;n++){
        const tx=u+(n===0?13:n===1?-13-wide:n<4?-half:n%2?-10-wide:10),ty=w+(n<2?0:n===2?-18:n===3?18:n<6?-14:14),k={p,a:tx-4,b:tx+wide+4,c:ty-size*.62,d:ty+size*.62};
        if(k.a<this._side()+4||k.b>W-4||clash(k,turn>0))continue;put=k;boxes.push(k);text(name,tx,ty,size,p.kind==='errand'?'#7a2b16':'#22282a',me||p.now?'700':'500');
      }
      if(me&&!put){const tx=clamp(u-half,this._side()+8,W-8-wide);boxes.push({p,a:tx,b:tx+wide,c:w-30,d:w-10});text(name,tx,w-20,size,'#22282a','700')}
    }
    if(s>.24&&s<2.2)for(const gate of Object.values(HISTORIC_GATES)){
      const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx];if(this.game&&!this.memory.knows(x,z,140))continue;const u=X(x),w=Y(z),name=gate.name.replace(/ *\(.*\)/,''),size=12.5*words;
      g.fillStyle='#6b5a48';g.fillRect(u-3,w-3,6,6);g.font='italic 500 '+size+'px "Iowan Old Style",Palatino,Georgia,serif';
      const wide=g.measureText(name).width,out=u>cx?u+8:u-8-wide,k={a:out-2,b:out+wide+2,c:w-size*.6,d:w+size*.6};
      if(!clash(k)&&k.a>this._side()){boxes.push(k);text(name,out,w,size,'#6b5a48','italic 500')}
    }
    if(this.point){const [u,w]=[X(this.point[0]),Y(this.point[1])];g.beginPath();g.arc(u,w,8,0,7);g.lineWidth=3;g.strokeStyle='#8f3f2a';g.stroke()}
    // The visitor. While he is on the way to a herm, somebody small walks along the line.
    if(trip)walkerSign(g,X(trip.at.x),Y(trip.at.z),trip.still?0:trip.t,{left:trip.dir.x<0,red,rides:trip.rides});
    else{const u=X(pos.x),w=Y(pos.z),a=Math.atan2(dir?.z??-1,dir?.x??0);
    g.save();g.translate(u,w);g.rotate(a);
    g.beginPath();g.moveTo(0,0);g.arc(0,0,44,-.5,.5);g.closePath();const beam=g.createRadialGradient(0,0,4,0,0,44);beam.addColorStop(0,'#b4492fbb');beam.addColorStop(1,'#b4492f00');g.fillStyle=beam;g.fill();
    g.beginPath();g.moveTo(13,0);g.lineTo(-8,8);g.lineTo(-4,0);g.lineTo(-8,-8);g.closePath();g.fillStyle=red;g.strokeStyle='#fff8e6';g.lineWidth=2.5;g.stroke();g.fill();g.restore()}
    // Scale and north.
    const unit=[50,100,200,500,1000,2000].find(m=>m*s>64)??2000,sx=W-(innerWidth>820?92:18)-unit*s,sy=innerWidth>820?H-30:22;
    g.strokeStyle='#22282a';g.lineWidth=1.5;g.beginPath();g.moveTo(sx,sy-5);g.lineTo(sx,sy);g.lineTo(sx+unit*s,sy);g.lineTo(sx+unit*s,sy-5);g.stroke();
    text(unit<1000?unit+' m':unit/1000+' km',sx+4,sy-11,12,'#22282a');
    text('N',W-34,innerWidth>820?H-56:48,16,'#22282a','700');g.beginPath();const ny=innerWidth>820?H-70:34;g.moveTo(W-28.5,ny-14);g.lineTo(W-33,ny);g.lineTo(W-24,ny);g.closePath();g.fillStyle='#22282a';g.fill();
  }
}
