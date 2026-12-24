// The street of tombs, the public burial ground and the ground behind the
// two western gates, as the walker sees them close by: figured stelai,
// marble animals, offerings, and what stood ready for a funeral or a
// procession. Nothing here moves a tomb, a road or a wall. Models are in
// src/world/kerameikos-kit.js and src/sculpt/grave-marbles.js, with their
// sources. Which tomb received what is conjectural.
import {atticaGround} from '../world/attica-ground.js';
import {heightAt} from '../world/athens_heightfield.js';
import {unpackGeometries} from '../core/cache.js';
import {DIPYLON,SACRED_GATE,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,gateOutward} from './athens_master_plan.js';
import {generatedKerameikosPlots,roadsidePlots} from './kerameikos-plots.js';
import {lostSites} from './lost-sites.js';
import {giftModel,kerameikosModel} from '../world/kerameikos-kit.js';
import {kit} from '../world/small-kit.js';
import {sheet} from '../world/kerameikos-kit.js';
import {pottersModel} from '../world/potters-kit.js';
import {yard,yardPoint} from './kerameikos-yard.js';

// Visible ground under a platform, as the platform itself is laid.
function seat(s){
  const c=Math.cos(s.rotY),n=Math.sin(s.rotY);let y=atticaGround(s.x,s.z);
  for(const u of [-3.2*s.sx,0,3.2*s.sx])for(const v of [-2.2*s.sz,0,2.2*s.sz])y=Math.max(y,atticaGround(s.x+c*u+n*v,s.z-n*u+c*v)-.32*s.sy);
  return y;
}
export const steleScale=(s,i)=>s.isNaiskos?.88+(i%3)*.14:s.tall?1.22:.92;

function tombs(){
  const out=[];
  for(const [i,s] of generatedKerameikosPlots().entries()){
    const y=seat(s),top=y+1.76*s.sy,sc=steleScale(s,i),c=Math.cos(s.rotY),n=Math.sin(s.rotY),at=(u,v)=>[s.x+c*u+n*v,s.z-n*u+c*v];
    // A beast or a mourning siren on a platform with room beside the stone.
    const inner=Math.max(1.55*s.sx,(s.isNaiskos?1.175:.72)*sc+.56),room=2.95*s.sx-inner+.5;
    const side=!s.hasLoutrophoros?-1:!s.hasLekythos?1:0,pick=['lion','','siren','hound',''][i%5];
    let beast=0;
    if(side&&pick&&room>.8){
      const u=side*(inner+.12),[x,z]=at(u,pick==='siren'?0:-.05);beast=side;
      out.push({kind:'marble:'+pick,x,z,y:top+(pick==='siren'?.055:.085)*s.sy,yaw:s.rotY+(pick==='siren'?0:-Math.PI/2),scale:pick==='siren'?1:.86,far:75});
    }
    const variant=(i*5+3)%8,left=s.hasLoutrophoros||beast<0,right=s.hasLekythos||beast>0;
    out.push({kind:'gifts',key:['tomb',i%6,s.isNaiskos?1:0,s.tall?1:0,i%3,left?1:0,right?1:0,variant%4].join('/'),x:s.x,z:s.z,y:y+1.782*s.sy,yaw:s.rotY,far:23,
      gift:{w:3.05*s.sx,d:2.107*s.sz,ledge:1.368*s.sy,step:2.065*s.sz,shrine:s.isNaiskos,scale:sc,variant,left,right}});
  }
  // The three roadside precincts without a guardian take the best marbles.
  const best=['lion','hound','siren'];
  for(const [i,p] of roadsidePlots.entries()){
    const y=heightAt(p.x,p.z)+1.66,c=Math.cos(p.rotY),n=Math.sin(p.rotY),at=(u,v)=>[p.x+c*u+n*v,p.z-n*u+c*v];
    if(p.hero==='bull'){const kind=best.shift(),[x,z]=at(2.0,.25);out.push({kind:'marble:'+kind,x,z,y:y+.1,yaw:p.rotY+(kind==='siren'?0:-.35),scale:kind==='siren'?1.25:1.05,far:110})}
    out.push({kind:'gifts',key:'precinct/'+i%3,x:p.x,z:p.z,y:y+.004,yaw:p.rotY,far:55,gift:{w:3.5,d:2.39,ledge:.76,step:2.31,loose:true,shrine:true,scale:1.25,variant:i%3+2,left:true,right:true}});
  }
  return out;
}

const solid={prothesis:[4.7,2.7,3],chestWagon:[2.4,.95,1.5],speaker:[1.5,1.9,2.4],footings:[4.9,1.7,.7],victimPen:[2.85,1.95,1.3],processionGear:[2.8,1.0,1.2],waterQueue:[1.2,.4,.45],gateAltar:[.6,.5,1.2]};
// Sets the pieces round a given spot, each as near to it as there is room.
function arrange(free,placed,[cx,cz],yaw,items,reach){
  for(const [kind,du,dv,turn=0] of items){
    const [w,d,h]=solid[kind],c=Math.cos(yaw),s=Math.sin(yaw),x0=cx+c*du+s*dv,z0=cz-s*du+c*dv;
    for(let i=0;i<420;i++){
      const a=i*2.39996,r=reach*Math.sqrt(i/420),o={kind,x:x0+Math.cos(a)*r,z:z0+Math.sin(a)*r,yaw:yaw+turn,w,d,h};
      if(placed.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<Math.min(Math.hypot(p.w,p.d)+Math.hypot(w,d),Math.max(p.w,p.d)+Math.max(w,d)+.6))||!free(o,{wall:3.4,fall:.16}))continue;
      placed.push({...o,far:kind==='prothesis'||kind==='speaker'?170:110,lean:.6});break;
    }
  }
}
export function kerameikosPlan(free){
  const placed=[];
  const state=lostSites.find(s=>s.id==='lost-demosion-graves').at;
  arrange(free,placed,state,state[2],[['prothesis',2,17],['speaker',15,12],['chestWagon',-13,13,.15],['chestWagon',-13,17,-.1],['chestWagon',-19,15,.05]],45);
  // Between the two gates, on the city side.
  const mid=[(DIPYLON.x+SACRED_GATE.x)/2+9,(DIPYLON.z+SACRED_GATE.z)/2+13];
  arrange(free,placed,mid,DIPYLON.rotY,[['footings',0,0],['processionGear',0,6],['victimPen',8,0]],26);
  return placed;
}

// The potters' yard, in its own coordinates: along the front wall, clear of
// the kilns, the racks and the entrance.
export const yardWork=[
  {kind:'painters',u:4.4,v:6.05,turn:Math.PI,w:2.2,d:1.3,h:2.4},{kind:'basins',u:-3.4,v:6.4,turn:Math.PI,w:3.05,d:1.1,h:.5},
  {kind:'packed',u:10.6,v:6.45,turn:Math.PI,w:2.3,d:.85,h:.7},{kind:'wedging',u:-9.4,v:6.3,turn:Math.PI,w:1.7,d:.75,h:.7}];
const yardSites=()=>yardWork.map(o=>{const [x,z]=yardPoint(o.u,o.v);return {...o,kind:'yard:'+o.kind,x,z,y:heightAt(x,z)+.1,yaw:yard.rotY+o.turn,far:o.kind==='painters'?62:75}});

// Where people belong. One entry is one group, in the form that the
// townspeople's posts use (src/living/folk-city.js, squarePosts).
export function kerameikosPosts(plan){
  const posts=[],local=(o,u,v)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [o.x+c*u+s*v,o.z-s*u+c*v]};
  const add=(o,when,talk,list)=>{const people=list.map(([u,v,turn,act,who,things=[],more={}])=>{const [x,z]=local(o,u,v);return {x,z,yaw:o.yaw+turn,act,who,things,trusted:true,...more}});posts.push({x:o.x,z:o.z,when,talk,people})};
  const man={sex:'men',dress:'himation'},worker={sex:'men',dress:'tunic'},woman={sex:'women'};
  for(const o of plan){
    if(o.kind==='yard:painters')add(o,'work',false,[[-1.03,-.42,0,'sit',worker,[],{sit:true}],[1.03,-.42,.1,'sit',worker,[],{sit:true}]]);
    if(o.kind==='yard:basins')add(o,'work',false,[[-2.0,1.45,Math.PI,'idle',worker]]);
    if(o.kind==='yard:wedging')add(o,'work',false,[[0,.75,Math.PI,'knead',worker]]);
    if(o.kind==='prothesis')add(o,'watch',false,[[-.7,2.5,Math.PI,'mourn',woman],[.2,2.6,Math.PI,'pray',{...man,age:'elder'}],[1.2,2.45,Math.PI,'mourn',woman],[-1.7,2.9,Math.PI-.3,'idle',{...woman,wears:['veil']}],[2.2,3.0,Math.PI+.3,'idle',man]]);
    if(o.kind==='waterQueue')add(o,'rest',true,[[-.6,.75,.6,'idle',woman,['hand-jug']],[.4,.8,-.6,'balance',woman,['head-hydria']]]);
    if(o.kind==='footings')add(o,'work',false,[[2.4,1.3,Math.PI,'chisel',worker,['mallet','chisel']]]);
  }
  return posts;
}

export let marbles=null;
export async function loadMarbles(){
  if(typeof window==='undefined')return;
  try{const r=await fetch('/generated/grave-marbles-v1.bin');if(r.ok)marbles=unpackGeometries(await r.arrayBuffer())}
  catch(error){console.warn('[graves] marbles not loaded',error)}
}
// The name under which place-shapes.js can make a model away from the page.
export const awayKind=o=>o.gift?'gift/'+JSON.stringify([o.key,o.gift]):!o.geometry&&o.kind.startsWith('yard:')?'potters/'+o.kind.slice(5):null;
export function lifeModel(o){
  if(o.kind.startsWith('marble:'))return marbles?.[o.kind.slice(7)]??null;
  if(o.geometry)return o.geometry;
  if(o.kind.startsWith('yard:'))return pottersModel(o.kind.slice(5));
  return o.kind==='gifts'?giftModel(o.key,o.gift):kerameikosModel(o.kind);
}
// Worn slabs across the outer opening of the Dipylon, where the two road
// beds meet at an angle. A paved carriageway through the gate court is
// attested (Gruben and Müller, Das Dipylon); this pattern is conjectural.
function gatePaving(ground){
  const gate=HISTORIC_GATES.find(g=>g.id==='dipylon'),[x,z]=THEMISTOCLEAN_WALL_RING[gate.idx],[a,b]=gateOutward(gate.id);
  const k=kit('dipylon-paving'),at=(u,v)=>[x+a*v+b*u,z+b*v-a*u],stone=[.36,.31,.24];
  for(let v=-6.2,row=0;v<9;row++){
    const d=k.rng.range(.62,1.02);
    for(let u=-6.05+(row%2)*.4;u<5.9;){
      const w=Math.min(6.05-u,k.rng.range(.8,1.7)),tone=k.rng.range(.74,1.12),drop=k.rng.range(0,.012),j=.014;
      // Each slab has a worn middle and chipped, rounded edges.
      sheet(k,5,5,(p,q)=>{
        // The outer ring of the net is only the rounded edge.
        [p,q]=[p,q].map(v=>[0,.045,.35,.65,.955,1][Math.round(v*5)]);
        const e=Math.min(p,1-p,q,1-q)<.001,uu=u+j+(w-2*j)*p,vv=v+j+(d-2*j)*q,[px,pz]=at(uu,vv);
        const rut=.020*Math.exp(-((Math.abs(Math.abs(uu)-2.9)-.72)**2)/.006);
        return [px-x,ground(px,pz)-ground(x,z)+(e?.004:.052-drop-rut-.008*Math.sin(Math.PI*p)*Math.sin(Math.PI*q)),pz-z];
      },stone.map((q,i)=>q*tone*(i===2?k.rng.range(.92,1.06):1)),.05);
      u+=w;
    }
    v+=d;
  }
  // Packed dirt fills the joints.
  sheet(k,24,30,(p,q)=>{const [px,pz]=at(-6.05+12.1*p,-6.2+15.4*q);return [px-x,ground(px,pz)-ground(x,z)+.016,pz-z]},[.27,.205,.14],.12);
  return {x,z,geometry:k.done()};
}

export function kerameikosLife(world,ground,free){
  const plan=kerameikosPlan(free);
  // At the closure: pots before the spout, and the altar against the pier.
  for(const [kind,u,v,yaw] of [['waterQueue',10.9,3.5,-.25],['gateAltar',0,1.62,0]]){
    const [x,z]=DIPYLON.point(u,v),[w,d,h]=solid[kind];plan.push({kind,x,z,yaw:DIPYLON.rotY+yaw,w,d,h,far:90,lean:1});
  }
  plan.push(...yardSites());
  for(const o of plan)if(o.kind!=='prothesis'){
    const y=o.y??ground(o.x,o.z);world?.addOBB({cx:o.x,cz:o.z,halfW:o.w-.1,halfD:o.d-.1,rotY:o.yaw,minY:y-.6,maxY:y+Math.max(.3,o.h),tag:'kerameikos:'+o.kind,blocksCamera:false});
  }else{
    // The funeral tent stays open. Its chests and the couch are solid.
    const y=ground(o.x,o.z),c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    for(const [u,v,w,d,h] of [[0,-1.35,4.1,.45,1],[0,.95,1.15,.5,.9]])world?.addOBB({cx:o.x+c*u+s*v,cz:o.z-s*u+c*v,halfW:w,halfD:d,rotY:o.yaw,minY:y-.6,maxY:y+h,tag:'kerameikos:funeral',blocksCamera:false});
  }
  const paving=gatePaving(ground);
  const floor={kind:'gate-paving',key:'dipylon',x:paving.x,z:paving.z,yaw:0,far:140,cast:false,geometry:paving.geometry};
  return {plan,sites:[...plan,...tombs(),floor].map(o=>({seed:0,lean:0,life:true,...o}))};
}
