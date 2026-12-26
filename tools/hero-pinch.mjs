// Finds how his fingers close on each thing he holds, and writes src/game/hero-pinch.js.
//   node tools/hero-pinch.mjs            writes the file, prints how far every pad is from the thing, mm
// A thing is given as its distance from any point (src/game/hero-hold.js). The fingers are bent until their
// pads lie on it, none inside it, each no farther from an easy hand than it needs to be.
import {writeFileSync} from 'node:fs';
import {dressed} from '../test/support/hero-rig.mjs';
import {bend,mix,within,LEAST,MOST,SHAPES,SIZE} from '../src/living/hands.js';
import {THINGS,PADS,frame,pads} from '../src/game/hero-hold.js';

const {body}=await dressed(),hand=body.pose.Lhand.model,F=frame(body.pose.Lhand),W=new Float64Array(60),X=new Float64Array(60),mm=1000;
const point=(f,j,t)=>{const o=9*f+3*j,e=j<2?o+3:45+3*f;return F([X[o]+(X[e]-X[o])*t,X[o+1]+(X[e+1]-X[o+1])*t,X[o+2]+(X[e+2]-X[o+2])*t])};
function search(s,free,cost,first=18){
  let best=cost();
  for(let step=first;step>.3;step*=.6)for(let turn=0;turn<3;turn++)for(const i of free)for(const way of [1,-1]){
    const old=s[i];s[i]=Math.min(MOST[i],Math.max(LEAST[i],old+way*step));const c=cost();if(c<best-1e-9)best=c;else s[i]=old}
  return best;
}
const out={};
for(const [name,o] of Object.entries(THINGS)){
  const start=o.from.length===3?mix(SHAPES[o.from[0]],SHAPES[o.from[1]],o.from[2]):Float32Array.from(SHAPES[o.from[0]]);for(const [i,v] of Object.entries(o.set??{}))start[i]=v;const s=Float32Array.from(start);let put=null;
  if(o.pinch){
    // Finger and thumb meet on it: where they meet, there it is.
    const meet=()=>{
      bend(hand,s,W,X,true);const T=point(0,2,PADS[0]),fs=o.pinch.map(f=>point(f,2,PADS[f])),M=fs.reduce((a,p)=>a.map((v,i)=>v+p[i]/fs.length),[0,0,0]);return {T,fs,M};
    };
    const thick=(f,j=2)=>pads[f][j]*hand.size,cost=()=>{
      const {T,fs,M}=meet(),n=T.map((v,i)=>v-M[i]),L=Math.hypot(...n)||1e-6,u=n.map(v=>v/L);let bad=0;
      fs.forEach((p,i)=>{const f=o.pinch[i],along=T.reduce((a,v,k)=>a+(v-p[k])*u[k],0),want=thick(0)+thick(f)+2*o.half;bad+=((along-want)*mm)**2*3;const side=Math.hypot(...T.map((v,k)=>v-p[k]-along*u[k]));bad+=((side-(fs.length>1?.0085:0))*mm)**2*.6});
      for(let i=0;i<SIZE;i++)bad+=.012*(s[i]-start[i])**2;for(const f of o.pinch){const n=4*(f-1),c=s[n+3]-.45*s[n+2];bad+=.05*c*c}return bad;
    };
    search(s,[...o.pinch.flatMap(f=>[4*(f-1),4*(f-1)+1,4*(f-1)+2,4*(f-1)+3]),16,17,18,19,20],cost);
    const {T,M}=meet(),n=T.map((v,i)=>v-M[i]),L=Math.hypot(...n),u=n.map(v=>v/L),f=thick(o.pinch[0]),mid=M.map((v,i)=>v+u[i]*(f+(L-f-thick(0))/2));put={at:mid.map(v=>+v.toFixed(4)),n:u.map(v=>+v.toFixed(3))};
    console.log(name.padEnd(8),'between the pads',((L-f-thick(0))*mm).toFixed(1),'mm, wanted',(2*o.half*mm).toFixed(1),'at',put.at.join(' '));
  }else{
    for(const f of [1,2,3,4,0]){
      const want=o.touch[f],free=f?[4*(f-1)+1,4*(f-1)+2,4*(f-1)+3,...(o.spread?[4*(f-1)]:[])]:[16,17,18,19,20];
      const cost=()=>{
        bend(hand,s,W,X,true);let bad=0;
        for(let j=f?0:1;j<3;j++){let near=1e9;for(const t of [.3,.55,.8,1]){const gap=(o.far(point(f,j,t))-pads[f][j]*hand.size)*mm;if(gap<0)bad+=gap*gap*4;near=Math.min(near,gap)}if(want&&j===2&&near>0)bad+=near*near*want;else if(want&&j===1&&f&&near>0)bad+=near*near*want*.3}
        for(const i of free)bad+=.02*(s[i]-start[i])**2;if(f){const n=4*(f-1),c=s[n+3]-.5*s[n+2];bad+=.04*c*c}return bad;
      };
      let least=1e9,keep=null;for(const k of f?[0,1,2]:[0,1]){free.forEach((i,n)=>s[i]=start[i]+(f&&n<3?[0,-25,25][k]*(n===2?.5:1):!f&&k&&n===1?-20:0));within(s);const c=search(s,free,cost);if(c<least){least=c;keep=free.map(i=>s[i])}}free.forEach((i,n)=>s[i]=keep[n]);
    }
    bend(hand,s,W,X,true);console.log(name.padEnd(8),[0,1,2,3,4].map(f=>((o.far(point(f,2,PADS[f]))-pads[f][2]*hand.size)*mm).toFixed(1)).join('  '),'mm from thumb to little finger');
  }
  out[name]={s:[...s].map(v=>+v.toFixed(1)),...put};
}
writeFileSync(new URL('../src/game/hero-pinch.js',import.meta.url),`// How his fingers close on each thing. Worked out by tools/hero-pinch.mjs from the shapes in hero-hold.js: run it when one of them changes.
// s: a shape as in living/hands.js. at, n: where a thing lies that is held between the pads, and which way it is thin, as the palm sees it.
export const GRIPS={
${Object.entries(out).map(([k,v])=>`  ${k}:${JSON.stringify(v).replaceAll('"','')}`).join(',\n')},
};
`);
process.exit(0);
