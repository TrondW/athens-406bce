// The Eridanos outside the city: a brook a stride wide that comes down the valley from
// pool to pool over small stone sills, between banks of earth. Beyond the cemetery the
// last of the summer water sinks into its gravel.
//
// The dressed channel belongs to the city (Knigge, Der Kerameikos, 56-67); it begins a
// little outside the east wall and ends below the Sacred Gate. How the brook looked
// above and below it is not recorded: pools, sills and banks are conjectural, drawn
// from Attic streams in late summer.
import {BufferAttribute,BufferGeometry} from 'three';
import {mulberry32} from '../core/rng.js';
import {atticaGround} from './attica-ground.js';
import {brookLine,drySince,eridanosBed,walledFrom,walledTo} from './eridanos-bed.js';
import {kit} from './sanctuary-surface.js';
import {rolledStone} from './eridanos-low-water.js';

const dry=[.300,.245,.170],litter=[.235,.215,.125],turf=[.150,.165,.070],mid=[.200,.160,.110],wet=[.085,.072,.050],stone=[[.36,.33,.28],[.29,.26,.22],[.38,.32,.24],[.21,.195,.175]];
const EAST=1176,WEST=-1177;
const half=d=>.52+.17*Math.sin(d*.37+1)+.13*Math.sin(d*.91);

/** Stations down the brook: where it runs, how wide it is, and the level of its pool. */
const line={};
export function brookStations(reach='upper'){
  if(line[reach])return line[reach];
  const upper=reach==='upper',stage=eridanosBed().stage,random=mulberry32(upper?40610:40612),out=[];
  let d=0,last=null,pool=Infinity,since=0,drop=.12;
  for(let x=upper?EAST:walledTo+.6;x>=(upper?walledFrom-.6:WEST);x-=.5){
    const p=brookLine(x);if(last)d+=Math.hypot(p.x-last.x,p.z-last.z);
    const low=stage(x);let sill=false;
    if(pool===Infinity)pool=low;
    // A pool holds its level until the valley has fallen away under it.
    else if(pool-low>drop&&d-since>.9||d-since>13&&pool-low>.02){pool=low;since=d;drop=.09+.11*random();sill=true}
    out.push(last={...p,d,half:half(d),level:pool,sill,dry:x<drySince});
  }
  return line[reach]=out;
}

/** The sheet of water, to be drawn with the rest of the river. */
export function brookWater(reach='upper'){
  const rows=[],all=brookStations(reach).filter(s=>!s.dry);
  for(const [i,s0] of all.entries()){
    // Before the gravel it narrows to a thread.
    const s=reach==='upper'?s0:{...s0,half:s0.half*Math.min(1,.12+(all.length-1-i)*.05)};
    // The water slips over a sill on a short steep tongue.
    if(s.sill){const p=all[i-1];rows.push([{...s,x:p.x+(s.x-p.x)*.45,z:p.z+(s.z-p.z)*.45,half:s.half*.72},p.level])}
    rows.push([s,s.level]);
  }
  const pos=[],uv=[];
  const at=([s,y],q)=>[s.x+s.nx*s.half*q,y,s.z+s.nz*s.half*q];
  for(let i=1;i<rows.length;i++){
    const [a,b]=[rows[i-1],rows[i]],u=a[0].d*.1,v=b[0].d*.1;
    for(const [r,q,t] of [[a,-1,u],[a,1,u],[b,-1,v],[a,1,u],[b,1,v],[b,-1,v]]){pos.push(...at(r,q));uv.push((q+1)/2,t)}
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
  g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
  // Seen from above, whichever way the row was wound.
  const p=g.attributes.position.array,ny=(p[5]-p[2])*(p[6]-p[0])-(p[3]-p[0])*(p[8]-p[2]);
  if(ny<0)for(const {array:a,itemSize:n} of [g.attributes.position,g.attributes.uv])for(let i=0;i<a.length;i+=3*n)for(let k=0;k<n;k++){const t=a[i+n+k];a[i+n+k]=a[i+2*n+k];a[i+2*n+k]=t}
  g.computeVertexNormals();
  return g;
}

/** Earth banks, gravel and sills, one piece for each stretch of about ninety metres. */
let made=null;
export const eridanosBrook=()=>made??=[...lay('upper'),...lay('lower')];
function lay(reach){
  const random=mulberry32(reach==='upper'?40611:40613),all=brookStations(reach),chunks=[];
  for(let from=0;from<all.length-1;from+=180){
    const part=all.slice(from,from+181);if(part.length<2)continue;
    const k=kit('eridanos/brook/'+(reach==='upper'?'':reach+'/')+from),middle=part[part.length>>1],base=middle.level,loose=[],round=[],hues=[];
    const pebble=(x,y,z,r,turn,c)=>{
      const {at,n}=rolledStone(r),u=Math.cos(turn)*r,v=Math.sin(turn)*r;
      for(let i=0;i<at.length;i+=3){
        const p=at[i]*1.3,q=at[i+2],a=n[i]/1.3,b=n[i+1]/.62,c0=n[i+2],l=r*Math.hypot(a,b,c0);
        loose.push(x+u*p+v*q,y+at[i+1]*r*.62,z-v*p+u*q);round.push((u*a+v*c0)/l,b*r/l,(u*c0-v*a)/l);hues.push(...c);
      }
    };
    for(const side of [-1,1]){
      const rows=part.map(s=>{
        const rough=.05*Math.sin(s.d*.83+side)+.03*Math.sin(s.d*2.3),n=[s.nx*side,s.nz*side];
        const soil=off=>atticaGround(s.x+n[0]*off,s.z+n[1]*off);
        // Outside a bend the bank stands close and steep over the water; inside it a low
        // bar of silt and pebbles runs far out before the ground rises.
        const w=s.half,inner=Math.max(0,-side*s.bend),outer=Math.max(0,side*s.bend),brow=w+.75+1.35*inner-.35*outer+.22*Math.sin(s.d*.113+side*2)*Math.sin(s.d*.041)+rough;
        // The last row goes under the meadow, so no edge of the bank shows.
        return [[0,s.level-(s.dry?.02:.09),s.dry?mid:wet],[w-.16,s.level-(s.dry?.01:.05),s.dry?mid:wet],[w+.18,s.level+.05+rough*.4,mid],[brow,Math.max(soil(brow)+.05,s.level+.13+.10*outer+rough),dry],
          [brow+.8+.3*rough,soil(brow+.8+.3*rough)+.03,litter],[brow+1.5,soil(brow+1.5)-.07,turf]].map(([off,y,c])=>({p:[s.x+n[0]*off,y,s.z+n[1]*off],c,up:y-s.level}));
      });
      const pos=[],col=[],above=[];
      for(let i=1;i<rows.length;i++)for(let j=1;j<6;j++){
        const A=rows[i-1][j-1],B=rows[i-1][j],C=rows[i][j-1],D=rows[i][j];
        for(const q of side>0?[A,B,C,B,D,C]:[A,C,B,B,C,D]){pos.push(...q.p);col.push(...q.c);above.push(q.up)}
      }
      const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.computeVertexNormals();
      if(g.attributes.normal.getY(0)<0){
        for(let i=0;i<above.length;i+=3){
          [above[i+1],above[i+2]]=[above[i+2],above[i+1]];
          for(let a=0;a<3;a++)for(const list of [g.attributes.position.array,col]){const t=list[3*(i+1)+a];list[3*(i+1)+a]=list[3*(i+2)+a];list[3*(i+2)+a]=t}
        }
        g.computeVertexNormals();
      }
      const done=k.as('earth',()=>k.add(g,[1,1,1],[],[],1,0));done.attributes.color.array.set(col);
      const surf=done.attributes.surf;for(let i=0;i<above.length;i++)surf.setY(i,3-Math.min(1.2,above[i]));
      for(const s of part){
        const tone=()=>{const c=stone[Math.floor(random()*4)],e=.72+.4*random();return c.map(v=>v*e)};
        for(let j=0;j<2;j++)if(random()<.62){
          const off=s.half+(random()-.3)*.45,r=.025+.07*random()*random();
          pebble(s.x+s.nx*side*off,s.level+Math.max(-.03,(off-s.half)*.25),s.z+s.nz*side*off,r,random()*6,tone());
        }
        // Cobbles strew the bar inside a bend and, where the water has gone, the whole bed.
        for(let j=0;j<3;j++)if(random()<(s.dry?.8:.55*-side*s.bend)){
          const off=s.dry?random()*(s.half+.3):s.half+.2+1.5*random(),x=s.x+s.nx*side*off,z=s.z+s.nz*side*off;
          pebble(x,Math.max(atticaGround(x,z)+.04,s.level+(s.dry?0:.04+.05*(off-s.half))),z,.03+.09*random()*random(),random()*6,tone());
        }
        if(random()<.05){const off=s.half+.1+.5*random(),r=.13+.16*random();pebble(s.x+s.nx*side*off,s.level+.05,s.z+s.nz*side*off,r,random()*6,tone())}
      }
    }
    // The sills: a broken row of stones that the water runs between.
    for(const s of part)if(s.sill){
      const n=4+Math.floor(3*random());
      for(let i=0;i<n;i++){
        const off=((i+.5)/n*2-1)*(s.half+.12)+(random()-.5)*.1,edge=Math.abs(off)/s.half,r=(.07+.09*random())*(.7+.5*edge),c=stone[Math.floor(random()*4)];
        pebble(s.x+s.nx*off,s.level+(edge>.7?.07:.0)+.03*random(),s.z+s.nz*off,r,random()*6,c.map(v=>v*(edge>.7?.66:.45)));
      }
    }
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(loose),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(round),3));
    k.as('rock',()=>k.add(g,[1,1,1],[],[],1,0)).attributes.color.array.set(hues);
    const geometry=k.done();geometry.translate(-middle.x,-base,-middle.z);chunks.push({geometry,at:[middle.x,base,middle.z]});
  }
  return chunks;
}
