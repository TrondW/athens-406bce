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
import {bankFoot,brookBrow,brookStations} from './eridanos-bed.js';
export {brookStations};
import {kit} from './sanctuary-surface.js';
import {rolledStone} from './eridanos-low-water.js';

const dry=[.300,.245,.170],litter=[.235,.215,.125],turf=[.150,.165,.070],mid=[.200,.160,.110],wet=[.085,.072,.050],stone=[[.36,.33,.28],[.29,.26,.22],[.38,.32,.24],[.21,.195,.175]];
/** The sheet of water, to be drawn with the rest of the river. */
export function brookWater(reach='upper'){
  const rows=[],all=brookStations(reach).filter(s=>!s.dry);
  for(const [i,s0] of all.entries()){
    // Before the gravel it narrows to a thread
    // and sinks with it to the floor of the bed, so that no edge of it hangs over the gravel.
    const thin=reach==='upper'?1:Math.min(1,.12+(all.length-1-i)*.05),s=thin<1?{...s0,half:s0.half*thin,level:s0.level-.05*(1-thin)}:s0;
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

// Turf and bare litter lie in patches beside the brook, never in rows.
const blend=(s,side,out)=>{const k=Math.min(1,Math.max(0,.5+.45*Math.sin(s.d*.37+side*2+1.9*Math.sin(out*.9+s.d*.11))+.3*Math.sin(s.d*1.3+out*1.7)-.12*out));return turf.map((v,i)=>v+(litter[i]-v)*k)};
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
      // One station more at either end, so that the light runs on over the joints of the pieces.
      const lead=from?1:0,wide=all.slice(from-lead,from+182).map(s=>{
        const rough=.05*Math.sin(s.d*.83+side)+.03*Math.sin(s.d*2.3),n=[s.nx*side,s.nz*side];
        const soil=off=>atticaGround(s.x+n[0]*off,s.z+n[1]*off);
        // Outside a bend the bank stands close and steep over the water; inside it a low
        // bar of silt and pebbles runs far out before the ground rises.
        const w=s.half,brow=brookBrow(s,side);
        // From the brow the turf runs out level into the meadow (`bankFoot`); the last row goes
        // under it, so no edge of the bank shows.
        return [[0,s.level-(s.dry?.02:.09),s.dry?mid:wet],[w-.16,s.level-(s.dry?.01:.05),s.dry?mid:wet],[w+.18,s.level+.05+rough*.4,mid],[brow,soil(brow)+.02,dry],
          ...[.45,1.1,2,3.1,4.3].map((out,i)=>[brow+out,soil(brow+out)+.025,blend(s,side,out)]),[brow+bankFoot,soil(brow+bankFoot)-.07,turf]].map(([off,y0,c])=>[off,s.dry?Math.max(y0,soil(off)+.03):y0,c]) // where the meadow closes over the lost brook its gravel lies on the soil
          .map(([off,y,c])=>({p:[s.x+n[0]*off,y,s.z+n[1]*off],c,up:off>brow?1.2:y-s.level}));
      });
      for(const [i,row] of wide.entries())for(const [j,v] of row.entries()){
        const a=wide[Math.max(0,i-1)][j].p,b=wide[Math.min(wide.length-1,i+1)][j].p,c=row[Math.max(0,j-1)].p,d=row[Math.min(row.length-1,j+1)].p;
        const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-c[0],d[1]-c[1],d[2]-c[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)*(n[1]<0?-1:1)||1;
        v.n=n.map(q=>q/l);
      }
      const rows=wide.slice(lead,lead+part.length);
      const pos=[],nor=[],col=[],above=[];
      for(let i=1;i<rows.length;i++)for(let j=1;j<rows[0].length;j++){
        const A=rows[i-1][j-1],B=rows[i-1][j],C=rows[i][j-1],D=rows[i][j];
        for(const q of side>0?[A,B,C,B,D,C]:[A,C,B,B,C,D]){pos.push(...q.p);nor.push(...q.n);col.push(...q.c);above.push(q.up)}
      }
      const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(nor),3));
      if((pos[5]-pos[2])*(pos[6]-pos[0])-(pos[3]-pos[0])*(pos[8]-pos[2])<0){
        for(let i=0;i<above.length;i+=3){
          [above[i+1],above[i+2]]=[above[i+2],above[i+1]];
          for(let a=0;a<3;a++)for(const list of [g.attributes.position.array,g.attributes.normal.array,col]){const t=list[3*(i+1)+a];list[3*(i+1)+a]=list[3*(i+2)+a];list[3*(i+2)+a]=t}
        }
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
        // Field stones lie half sunk in the turf of the bank.
        if(random()<.07){const off=brookBrow(s,side)+3.2*random()*random(),r=.07+.15*random()*random(),x=s.x+s.nx*side*off,z=s.z+s.nz*side*off;pebble(x,atticaGround(x,z)+.02,z,r,random()*6,tone())}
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
