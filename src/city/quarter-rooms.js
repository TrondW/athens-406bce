// Rooms of the fitted Agora houses: one level floor in each, cut into the
// slope on the uphill side and made up on the downhill side, with a sill at
// every door and a step or two where a floor and its neighbour differ.
//
// Excavated: walls, and floors of beaten or yellowish clay (Young, Hesperia 20,
// 1951; Agora XIV, 1972, 173-182). OUR CONJECTURE: the level of each floor, its
// steps, and which room had lime mortar or flags instead of clay. The finished
// surface runs to the walls, as it did in use.
import {quarterPlans,quarterPoint,forkPlots} from './agora-layout.js';
import {mulberry32} from '../core/rng.js';
import {boxC} from '../arch/geom.js';
import {BufferGeometry,Color,Float32BufferAttribute,Mesh} from 'three/webgpu';
import {mortarFloorMaterial} from '../materials/mortar.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {zPlan} from './kerameikos-z-plan.js';

export const fittedPlots=[...quarterPlans,...forkPlots];
export const BED=.078,SILL=.017;
const REACH=.60,TREAD=.30,RISE=.27;

const roomCache=new WeakMap();
// Wings divided by their partitions, in the order of the plan.
export function roomsOf(p){
  if(roomCache.has(p))return roomCache.get(p);
  const rooms=[];
  p.wings.forEach((w,wing)=>{
    const [l,t,r,b]=w.rect,lines=w.partitions??[];
    const cuts=(k,a,z)=>[...new Set([a,...lines.filter(q=>q[k]===q[k+2]).map(q=>q[k]),z])].sort((x,y)=>x-y);
    const xs=cuts(0,l,r),zs=cuts(1,t,b),seen=new Set(),mid=(s,i)=>(s[i]+s[i+1])/2;
    const barred=(x,z,u,v)=>lines.some(([a,c,d,e])=>a===d?(x-a)*(u-a)<0&&z>c&&z<e:(z-c)*(v-c)<0&&x>a&&x<d);
    for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
      if(seen.has(i+','+j))continue;
      const queue=[[i,j]],cells=[];seen.add(i+','+j);
      while(queue.length){
        const [a,c]=queue.pop();cells.push([a,c]);
        for(const [m,n] of [[a+1,c],[a-1,c],[a,c+1],[a,c-1]]){
          if(m<0||n<0||m>xs.length-2||n>zs.length-2||seen.has(m+','+n)||barred(mid(xs,a),mid(zs,c),mid(xs,m),mid(zs,n)))continue;
          seen.add(m+','+n);queue.push([m,n]);
        }
      }
      const x=cells.flatMap(c=>[xs[c[0]],xs[c[0]+1]]),z=cells.flatMap(c=>[zs[c[1]],zs[c[1]+1]]);
      rooms.push({wing,rect:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]});
    }
  });
  roomCache.set(p,rooms);
  return rooms;
}
const inside=([l,t,r,b],u,v)=>u>=l&&u<=r&&v>=t&&v<=b;
export const roomAt=(p,u,v)=>roomsOf(p).findIndex(r=>inside(r.rect,u,v));

const partitionWidth=p=>p.inner??(p.id==='agora-strategeion'?.43:.33);
const wallWidth=(p,wing,side)=>p.outer??(p.id==='agora-industrial-b'&&wing===0&&side===1?.5:.45);
// Every door that leads into a room: middle, normal, width, wall thickness.
export function roomDoors(p){
  if(p.doors)return p.doors;
  const out=[];
  for(const [i,w] of p.wings.entries()){
    const [l,t,r,b]=w.rect;
    for(const [side,s,width] of w.doors){
      const at=[[l+s,t],[r,t+s],[r-s,b],[l,b-s]][side];
      out.push({at,n:side%2?[1,0]:[0,1],width,T:wallWidth(p,i,side)});
    }
    for(const [x,z,u,v,door] of w.partitions??[])if(door!==undefined)
      out.push({at:x===u?[x,door]:[door,z],n:x===u?[1,0]:[0,1],width:.92,T:partitionWidth(p)});
  }
  return out;
}

// Heights in the frame of `grade`, which gives the natural ground at u,v.
export function planFloors(p,grade){
  const rooms=roomsOf(p),levels=rooms.map(()=>null);
  const doors=roomDoors(p).map(d=>{
    const point=(k,s=0)=>[d.at[0]+d.n[0]*k+d.n[1]*s,d.at[1]+d.n[1]*k+d.n[0]*s];
    return {...d,point,rooms:[-1,1].map(k=>roomAt(p,...point(k*REACH)))};
  });
  const out=(d,k)=>Math.max(grade(...d.point(k*REACH)),grade(...d.point(k*.34)));
  if(p.raised)rooms.forEach(({rect:[l,t,r,b]},i)=>{
    let top=-Infinity;
    for(let j=0;j<=12;j++)for(let k=0;k<=12;k++)top=Math.max(top,grade(l+(r-l)*j/12,t+(b-t)*k/12));
    levels[i]=top+p.raised([l,t,r,b]);
  });
  // Otherwise a room lies at the threshold of the door that leads out of doors.
  else rooms.forEach((room,i)=>{
    const at=[];
    for(const d of doors)d.rooms.forEach((r,k)=>{if(r===i&&d.rooms[1-k]<0)at.push(out(d,k?-1:1)+BED)});
    const [l,,r,b]=room.rect;
    if(p.wings[room.wing].openSide===2)for(let k=0;k<=4;k++)at.push(grade(l+(r-l)*k/4,b+.3)+BED);
    if(at.length)levels[i]=(Math.min(...at)+Math.max(...at))/2;
  });
  // An inner room follows its neighbour, a step up or down where the hill asks.
  for(let turn=0;turn<rooms.length;turn++)for(const d of doors)for(const k of [0,1]){
    const i=d.rooms[k],j=d.rooms[1-k];
    if(i<0||j<0||levels[i]!==null||levels[j]===null)continue;
    const own=grade(...d.point((k?1:-1)*REACH))+BED,by=own-levels[j];
    levels[i]=levels[j]+(Math.abs(by)<.2?0:Math.max(-.34,Math.min(.34,by)));
  }
  rooms.forEach((room,i)=>{const [l,t,r,b]=room.rect;levels[i]??=grade((l+r)/2,(t+b)/2)+BED});
  const steps=[];
  for(const d of doors){
    const side=k=>d.rooms[k]<0?out(d,k?1:-1):levels[d.rooms[k]];
    const low=[side(0),side(1)];
    d.foot=Math.max(...d.rooms.map((r,k)=>r<0?low[k]+BED+SILL:levels[r]+SILL));
    d.base=Math.min(...low)-.15;
    for(const k of [0,1]){
      const drop=d.foot-low[k],n=Math.max(0,Math.ceil(drop/RISE)-1);
      for(let i=1;i<=n;i++){
        const a=(k?1:-1)*(d.T/2+(i-1)*TREAD-.01),b=(k?1:-1)*(d.T/2+i*TREAD),half=d.width/2+.09;
        const [p0,p1]=[d.point(a,-half),d.point(b,half)];
        steps.push({rect:[Math.min(p0[0],p1[0]),Math.min(p0[1],p1[1]),Math.max(p0[0],p1[0]),Math.max(p0[1],p1[1])],
          top:d.foot-drop*i/(n+1),base:low[k]-.25,room:d.rooms[k]});
      }
    }
  }
  return {rooms,levels,doors,steps};
}

// The natural earth outside, the finished floor within.
export const floorHeight=(p,plan,grade)=>(u,v)=>{
  const i=roomAt(p,u,v);
  return i<0?grade(u,v)+BED:plan.levels[i];
};

const world=new WeakMap();
const frames=[...fittedPlots,zPlan].filter(p=>p.wings.length).map(p=>{
  const x=p.wings.flatMap(w=>[w.rect[0],w.rect[2]]),z=p.wings.flatMap(w=>[w.rect[1],w.rect[3]]);
  // Room for the steps outside the doors.
  return {p,c:Math.cos(p.rotY),s:Math.sin(p.rotY),box:[Math.min(...x)-1.2,Math.min(...z)-1.2,Math.max(...x)+1.2,Math.max(...z)+1.2]};
});
// Asked for every foot, wheel and tuft in every frame. A round reach in a plain
// list turns nearly all of them away without looking at a plan.
const reach=new Float64Array(3*frames.length);
frames.forEach(({p,c,s,box:[l,t,r,b]},i)=>{const u=(l+r)/2,v=(t+b)/2;reach.set([p.origin[0]+u*c+v*s,p.origin[1]-u*s+v*c,((r-l)**2+(b-t)**2)/4+.01],3*i)});
// Which houses can reach into a square of sixteen metres. Most squares have none.
const LEFT=-768,TOP=-752,SQUARE=16,WIDE=40,squares=Array.from({length:WIDE*WIDE},()=>null);
for(let q=0;q<frames.length;q++){
  const x=reach[3*q],z=reach[3*q+1],r=Math.sqrt(reach[3*q+2])+.01,to=(v,o)=>Math.max(0,Math.min(WIDE-1,Math.floor((v-o)/SQUARE)));
  for(let j=to(z-r,TOP);j<=to(z+r,TOP);j++)for(let i=to(x-r,LEFT);i<=to(x+r,LEFT);i++)(squares[j*WIDE+i]??=[]).push(q);
}
// The same floors, sills and steps in the world, for feet. Null elsewhere.
export function quarterFloor(x,z,ground){
  if(x< -760||x> -150||z< -740||z> -120)return null;
  const near=squares[Math.floor((z-TOP)/SQUARE)*WIDE+Math.floor((x-LEFT)/SQUARE)];if(near===null)return null;
  for(let n=0;n<near.length;n++){
    const q=near[n],ax=x-reach[3*q],az=z-reach[3*q+1];if(ax*ax+az*az>reach[3*q+2])continue;
    const {p,c,s,box}=frames[q],dx=x-p.origin[0],dz=z-p.origin[1],u=dx*c-dz*s,v=dx*s+dz*c;
    if(!inside(box,u,v))continue;
    if(!world.has(ground))world.set(ground,new Map());
    const plans=world.get(ground);
    if(!plans.has(p))plans.set(p,planFloors(p,(a,b)=>ground(...quarterPoint(p,a,b))));
    const plan=plans.get(p);
    for(const d of plan.doors){
      const a=(u-d.at[0])*d.n[0]+(v-d.at[1])*d.n[1],b=(u-d.at[0])*d.n[1]+(v-d.at[1])*d.n[0];
      if(Math.abs(a)<=d.T/2+.052&&Math.abs(b)<=d.width/2+.02)return d.foot;
    }
    for(const t of plan.steps)if(inside(t.rect,u,v))return t.room<0?Math.max(t.top,ground(x,z)):t.top;
    const i=roomAt(p,u,v);
    if(i>=0)return plan.levels[i];
  }
  return null;
}
// The drawn soil is opened beneath the rooms, to the middle of their walls.
export const quarterHoles=()=>frames.filter(f=>!f.p.raised).flatMap(({p})=>p.wings.map(({rect:[l,t,r,b]})=>
  [[l,t],[r,t],[r,b],[l,b]].map(q=>quarterPoint(p,...q))));

// What each floor is made of, room by room. Mortar where people dined, sat or
// wove; flags where water was used; swept clay in stores, shops and workshops.
const finishes={
  'agora-industrial-a':['clay','lime'],
  'agora-industrial-b':['flags','lime','clay','lime'],
  'agora-industrial-e':['lime'],
  'agora-industrial-k':['flags','lime','lime'],
  'agora-industrial-l':['lime'],
  'agora-ne-west':['flags','clay','clay','lime'],
  'agora-ne-east':['flags','flags','clay','clay','lime','lime','lime'],
  'agora-mikion':['flags','lime','clay'],
  'agora-corner-house':['lime'],
  'agora-strategeion':['lime','lime','lime','lime','lime','clay'],
  'east-z2':['clay','lime','flags','clay','lime','lime','lime','lime','lime','clay','clay','lime'],
  'agora-fork-yard':['lime','flags'],'agora-fork-south':['flags','lime','clay'],
};
export const finishOf=(p,i)=>finishes[p.id]?.[i]??'clay';
// How richly the walls of each room were done, 1 bare to 4 the best, in the same
// order (briefs/GRAND-HOUSES.md). CONJECTURE throughout, by the use of the room.
const ranks={
  'agora-industrial-a':[1,2],'agora-industrial-b':[1,3,1,2],'agora-industrial-e':[2],
  'agora-industrial-k':[1,2,3],'agora-industrial-l':[2],
  'agora-ne-west':[1,1,4,2],'agora-ne-east':[1,1,4,1,2,3,2],
  'agora-mikion':[1,2,1],'agora-corner-house':[2],
  'agora-strategeion':[3,2,2,2,2,1],
  'east-z2':[4,3,1,1,2,2,2,3,2,1,1,2],
  'agora-fork-yard':[2,1],'agora-fork-south':[1,2,1],
};
export const rankOf=(p,i)=>ranks[p.id]?.[i]??1;

const lime=new Color(0xb9a585),clay=new Color(0xb98c67),bed=new Color(0x8e7d63);
// Wall faces of a room that carry plaster: [from, to, inward normal, openings].
function sides(p,room,doors){
  const [l,t,r,b]=room.rect,wing=p.wings[room.wing],lines=wing.partitions??[],on=(a,c)=>Math.abs(a-c)<.051;
  return [[0,[l,t],[r,t],[0,1]],[1,[r,t],[r,b],[-1,0]],[2,[l,b],[r,b],[0,-1]],[3,[l,t],[l,b],[1,0]]].flatMap(([side,a,c,n])=>{
    const k=side%2?0:1,line=a[k],outer=on(line,wing.rect[[1,2,3,0][side]]);
    if(outer&&wing.openSide===side)return [];
    const T=outer?wallWidth(p,room.wing,side):lines.some(q=>q[k]===q[k+2]&&on(q[k],line))?partitionWidth(p):.45;
    const cuts=doors.filter(d=>d.n[k]&&on(d.at[k],line)&&d.at[1-k]>a[1-k]&&d.at[1-k]<c[1-k]);
    return [{a,c,n,k,half:T/2,cuts,wash:(outer?wing.wash:0)??0}];
  });
}

// Floors, a small fillet along the foot of each wall, plaster down to it,
// and the treads. `top` gives the height of the walls of a wing.
export function finishRooms(p,plan,parts,top){
  const at=[],norm=[],rgb=[],coat=[];
  const put=(q,n,c,k,w=0)=>{for(const i of [0,1,2,0,2,3]){at.push(...q[i]);norm.push(...n);rgb.push(c.r,c.g,c.b);coat.push(k,w)}};
  const plaster=parts['mudbrick-plaster'],stone=parts.fieldstone,dressed=parts['ashlar-poros'],random=mulberry32(5100+p.id.length*131);
  plan.rooms.forEach((room,i)=>{
    const [l,t,r,b]=room.rect,y=plan.levels[i],kind=finishOf(p,i),high=top[room.wing];
    const paint=kind==='clay'?clay:kind==='lime'?lime:bed,made=kind==='clay'?0:1,down=kind==='flags'?.012:0;
    // Under the walls on every side, so that no joint can open.
    put([[l,y-down,t],[l,y-down,b],[r,y-down,b],[r,y-down,t]],[0,1,0],paint,made);
    if(kind==='flags')for(let z=t+.16;z<b-.16;){
      const deep=Math.min(.42+.20*random(),b-.16-z),d=b-.16-z-deep<.2?b-.16-z:deep;
      for(let x=l+.16;x<r-.16;){
        const wide=.46+.42*random(),w=r-.16-x-wide<.25?r-.16-x:wide,shade=.86+.26*random();
        boxC(stone,x+w/2,y-.03,z+d/2,w-.014,.06,d-.014,.006,[shade,0,0,0]);
        x+=w;
      }
      z+=d;
    }
    for(const {a,c,n,k,half,cuts,wash} of sides(p,room,plan.doors)){
      const L=c[1-k]-a[1-k],spans=[];let from=.12;
      for(const d of [...cuts].sort((m,q)=>m.at[1-k]-q.at[1-k])){
        const s=d.at[1-k]-a[1-k];spans.push([from,s-d.width/2]);from=s+d.width/2;
        lining(s-d.width/2,s+d.width/2,d.foot+2.11,high);
      }
      spans.push([from,L-.12]);
      function point(s,off,h){const q=[a[0]+n[0]*(half+off),h,a[1]+n[1]*(half+off)];q[k?0:2]+=s;return q}
      // Facing the room, whichever way the wall runs.
      function face(q,normal,emit){
        const u=q[1].map((v,m)=>v-q[0][m]),w=q[3].map((v,m)=>v-q[0][m]);
        const turn=(u[1]*w[2]-u[2]*w[1])*normal[0]+(u[2]*w[0]-u[0]*w[2])*normal[1]+(u[0]*w[1]-u[1]*w[0])*normal[2];
        emit(turn>0?q:[q[0],q[3],q[2],q[1]]);
      }
      function lining(s0,s1,low,up){
        const tone=[.965,wash+1,0,0],skin=q=>plaster.quadP(...q,tone);
        face([point(s0,.004,low),point(s1,.004,low),point(s1,.004,up),point(s0,.004,up)],[n[0],0,n[1]],skin);
        const along=k?[1,0,0]:[0,0,1];
        for(const [s,e] of [[s0,-1],[s1,1]])face([point(s,-.02,low),point(s,.004,low),point(s,.004,up),point(s,-.02,up)],along.map(v=>v*e),skin);
      }
      for(const [s0,s1] of spans){
        if(s1-s0<.03)continue;
        lining(s0,s1,y-.03,high);
        const m=Math.SQRT1_2;
        face([point(s0,.012,y+.052),point(s1,.012,y+.052),point(s1,.062,y+.001),point(s0,.062,y+.001)],[n[0]*m,m,n[1]*m],q=>put(q,[n[0]*m,m,n[1]*m],paint,made,.3));
      }
    }
    // The open side of a shed ends in a kerb.
    if(p.wings[room.wing].openSide===2)boxC(dressed,(l+r)/2,y-.29,b,r-l,.6,.34,.012,[.92,0,0,0]);
  });
  for(const {rect:[l,t,r,b],top:y,base} of plan.steps)
    boxC(dressed,(l+r)/2,(y+base)/2,(t+b)/2,r-l,y-base,b-t,.012,[.9+.1*random(),0,0,0]);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(at,3));g.setAttribute('normal',new Float32BufferAttribute(norm,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));g.setAttribute('coat',new Float32BufferAttribute(coat,2));
  ensureStoneUV(g);
  const mesh=new Mesh(g,mortarFloorMaterial());
  mesh.name=p.id+':floors';mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;
  mesh.userData.interpretation='Levels, steps, mortar and flags conjectural; clay floors, and the walls, excavated.';
  return mesh;
}
