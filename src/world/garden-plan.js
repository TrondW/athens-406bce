// Three kitchen gardens inside the walls: two on the open banks of the Eridanos
// behind the Sacred Gate and the Dipylon, one below the public well by the
// theatre. This file says where everything stands; kitchen-gardens.js builds it.
//
// Read in translation: beds set out in order with two springs
// led through the garden (Odyssey 7.127-131); a man with a mattock leading
// water between his plants (Iliad 21.257-262); vegetables, watering and dung
// (Theophrastus, Enquiry into Plants 7); a public well may be used within four
// furlongs and trees stand five feet, figs nine, from a neighbour (Solon, in
// Plutarch, Solon 23). Conjectural: these plots and everything in them.
import {RNG} from '../core/rng.js';

// `at` middle, u along the length, v across. The well yard lies at u = -w/2.
// `up` is the side with stone walls, the other sides have hurdles.
export const gardens=[
  {id:'eridanos',at:[-669,-662],yaw:2.356,w:34,d:18.4,yard:7.2,sweep:true,up:-1,gate:[-13.6,1],
    crops:['leek','cabbage','onion','lettuce','bean','beet','frame','melon','chickpea','leek','dill','cabbage','lettuce','bean','onion','mint','gourd','beet','melon','leek','cabbage','bean','lettuce','onion','chickpea','beet']},
  {id:'dipylon',at:[-644,-716],yaw:2.356,w:27,d:16.4,yard:6.4,sweep:false,up:1,gate:[-10,-1],
    crops:['cabbage','leek','lettuce','melon','bean','onion','beet','chickpea','leek','frame','cabbage','dill','lettuce','mint','onion','bean','gourd','leek','beet','cabbage']},
  {id:'theatre-well',at:[60.5,179.5],yaw:1.571,w:18,d:10.6,yard:4.4,sweep:false,up:-1,gate:[-6.6,1],
    crops:['lettuce','leek','dill','frame','cabbage','mint','onion','bean','leek','beet','cabbage','lettuce']},
];
for(const g of gardens){g.c=Math.cos(g.yaw);g.s=Math.sin(g.yaw)}
export const gardenPoint=({at:[x,z],c,s},u,v)=>[x+c*u+s*v,z-s*u+c*v];
export const gardenLocal=({at:[a,b],c,s},x,z)=>[c*(x-a)-s*(z-b),s*(x-a)+c*(z-b)];
export const PITCH=1.95,BED=.63,CHANNEL=.13;
export function gardenAt(x,z,pad=0){
  for(const g of gardens){
    if(Math.abs(x-g.at[0])+Math.abs(z-g.at[1])>40+2*pad)continue;
    const [u,v]=gardenLocal(g,x,z);if(Math.abs(u)<g.w/2+pad&&Math.abs(v)<g.d/2+pad)return g;
  }
}
/** {u, v0, v1, crop, wet}: beds run away from the main channel at v = 0. */
export function bedsOf(g){
  const out=[],n=Math.floor((g.w-g.yard-1.4)/PITCH),from=-g.w/2+g.yard+.9;
  for(const [k,side] of [-1,1].entries())for(let i=0;i<n;i++)out.push({i,side,u:from+PITCH*i,v0:side<0?-g.d/2+1.1:.62,v1:side<0?-.62:g.d/2-1.1,crop:g.crops[(k*n+i)%g.crops.length],wet:i%2===0});
  return out;
}
const S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/** Height above the ground and wetness: raised beds with a rim, hollow channels. */
export function relief(g,beds,u0,v0){
  // Dug by eye: no edge runs straight for long.
  const u=u0+.030*Math.sin(1.7*v0+u0*.9)+.018*Math.sin(4.3*v0-u0),v=v0+.030*Math.sin(1.3*u0)+.016*Math.sin(3.7*u0+1);
  const main=Math.abs(v)<CHANNEL+.13&&u>-g.w/2+3.2&&u<g.w/2-1.2;
  if(main){const t=Math.abs(v);return {h:t<CHANNEL?.008:.008+.105*S(CHANNEL-.01,CHANNEL+.10,t),kind:t<CHANNEL+.09?'water':'path'}}
  for(const b of beds){
    const e=BED-Math.abs(u-b.u),f=Math.min(v-b.v0,b.v1-v),d=Math.min(e,f);
    if(d>0)return {h:.045+.135*S(0,.10,d)-.040*S(.12,.24,d)+.010*Math.sin(17*(u-b.u))*S(.2,.3,d),kind:d<.13?'rim':'bed',bed:b};
    // Every other gap carries water on its middle line.
    const gap=u-(b.u+PITCH/2);
    if(b.wet&&Math.abs(gap)<CHANNEL+.09&&v>b.v0+.3&&v<b.v1+.5)return {h:.012+.055*S(CHANNEL-.06,CHANNEL+.06,Math.abs(gap)),kind:'water',bed:b};
  }
  return {h:.045+.008*Math.sin(5*u)*Math.sin(4*v),kind:'path'};
}
/** Trees of the gardens, set by athens_flora.js: figs nine feet inside, others five. */
export function gardenTrees(){
  const r=new RNG('garden trees'),out=[];
  for(const [id,u,v,kind] of [['eridanos',-13.9,-6.2,'fig'],['eridanos',-10.4,-7.3,'pomegranate'],['dipylon',-10.6,5.0,'fig'],['dipylon',11.7,5.6,'pomegranate'],['theatre-well',-6.0,-3.4,'pomegranate']]){
    const [x,z]=gardenPoint(gardens.find(g=>g.id===id),u,v);out.push({x,z,kind,scale:r.range(.72,.9)});
  }
  return out;
}
/** {garden, kind, u, v, x, z, yaw, form, scale, tone} */
let made;
const rows={leek:[[-.36,-.12,.12,.36],.17],onion:[[-.38,-.19,0,.19,.38],.16],cabbage:[[-.25,.25],.47],lettuce:[[-.32,0,.32],.30],beet:[[-.32,0,.32],.31],bean:[[-.30,.30],.52],
  chickpea:[[-.30,0,.30],.29],dill:[[-.36,-.12,.12,.36],.24],mint:[[-.36,-.12,.12,.36],.22],melon:[[0],1.15],gourd:[[0],.95],frame:[[0],.95]};
export function gardenPlants(){
  if(made)return made;
  made=[];
  for(const g of gardens)for(const b of bedsOf(g)){
    const r=new RNG(`garden bed/${g.id}/${b.side}/${b.i}`),[lanes,step]=rows[b.crop],kind=b.crop==='frame'?'gourd':b.crop,L=b.v1-b.v0-.5;
    // Part of the crop is lifted already, from the end by the yard path.
    const lifted=['onion','lettuce','chickpea','leek'].includes(b.crop)&&r.chance(.55)?r.range(.2,.55):0;
    for(const w of lanes)for(let j=0;j<=L/step;j++){
      const miss=r.random(),v=b.v0+.25+j*step+r.range(-.03,.03),u=b.u+w+r.range(-.025,.025),yaw=r.range(0,6.283),scale=r.range(.84,1.16),tone=r.range(.86,1.12),form=r.int(0,1);
      if(miss<.05||(v-b.v0)/(b.v1-b.v0)<lifted||v>b.v1-.2)continue;
      const [x,z]=gardenPoint(g,u,v);made.push({garden:g,kind,u,v,x,z,yaw,form,scale,tone,h:relief(g,[b],u,v).h});
    }
  }
  return made;
}
export const gardenSward=(x,z)=>gardenAt(x,z,-.1)?0:gardenAt(x,z,.8)?.4:undefined;
/** Where gardeners can stand. */
export const gardeners=[['eridanos','draws water with the sweep',-13.6,1.7],['eridanos','leads water with a mattock',-4.6,.95],['eridanos','lifts onions',3.6,-4.2],['dipylon','cuts cabbage',-1.0,-4],['dipylon','carries a basket of leeks',-8.2,-3],['theatre-well','woman filling a jar',-6.6,1.5]]
  .map(([id,role,u,v])=>{const g=gardens.find(q=>q.id===id),[x,z]=gardenPoint(g,u,v);return {garden:id,role,u,v,x,z}});
