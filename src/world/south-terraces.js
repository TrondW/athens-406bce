// The terraces of the south side of the Agora: South Stoa I, the Southeast
// Fountain House and the Mint.
//
// Thompson, Hesperia 37 (1968), pp. 45-48 and fig. 2, gives the levels of the
// stoa in metres above the sea: stylobate 65.30, foot of the rear wall 65.25,
// road behind it 66.35 at the west end and 69.36 at the east. The floor was one
// level from end to end, the hill was cut away behind it, and the rear wall
// held the bank up to the road. The section draws the ground in front flush
// with the stylobate, so there never was a flight of steps.
//
// Our hill is not the excavated one. The road behind stands at 62.1 in the west
// and 68.1 in the east. A stylobate at 62.40 (`level`+.30 in the monument
// record) keeps the road some 4.5 m above it at the east corner. The west end
// comes out about half a metre too high against its road. That choice is ours,
// and so are the levels of the fountain house and the Mint, for which no
// section was read: each floor takes the grade before its own door.
//
// `southGround` is exact. Height grid, walkers and drawn soil all use it, so a
// wall can hold a bank without the 2.3 m grid leaning through its face.
import {MONUMENTS_406BCE as sites} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';

const climb=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const frame=id=>{
  const m=sites[id],a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a),D=m.D??m.L;
  return {id,x:m.enu[0],z:m.enu[1],c,s,w:m.W/2,d:D/2,level:m.level};
};
const local=(f,x,z)=>[(x-f.x)*f.c-(z-f.z)*f.s,(x-f.x)*f.s+(z-f.z)*f.c];
const world=(f,u,v)=>[f.x+u*f.c+v*f.s,f.z-u*f.s+v*f.c];
// +u runs west and +v north, down into the square. `step` is the drop from the
// monument's datum to the ground, `front` the depth of the level court and
// `bank` the slope beyond it.
//
// `edge` is a low retaining course across the front of a court. The court runs
// level up to it; at its foot the ground stands `low` of the way up and falls
// from there to the square. People come up where the course is left open:
// `ramps` are [middle, half width], `runout` the end where rising ground meets
// the court and no course is needed, as [where it begins to sink, over what].
// A levelled terrace before a hall 80 m long needed an edge. That it had this
// one, and the places of the openings, are conjecture: they lie on the worn
// lines from the Way, the square and the law court.
export const stoaFrame=frame('south_stoa_i');
const stoa={...stoaFrame,step:-.11,front:14.4,bank:9,east:-41.75,west:[37,6],
  edge:17.2,low:.56,ramp:12.5,ramps:[[9.3,2.3],[-12,2.1]],runout:[-24,7]};
const fountain={...frame('se_fountain_house'),step:-.11,front:8.6,bank:9,east:-13,west:[9.8,2.6],
  edge:9.3,low:.5,ramp:7.6,ramps:[],runout:[3.4,4.4]};
const mint={...frame('mint'),step:.19,front:10.4,bank:6.5,east:[-8.9,3.6],west:14,wall:-9.56};
export const southFrames={stoa,fountain,mint};
// The Mint's court ends on a line of the fountain house, whose axis differs.
const courts=[stoa,mint,fountain];
export const southWindow={u:[-85,44.5],v:[-14.5,24.5]};
// 0 along the retaining course, 1 in the middle of a way up.
export function openness(s,u){
  let open=climb((s.runout[0]-u)/s.runout[1]);
  for(const [mid,half] of s.ramps)open=Math.max(open,1-climb((Math.abs(u-mid)-half)/1.7));
  return open;
}
// How far a point lies in the level court before a building, 0 to 1.
function court(s,u,v){
  // The slot between the fountain house and the Mint is level at its mouth.
  if(v<s.d-(s===fountain&&u<-s.w?1.4:.02)||v>s.front+s.bank)return 0;
  let t=1-climb((v-s.front)/s.bank);
  if(s.edge){
    const end=s.front+s.bank,open=openness(s,u),shelf=v<s.edge?1:s.low*(1-climb((v-s.edge)/(end-s.edge)));
    t=shelf+(1-climb((v-s.ramp)/(end-s.ramp))-shelf)*open;
  }
  if(Array.isArray(s.east))t*=1-climb((s.east[0]-u)/s.east[1]);else if(u<s.east)return 0;
  if(Array.isArray(s.west))t*=1-climb((u-s.west[0])/s.west[1]);else if(u>s.west)return 0;
  return t;
}
// How far a point lies in the open ground of a court: [frame, u, v, 0 to 1].
export function openCourt(x,z){
  if(!inWindow(x,z))return null;
  let best=null;
  for(const s of courts){
    if(s.wall&&local(fountain,x,z)[0]>s.wall)continue;
    const [u,v]=local(s,x,z),t=court(s,u,v);
    if(t>0&&(!best||t>best[3]))best=[s,u,v,t];
  }
  return best;
}
const inWindow=(x,z)=>{
  const dx=x-stoaFrame.x,dz=z-stoaFrame.z;
  if(dx>95||dx<-55||dz<-55||dz>55)return false;
  const [u,v]=local(stoaFrame,x,z);
  return u>southWindow.u[0]&&u<southWindow.u[1]&&v>southWindow.v[0]&&v<southWindow.v[1];
};
// `under`: ground below a floor lies `under` metres lower. The drawn soil
// starts that drop `inset` metres within the walls.
export function southGround(x,z,natural,inset=0){
  if(!inWindow(x,z))return natural;
  for(const s of courts){
    const [u,v]=local(s,x,z);
    if(Math.abs(u)<s.w-inset&&Math.abs(v)<s.d-inset)return Math.min(natural,s.level-.75);
  }
  for(const s of courts){
    if(s.wall&&local(fountain,x,z)[0]>s.wall)continue;
    const [u,v]=local(s,x,z),t=court(s,u,v);
    if(t>0)return natural+(s.level-s.step-natural)*t;
  }
  return natural;
}
export const underSouthFloor=(x,z,inset)=>courts.some(s=>{
  const [u,v]=local(s,x,z);return Math.abs(u)<s.w-inset&&Math.abs(v)<s.d-inset;
});
// Keep the hill as it was, then write the terraces into the height grid.
export function cutSouthTerraces(data,N,half,sample){
  const step=2*half/(N-1),old=data.slice();
  const natural=(x,z)=>sample(old,x,z);
  for(let j=0;j<N;j++){const z=j*step-half;if(Math.abs(z-stoaFrame.z)>55)continue;
    for(let i=0;i<N;i++){const x=i*step-half;if(inWindow(x,z))data[j*N+i]=southGround(x,z,old[j*N+i])}}
  return natural;
}
// Free-standing walls where one court stands above the next, as runs of short
// lengths: x, z, yaw, length, foot and top. The coping rakes with the bank it
// holds, from `a` at the building's end of a length to `b` at the other.
export function terraceWalls(ground){
  const out=[];
  for(const [s,u,v0,v1] of [[stoa,stoa.east,7.2,23.2],[fountain,mint.wall,6.2,15.6]]){
    const n=Math.round((v1-v0)/1.2),len=(v1-v0)/n,at=(du,v)=>ground(...world(s,u+du,v));
    // The higher side at every joint, eased, and never rising outward.
    const raw=Array.from({length:n+1},(_,i)=>Math.max(at(-.35,v0+i*len),at(.35,v0+i*len))+.36);
    const line=raw.map((y,i)=>(raw[Math.max(0,i-1)]+2*y+raw[Math.min(n,i+1)])/4);
    for(let i=0;i<=n;i++)line[i]=Math.min(line[i-1]??Infinity,Math.max(line[i],raw[i]-.10));
    for(let i=0;i<n;i++){
      const v=v0+(i+.5)*len;
      const sides=[at(-.35,v-len/2),at(-.35,v+len/2),at(.35,v-len/2),at(.35,v+len/2)];
      const drop=Math.abs(sides[0]+sides[1]-sides[2]-sides[3])/2;
      if(drop<.3)break;
      const [x,z]=world(s,u,v);
      out.push({x,z,yaw:Math.atan2(s.s,s.c),length:len,foot:Math.min(...sides)-.6,a:line[i],b:line[i+1],top:(line[i]+line[i+1])/2,drop,first:i===0,last:false});
    }
    if(out.length)out.at(-1).last=true;
  }
  return out;
}
// The low courses across the fronts, in the same form as `terraceWalls`: a
// piece runs from `a` at its east end to `b` at its west end. The coping lies
// a hand's breadth over the court it holds, and at an open end it runs down
// into the ground. `stop` is how high it holds a visitor back from the drop.
export function terraceEdges(ground){
  const out=[];
  for(const [s,u0,u1] of [[stoa,-30.8,41.2],[fountain,-1,11.8]]){
    const n=Math.round((u1-u0)/1.2),len=(u1-u0)/n;
    const top=u=>ground(...world(s,u,s.edge-.3)),low=u=>ground(...world(s,u,s.edge+.3));
    let run=[];
    const close=()=>{
      if(run.length>1){
        const ends=run.map(p=>[p.a,p.b]),sink=k=>Math.min(1,k/2);
        // Two lengths at each end fall to just under the lower ground.
        run.forEach((p,i)=>{
          const s0=sink(Math.min(i,run.length-i)),s1=sink(Math.min(i+1,run.length-1-i));
          p.a=p.under[0]+(ends[i][0]-p.under[0])*s0;p.b=p.under[1]+(ends[i][1]-p.under[1])*s1;p.top=(p.a+p.b)/2;delete p.under;
        });
        out.push(...run);
      }
      run=[];
    };
    for(let i=0;i<n;i++){
      const a=u0+i*len,b=a+len,mid=a+len/2,drop=top(mid)-low(mid);
      if(drop<.3){close();continue}
      const [x,z]=world(s,mid,s.edge);
      run.push({x,z,yaw:Math.atan2(s.c,-s.s),length:len,foot:Math.min(low(a),low(b))-.5,a:top(a)+.07,b:top(b)+.07,top:top(mid)+.07,stop:Math.max(top(a),top(b))+.36,under:[low(a)-.03,low(b)-.03],posts:[],drop,court:s.id});
    }
    close();
  }
  return out;
}
export {inWindow as nearSouthTerraces,local as terraceLocal,world as terraceWorld};
