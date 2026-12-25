// The visitor's map, cut into a sheet of silver: the hills beaten up in it, the
// town as it is built in the model, and every place that has a label. It keeps
// the old overlay's interface, and opens the research atlas from there when asked.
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
import {rubbing,waves,sprig,signMark,shown,newLetters,rgb} from './papyrus.js';
import {night,olive,oliveUp,oliveMid,silver,silver2,silver3,steel,white,leaf,soft,veil,letters} from './look.js';
import {session} from '../core/session.js';
import {hermSign,walkerSign} from '../life/herms/sign.js';
import {called} from '../life/herms/found.js';
import {SmallMap} from './small-map.js';
import {fit,lay,shade,draw} from './errand-map.js';
import {heightAt,SEA_LEVEL} from '../world/athens_heightfield.js';
import {THEMISTOCLEAN_WALL_RING,HISTORIC_GATES,LONG_WALLS,ANCIENT_ROADS,roadTrace,ANCIENT_STREAMS,wallTowers,gatePlan,isInsideThemistocleanWall} from '../city/athens_master_plan.js';
import {districtStreets} from '../city/district-streets.js';
import {residentialPaths} from '../city/residential-paths.js';
import {stillWalked} from '../city/residential-reserves.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {ATTIC_WALK_LIMITS,ATTIC_MOLES} from '../geo/attic-coast.js';
import {PORT_CIRCUIT,portTown} from '../geo/port-town.js';
import {PORT_FEATURES,PORT_STREETS} from '../geo/port-layout.js';
import {cityPlan} from '../city/city-plan.js';
import {bearingToRotY} from '../geo/enu.js';
import {treeStands} from '../world/grove-contact.js';
import {greatGrove} from '../world/great-grove-plan.js';
import {fieldLayout} from '../world/basin-fields.js';
import {orchard,vineyard,pointOf} from '../data/farm-plots.js';

// Named first when the map is crowded.
const chief=['parthenon','agora','hephaisteion','dipylon','propylaea','pnyx','theatre','erechtheion','kantharos','zea','academy','lyceum','phaleron','mounichia','stoa-poikile','theseion','bendis'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const city={x:-200,z:-190,span:1750},whole={x:-3650,z:1150,span:10400},port={x:-6980,z:3330,span:3300};
// Water and walls, named where there is room: [name, x, z, angle, least and most pixels a metre].
const waters=[['Kantharos',-7700,3120,-.38,.09,1.4],['Zea',-6890,3840,1.25,.13,1.4],['Mounichia',-5850,3780,.75,.13,1.4],['Bay of Phaleron',-3650,4700,.35,.05,.6],['Saronic Gulf',-5600,5500,0,.03,.5],['Kantharos',-7560,3120,0,.05,.09]];
const wallNames=[['North Long Wall',-4700,1893,.4,.07],['South Long Wall',-4600,2055,.4,.07],['Phaleric Wall',-1500,2610,1.28,.07]];
const region=[-10600,-4900,5200,7000];
// The pictures of the relief: the whole land, and more finely the city and the port. [box, metres in a square]
const boxes=[[region,20],[[-1700,-1700,1500,1100],4],[[-8700,2200,-5200,4500],6]];
const mix=(a,b,t)=>a+(b-a)*t;
// From the shaded side of a hill to the side that shines.
let ramp=null;
function shades(){
  if(ramp)return ramp;const c=document.createElement('canvas');c.width=256;c.height=1;const g=c.getContext('2d'),m=g.createLinearGradient(0,0,256,0);
  for(const [at,tone] of [[0,oliveUp],[.27,steel],[.52,silver3],[.69,silver2],[.88,white],[1,white]])m.addColorStop(at,tone);
  g.fillStyle=m;g.fillRect(0,0,256,1);return ramp=g.getImageData(0,0,256,1).data;
}
/** The mean of the ground round each point: running sums along the rows, then down the columns, twice. */
function* mean(y,w,h,r){
  const n=2*r+1;for(let turn=0;turn<2;turn++){
    const b=new Float32Array(w*h),c=new Float32Array(w*h),sum=new Float32Array(w);
    for(let j=0;j<h;j++){const o=j*w;let s=0;for(let i=-r;i<=r;i++)s+=y[o+Math.max(0,i)];for(let i=0;i<w;i++){b[o+i]=s/n;s+=y[o+Math.min(w-1,i+r+1)]-y[o+Math.max(0,i-r)]}if(j%24===0)yield}
    for(let j=-r;j<=r;j++){const o=Math.max(0,j)*w;for(let i=0;i<w;i++)sum[i]+=b[o+i]}
    for(let j=0;j<h;j++){const o=j*w,on=Math.min(h-1,j+r+1)*w,off=Math.max(0,j-r)*w;for(let i=0;i<w;i++){c[o+i]=sum[i]/n;sum[i]+=b[on+i]-b[off+i]}if(j%24===0)yield}
    y=c;
  }
  return y;
}
// One picture of the relief, in metal. Light falls from the upper left. The sea is left open: under
// it lies the water, and only its depth is shaded here.
function* relief([x0,z0,x1,z1],cell){
  const W=Math.round((x1-x0)/cell),H=Math.round((z1-z0)/cell),w=W+2,h=H+2,y=new Float32Array(w*h),dry=new Float32Array(w*h),fine=cell<8;
  for(let j=0;j<h;j++){for(let i=0;i<w;i++){const v=y[j*w+i]=heightAt(x0+(i-.5)*cell,z0+(j-.5)*cell);dry[j*w+i]=Math.max(v,-1)}yield}
  // Terraces of single houses would look like dents: the hill is what counts. A hill also stands out
  // by what it is above the ground about it, whichever way it is lit.
  const land=fine?yield* mean(dry,w,h,1):dry,about=yield* mean(dry,w,h,Math.round((fine?75:170)/cell));
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),d=g.createImageData(W,H),a=d.data;
  const tones=shades(),deep=rgb(olive),sea=SEA_LEVEL-.05,step=fine?10:50,q=fine?3.4:5.4,wet=[1e9,1e9,-1e9,-1e9];
  for(let j=0;j<H;j++){if(j%6===0)yield;for(let i=0;i<W;i++){
    const k=(j+1)*w+i+1,v=y[k],o=(j*W+i)*4,near=y[k-1]<sea||y[k+1]<sea||y[k-w]<sea||y[k+w]<sea||v<sea&&(y[k-1]>=sea||y[k+1]>=sea||y[k-w]>=sea||y[k+w]>=sea);
    // How far the shore runs from the middle of this square, so that its line is smooth.
    const off=near?Math.min(1,Math.abs(v-sea)/(Math.hypot(y[k+1]-y[k-1],y[k+w]-y[k-w])/2||1)):1;
    if(v<sea){
      const depth=fine&&Math.min(i,j,W-1-i,H-1-j)*cell<100?0:62*Math.sqrt(clamp((sea-v)/40,0,1));a[o]=deep[0];a[o+1]=deep[1];a[o+2]=deep[2];a[o+3]=Math.max(depth,near?230*(1-off):0);
      if(i<wet[0])wet[0]=i;if(i>wet[2])wet[2]=i;if(j<wet[1])wet[1]=j;if(j>wet[3])wet[3]=j;continue;
    }
    // The low hills of the city are beaten up higher than they are; a smith would do the same.
    const dx=(land[k+1]-land[k-1])/(2*cell),dz=(land[k+w]-land[k-w])/(2*cell),l=(1+q*(dx*.62+dz*.62))/Math.sqrt(1+q*q*(dx*dx+dz*dz));
    let t=(l-1)*.6+clamp((land[k]-about[k])/(fine?17:42),-1,1)*.10;
    // A hair line round the hill at every so many metres, and a firm one along the shore.
    const n0=Math.floor(land[k]/step);if(n0>0&&(Math.floor(land[k+1]/step)!==n0||Math.floor(land[k+w]/step)!==n0))t-=.04;
    // A finer picture runs out softly into the coarse one.
    t=Math.max(.13,.66+t);const m=Math.round(clamp(near?mix(.04,t,off):t,0,1)*255)*4;a[o]=tones[m];a[o+1]=tones[m+1];a[o+2]=tones[m+2];
    a[o+3]=fine?255*Math.min(1,(Math.min(i,j,W-1-i,H-1-j)+1)/10):255;
  }}
  g.putImageData(d,0,0);yield;
  return {c,box:[x0,z0,x1,z1],ground:{land,w,h,cell},wet:wet[2]<0?null:[x0+wet[0]*cell,z0+wet[1]*cell,x0+(wet[2]+1)*cell,z0+(wet[3]+1)*cell]};
}
/** Does a line cross ground that is known? Asked every fifty metres. */
function touches(pts,near){for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],n=Math.ceil(Math.hypot(c-a,d-b)/50)||1;for(let k=0;k<=n;k++)if(near(a+(c-a)*k/n,b+(d-b)*k/n))return true}return false}
// The land alone, for the green of a wet month.
function land(r){
  const c=document.createElement('canvas');c.width=r.c.width;c.height=r.c.height;const g=c.getContext('2d');g.drawImage(r.c,0,0);g.globalCompositeOperation='source-in';g.fillStyle=leaf;g.fillRect(0,0,c.width,c.height);return {c,box:r.box};
}
// The big map is drawn a little at a time while he walks, so that it opens at once.
function* pictures(out){
  for(const [box,cell] of boxes)out.push(yield* relief(box,cell));
  // Where a finer picture lies the coarse one is cut away, or its shore would show through the finer water.
  const g=out[0].c.getContext('2d');for(const {box:[a,b,c,d]} of out.slice(1))g.clearRect(Math.ceil((a+100-region[0])/20),Math.ceil((b+100-region[1])/20),Math.floor((c-a-200)/20),Math.floor((d-b-200)/20));
}
// Groves: every olive and every shade tree that is planted in the model. In a wide view one sprig stands for
// all those near it: a list for each size of mesh, in metres. Fields: the strips of grain and stubble.
const MESH=[14,28,56,112,224];
function* growing(houses,pictures){
  // Between houses a sprig would only be in the way, until he comes close.
  const built=new Set(),cell=(x,z)=>Math.floor(x/48)*8192+Math.floor(z/48);for(const k of houses)built.add(cell(k.cx,k.cz));for(const t of portTown().plots)built.add(cell(...t.at));yield;
  const all=[];for(const [spots,r,,kind] of treeStands())if(kind||r>1.8)for(const {x,z} of spots)if(Number.isFinite(x)&&Number.isFinite(z))all.push([x,z,built.has(cell(x,z))||isInsideThemistocleanWall(x,z)?1:0]);yield;
  {const {trees,far}=greatGrove();for(const t of [...trees,...far??[]])if(Number.isFinite(t.x)&&Number.isFinite(t.z))all.push([t.x,t.z,0]);yield}
  const trees=[];for(const m of MESH){const met=new Set(),out=[];for(const t of all){const k=Math.floor(t[0]/m)*8192+Math.floor(t[1]/m);if(!met.has(k)){met.add(k);out.push(t)}}trees.push(out);yield}
  // A hill is engraved with strokes that run the way the rain does, the closer and firmer the steeper it is.
  const cuts=[];for(const m of MESH){
    const shade=[],light=[];for(const {box:[x0,z0,x1,z1],ground:{land,w,h,cell}} of m<50?pictures.slice(1):pictures.slice(0,1)){
      const e=Math.max(1,Math.round(Math.min(m*.7,30)/cell));for(let z=z0+m/2,j=0;z<z1;z+=m,j++){
      if(j%12===0)yield;for(let x=x0+m/2,i=0;x<x1;x+=m,i++){
        const a=Math.sin(i*12.9898+j*78.233)*43758.5453,b=Math.sin(i*39.346+j*11.135)*24634.6345,u=x+(a-Math.floor(a)-.5)*m*.5,v=z+(b-Math.floor(b)-.5)*m*.5,p=Math.floor((u-x0)/cell)+1,q=Math.floor((v-z0)/cell)+1;
        if(p<=e||q<=e||p>=w-1-e||q>=h-1-e)continue;const k=q*w+p;if(land[k]<1)continue;
        const dx=(land[k+e]-land[k-e])/(2*e*cell),dz=(land[k+e*w]-land[k-e*w])/(2*e*cell),l=Math.hypot(dx,dz);if(l<(m<50?.19:.13))continue;
        const long=m*clamp(.5+l*1.6,.6,1.25)/l;(dx+dz<0?shade:light).push([u+dx*long/2,v+dz*long/2,u-dx*long/2,v-dz*long/2]);
      }}}
    cuts.push([shade,light]);yield;
  }
  const own=[orchard,vineyard].map(plot=>{const {u:[a,b],v:[c,d]}=plot.extent;return [pointOf(plot,(a+b)/2,(c+d)/2),Math.hypot(b-a,d-c)/2]}),kept=(x,z)=>own.some(([[u,w],r])=>Math.hypot(x-u,z-w)<r);
  const fields=[];for(let i=-60;i<60;i++){for(let j=-60;j<60;j++){const f=fieldLayout(i,j);if(f&&!kept(f.x,f.z))fields.push([f.x,f.z,f.tx*f.half,f.tz*f.half,-f.tz*f.breadth,f.tx*f.breadth,f.wild])}if(i%4===0)yield}
  for(const p of pictures)p.ground=null;
  return {trees,cuts,fields};
}
/** Which way the wall runs through a gate, and the two towers beside it. */
const doors=Object.values(HISTORIC_GATES).map(k=>{const n=THEMISTOCLEAN_WALL_RING.length,[a,b]=THEMISTOCLEAN_WALL_RING[(k.idx+n-1)%n],[c,d]=THEMISTOCLEAN_WALL_RING[(k.idx+1)%n];return {id:k.id,at:THEMISTOCLEAN_WALL_RING[k.idx],turn:Math.atan2(d-b,c-a),width:k.width,name:k.name.replace(/ *\(.*\)/,''),...gatePlan(k)}});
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
    // Names are measured and cut again when the letters have come.
    const come=()=>{newLetters();this.widths=this.stamps=null;this.dirty=true};letters().then(come);document.fonts?.addEventListener?.('loadingdone',come);
  }

  // All that a first look would have to wait for, a little at a time.
  *_prepare(all){
    rubbing();yield;yield* pictures(all);portTown();yield;cityPlan();yield;this.grown=yield* growing(this.houses,all);this.trails??=residentialPaths.filter(stillWalked);yield;for(const p of ANCIENT_ROADS){this._trace(p);yield}
    this.lands??=[];for(let i=0;i<all.length;i++){this.lands[i]??=land(all[i]);yield}
    const g=document.createElement('canvas').getContext('2d'),T=shown();for(const f of [600+' 17px '+T.name,'17px '+T.read,'italic 17px '+T.read]){g.font=f;g.fillText('Ἀθῆναι Athens',0,9);yield}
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
  _frame(){const {x,z}=this._lastPlayerPos;if(this.game){this.view=fit({x,z,span:x<-5200?1700:1500},this._errands().find(p=>p.now),this._w(),2*this._cy());return}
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
    const G=this.game;if(!G)return [];const out=[],open=new Set(this._errands().flatMap(e=>[e.own,e.who]));
    if(this.sought?.at)out.push({...this.sought,id:'own-'+this.sought.id});
    for(const p of G.life.plugins)if(p.marks)for(const m of G.life._safe(p,'marks',G.life,this.memory)??[])if(m?.at&&m.id!==this.sought?.id&&!open.has(m.id))out.push({...m,id:'own-'+(m.id??m.name),kind:m.kind??'person'});
    const area=at=>visitable.reduce((a,p)=>{const d=Math.hypot(p.at[0]-at[0],p.at[1]-at[1]);return d<a[0]?[d,p]:a},[1e9,null])[1];
    for(const id of G.state.met){const at=G.at?.get(id)?.at;if(!at||G._boy&&id==='mikon'||open.has(id)||out.some(o=>o.id==='own-'+id))continue;const n=G._called(id),near=area(at);if(n[0]!==n[0].toUpperCase())continue;out.push({id:'own-'+id,kind:'person',name:n[0].toUpperCase()+n.slice(1),at,line:near?'By '+near.name.replace(/^The /,'the ')+'.':''})}
    return out.slice(0,24);
  }
  _small(){this.smallButton.textContent='Small map: '+(this.xp?.settings.smallMap?'on':'off');this.smallButton.setAttribute('aria-pressed',String(!!this.xp?.settings.smallMap))}
  _known(p){return !!this.xp?.found.has(p.id)||this.memory.knows(...p.at)}
  // Whatever is open, the first thing first (src/game/story-marks.js).
  _errands(){return this.game?.marks?.().slice(0,9)??[]}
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
    const row=h('div.signs',{role:'radiogroup','aria-label':'The sign'},signs.map(([id,name],i)=>{const c=h('canvas',{width:'56',height:'56'}),b=h('button',{role:'radio','aria-checked':String(!i),'aria-label':name,title:name,onclick:()=>{sign=i;for(const o of row.children)o.setAttribute('aria-checked',String(o===b));says.textContent=name}},c);signMark(c.getContext('2d'),i,28,28,1.9,i===4?shown().danger:shown().ink);return b})),says=h('p.far',null,signs[0][1]);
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
  *_port(g,s,X,Y,seen,line,there,many,flush,streets,plots){
    if(!seen(-6980,3330,1900*s+40))return;
    const town=portTown();
    for(const [tone,wide] of streets){
      if(s>.12)for(const t of town.streets)many(t.line??=[t.from,t.to],tone??silver,wide(clamp(t.width*s,.6,14)));
      for(const t of PORT_STREETS)many(t.pts,tone??white,wide(clamp(t.width*s,1,18)));yield;yield* flush();
    }
    const box=(x,z,yaw,w,d)=>{const a=Math.cos(yaw),c=Math.sin(yaw);for(const [i,[u,v]] of [[-w,-d],[w,-d],[w,d],[-w,d]].entries())g[i?'lineTo':'moveTo'](X(x+u*a+v*c),Y(z-u*c+v*a));g.closePath()};
    let n=0;const end=plots(clamp((s-.08)/.25,.45,.8));for(const t of town.plots)if(there(...t.at)){if(++n%60===0){end();yield;g.beginPath()}box(...t.at,t.yaw,t.width/2,t.depth/2)}
    end();g.globalAlpha=1;
    g.beginPath();for(const f of PORT_FEATURES){
      if(!['shipsheds','quay'].includes(f.kind))continue;
      const [[a,b],[c,d]]=f.pts;box((a+c)/2,(b+d)/2,f.yaw,f.span/2,f.width/2);
    }
    g.fillStyle=oliveMid;g.fill();
    for(const w of PORT_CIRCUIT)line(w.pts,olive,clamp(4*s,1.8,6));
    for(const side of Object.values(ATTIC_MOLES))for(const m of side)line(m,olive,clamp(8*s,2,8));
    for(const f of PORT_FEATURES)if(f.kind==='gate'||f.kind==='curtain')line(f.pts,olive,clamp((f.kind==='gate'?9:5)*s,2.4,10));
  }
  /** Everything that has a place on the sheet, the most wanted first. */
  _order(){
    const me=this.selected?.id,rank=p=>p.id===me?99:p.now?60:p.kind==='home'?55:p.kind==='person'||p.kind==='seller'?-1:p.kind==='herm'?(p.told?2:30):p.kind?40:chief.includes(p.id)?20-chief.indexOf(p.id):0;
    return this.items.filter(p=>p.kind!=='gate').sort((a,b)=>rank(b)-rank(a));
  }
  // Signs and names are cut once as stamps and then set down in every frame. a, b, c, d: how far the
  // stamp reaches from its point to the left, up, right and down.
  _stamp(g,key,u,v,[a,b,c,d],cut){
    const r=Math.min(2,devicePixelRatio||1),of=shown().key+r;let m=this.stamps;if(!m||this.stampsOf!==of||m.size>600){m=this.stamps=new Map();this.stampsOf=of}
    let o=m.get(key);if(!o){o=document.createElement('canvas');o.width=Math.ceil((a+c)*r);o.height=Math.ceil((b+d)*r);const k=o.getContext('2d');k.setTransform(r,0,0,r,a*r,b*r);k.lineCap=k.lineJoin='round';cut(k);m.set(key,o)}
    g.drawImage(o,Math.round((u-a)*r)/r,Math.round((v-b)*r)/r,o.width/r,o.height/r);
  }
  // The letters: names of the city are cut, everything else is read.
  _font(g,kind,size){const T=shown();g.font=kind==='name'?600+' '+size+'px '+T.name:(kind==='slant'?'italic ':'')+(size*T.tall).toFixed(1)+'px '+T.read;g.wordSpacing=T.plain?'0px':(-.06*size).toFixed(2)+'px';g.textRendering='geometricPrecision'}
  // The width of a name, measured once for each size.
  _wide(g,t,size,kind='read'){const m=this.widths??=new Map(),k=kind+t+size;let w=m.get(k);if(w==null){this._font(g,kind,size);w=g.measureText(t).width;if(m.size>600)m.clear();m.set(k,w)}return w}
  // Names that follow the water and the walls rather than mark a point: silver on the water, dark on the land.
  _names(g,s,X,Y,words,boxes){
    const T=shown(),put=(t,x,z,turn,size,tone,rim)=>{for(let k=-2;k<3&&boxes;k++){const l=t.length*size*.115*k,u=X(x)+Math.cos(turn)*l,w=Y(z)+Math.sin(turn)*l,e=t.length*size*.07;boxes.push({a:u-e,b:u+e,c:w-size*.6,d:w+size*.6})}g.save();g.translate(X(x),Y(z));g.rotate(turn);this._font(g,'slant',size);g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=3.5;g.strokeStyle=rim;g.strokeText(t,0,size*.3);g.fillStyle=tone;g.fillText(t,0,size*.3);g.restore()};
    for(const [t,x,z,turn,from,to] of waters)if(s>=from&&s<to)put(t,x,z,turn,clamp(s*90,17,23)*words,white,veil(oliveUp,.7));
    if(s<1.2)for(const [t,x,z,turn,from] of wallNames)if(s>from)put(t,x,z+(t[0]==='S'?95:t[0]==='N'?-40:0),-turn,16*words,T.soft,veil(T.silver,.9));
  }
  // Everything that does not depend on who is looking.
  _land(g,o){for(const _ of this._inked(g,o));}
  *_inked(g,{s,X,Y,W,H,r=1,plain=false,near=null}){
    if(plain)yield* this._metal(g,{s,X,Y,W,H,r});
    const T=shown(),seen=(x,z,m=40)=>{const u=X(x),w=Y(z);return u>-m&&u<W+m&&w>-m&&w<H+m},there=near?(x,z)=>seen(x,z)&&near(x,z):seen;
    const line=(pts,colour,width,close)=>{g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));if(close)g.closePath();g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
    g.lineJoin=g.lineCap='round';
    if(this.grown&&!plain)yield* this._green(g,{s,X,Y,r,there});
    // Water in its bed: a dark cut, and the light on it.
    for(const [pts,w] of [[ANCIENT_STREAMS.eridanos.pts,clamp(5*s,1.6,7)],[ANCIENT_STREAMS.ilissos.pts,clamp(9*s,2,12)]]){line(pts,veil(white,.7),w+3);line(pts,oliveUp,w+.8);if(w>2.4)line(pts,steel,w*.34)}
    // Streets of one width are one stroke, and only those that can be seen.
    const same=new Map(),many=(pts,colour,width)=>{
      const m=this.bounds??=new WeakMap();let k=m.get(pts);if(!k){k=[1e9,1e9,-1e9,-1e9];for(const [x,z] of pts){k[0]=Math.min(k[0],x);k[1]=Math.min(k[1],z);k[2]=Math.max(k[2],x);k[3]=Math.max(k[3],z)}m.set(pts,k)}
      if(X(k[2])<-20||X(k[0])>W+20||Y(k[3])<-20||Y(k[1])>H+20)return;
      if(near){if(this.nearOf!==near){this.nearOf=near;this.met=new WeakMap()}let on=this.met.get(pts);if(on==null){on=touches(pts,near);this.met.set(pts,on)}if(!on)return}
      const w=Math.round(width*4)/4,key=colour+w;let e=same.get(key);if(!e)same.set(key,e={colour,w,all:[]});e.all.push(pts);
    },flush=function*(){for(const {colour,w,all} of same.values()){g.beginPath();let n=0;for(const pts of all){if(++n%160===0){g.strokeStyle=colour;g.lineWidth=w;g.stroke();yield;g.beginPath()}for(let i=0;i<pts.length;i++)i?g.lineTo(X(pts[i][0]),Y(pts[i][1])):g.moveTo(X(pts[i][0]),Y(pts[i][1]))}g.strokeStyle=colour;g.lineWidth=w;g.stroke();yield}same.clear()};
    // Every street is cut in with two lines, and the metal between them is bright.
    const rim=clamp(1.7*Math.sqrt(s),1.1,2.6),streets=[[T.strong?T.ink:soft,w=>w+rim],[null,w=>w]];
    for(const [tone,wide] of streets){
    let turn=0;if(s>.7)for(const p of this.trails??=residentialPaths.filter(stillWalked)){if(++turn%250===0)yield;many(p.pts,tone??silver,wide(clamp(p.width*s,.7,8)))}yield;
    for(const p of districtStreets)if(s>.25)many(p.pts,tone??white,wide(clamp((p.width??3)*s,.8,14)));yield;
    for(const p of ANCIENT_ROADS)many(this._trace(p),tone??white,wide(clamp((p.width??5)*s,p.style==='ceremonial'?2.4:1.3,24)));yield;yield* flush();}
    // Houses are small sunken blocks. begin(how strong) opens the drawing of a row of them and gives what ends it.
    const plots=strong=>{g.beginPath();const fine=s>.8;return ()=>{g.fillStyle=steel;g.globalAlpha=strong;g.fill();if(fine){g.globalAlpha=.8;g.strokeStyle=soft;g.lineWidth=.9;g.stroke()}g.globalAlpha=1}};
    if(s>.42){
      let n=0,look=0;const end=plots(clamp((s-.42)/.3,.25,.72));
      for(const k of this.houses){
        if((++look&255)===0)yield;if(!there(k.cx,k.cz))continue;if(++n%60===0){end();yield;g.beginPath()}
        const a=Math.cos(k.rotY),c=Math.sin(k.rotY),p=(x,z)=>[X(k.cx+x*a+z*c),Y(k.cz-x*c+z*a)];
        g.moveTo(...p(-k.halfW,-k.halfD));g.lineTo(...p(k.halfW,-k.halfD));g.lineTo(...p(k.halfW,k.halfD));g.lineTo(...p(-k.halfW,k.halfD));g.closePath();
      }
      end();
    }
    yield;yield* this._port(g,s,X,Y,seen,line,there,many,flush,streets,plots);yield;
    this._walls(g,{s,X,Y,seen,line},1);yield;
    // What everybody knows by sight: temples and halls, solid in the metal.
    for(const m of Object.values(MONUMENTS_406BCE)){
      if(!m.enu||!seen(m.enu[0],m.enu[1],90)||!(m.W||m.radius))continue;
      const [x,z]=m.enu;g.beginPath();
      if(m.radius)g.arc(X(x),Y(z),Math.max(1.6,m.radius*s),0,7);
      else{const t=bearingToRotY(m.bearingDeg??0),a=Math.cos(t),c=Math.sin(t),w=m.W/2,l=(m.L??m.D??m.W)/2;
        for(const [i,j] of [[-w,-l],[w,-l],[w,l],[-w,l]])g.lineTo(X(x+i*a+j*c),Y(z-i*c+j*a));g.closePath()}
      if(s>.3){g.strokeStyle=white;g.lineWidth=2.4;g.stroke()}g.fillStyle=oliveMid;g.fill();
    }
    yield;
    // Walled yards of the sanctuaries and courts, in outline.
    if(s>.2)for(const k of cityPlan().sites){
      if(!seen(k.x,k.z))continue;const a=Math.cos(k.yaw),c=Math.sin(k.yaw);
      line([[-k.w,-k.d],[k.w,-k.d],[k.w,k.d],[-k.w,k.d]].map(([u,w])=>[k.x+a*u+c*w,k.z-c*u+a*w]),oliveMid,clamp(1.2*s,1.2,2.4),true);
    }
  }
  // Groves as sprigs of olive, fields as the lines the plough left, plots with their fences.
  *_green(g,{s,X,Y,r,there}){
    if(s>.42){
      let n=0;g.beginPath();const end=()=>{g.strokeStyle=veil(oliveMid,clamp(s*.5,.24,.46));g.lineWidth=1;g.stroke()};
      for(const [x,z,a,b,c,d] of this.grown.fields){if(!there(x,z))continue;if(++n%150===0){end();yield;g.beginPath()}for(const k of s>.8?[-.9,-.3,.3,.9]:[-.6,.6]){const e=1-.18*k*k;g.moveTo(X(x-a*e+c*k),Y(z-b*e+d*k));g.lineTo(X(x+a*e+c*k),Y(z+b*e+d*k))}}
      end();
      for(const plot of [orchard,vineyard]){const {u:[a,b],v:[c,d]}=plot.extent,at=(u,v)=>{const [x,z]=pointOf(plot,u,v);return [X(x),Y(z)]};if(!there(...pointOf(plot,(a+b)/2,(c+d)/2)))continue;
        g.beginPath();g.moveTo(...at(a,c));g.lineTo(...at(b,c));g.lineTo(...at(b,d));g.lineTo(...at(a,d));g.closePath();if(plot===vineyard)for(let v=c+8;v<d;v+=8){g.moveTo(...at(a+4,v));g.lineTo(...at(b-4,v))}g.strokeStyle=oliveMid;g.lineWidth=1.1;g.stroke()}
      yield;
    }
    const mark=(this.sprigs??=new Map()).get(r)??this.sprigs.set(r,sprig(r)).get(r),list=this.grown.trees[Math.max(0,MESH.findIndex(m=>m*s>=26))]??this.grown.trees.at(-1),k=clamp(s*24,15,21);let n=0;
    if(s>.24)for(const [x,z,town] of list){if(town&&s<1.5||!there(x,z))continue;if(++n%120===0)yield;g.drawImage(mark,X(x)-k/2,Y(z)-k/2,k,k)}
  }
  // The walls: a firm line, its towers, and a clear passage at every gate. much: 1 where he has been, less where he only knows of them.
  _walls(g,{s,X,Y,seen,line},much){
    const ring=THEMISTOCLEAN_WALL_RING,long=['north','south','phaleric'].map(k=>LONG_WALLS[k]);g.save();g.globalAlpha=much;
    line(ring,olive,clamp(4*s,much<1?1.8:3,6),true);for(const w of long)line(w,olive,clamp(4*s,much<1?1.2:1.6,6));
    if(much===1&&s>.32){
      this.towers??=[ring,...long].flatMap((pts,k)=>pts.slice(k?1:0).flatMap((_,i)=>wallTowers(pts,i,0,0)));
      g.fillStyle=olive;for(const t of this.towers)if(seen(t.x,t.z)){g.save();g.translate(X(t.x),Y(t.z));g.rotate(-t.rotY);const e=Math.max(t.half*s,3);g.fillRect(-e,-e,2*e,2*e);g.restore()}
      if(s>.7)for(const d of doors)if(seen(...d.at)){g.save();g.translate(X(d.at[0]),Y(d.at[1]));g.rotate(d.turn);g.scale(s,s);g.fillStyle=white;g.fillRect(-d.width/2,-3.4,d.width,6.8);g.fillStyle=olive;for(const o of [-1,1])g.fillRect(o*d.offset-d.tw/2,-d.td/2,d.tw,d.td);g.restore()}
    }
    g.restore();
  }
  // The metal itself: water below, and the land beaten up out of it, green after the rains.
  *_metal(g,{s,X,Y,W,H,r=1}){
    const all=this.pictures??this.making??[],at=b=>[X(b[0]),Y(b[1]),(b[2]-b[0])*s,(b[3]-b[1])*s],off=([a,b,w,h])=>a>W||b>H||a+w<0||b+h<0;
    const lay=(c,k)=>{const p=g.createPattern(c,'repeat');p.setTransform?.(new DOMMatrix([1/k,0,0,1/k,X(0)%(c.width/k),Y(0)%(c.height/k)]));g.fillStyle=p;g.fillRect(0,0,W,H)};
    g.fillStyle=silver3;g.fillRect(0,0,W,H);const sea=all[0]?.wet;
    if(sea&&!off(at(sea))){g.save();g.beginPath();g.rect(...at(region));g.clip();g.fillStyle=steel;g.fillRect(0,0,W,H);g.fillStyle=veil(oliveUp,.5);g.fillRect(0,0,W,H);lay(waves(r),r);g.restore();yield}
    g.save();g.imageSmoothingQuality='medium';const wet=(green(this.game?.life.s.slot??8)-1)/.7;
    for(const [i,{c,box}] of all.entries()){
      const b=at(box);if(off(b))continue;g.drawImage(c,...b);
      const l=this.lands?.[i];if(wet>0&&l){g.globalCompositeOperation='multiply';g.globalAlpha=.6*wet;g.drawImage(l.c,...b);g.globalCompositeOperation='source-over';g.globalAlpha=1}
      yield;
    }
    g.restore();lay(rubbing(),1);
    // The strokes that make the hills.
    const cuts=this.grown?.cuts;if(!cuts)return;const i=MESH.findIndex(m=>m*s>=13),set=cuts[i<0?MESH.length-1:i];g.lineCap='round';
    for(const [k,tone,wide] of [[0,veil(oliveUp,.62),1.15],[1,veil(oliveUp,.24),.8]]){let n=0;g.beginPath();g.strokeStyle=tone;g.lineWidth=wide;
      for(const [a,b,c,d] of set[k]){const u=X(a),w=Y(b);if(u<-30||u>W+30||w<-30||w>H+30)continue;if(++n%400===0){g.stroke();yield;g.beginPath()}g.moveTo(u,w);g.lineTo(X(c),Y(d))}g.stroke();yield}
  }
  // Ground he has not walked is dull: it has its shape, but no shine. What everybody knows is on it all the same: the line of the walls.
  _common(g,{s,X,Y,W,H}){
    g.fillStyle=veil(silver3,.7);g.globalCompositeOperation='darken';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';g.fillStyle=veil(silver3,.14);g.fillRect(0,0,W,H);
    g.lineJoin=g.lineCap='round';const line=(pts,colour,width,close)=>{g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));if(close)g.closePath();g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
    this._walls(g,{s,X,Y,line},.62);g.globalAlpha=.62;for(const w of PORT_CIRCUIT)line(w.pts,olive,clamp(3*s,1.4,4));g.globalAlpha=1;
  }
  // The light on the plate stays where it is while the plate moves under it.
  _edge(g,W,H){const a=this._side(),key=W+'/'+H+'/'+a;if(this.edged!==key){const e=this.edge=g.createLinearGradient(a,0,a+(W-a)*.72,H);e.addColorStop(0,veil(white,.34));e.addColorStop(.3,veil(white,0));e.addColorStop(.62,veil(steel,0));e.addColorStop(1,veil(steel,.3));this.edged=key}g.fillStyle=this.edge;g.fillRect(0,0,W,H)}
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
    const look=shown().key;
    if(k.W!==W||k.H!==H||k.r!==r||k.G!==!!G||k.slot!==slot||k.trod!==trod||k.found!==found||k.done!==done||k.look!==look){Object.assign(k,{W,H,r,G:!!G,slot,trod,found,done,look});this.edition=(this.edition??0)+1}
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
      // Without any sheet he sees the metal and the hills at once, and the streets are cut after.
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
      const g=paint(to.c);yield* self._metal(g,{...at,r});
      // Streets and houses are only where he has been, and there the metal is bright.
      const k=paint(self.inkSheet??=document.createElement('canvas'));k.clearRect(0,0,to.W,to.H);
      if(G){if(to.ink)k.drawImage(to.c,0,0,to.W,to.H);self._common(g,at)}to.ground=true;yield;if(!to.ink)return;
      const found=G?visitable.filter(p=>self.xp?.found.has(p.id)):[],near=G?self.memory.ground(found):null;yield;
      // A canvas only notes down what it is told and does it all at the end. Looked at in
      // between, it does it in portions (one pixel is enough to look at).
      const eye=self.eye??=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d'),look=c=>eye.drawImage(c,0,0,1,1,0,0,1,1);
      look(to.c);yield;let n=0;for(const _ of self._inked(k,{...at,r,near})){if(++n%4===0)look(self.inkSheet);yield}look(self.inkSheet);yield;
      if(G){for(const _ of self.memory.masking(k,{...at,r,found}))yield;look(self.inkSheet);yield}
      g.drawImage(self.inkSheet,0,0,to.W,to.H);look(to.c);
    })();
    return to;
  }
  _draw(pos,dir){
    const W=innerWidth,H=innerHeight,r=Math.min(2,devicePixelRatio||1),b=this.board;
    if(b.width!==Math.round(W*r)||b.height!==Math.round(H*r)){b.width=Math.round(W*r);b.height=Math.round(H*r)}
    const g=b.getContext('2d'),v=this.view,T=shown(),s=this._w()/v.span,cx=this._cx(),cy=this._cy();
    const X=x=>cx+(x-v.x)*s,Y=z=>cy+(z-v.z)*s,words=this.xp?.settings.text??1;
    if(!this.pictures)this._ready(false,3);
    g.setTransform(r,0,0,r,0,0);const L=this._layer(s,r,W,H),q=L?s/L.s:1,u0=L?X(L.x)-L.W/2*q:0,w0=L?Y(L.z)-L.H/2*q:0;
    // Beyond the sheet that is ready lies bare metal, never a hole.
    if(!L||u0>0||w0>0||u0+L.W*q<W||w0+L.H*q<H){g.fillStyle=silver3;g.fillRect(0,0,W,H)}
    if(L){g.imageSmoothingQuality='medium';g.drawImage(L.c,u0,w0,L.W*q,L.H*q)}this._edge(g,W,H);g.lineCap=g.lineJoin='round';
    const seen=(x,z,m=40)=>{const u=X(x),w=Y(z);return u>-m&&u<W+m&&w>-m&&w<H+m},line=(pts,colour,width)=>{g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
    // Ways are leaf: what somebody described in small dots, the one he follows in strong ones.
    const dots=(pts,gap,wide,tone)=>{g.setLineDash([.1,gap]);line(pts,T.silver,wide+3);line(pts,tone,wide);g.setLineDash([])};
    if(this.game)for(const t of this.memory.routes)dots(t.pts,10,3.2,T.soft);
    const tour=(this.game?.trail??this.xp?.trail)?.points;if(tour)dots(tour,9,5,T.way);
    // The way back to a herm: thin while he thinks about it, and drawn out as he goes.
    const trip=this.xp?.herms?.trip,back=trip?.p??(this.selected?.kind==='herm'&&!this.selected.told?this.xp.herms.found:null);
    if(back)dots(back.pts,8,3.4,T.way);
    if(trip?.jumped){const i=trip.p.line.p.i,gone=[...back.pts.slice(0,i),[trip.at.x,trip.at.z]];line(gone,T.silver,9);line(gone,night,6.4);line(gone,leaf,3.4)}
    // Names: the chosen one first, then the rest wherever there is room.
    // The zoom buttons keep their corner.
    const wideOpen=innerWidth>820,z=this.corner??=this.zoomEl.getBoundingClientRect(),boxes=this.boxes=[{a:z.left-8,b:W,c:z.top-(wideOpen?62:8),d:z.bottom+30},...(wideOpen?[{a:W-260,b:W,c:H-58,d:H}]:[])];this.marks=[];
    // The best-known names may cover a lesser place's dot.
    const clash=(k,bold)=>boxes.some(o=>!(bold&&o.dot&&!o.firm)&&k.a<o.b&&k.b>o.a&&k.c<o.d&&k.d>o.c);
    const rim=veil(T.silver,.94),text=(t,u,w,size,tone,kind='read')=>this._stamp(g,kind+size+tone+t,u,w,[5,size*.95,this._wide(g,t,size,kind)+6,size*.8],k=>{const y=size*(kind==='name'?.35:.31);this._font(k,kind,size);k.lineWidth=4;k.strokeStyle=rim;k.strokeText(t,0,y);k.fillStyle=tone;k.fillText(t,0,y)});
    // He himself, and the names of waters and walls, keep their room.
    {const u=X(pos.x),w=Y(pos.z);const f=Math.atan2(dir?.z??-1,dir?.x??0),a=Math.cos(f)*9,b=Math.sin(f)*9;boxes.push({a:u-20+Math.min(0,a),b:u+20+Math.max(0,a),c:w-18+Math.min(0,b),d:w+18+Math.max(0,b),firm:true})}
    this._names(g,s,X,Y,words,boxes);
    const order=this.order??=this._order(),goal=this.game&&order.find(p=>p.now),sign=goal&&lay(goal,{g,X,Y,s,W,H:2*cy,side:this._side(),words,pos,boxes});if(sign){shade(g,sign,this.xp?.settings.safe);this.marks.push({p:goal,u:sign.u,v:sign.v-sign.size*.55})}
    for(const p of order){
      if(p===goal||!seen(...p.at))continue;const u=X(p.at[0]),w=Y(p.at[1]);
      // Herms that would stand on each other's feet stand as one, until he comes closer.
      if(p.kind==='herm'){const m=this.marks.find(m=>m.p.kind==='herm'&&Math.hypot(m.u-u,m.v-w)<CROWD);if(m){m.more||boxes.push({firm:true,a:m.u+8,b:m.u+18,c:m.v-15,d:m.v+10});(m.more??=[]).push(p);continue}}
      this.marks.push({p,u,v:w});const tall=p.kind==='herm';const o=p.now?17:8;boxes.push({dot:true,firm:p.kind==='errand'||p.kind==='home'||tall,a:u-o,b:u+o,c:w-(tall?13:o),d:w+(tall?12:o)});
    }
    if(!trip){g.save();g.translate(X(pos.x),Y(pos.z));g.rotate(Math.atan2(dir?.z??-1,dir?.x??0));this._gaze(g);g.restore()}
    // The most wanted is cut last, so that nothing lies on it.
    const small=Math.round(clamp(.5+s*1.6,.64,1)*16)/16;
    for(let i=this.marks.length-1;i>=0;i--){
      const {p,u,v:w,more}=this.marks[i],me=p.id===this.selected?.id;if(p===goal)continue;
      const put=(key,size,cut)=>this._stamp(g,key,u,w,[size,size,size,size],cut);
      if(p.kind==='errand'){const under=p.now&&!trip&&Math.hypot(u-X(pos.x),w-Y(pos.z))<13;put('coin'+!!p.now+me+under,p.now?28:15,k=>{if(under)k.scale(1.36,1.36);this._coin(k,p.now,me)})}
      else if(p.kind==='home')put('home'+me,16,k=>{k.beginPath();k.moveTo(-10,0);k.lineTo(0,-10);k.lineTo(10,0);k.lineTo(7,0);k.lineTo(7,8.5);k.lineTo(-7,8.5);k.lineTo(-7,0);k.closePath();k.lineWidth=5;k.strokeStyle=T.silver;k.stroke();k.fillStyle=me?oliveMid:olive;k.fill()});
      else if(p.kind==='herm')put('herm'+me+!!p.told+!!more+small,24,k=>{const o={ink:T.ink,rim};if(more)hermSign(k,8*small,-2,{...o,told:false,k:.95*small});hermSign(k,0,0,{...o,on:me,told:p.told,k:me?1.25:1.05*small})});
      else if(p.kind==='person'||p.kind==='seller')put('person'+me,12,k=>{k.beginPath();k.arc(0,-4,2.8,0,7);k.moveTo(-5,6);k.quadraticCurveTo(0,-4,5,6);k.lineWidth=4.4;k.strokeStyle=rim;k.stroke();k.lineWidth=1.7;k.strokeStyle=k.fillStyle=T.ink;if(me)k.fill();k.stroke()});
      else if(p.sign!=null)put('sign'+p.sign+me,18,k=>signMark(k,p.sign,0,0,me?1.25:1.05,p.sign===4?T.danger:T.ink,rim));
      else if(p.kind&&p.kind!=='gate')put('note'+me,15,k=>{k.rotate(-.1);k.beginPath();k.rect(-6,-7.5,12,15);k.lineWidth=5;k.strokeStyle=rim;k.stroke();k.fillStyle=white;k.fill();k.strokeStyle=T.ink;k.lineWidth=1.5;k.stroke();k.beginPath();for(const y of [-3.5,0,3.5]){k.moveTo(-3.5,y);k.lineTo(3.5,y)}k.stroke()});
      else{
        // A place: a filled disc where he has been, a ring where he has only heard of it.
        const been=!!this._known(p),d=me?8:5.2*small;put('place'+me+been+small,15,k=>{
          k.beginPath();k.arc(0,0,d+(me?5:1.6),0,7);k.fillStyle=me?leaf:T.silver;k.fill();if(me){k.lineWidth=1.6;k.strokeStyle=T.ink;k.stroke()}
          k.beginPath();k.arc(0,0,d,0,7);k.fillStyle=been||me?olive:T.silver;k.fill();if(!been||me){k.lineWidth=2;k.strokeStyle=me?white:olive;k.stroke()}
        });
      }
    }
    for(const {p,u,v:w,more} of this.marks){
      const me=p.id===this.selected?.id;if(p===goal||(p.kind==='person'||p.kind==='seller')&&!me&&s<.8)continue;
      const kind=p.kind&&p.kind!=='gate'&&p.kind!=='errand'?'read':'name',size=(me?19:p.now?18:16)*words,name=(p.kind==='errand'&&!me?p.title??p.name:p.name)+(more&&!me?' and '+more.length+' more':''),bold=!!p.kind&&p.kind!=='herm'||chief.includes(p.id),wide=this._wide(g,name,size,kind),half=wide/2;let put=null;
      // First where it covers nothing at all; the better known may then lie on the dot of a lesser place.
      for(let turn=0;turn<(bold||me?2:1)&&!put;turn++)for(let n=0;n<8&&!put;n++){
        const o=p.now?21:me?16:12,tx=u+(n===0?o:n===1?-o-wide:n<4?-half:n%2?-10-wide:10),ty=w+(n<2?0:(n===2?-18:n===3?18:n<6?-14:14)*(p.now?1.5*Math.max(1,words*.85):1)),k={p,a:tx-4,b:tx+wide+4,c:ty-size*.62,d:ty+size*.62};
        if(k.a<this._side()+4||k.b>W-4||clash(k,turn>0))continue;put=k;boxes.push(k);text(name,tx,ty,size,p.kind==='errand'?T.way:T.ink,kind);
      }
      if(me&&!put){const tx=clamp(u-half,this._side()+8,W-8-wide);const o=p.now?22+size*.4:24;boxes.push({p,a:tx,b:tx+wide,c:w-o-10,d:w-o+10});text(name,tx,w-o,size,p.kind==='errand'?T.way:T.ink,kind)}
    }
    // Gates: two towers and the passage between them. In copper while they are shut.
    const G=this.game,closed=!!G&&G.life.open&&G.life.pressure!=='off'&&shut(this.xp.getHour(),G.life.s.slot);
    if(s>.24&&s<2.2)for(const gate of doors){
      const [x,z]=gate.at;if(this.game&&!this.memory.knows(x,z,140))continue;const u=X(x),w=Y(z),name=gate.name,size=16*words;
      g.save();g.translate(u,w);g.rotate(gate.turn);g.fillStyle=T.silver;g.fillRect(-9,-6,18,12);g.fillStyle=closed?T.danger:olive;g.fillRect(-7.5,-4.5,5,9);g.fillRect(2.5,-4.5,5,9);if(closed)g.fillRect(-3,-1.2,6,2.4);g.restore();
      const wide=this._wide(g,name,size),out=u>cx?u+12:u-12-wide,k={a:out-2,b:out+wide+2,c:w-size*.6,d:w+size*.6};
      if(!clash(k)&&k.a>this._side()){boxes.push(k);text(name,out,w,size,closed?T.danger:T.soft)}
    }
    // A spot he points at: a small sunken square.
    if(this.point){const [u,w]=[X(this.point[0]),Y(this.point[1])];for(const [l,tone] of [[7,T.silver],[3,T.way]]){g.lineWidth=l;g.strokeStyle=tone;g.strokeRect(u-8,w-8,16,16)}}
    if(sign)draw(g,sign);
    // The visitor. While he is on the way to a herm, somebody small walks along the line.
    if(trip)walkerSign(g,X(trip.at.x),Y(trip.at.z),trip.still?0:trip.t,{left:trip.dir.x<0,tone:T.ink,rides:trip.rides});
    else{g.save();g.translate(X(pos.x),Y(pos.z));g.rotate(Math.atan2(dir?.z??-1,dir?.x??0));this._himself(g);g.restore()}
    // Scale and north.
    const unit=[50,100,200,500,1000,2000].find(m=>m*s>64)??2000,sx=W-(wideOpen?92:18)-unit*s,sy=wideOpen?H-26:28;
    for(const [l,tone] of [[5,rim],[1.8,T.ink]]){g.strokeStyle=tone;g.lineWidth=l;g.beginPath();g.moveTo(sx,sy-6);g.lineTo(sx,sy);g.lineTo(sx+unit*s,sy);g.lineTo(sx+unit*s,sy-6);g.stroke()}
    text(unit<1000?unit+' m':unit/1000+' km',sx+6,sy-12,16*Math.min(words,1.25),T.ink);
    const nx=wideOpen?(z.left+z.right)/2:W-28,ny=wideOpen?z.top-34:42;text('N',nx-this._wide(g,'N',17,'name')/2,ny+15,17,T.ink,'name');
    g.beginPath();g.moveTo(nx,ny-17);g.lineTo(nx-6,ny+1);g.lineTo(nx,ny-3);g.lineTo(nx+6,ny+1);g.closePath();g.lineWidth=4;g.strokeStyle=rim;g.stroke();g.fillStyle=T.ink;g.fill();
  }
  /** The next errand is a coin, with the square of the list struck into it and a ring; under his own feet it is struck larger, so that the ring is still seen. */
  _coin(g,now,me){
    const T=shown(),disc=(r,tone)=>{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=tone;g.fill()};
    const square=(l,tone)=>{g.save();g.rotate(Math.PI/4);g.fillStyle=tone;g.fillRect(-l,-l,2*l,2*l);g.restore()};
    if(now){disc(20,T.silver);disc(18.2,night);disc(16.6,leaf);disc(13,night);disc(11.4,leaf);square(4.6,night)}
    else{disc(me?13.4:11,T.silver);disc(me?11.8:9.4,night);disc(me?10.2:7.8,me?leaf:white);square(me?4:3.1,night)}
  }
  /** Where he looks. */
  _gaze(g){g.beginPath();g.moveTo(0,0);g.arc(0,0,64,-.44,.44);g.closePath();g.fillStyle=veil(oliveMid,.34);g.fill();g.lineWidth=1.5;g.strokeStyle=veil(night,.6);g.stroke()}
  /** He himself: the darkest thing on the sheet, with a point that shows where he looks. */
  _himself(g){
    const T=shown();
    g.beginPath();g.moveTo(25,0);g.lineTo(7.4,9);g.arc(0,0,11.6,.88,-.88);g.closePath();g.lineJoin='round';for(const [w,tone] of [[10.5,night],[7.6,T.silver]]){g.lineWidth=w;g.strokeStyle=tone;g.stroke()}g.fillStyle=night;g.fill();
    g.beginPath();g.arc(0,0,4.6,0,7);g.fillStyle=white;g.fill();
  }
}
