// The visitor's map: the hills in relief, the town as it is built in the
// model, and every place that has a label. It keeps the old overlay's
// interface, and opens the research atlas from there when asked.
import {AthensMapOverlay} from './athens_map_overlay.js';
import {visitable,AREAS} from '../data/places.js';
import {h} from './experience.js';
import {MapMemory,minutes,inWords} from './map-memory.js';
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
// Paper, dry grass, bare hill. Muted, so that the marks can be read on it.
const stops=[[0,[226,217,188]],[45,[222,211,177]],[95,[214,200,163]],[150,[201,183,146]],[280,[188,170,137]],[700,[172,158,134]]];
function tint(y,out){
  let i=1;while(i<stops.length-1&&y>stops[i][0])i++;
  const [a,p]=stops[i-1],[b,q]=stops[i],t=clamp((y-a)/(b-a),0,1);
  for(let k=0;k<3;k++)out[k]=mix(p[k],q[k],t);
}
// One relief picture. Light falls from the north-west, as on printed maps.
function relief([x0,z0,x1,z1],cell){
  const W=Math.round((x1-x0)/cell),H=Math.round((z1-z0)/cell),y=new Float32Array((W+2)*(H+2));
  for(let j=0;j<H+2;j++)for(let i=0;i<W+2;i++)y[j*(W+2)+i]=heightAt(x0+(i-.5)*cell,z0+(j-.5)*cell);
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),d=g.createImageData(W,H),rgb=[0,0,0];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=(j+1)*(W+2)+i+1,v=y[k],o=(j*W+i)*4;
    if(v<SEA_LEVEL-.05){const t=clamp((SEA_LEVEL-v)/26,0,1);rgb[0]=mix(166,122,t);rgb[1]=mix(196,163,t);rgb[2]=mix(201,178,t)}
    else{
      tint(v,rgb);const dx=(y[k+1]-y[k-1])/(2*cell),dz=(y[k+W+2]-y[k-W-2])/(2*cell);
      const l=clamp((1+1.9*(dx*.62+dz*.62))/Math.sqrt(1+3.6*(dx*dx+dz*dz)),.6,1.09);
      for(let n=0;n<3;n++)rgb[n]*=l;
    }
    d.data[o]=rgb[0];d.data[o+1]=rgb[1];d.data[o+2]=rgb[2];d.data[o+3]=255;
  }
  g.putImageData(d,0,0);return {c,box:[x0,z0,x1,z1]};
}
// The water alone, so that the hatching stays on land.
function water(r){
  const c=document.createElement('canvas');c.width=r.c.width;c.height=r.c.height;const g=c.getContext('2d'),d=g.createImageData(c.width,c.height),from=r.c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  for(let i=0;i<d.data.length;i+=4)d.data[i+3]=from[i+2]>from[i]?255:0;
  g.putImageData(d,0,0);return {c,box:r.box};
}
// Every gate in the city wall, a few steps inside it.
const gates=Object.values(HISTORIC_GATES).map(k=>{
  const [x,z]=THEMISTOCLEAN_WALL_RING[k.idx],[cx,cz]=[-150,-190],d=Math.hypot(cx-x,cz-z),at=[x+(cx-x)/d*15,z+(cz-z)/d*15];
  return {id:'gate-'+k.id,kind:'gate',name:k.name.replace(/ *\(.*\)/,''),at:[x,z],r:40,line:'A gate in the city wall.',view:[...at,Math.atan2(at[0]-x,at[1]-z),.02]};
});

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
        h('footer',null,h('button.plain',{onclick:()=>this.showAtlas(true)},'Research atlas'),this.smallButton=h('button.plain',{onclick:()=>{this.xp?.set('smallMap',!this.xp.settings.smallMap);this._small()}},'Small map'))),
      this.zoomEl=h('div.map-zoom',null,h('button',{'aria-label':'Closer',onclick:zoom(.66)},'+'),h('button',{'aria-label':'Further away',onclick:zoom(1.5)},'−')));
    document.body.append(this.sheet);
    this._pointer();
    this.sheet.addEventListener('keydown',e=>{
      if(e.target.tagName==='INPUT'){if(e.code==='Escape'){this._chosen();e.stopPropagation()}else if(e.code!=='Tab')return e.stopPropagation()}
      if(['Enter','Space'].includes(e.code)&&e.target.tagName==='BUTTON')e.stopPropagation();
      else if(e.code==='Tab'){
        const f=[...this.sheet.querySelectorAll('button,input')].filter(b=>b.getClientRects().length),i=f.indexOf(document.activeElement);
        f[(i+(e.shiftKey?-1:1)+f.length)%f.length]?.focus();e.preventDefault();e.stopPropagation();
      }
    });
    addEventListener('resize',()=>{this.dirty=true});
    addEventListener('keydown',e=>{
      if(!this.isOpen||this.inAtlas||e.metaKey||e.ctrlKey||e.target?.tagName==='INPUT')return;
      const k={Equal:.75,NumpadAdd:.75,Minus:1.33,NumpadSubtract:1.33}[e.code];if(k){this._zoom(k,this._cx(),this._cy());e.preventDefault()}
    });
  }

  setOpen(open){
    const was=this.isOpen;this.isOpen=!!open;
    if(!this.isOpen&&this.inAtlas)this.showAtlas(false);
    this.study.style.display='none';this.sheet.hidden=!this.isOpen;
    if(this.isOpen&&!was){this.dirty=true;this._small();this._list();if(this._lastPlayerPos)this._frame();if(!this.selected)this.card.hidden=true}
    if(was&&!this.isOpen){document.activeElement?.blur?.();this.onClose?.()}
  }
  // Open on whatever part of Attica the visitor is in.
  _frame(){const {x,z}=this._lastPlayerPos;if(this.game){this.view={x,z,span:1300};return}
    this.view=x<-5200?{...port}:Math.hypot(x+200,z+190)>1100?{x,z,span:2600}:{...city}}
  _here(){const p=this._lastPlayerPos;if(p)this._show({x:p.x,z:p.z,span:620})}
  _show(v){this.goal={...v};this.dirty=true}

  _list(){
    this.rows=new Map();this.items=[];
    const part=(title,all,mark)=>all.length?[h('h3',null,title),...all.map(p=>{
      const b=h('button',{onclick:()=>this.select(p,true)},mark(p),h('span',null,p.name));
      this.rows.set(p.id,b);this.items.push(p);return b;
    })]:[],been=p=>h('i'+(this._known(p)?'.found':''),{role:'img','aria-label':this._known(p)?'Visited':'Not yet visited'});
    const errands=this._errands(),notes=this._notes();
    this.list.replaceChildren(...part('What there is to do',errands,p=>h('i.errand'+(p.now?'.now':''),{'aria-hidden':'true'})),...part('Your notes',notes,()=>h('i.slip',{'aria-hidden':'true'})),
      h('button.plain.write',{onclick:()=>{const p=this._lastPlayerPos;if(p)this._write(p.x,p.z)}},'Write a note where you stand'),
      ...AREAS.flatMap(area=>part(area,visitable.filter(p=>p.area===area),been)),...part('Gates of the city',gates,been));
    if(this.selected){const p=this.items.find(p=>p.id===this.selected.id);if(p)this.select(p,false);else{this.selected=null;this.card.hidden=true}}
  }
  _small(){this.smallButton.textContent='Small map: '+(this.xp?.settings.smallMap?'on':'off');this.smallButton.setAttribute('aria-pressed',String(!!this.xp?.settings.smallMap))}
  _known(p){return !!this.xp?.found.has(p.id)||this.memory.knows(...p.at)}
  // Where the story can go on. The one being followed comes first.
  _errands(){
    const G=this.game;if(!G)return [];
    return G.quests.active().map(q=>{
      const s=G.quests.step(q),at=s.among?[0,1].map(i=>s.among.reduce((t,a)=>t+a[i],0)/s.among.length):s.at;
      return at&&{id:'errand-'+q.id,kind:'errand',quest:q.id,step:s,name:s.task,title:q.title,at,line:s.where??q.tale,now:q===G.quests.tracked};
    }).filter(Boolean).sort((a,b)=>b.now-a.now);
  }
  _notes(){return this.memory.notes.map((n,i)=>({id:'note-'+i,kind:'note',note:n,name:n.text,at:[n.x,n.z],line:'You wrote this.'}))}
  // Where a walk to an errand or a note ends: the nearest place he knows.
  _landing(p){
    if(p.view)return this._known(p)?p:null;
    return [...visitable,...gates].filter(q=>q.view&&this._known(q)).map(q=>({q,d:Math.hypot(q.at[0]-p.at[0],q.at[1]-p.at[1])})).filter(o=>o.d<170).sort((a,b)=>a.d-b.d)[0]?.q??null;
  }
  select(p,centre){
    this.selected=p;this.point=null;this.dirty=true;
    for(const [id,b] of this.rows??[])b.setAttribute('aria-current',String(id===p.id));
    this.rows?.get(p.id)?.scrollIntoView({block:'nearest'});
    if(centre){const v=this.goal??this.view;this._show({x:p.at[0],z:p.at[1],span:Math.min(v.span,p.at[0]<-1600?2200:900)})}
    this._chosen();
  }
  _chosen(){
    const p=this.selected;if(!p){this.card.hidden=true;return}
    const G=this.game,me=this._lastPlayerPos,to=G&&this._landing(p),far=to&&me&&minutes([me.x,me.z],to.view),near=me&&Math.hypot(p.at[0]-me.x,p.at[1]-me.z)<45;
    const go=!G?p.view&&'Go there':to&&!near?to===p?'Walk there':'Walk to '+to.name:null,way=!near&&(G||p.view&&p.greek);
    this.card.replaceChildren(p.greek?h('small',{lang:'el'},p.greek):p.title?h('small',null,p.title):'',h('h2',null,p.name),h('p',null,p.line??''),
      G&&p.kind!=='note'?h('p.far',null,near?'You are here.':to?inWords(far):'You have not been there yet.'):'',
      h('div.row',null,go&&h('button.primary',{onclick:()=>this.confirmSelection()},go),
        way&&this.xp&&h('button'+(go?'':'.primary'),{onclick:()=>this._way(p)},'Show me the way'),
        p.kind==='note'&&h('button',{onclick:()=>{this.memory.strike(p.note);this.selected=null;this._list();this.dirty=true}},'Rub it out')));
    this.card.hidden=false;
  }
  _way(p){
    const G=this.game;this.setOpen(false);if(!G)return this.xp.guideTo(p);
    if(p.quest){G.quests.track(p.quest);G.fresh=true}
    G.wayTo(p.at,p.line);
  }
  _write(x,z,said=''){
    this.selected=null;this.point=[x,z];this.dirty=true;for(const b of this.rows.values())b.setAttribute('aria-current','false');
    const input=h('input',{type:'text',maxlength:'60','aria-label':'Your note',placeholder:'Good bread. Loud dog.',autocomplete:'off'}),done=()=>{const n=this.memory.write(x,z,input.value);if(!n)return input.focus();this.point=null;this._list();this.select(this.items.find(p=>p.note===n),false)};
    input.value=said;input.addEventListener('keydown',e=>{if(e.code==='Enter'){e.preventDefault();done()}});
    this.card.replaceChildren(h('h2',null,'A note'),input,h('div.row',null,h('button.primary',{onclick:done},'Write it'),h('button',{onclick:()=>{this.point=null;this.card.hidden=true;this.dirty=true}},'Leave it')));
    this.card.hidden=false;input.focus();
  }
  _choosePoint(x,z){
    x=clamp(x,ATTIC_WALK_LIMITS.west,ATTIC_WALK_LIMITS.east);z=clamp(z,ATTIC_WALK_LIMITS.north,ATTIC_WALK_LIMITS.south);
    if(heightAt(x,z)<SEA_LEVEL-.4)return;
    this.selected=null;this.point=[x,z];this.dirty=true;
    for(const b of this.rows.values())b.setAttribute('aria-current','false');
    this.card.replaceChildren(h('h2',null,'This spot'),h('p',null,this.game?'Not one of the marked places.':'Not one of the marked places. You will stand on the nearest open ground.'),
      h('div.row',null,this.game?h('button.primary',{onclick:()=>this._way({at:[x,z]})},'Show me the way'):h('button.primary',{onclick:()=>{this.setOpen(false);this.onFastTravel?.(x,z,this.xp?.walker.yaw??0)}},'Go there'),
        h('button',{onclick:()=>this._write(x,z)},'Write a note')));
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
    if(this.game){
      const to=this._landing(p),me=this._lastPlayerPos;if(!to||Math.hypot(p.at[0]-me.x,p.at[1]-me.z)<45){this._way(p);return p}
      this.setOpen(false);if(p.quest)this.game.quests.track(p.quest);
      this.game.walkTo(to,minutes([me.x,me.z],to.view));return p;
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
      if(label||hit?.d<22)this.select((label??hit.m).p,false);else this._choosePoint(...this._toWorld(e.clientX,e.clientY));
    };
    b.addEventListener('pointerup',up);b.addEventListener('pointercancel',e=>on.delete(e.pointerId));
    b.addEventListener('wheel',e=>{e.preventDefault();this._zoom(Math.exp(clamp(e.deltaY*.0016,-.35,.35)),e.clientX,e.clientY)},{passive:false});
  }

  updateGuide(pos,dir,visible){
    super.updateGuide(pos,dir,visible);
    if(!this.xp||!pos)return;
    if(visible&&this.xp.visible!==false)this.memory.step(pos.x,pos.z);
    const on=visible&&this.xp.settings.smallMap&&!this.isOpen&&!this.xp.modal&&!this.game?.holds.size&&!['title','opening','photo'].includes(this.xp.mode);
    if(on||this.small)(this.small??=new SmallMap(this,this.xp.root)).update(pos,dir,!!on);
  }

  // ---- drawing ----
  render(pos,dir){
    this._lastPlayerPos=pos;this._lastLookDir=dir;
    if(!this.isOpen||this.inAtlas||!pos)return;
    if(!this.framed){this.framed=true;this._frame();this.dirty=true}
    if(this.goal){
      const v=this.view,g=this.goal,k=document.body.classList.contains('still')?1:.17;
      v.x+=(g.x-v.x)*k;v.z+=(g.z-v.z)*k;v.span*=Math.pow(g.span/v.span,k);
      if(Math.abs(Math.log(g.span/v.span))<.002&&Math.hypot(g.x-v.x,g.z-v.z)<v.span*.0006)this.goal=null;
      this.dirty=true;
    }
    if(this.dirty){this.dirty=false;this._draw(pos,dir)}
  }
  // The port town, its walls and moles, and the ship sheds.
  _port(g,s,X,Y,seen,line){
    if(!seen(-6980,3330,1900*s+40))return;
    const town=portTown();
    if(s>.12)for(const t of town.streets)line([t.from,t.to],'#f1e8cf',clamp(t.width*s,.6,14));
    for(const t of PORT_STREETS)line(t.pts,'#fbf4de',clamp(t.width*s,1,18));
    const box=(x,z,yaw,w,d)=>{const a=Math.cos(yaw),c=Math.sin(yaw);for(const [i,[u,v]] of [[-w,-d],[w,-d],[w,d],[-w,d]].entries())g[i?'lineTo':'moveTo'](X(x+u*a+v*c),Y(z-u*c+v*a));g.closePath()};
    g.beginPath();for(const t of town.plots)if(seen(...t.at))box(...t.at,t.yaw,t.width/2,t.depth/2);
    g.fillStyle='#c0a786';g.globalAlpha=clamp((s-.08)/.25,.45,.85);g.fill();g.globalAlpha=1;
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
  _names(g,s,X,Y,words){
    const put=(t,x,z,turn,size,colour)=>{g.save();g.translate(X(x),Y(z));g.rotate(turn);g.font='italic 500 '+size+'px "Iowan Old Style",Palatino,Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='rgba(247,240,222,.55)';g.strokeText(t,0,0);g.fillStyle=colour;g.fillText(t,0,0);g.restore()};
    for(const [t,x,z,turn,from,to] of waters)if(s>=from&&s<to)put(t,x,z,turn,clamp(s*90,14,21)*words,'#2f6470');
    if(s<1.2)for(const [t,x,z,turn,from] of wallNames)if(s>from)put(t,x,z+(t[0]==='S'?95:t[0]==='N'?-40:0),-turn,13*words,'#5d4e3f');
  }
  // Everything that does not depend on who is looking.
  _land(g,{s,X,Y,W,H,plain=false}){
    g.fillStyle=plain?'#ddd2ad':'#a9c3c8';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';
    for(const {c,box} of this.pictures??[])g.drawImage(c,X(box[0]),Y(box[1]),(box[2]-box[0])*s,(box[3]-box[1])*s);
    const seen=(x,z,m=40)=>{const u=X(x),w=Y(z);return u>-m&&u<W+m&&w>-m&&w<H+m};
    const line=(pts,colour,width,close)=>{g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));if(close)g.closePath();g.strokeStyle=colour;g.lineWidth=width;g.stroke()};
    g.lineJoin=g.lineCap='round';
    line(ANCIENT_STREAMS.eridanos.pts,'#7ba3ad',clamp(5*s,1.2,7));line(ANCIENT_STREAMS.ilissos.pts,'#7ba3ad',clamp(9*s,1.6,12));
    if(s>.7)for(const p of this.trails??=residentialPaths.filter(stillWalked))line(p.pts,'#eee4c8',clamp(p.width*s,.7,8));
    for(const p of districtStreets)if(s>.25)line(p.pts,'#f1e8cf',clamp((p.width??3)*s,.8,14));
    for(const p of ANCIENT_ROADS)line(roadTrace(p),p.style==='ceremonial'?'#fbf4de':'#f1e8cf',clamp((p.width??5)*s,p.style==='ceremonial'?2.4:1.3,24));
    if(s>.42){
      g.beginPath();
      for(const k of this.houses){
        if(!seen(k.cx,k.cz))continue;
        const a=Math.cos(k.rotY),c=Math.sin(k.rotY),p=(x,z)=>[X(k.cx+x*a+z*c),Y(k.cz-x*c+z*a)];
        g.moveTo(...p(-k.halfW,-k.halfD));g.lineTo(...p(k.halfW,-k.halfD));g.lineTo(...p(k.halfW,k.halfD));g.lineTo(...p(-k.halfW,k.halfD));g.closePath();
      }
      g.fillStyle='#c0a786';g.globalAlpha=clamp((s-.42)/.3,.25,.85);g.fill();g.globalAlpha=1;
    }
    this._port(g,s,X,Y,seen,line);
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
    // Walled yards of the sanctuaries and courts, in outline.
    if(s>.2)for(const k of cityPlan().sites){
      if(!seen(k.x,k.z))continue;const a=Math.cos(k.yaw),c=Math.sin(k.yaw);
      line([[-k.w,-k.d],[k.w,-k.d],[k.w,k.d],[-k.w,k.d]].map(([u,w])=>[k.x+a*u+c*w,k.z-c*u+a*w]),'#8f3f2a',clamp(1.2*s,1,2.4),true);
    }
    return {seen,line};
  }
  _draw(pos,dir){
    const W=innerWidth,H=innerHeight,r=Math.min(2,devicePixelRatio||1),b=this.board;
    if(b.width!==Math.round(W*r)||b.height!==Math.round(H*r)){b.width=Math.round(W*r);b.height=Math.round(H*r)}
    const g=b.getContext('2d'),v=this.view,s=this._w()/v.span,cx=this._cx(),cy=this._cy();
    const X=x=>cx+(x-v.x)*s,Y=z=>cy+(z-v.z)*s,words=this.xp?.settings.text??1;
    this.pictures??=[relief(region,20),relief([-1700,-1700,1500,1100],4),relief([-8700,2200,-5200,4500],6)];
    g.setTransform(r,0,0,r,0,0);
    const {seen,line}=this._land(g,{s,X,Y,W,H});
    this.sea??=water(this.pictures[0]);
    this.memory.hatch(g,{X,Y,s,W,H,r,sea:this.sea},visitable.filter(p=>this.xp?.found.has(p.id)));
    const tour=(this.game?.trail??this.xp?.trail)?.points;if(tour){g.setLineDash([1,7]);line(tour,'#1f5a63',4);g.setLineDash([])}
    this._names(g,s,X,Y,words);
    // Names: the chosen one first, then the rest wherever there is room.
    // The zoom buttons keep their corner.
    const z=this.zoomEl.getBoundingClientRect(),boxes=this.boxes=[{a:z.left-8,b:W,c:z.top-8,d:z.bottom+30},...(innerWidth>820?[{a:W-260,b:W,c:H-58,d:H}]:[])];this.marks=[];
    // The best-known names may cover a lesser place's dot.
    const clash=(k,bold)=>boxes.some(o=>!(bold&&o.dot)&&k.a<o.b&&k.b>o.a&&k.c<o.d&&k.d>o.c);
    const text=(t,u,w,size,colour,weight='500')=>{g.font=weight+' '+size+'px "Iowan Old Style",Palatino,Georgia,serif';g.lineWidth=3.5;g.strokeStyle='rgba(247,240,222,.88)';g.textBaseline='middle';g.strokeText(t,u,w);g.fillStyle=colour;g.fillText(t,u,w)};
    const errands=this._errands(),notes=this._notes(),rank=p=>p.id===this.selected?.id?99:p.now?60:p.kind?40:chief.includes(p.id)?20-chief.indexOf(p.id):0,order=[...errands,...notes,...visitable].sort((a,c)=>rank(c)-rank(a));
    for(const p of order){
      if(!seen(...p.at))continue;const u=X(p.at[0]),w=Y(p.at[1]);this.marks.push({p,u,v:w});boxes.push({p,dot:true,a:u-7,b:u+7,c:w-7,d:w+7});
    }
    for(const {p,u,v:w} of this.marks){
      const me=p.id===this.selected?.id;
      if(p.kind){
        g.save();g.translate(u,w);g.lineWidth=2;
        if(p.kind==='errand'){const q=me||p.now?9:6.5;g.rotate(Math.PI/4);g.fillStyle=p.now||me?'#b4492f':'#e9cfa6';g.strokeStyle='#fff8e6';g.fillRect(-q/1.4,-q/1.4,q*1.43,q*1.43);g.strokeStyle='#5a2413';g.strokeRect(-q/1.4,-q/1.4,q*1.43,q*1.43)}
        else{g.rotate(-.1);g.fillStyle='#fffaf0';g.strokeStyle='#5d4e3f';g.lineWidth=1.4;g.beginPath();g.rect(-6,-7.5,12,15);g.fill();g.stroke();g.beginPath();for(const y of [-3.5,0,3.5]){g.moveTo(-3.5,y);g.lineTo(3.5,y)}g.stroke()}
        g.restore();continue;
      }
      g.beginPath();g.arc(u,w,me?8:5,0,7);g.fillStyle=this._known(p)||me?'#1f5a63':'#f7f0de';g.fill();g.lineWidth=2;g.strokeStyle='#1f5a63';g.stroke();
    }
    for(const {p,u,v:w} of this.marks){
      const me=p.id===this.selected?.id;
      const size=(me?17:14.5)*words;g.font='500 '+size+'px "Iowan Old Style",Palatino,Georgia,serif';const wide=g.measureText(p.name).width;
      for(const [tx,ty] of [[u+12,w],[u-12-wide,w],[u-wide/2,w-17],[u-wide/2,w+17],[u+9,w-13],[u-9-wide,w-13],[u+9,w+13],[u-9-wide,w+13]]){
        const k={p,a:tx-3,b:tx+wide+3,c:ty-size*.6,d:ty+size*.6};
        const off=k.a<this._side()+4||k.b>W-4;if(off||!me&&clash(k,p.kind||chief.includes(p.id)))continue;
        boxes.push(k);text(p.name,tx,ty,size,p.kind==='errand'?'#7a2b16':'#22282a',me||p.now?'700':'500');break;
      }
    }
    if(s>.24&&s<2.2)for(const gate of Object.values(HISTORIC_GATES)){
      const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx],u=X(x),w=Y(z),name=gate.name.replace(/ *\(.*\)/,''),size=12.5*words;
      g.fillStyle='#6b5a48';g.fillRect(u-3,w-3,6,6);g.font='italic 500 '+size+'px "Iowan Old Style",Palatino,Georgia,serif';
      const wide=g.measureText(name).width,out=u>cx?u+8:u-8-wide,k={a:out-2,b:out+wide+2,c:w-size*.6,d:w+size*.6};
      if(!clash(k)&&k.a>this._side()){boxes.push(k);text(name,out,w,size,'#6b5a48','italic 500')}
    }
    if(this.point){const [u,w]=[X(this.point[0]),Y(this.point[1])];g.beginPath();g.arc(u,w,8,0,7);g.lineWidth=3;g.strokeStyle='#8f3f2a';g.stroke()}
    // The visitor.
    const u=X(pos.x),w=Y(pos.z),a=Math.atan2(dir?.z??-1,dir?.x??0);
    g.save();g.translate(u,w);g.rotate(a);
    g.beginPath();g.moveTo(0,0);g.arc(0,0,44,-.5,.5);g.closePath();const beam=g.createRadialGradient(0,0,4,0,0,44);beam.addColorStop(0,'#b4492fbb');beam.addColorStop(1,'#b4492f00');g.fillStyle=beam;g.fill();
    g.beginPath();g.moveTo(13,0);g.lineTo(-8,8);g.lineTo(-4,0);g.lineTo(-8,-8);g.closePath();g.fillStyle='#b4492f';g.strokeStyle='#fff8e6';g.lineWidth=2.5;g.stroke();g.fill();g.restore();
    // Scale and north.
    const unit=[50,100,200,500,1000,2000].find(m=>m*s>64)??2000,sx=W-(innerWidth>820?92:18)-unit*s,sy=innerWidth>820?H-30:22;
    g.strokeStyle='#22282a';g.lineWidth=1.5;g.beginPath();g.moveTo(sx,sy-5);g.lineTo(sx,sy);g.lineTo(sx+unit*s,sy);g.lineTo(sx+unit*s,sy-5);g.stroke();
    text(unit<1000?unit+' m':unit/1000+' km',sx+4,sy-11,12,'#22282a');
    text('N',W-34,innerWidth>820?H-56:48,16,'#22282a','700');g.beginPath();const ny=innerWidth>820?H-70:34;g.moveTo(W-28.5,ny-14);g.lineTo(W-33,ny);g.lineTo(W-24,ny);g.closePath();g.fillStyle='#22282a';g.fill();
  }
}
