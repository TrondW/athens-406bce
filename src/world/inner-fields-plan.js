// The worked land inside the city wall, behind the last houses: what grows on
// each plot of src/data/inner-fields.js, where its walls, hurdles and wells stand
// and where a foot may go. inner-fields.js builds it; vines, vegetables, walls
// and huts join those of the vineyard, the gardens, the old fields and the camp.
//
// Read: the country people came in with their goods and found few houses; most
// settled on the open ground of the city, some in shrines and towers, along the
// walls (Thucydides 2.14, 2.17, 2.52), and lived for years in huts and casks
// (Aristophanes, Knights 792-793). Solon's distances of trees from a neighbour's
// land, figs nine feet, others five (Plutarch, Solon 23).
// Conjectural: every plot here, its use, its crop and every hut.
import {placeAt} from '../city/place-index.js';
import {RNG} from '../core/rng.js';
import {innerFields,innerWays as townWays} from '../data/inner-fields.js';
import {outerFields,outerWays} from '../data/outer-fields.js';

// The strip at the outer foot of the wall (tools/open-ground.mjs --outside) is worked in the
// same way: a trodden track, plots in some places, field walls of cleared stones, grazing.
// People had land up to the wall when the enemy was away; which plots, is conjectural.
// The farms choose their land first (tools/farmsteads.mjs), the strip under the wall takes what is left.
const strip=globalThis.__withoutFarmsteads?[]:outerFields,stripWays=globalThis.__withoutFarmsteads?[]:outerWays;
export const innerWays=[...townWays,...stripWays];

export const plots=[...innerFields,...strip].map(([use,x,z,yaw,w,d,well],i)=>({outer:i>=innerFields.length,use,x,z,yaw,w,d,well:Boolean(well),i,c:Math.cos(yaw),s:Math.sin(yaw)}));
export const plotPoint=(f,u,v)=>[f.x+f.c*u+f.s*v,f.z-f.s*u+f.c*v];
export const plotLocal=(f,x,z)=>[f.c*(x-f.x)-f.s*(z-f.z),f.s*(x-f.x)+f.c*(z-f.z)];
const seams=innerWays.flatMap(([width,pts])=>pts.slice(1).map(([c,d],i)=>{const [a,b]=pts[i];return {x:(a+c)/2,z:(b+d)/2,yaw:Math.atan2(b-d,c-a),w:Math.hypot(c-a,d-b)/2+width*.3,d:width/2}}));
const plotAt=placeAt(plots),wayAt=placeAt(seams);
export const onInnerWay=(x,z,pad=0)=>wayAt(x,z,pad).length>0;
/** True on a plot or a lane of this land. */
export const inInnerField=(x,z,pad=0)=>plotAt(x,z,pad).length>0||wayAt(x,z,pad).length>0;
export const PITCH=1.5;
/** The well of a plot stands at its lower corner, clear of the first bed. */
export const wellOf=f=>[-f.w+1.5,-f.d+1.5];
const rowsOf=f=>{const n=Math.max(1,Math.floor((2*f.d-1)/PITCH));return Array.from({length:n},(_,i)=>(i-(n-1)/2)*PITCH)};
const nearWell=(f,u,v,r=2.1)=>f.well&&Math.hypot(u+f.w-1.5,v+f.d-1.5)<r;
/** Height of the dug earth over the ground, and how far it is a bed (0 path, 1 bed). */
export function tilth(f,u,v){
  if(f.use==='beds'){
    if(nearWell(f,u,v)||Math.abs(u)>f.w-.55)return [.02,0];
    const rows=rowsOf(f),q=v-rows[0]+PITCH/2+.05*Math.sin(.9*u+f.i),t=Math.abs(q/PITCH-Math.floor(q/PITCH)-.5)*2,b=1-Math.min(1,Math.max(0,(t-.56)/.24)),in_=q>0&&q<rows.length*PITCH?1:0;
    return [.02+.12*b*in_,b*in_];
  }
  if(f.use==='fallow'){const t=.5+.5*Math.cos(v*2*Math.PI/.85+.5*Math.sin(.6*u+f.i));return [.015+.085*t,t]}
  if(f.use==='vines'){const t=.5+.5*Math.cos((v-vineRow(f,0))*2*Math.PI/vineGap(f)*2);return [.015+.035*t,t]}
  return [.02,0];
}
export function innerSward(x,z){
  if(wayAt(x,z,-.25).length)return 0;
  const [f]=plotAt(x,z,.1),[w]=wayAt(x,z,.3);
  if(w)return .35;
  if(!f)return;
  const [u,v]=plotLocal(f,x,z),edge=Math.min(f.w-Math.abs(u),f.d-Math.abs(v));
  if(f.use==='pasture')return;
  if(edge<.35)return .8;
  return {beds:0,fallow:.10,vines:.16,orchard:.30,olives:1,stubble:.34,camp:.22,floor:0}[f.use];
}

// Rows of vines, a fathom apart.
const vineRows=f=>Math.max(1,Math.floor((2*f.d-2.2)/2.1)),vineGap=f=>vineRows(f)>1?(2*f.d-2.2)/(vineRows(f)-1):2.1,vineRow=(f,j)=>vineRows(f)>1?-f.d+1.1+j*vineGap(f):0;
const once=make=>{let made;return ()=>made??=make()};
/** As vines() of vintage-plan.js, without that plot's own coordinates. */
export const innerVines=once(()=>plots.filter(f=>f.use==='vines').flatMap(f=>{
  const r=new RNG('inner vines/'+f.i),out=[],kind=r.chance(.12)?'cutting':r.chance(.3)?'staked':'gobelet';
  for(let j=0;j<vineRows(f);j++)for(let u=-f.w+1+r.range(0,.8);u<f.w-.9;u+=1.95){
    const a=u+r.range(-.16,.16),b=vineRow(f,j)+r.range(-.1,.1),gone=r.random(),yaw=r.range(0,6.283),scale=r.range(.84,1.14),tone=r.range(.84,1.12),turn=r.random(),form=r.int(0,2),white=r.random();
    if(gone<.05)continue;const [x,z]=plotPoint(f,a,b);
    out.push({x,z,row:f.yaw,kind,form:kind==='gobelet'?form:0,yaw,scale,tone,turn,white:white<.16,fruit:kind!=='cutting'&&f.i%3>0});
  }
  return out;
}));
const orchards=[['fig','pomegranate','fig','pear'],['almond','fig','quince','almond'],['pear','quince','pomegranate','fig']];
export const innerTrees=once(()=>plots.filter(f=>f.use==='orchard'||f.use==='olives'||f.use==='pasture').flatMap(f=>{
  const r=new RNG('inner trees/'+f.i),out=[],olive=f.use==='olives',kinds=orchards[f.i%3];
  if(f.use==='pasture'){ // one old tree to lie under
    const [x,z]=plotPoint(f,(f.w-3)*r.sign(),(f.d-3)*r.sign());return [{x,z,kind:r.chance(.6)?'oliveA':'fig',scale:r.range(.8,1)}]}
  const edge=olive?2.1:2.8,gap=olive?6.4:5.2,nu=Math.max(1,1+Math.floor((2*f.w-2*edge)/gap)),nv=Math.max(1,1+Math.floor((2*f.d-2*edge)/gap)),su=nu>1?(2*f.w-2*edge)/(nu-1):0,sv=nv>1?(2*f.d-2*edge)/(nv-1):0;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    const u=(i-(nu-1)/2)*su+r.range(-.5,.5),v=(j-(nv-1)/2)*sv+r.range(-.45,.45),miss=r.random(),scale=r.range(.74,1);
    if(miss<.08&&nu*nv>3)continue;const [x,z]=plotPoint(f,u,v);
    const kind=olive?(r.chance(.35)?'oliveB':'oliveA'):kinds[(i+2*j)%4];
    out.push({x,z,kind,scale:scale*(olive?.82:kind==='pomegranate'?.9:1)});
  }
  return out;
}));
// What stands in the beds in late summer: [plants across, metres along].
const crops={cabbage:[[-.24,.24],.56],beet:[[-.28,.28],.42],lettuce:[[-.26,.26],.40],bean:[[-.24,.24],.62],melon:[[0],1.25],gourd:[[0],1.1],chickpea:[[-.26,.26],.38],leek:[[-.22,0,.22],.36],onion:[[-.22,0,.22],.38]};
const order=['cabbage','bean','beet','gourd','leek','cabbage','melon','lettuce','chickpea','onion'];
/** What one bed carries and how far along it still stands; undefined where it is dug over. */
export const bedCrop=(f,j)=>{const r=new RNG(`inner bed/${f.i}/${j}`);if(r.chance(.12))return;return {r,kind:order[(f.i*3+(j>>1))%order.length],to:r.chance(.25)?f.w*r.range(-.1,.6):f.w-.9}};
export const bedAt=(f,v)=>{const rows=rowsOf(f),j=Math.round((v-rows[0])/PITCH);return rows[j]===undefined?undefined:bedCrop(f,j)};
export const innerGreens=once(()=>plots.filter(f=>f.use==='beds').flatMap(f=>{
  const out=[];
  for(const [j,row] of rowsOf(f).entries()){
    const bed=bedCrop(f,j);if(!bed)continue; // dug over for the autumn sowing
    const {r,kind,to}=bed,[lanes,step]=crops[kind];
    for(const w of lanes)for(let u=-f.w+.9;u<to;u+=step){
      const a=u+r.range(-.04,.04),b=row+w+r.range(-.03,.03),miss=r.random(),yaw=r.range(0,6.283),scale=r.range(.86,1.18),tone=r.range(.86,1.12),form=r.int(0,1);
      if(miss<.06||nearWell(f,a,b,2.4))continue;
      const [x,z]=plotPoint(f,a,b);out.push({kind,x,z,yaw,form,scale,tone,h:tilth(f,a,b)[0]});
    }
  }
  return out;
}));
/** Fences by the piece: {kind:'wall'|'hurdle', from, to} between two points of the world. */
export const innerFences=once(()=>{
  const out=[],put=(kind,f,a,b,gate)=>{
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/(kind==='wall'?2.4:2)));
    for(let i=0;i<n;i++){
      const at=t=>plotPoint(f,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),from=at(i/n),to=at((i+1)/n),mid=at((i+.5)/n);
      if(gate!==undefined&&Math.abs((i+.5)/n-gate)<.5/n+.01||onInnerWay(...mid,.75)||plotAt(...mid,-.2).some(g=>g!==f))continue;
      out.push({kind,from,to});
    }
  };
  for(const f of plots){
    const r=new RNG('inner fence/'+f.i),{w,d}=f;
    if(f.use==='pasture'){const g=r.range(.3,.7);for(const [k,[a,b]] of [[[-w,-d],[w,-d]],[[w,-d],[w,d]],[[w,d],[-w,d]],[[-w,d],[-w,-d]]].entries())put('hurdle',f,a,b,k===0?g:undefined)}
    else if(['orchard','vines','olives','beds'].includes(f.use)&&(r.chance(f.use==='olives'?.3:.5)||f.outer)){
      put('wall',f,[-w,d+.25],[w,d+.25],r.range(.2,.8));if(r.chance(.45))put('wall',f,[w+.25,-d],[w+.25,d]);
    }
  }
  return out;
});
export const innerFloors=()=>plots.filter(f=>f.use==='floor').map(f=>({f,x:f.x,z:f.z,r:Math.min(f.w,f.d,7.6)-1.2,stack:plotPoint(f,f.w-1.5,f.d-1.5)}));
export const innerWells=()=>plots.filter(f=>f.well).map(f=>{const [x,z]=plotPoint(f,...wellOf(f));return {f,x,z,yaw:f.yaw}});
