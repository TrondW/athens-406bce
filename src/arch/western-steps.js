// The short flight south of the main Propylaea entrance. These are
// scenic cuts below the bastion. The main ascent is in propylaea.js.
import {BufferAttribute} from 'three';
import {MeshBuilder} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {heightAt} from '../world/athens_heightfield.js';
import {mulberry32} from '../core/rng.js';

const x=-216,z=21,length=Math.hypot(22,12);
const dx=22/length,dz=-12/length;
const point=(run,w,y)=>[x+run*dx-w*dz,y,z+run*dz+w*dx];

// The rock rises nearly three metres across the six metre width at the
// head. Set out a line of constant height for each riser. Carry the
// minimum going back down the slope wherever two of these lines converge.
function stations(ground){
  const level=(s,w)=>{
    const [u,,v]=point(s,w,0);
    return ground(u,v);
  };
  const base=level(0,0),gain=level(length,0)-base;
  if(gain<=0)return [{runs:Array(7).fill(0),y:base},
    {runs:Array(7).fill(length),y:base+.14}];
  const count=Math.ceil(gain/.184);
  const rows=[];
  for(let i=count;i>=0;i--){
    const y=base+gain*i/count;
    const runs=[];
    for(let k=0;k<=6;k++){
      let lo=-2,hi=length+4;
      for(let j=0;j<17;j++){
        const s=(lo+hi)*.5;
        const [u,,v]=point(s,k-3,0);
        // Both the displaced rock and the walking sampler's DEM
        // need to finish below the uppermost nosing.
        const soil=Math.max(ground(u,v),heightAt(u,v)-.045);
        if(soil>y-(i===0?.004:.087))hi=s;
        else lo=s;
      }
      runs.push(i===count?lo:Math.min(lo,rows[i+1].runs[k]-.363));
    }
    // Keep the visible riser straight across its full width. Rotate
    // the courses gradually into the upper flight. Only the first
    // and last stone edges are scribed to the actual earth profile.
    if(i>0&&i<count){
      const t=Math.min(1,Math.max(0,(i/count-.19)/.405));
      const skew=.677*t*t*(3-2*t);
      const start=Math.min(...runs.map((s,k)=>s-k*skew));
      for(let k=0;k<=6;k++)runs[k]=start+k*skew;
    }
    rows[i]={runs,y};
  }
  return rows;
}

export function westernSteps(ground){
  const rows=stations(ground),m=new MeshBuilder();
  const tint=[],random=mulberry32(406126);
  for(let i=1;i<rows.length;i++){
    const {runs:a}=rows[i-1],{runs:b,y}=rows[i];
    const stagger=i%2===0&&i<rows.length-1?.32:0;
    const edge=[0,1+stagger,2+stagger,3+stagger,4+stagger,5+stagger,6];
    for(let k=-1;k<7;k++){
      // A broad cheek block on either side holds the outer headers.
      // Each stone has the same fore and aft cut as its neighbours.
      const cheek=k<0||k===6;
      const first=edge[Math.max(0,k)],last=edge[Math.min(k+1,6)];
      const left=k<0?-3.46:first-3;
      const right=k===6?3.46:last-3;
      const top=y+(cheek?.18:0),cut=cheek?.016:.007+.004*random();
      const run=(line,f)=>line[Math.floor(f)]+(line[Math.ceil(f)]-line[Math.floor(f)])*(f%1);
      // Recede normal to each oblique end. A fixed axial inset can
      // collapse the chamfer where a cut nearly follows the hill.
      function ring(d,h){
        function at(line,w,sign){
          const start=run(line,first),end=run(line,last);
          const skew=(end-start)/(right-left);
          return point(start+(w-left)*skew+sign*d*Math.hypot(1,skew),w,h);
        }
        return [at(a,left+d,1),at(a,right-d,1),at(b,right-d,-1),at(b,left+d,-1)];
      }
      const face=ring(cut,top),lip=ring(0,top-(cheek?.009:.005));
      const foot=ring(0,y-(cheek?1.92:1.2));
      const shade=.89+.14*random();
      function quad(tone,a,b,c,d){
        m.quadP(a,b,c,d);
        const v=shade*tone;
        for(let j=0;j<4;j++)tint.push(v,.986*v,.954*v);
      }
      quad(1,...face);
      for(let side=0;side<4;side++){
        const next=(side+1)%4;
        quad(.93,face[next],face[side],lip[side],lip[next]);
        // The paired joints are closed. Only the outer courses and
        // the exposed risers require masonry below the chamfers.
        if(side===0||side===2&&i===rows.length-1||
          cheek&&(side===1||side===3)){
          quad(.84,lip[next],lip[side],foot[side],foot[next]);
        }
      }
    }
  }
  const geometry=m.geometry();
  geometry.setAttribute('color',new BufferAttribute(Float32Array.from(tint),3));
  ensureStoneUV(geometry);
  return geometry;
}
