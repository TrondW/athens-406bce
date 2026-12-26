// What closes a laid-out quarter: yard walls along the street wherever no
// house stands. Each is one wall of plastered mudbrick on a rubble socle that
// follows the slope, with worn corners and a row of tiles against the rain.
import {declareFinish} from '../materials/finish.js';
import {BufferGeometry,Color,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {cityPlan,lowWall} from './city-plan.js';
import {buildCourt,finish,quarterParts,wall,washes,tints} from './agora-quarters.js';
import {sitePlan} from './lost-sites.js';
import {MeshBuilder} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {buildSocle} from './house-socle.js';
import {declareRole} from '../core/roles.js';
import {homeWall} from '../world/home-site.js';

// Distance along the yard wall from p to q to the middle of its gate, or null.
// A gate opens on a yard: where a house stands behind the middle of the wall it
// moves along to the next bay, and a wall with houses all along it has none.
let housesOf;
const gates=new Map();
export function gateAt(p,q,low){
  const length=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(length/5.5));
  if(low||length/n<=3.2)return null;
  const key=p.join()+'/'+q.join();
  if(gates.has(key))return gates.get(key);
  // `w` and `d` of a lot are half its house.
  housesOf??=cityPlan().lots.map(l=>({x:l.x,z:l.z,c:Math.cos(l.yaw),s:Math.sin(l.yaw),w:l.w+.1,d:l.d+.1,r:Math.hypot(l.w,l.d)}));
  const u=[(q[0]-p[0])/length,(q[1]-p[1])/length],near=housesOf.filter(l=>Math.hypot(l.x-(p[0]+q[0])/2,l.z-(p[1]+q[1])/2)<length/2+l.r+2);
  const shut=s=>[-GATE/2,0,GATE/2].some(t=>[-1.5,-.9,.9,1.5].some(o=>{
    const x=p[0]+u[0]*(s+t)-u[1]*o,z=p[1]+u[1]*(s+t)+u[0]*o;
    return near.some(l=>Math.abs((x-l.x)*l.c-(z-l.z)*l.s)<l.w&&Math.abs((x-l.x)*l.s+(z-l.z)*l.c)<l.d);
  }));
  const middle=((n>>1)+.5)*length/n,bays=Array.from({length:n},(_,k)=>(k+.5)*length/n).sort((a,b)=>Math.abs(a-middle)-Math.abs(b-middle));
  const gate=bays.find(s=>!shut(s))??null;
  gates.set(key,gate);
  return gate;
}
const GATE=1.18,PIER=.42;
// One stretch without a gate, from s=a to s=b along the wall.
function stretch(parts,line,random,a,b,{T,high,socle,colour,wash,dado,low,under=[0,0]}){
  const clay=parts['mudbrick-plaster'],stone=parts.fieldstone,cap=parts.terracotta,tile=parts.tiles,L=b-a;
  if(L<.05)return;
  // Rubble courses follow the ground, so no step shows at the foot.
  for(let s=a;s<b-.01;){
    const e=b-s<3.4?b:s+2.4;
    buildSocle({min:[s,-line.sink,-T/2-.012],max:[e,socle,T/2+.013]},random,(p,q,r,k,edge)=>{
      const f=v=>[v.x,v.y+line(v.x),v.z];
      stone.triP(f(p),f(q),f(r),[.83+.25*k-.13*edge,0,0,0]);
    });
    s=e;
  }
  // Hand-laid plaster: the face wanders a little, the top edge is round.
  const phase=random()*9,h=T/2-.018,bow=s=>.011*Math.sin(s*1.7+phase)+.008*Math.sin(s*.61+2*phase);
  const top=s=>high+.030*Math.sin(s*.83+phase)+.018*Math.sin(s*2.3+phase);
  const ring=s=>{
    const y=line(s),t=y+top(s),d=y+(dado?socle+.62+.012*Math.sin(s*3.1):socle+.4),w=bow(s);
    return [[h+w,y+socle-.02],[h+w*.8,d],[h+w,t-.07],[h-.035+w,t-.018],[h-.10,t],[-h+.10,t],[-h+.035-w,t-.018],[-h-w,t-.07],[-h-w*.8,d],[-h-w,y+socle-.02]].map(([z,y])=>[s,y,z]);
  };
  const n=Math.max(1,Math.ceil(L/.8));
  let last=ring(a);
  const paint=[colour,wash,0,0],band=[colour,dado||wash,0,0];
  for(let i=1;i<=n;i++){
    const next=ring(a+L*i/n);
    for(let j=0;j<9;j++)clay.quadP(last[j],next[j],next[j+1],last[j+1],j===0||j===8?band:paint);
    last=next;
  }
  // The short end carries the painted band as well as the faces beside it (B254).
  for(const [r,out] of [[ring(a),-1],[last,1]])for(const [o,j,k] of [[0,1,8],[0,8,9],...[2,3,4,5,6,7].map(j=>[1,j,j+1])])
    out>0?clay.triP(r[o],r[k],r[j],o?paint:band):clay.triP(r[o],r[j],r[k],o?paint:band);
  if(low)return;
  // One plain ridge seen from afar, with single tiles over it near the walker.
  for(let i=0;i<n;i++){
    const s=a+L*i/n,e=a+L*(i+1)/n,y=line(s)+top(s),t=line(e)+top(e),w=T/2+.07,k=[.94+.08*random(),0,0,0];
    cap.quadP([s,y-.045,w],[e,t-.045,w],[e,t+.066,0],[s,y+.066,0],k);
    cap.quadP([e,t-.045,-w],[s,y-.045,-w],[s,y+.066,0],[e,t+.066,0],k);
    const v=T/2-.06;
    cap.quadP([s,y-.045,w],[s,y-.03,v],[e,t-.03,v],[e,t-.045,w],k);
    cap.quadP([e,t-.045,-w],[e,t-.03,-v],[s,y-.03,-v],[s,y-.045,-w],k);
  }
  // Fired cover tiles laid across the wall. Each is bent a little over the
  // ridge, tucks one edge under its neighbour and shows the thick other one.
  const HALF=[[1,-.028],[.55,.036],[0,.078]];
  // At a corner the last ones tuck under the hipped tile instead of crossing those of the other wall.
  for(let s=a+.02+under[0];s<b-.12-under[1];s+=.27){
    const y=line(s+.13)+top(s+.13)+.004,lift=line(s+.26)+top(s+.26)-line(s)-top(s),tone=.78+.36*random(),k=[tone,0,0,0],dark=[tone*.62,0,0,0],o=.010*random(),w=T/2+.075+.02*random(),skew=.016*(random()-.5);
    const p=(u,z,v)=>[s+u+skew*z/w,y+(u-.13)*lift/.26+v+o+(u>.2?.013:-.004),z];
    for(const q of [1,-1]){
      const quad=(m,g,A,B,C,D)=>q>0?m.quadP(A,B,C,D,g):m.quadP(B,A,D,C,g);
      for(let c=1;c<3;c++){
        const [e,v]=HALF[c-1],[f,h]=HALF[c],z=q*w*e,n=q*w*f;
        quad(tile,k,p(-.012,z,v),p(.283,z,v),p(.283,n,h),p(-.012,n,h));
        quad(tile,dark,p(.283,z,v-.024),p(.283,n,h-.024),p(.283,n,h),p(.283,z,v));
      }
      const z=q*w,v=HALF[0][1];
      quad(tile,k,p(-.012,z,v-.024),p(.283,z,v-.024),p(.283,z,v),p(-.012,z,v));
      // The eave seen from below, back to the plaster. Without it the lip hangs in the air.
      const r=q*(T/2-.06);
      quad(tile,dark,p(-.012,r,-.044),p(.283,r,-.044),p(.283,z,v-.024),p(-.012,z,v-.024));
      if(s<a+.03+under[0])quad(tile,k,p(-.012,0,-.05),p(-.012,z,-.052),p(-.012,z,v),p(-.012,0,.078));
    }
  }
}
// Where two walls meet, a hipped tile covers the crossing of their ridges.
function cornerTile(parts,line,random,s,{T,high}){
  const tile=parts.tiles,y=line(s)+high+.045,w=T/2+.115,k=[.84+.24*random(),0,0,0],dark=[k[0]*.62,0,0,0];
  const ring=(r,v)=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([u,z])=>[s+u,y+v,z]);
  const low=ring(w,-.040),lip=ring(w,-.012),mid=ring(w*.5,.062),peak=[s,y+.105,0];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    tile.quadP(low[j],low[i],lip[i],lip[j],k);tile.quadP(lip[j],lip[i],mid[i],mid[j],k);tile.triP(mid[j],mid[i],peak,k);
  }
  tile.quadP(low[0],low[1],low[2],low[3],dark);
}
// The line a mason stretches along the ground: even over some six metres, so
// that the wall does not wave with every hollow. `sink` is how far the footing
// has to go down below it to stand in the earth at every point, on both faces.
function groundLine(grade,[x,z,u,v],length){
  const n=Math.max(1,Math.ceil(length/1.5)),raw=Array.from({length:n+1},(_,i)=>grade(x+(u-x)*i/n,z+(v-z)*i/n));
  const even=a=>a.map((y,i)=>i&&i<n?(a[i-1]+2*y+a[i+1])/4:y);
  let soft=raw;
  for(let k=0;k<4;k++)soft=even(soft).map((y,i)=>Math.max(y,raw[i]-.16));
  const line=s=>{const t=Math.min(n-1e-6,Math.max(0,s/length*n)),i=Math.floor(t);return soft[i]+(soft[i+1]-soft[i])*(t-i)};
  const c=(u-x)/length,d=(v-z)/length;
  line.sink=.34;
  for(let i=0,m=Math.ceil(length/.7);i<=m;i++)for(const o of [-.24,.24]){
    const s=length*i/m;
    line.sink=Math.max(line.sink,line(s)-grade(x+c*s-d*o,z+d*s+c*o)+.18);
  }
  return line;
}
function yardWall(parts,grade,random,[x,z,u,v],{length,low,gate,grow,hip=[1,1],...options}){
  const line=groundLine(grade,[x,z,u,v],length);
  const T=low?.42:.43,[from,to]=[-grow[0],length+grow[1]];
  const run=(a,b)=>{
    for(const m of Object.values(parts))m.push().translate(x,0,z).rotateY(Math.atan2(z-v,u-x));
    const under=[[from,a,0],[to,b,1]].map(([end,s,k])=>end===s&&grow[k]>.05&&grow[k]<.27?grow[k]+.17:0);
    stretch(parts,line,random,a,b,{T,low,under,...options});
    // `grow` is longer than .05 only where another wall is met.
    if(!low)for(const [end,s,g,own] of [[from,0,grow[0],hip[0]],[to,length,grow[1],hip[1]]])if(own&&g>.05&&(end===a||end===b))cornerTile(parts,line,random,s,{T,...options});
    for(const m of Object.values(parts))m.pop();
  };
  if(gate===null)return run(from,to);
  const half=GATE/2+PIER,at=s=>[x+(u-x)*s/length,z+(v-z)*s/length];
  run(from,gate-half);run(gate+half,to);
  // The gate has piers of its own and a lintel a little over the wall.
  wall(parts,grade,random,[...at(gate-half),...at(gate+half)],[[half,GATE]],Math.max(line(gate-half),line(gate+half))+options.high+.24,{socle:options.socle,wash:options.wash,thickness:.52});
}

// The same walls beyond the reach of single stones and tiles: a socle, a
// washed face, a ridge and the dark of the gate, in one mesh for each cell.
export const FAR_WALL=65;
const ratio=k=>{const a=new Color(tints[k]),b=new Color(tints['mudbrick-plaster']);return [a.r/b.r,a.g/b.g,a.b/b.b]};
const socleTint=ratio('fieldstone'),ridgeTint=ratio('terracotta'),gateTint=ratio('timber');
function farWall(out,grade,ends,{length,low,gate,grow,socle,colour,wash,dado,high}){
  const [x,z,u,v]=ends,line=groundLine(grade,ends,length),T=.215;
  const dx=(u-x)/length,dz=(v-z)/length,at=(s,y,o)=>[x+dx*s-dz*o,y,z+dz*s+dx*o];
  const face=(a,b,c,d,n,tint)=>{
    for(const p of [a,b,c,a,c,d]){out.position.push(...p);out.normal.push(...n);out.color.push(...tint)}
  };
  const paint=washes[Math.max(0,wash-1)].map(k=>k*colour),band=dado?washes[dado-1].map(k=>k*colour):paint;
  const cuts=new Set([-grow[0],length+grow[1]]),n=Math.max(1,Math.round(length/5));
  for(let i=1;i<n;i++)cuts.add(length*i/n);
  if(gate!==null){
    for(const s of [...cuts])if(Math.abs(s-gate)<GATE/2+.3&&s>0&&s<length)cuts.delete(s);
    cuts.add(gate-GATE/2);cuts.add(gate+GATE/2);
  }
  const stops=[...cuts].sort((a,b)=>a-b);
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i],p=line(a),q=line(b),door=gate!==null&&Math.abs((a+b)/2-gate)<.01;
    const levels=door?[[-line.sink,high,gateTint]]:dado?[[-line.sink,socle,socleTint],[socle,socle+.62,band],[socle+.62,high,paint]]:[[-line.sink,socle,socleTint],[socle,high,paint]];
    for(const o of [T,-T])for(const [l,h,tint] of levels){
      const e=[at(a,p+l,o),at(b,q+l,o),at(b,q+h,o),at(a,p+h,o)];
      // The wall's own left is +o. Wind each face to look outward.
      const m=[-dz*Math.sign(o),0,dx*Math.sign(o)];
      o>0?face(...e,m,tint):face(e[1],e[0],e[3],e[2],m,tint);
    }
    if(low){
      face(at(a,p+high,T),at(b,q+high,T),at(b,q+high,-T),at(a,p+high,-T),[0,1,0],paint);
    }else for(const o of [T+.07,-T-.07]){
      const r=[at(a,p+high-.045,o),at(b,q+high-.045,o),at(b,q+high+.08,0),at(a,p+high+.08,0)];
      const m=[-dz*Math.sign(o)*.4,.917,dx*Math.sign(o)*.4];
      o>0?face(...r,m,ridgeTint):face(r[1],r[0],r[3],r[2],m,ridgeTint);
    }
  }
}

// Two blocks can each draw a wall along the same line. Where the smaller one
// runs beside a longer or taller one, within arm's reach, it is not built (B200).
function doubled(walls){
  const cells=new Map(),size=16,key=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
  const points=w=>{const n=Math.max(4,Math.ceil(w.length));return Array.from({length:n+1},(_,i)=>[w.a[0]+(w.c[0]-w.a[0])*i/n,w.a[1]+(w.c[1]-w.a[1])*i/n])};
  for(const w of walls)for(const k of new Set(points(w).flatMap(([x,z])=>[[-1.2,-1.2],[1.2,-1.2],[-1.2,1.2],[1.2,1.2]].map(([i,j])=>key(x+i,z+j)))))cells.has(k)?cells.get(k).push(w):cells.set(k,[w]);
  const beside=(x,z,o)=>{const u=(o.c[0]-o.a[0])/o.length,v=(o.c[1]-o.a[1])/o.length,t=(x-o.a[0])*u+(z-o.a[1])*v;return t>=0&&t<=o.length&&Math.abs((x-o.a[0])*v-(z-o.a[1])*u)<1.1};
  const lesser=(w,o)=>!!w.low!==!!o.low?!!w.low:w.length<o.length;
  for(const w of walls){
    if(w.gone)continue;
    const p=points(w),hidden=p.filter(([x,z])=>(cells.get(key(x,z))??[]).some(o=>o!==w&&!o.gone&&lesser(w,o)&&beside(x,z,o)&&Math.abs((w.c[0]-w.a[0])*(o.c[0]-o.a[0])+(w.c[1]-w.a[1])*(o.c[1]-o.a[1]))>.9*w.length*o.length));
    if(hidden.length>.6*p.length)w.gone=w.doubled=true;
  }
  return walls;
}
const yards=new WeakMap();
export function yardWalls(){
  const plan=cityPlan();
  if(yards.has(plan))return yards.get(plan);
  const walls=doubled(plan.blocks.flatMap(b=>{
    const list=(b.walls??[]).map(w=>[...w,lowWall(b,w)]).map(([a,c,low])=>({low,a,c,gone:homeWall(a,c),length:Math.hypot(c[0]-a[0],c[1]-a[1])})).filter(w=>w.length>.4);
    // Pieces of one wall, cut by a path or drawn in two strokes, are one man's
    // work: `paint` names the piece they all take their colours from.
    list.forEach((w,i)=>{
      const u=[(w.c[0]-w.a[0])/w.length,(w.c[1]-w.a[1])/w.length];
      const gap=o=>Math.min(...[o.a,o.c].flatMap(p=>[w.a,w.c].map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])))),bend=o=>Math.abs(((o.c[0]-o.a[0])*u[0]+(o.c[1]-o.a[1])*u[1])/o.length);
      // So are two walls that meet at a corner.
      const mate=list.slice(0,i).find(o=>gap(o)<.7||gap(o)<6&&[o.a,o.c].every(p=>Math.abs((p[0]-w.a[0])*u[1]-(p[1]-w.a[1])*u[0])<.35));
      w.paint=mate?.paint??Math.round(w.a[0]*10)*7919+Math.round(w.a[1]*10);
      w.gate=gateAt(w.a,w.c,w.low);
      // At a corner each wall runs on into the other, so that no notch stays open.
      w.hip=[1,1];
      w.grow=[[w.a,-1],[w.c,1]].map(([p,out],k)=>{
        const d=[u[0]*out,u[1]*out];
        return list.reduce((g,o)=>{
          if(o===w||bend(o)>.94)return g;
          const f=[(o.c[0]-o.a[0])/o.length,(o.c[1]-o.a[1])/o.length],e=[o.a,o.c].find(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.7);
          if(!e)return g;
          // One hipped tile for each corner: the first of the two walls lays it.
          if(!w.low&&!o.low&&list.indexOf(o)<i)w.hip[k]=0;
          const turn=d[0]*f[1]-d[1]*f[0],t=((e[0]-p[0])*f[1]-(e[1]-p[1])*f[0])/turn;
          return Math.max(g,Math.min(.9,t+.18/Math.abs(turn)));
        },.05);
      });
    });
    return list;
  }));
  yards.set(plan,walls);
  return walls;
}
// Wash, dado and height of a wall, the same for every piece of one man's work.
function wallLook({low,paint}){
  const random=mulberry32(paint>>>0),wash=[2,2,3,1,2,3,4,1][Math.floor(random()*8)],dado=!low&&random()<.52?[7,6,5,7][Math.floor(random()*4)]:0;
  return {low,wash,dado,socle:.40,colour:.919+.11*random(),high:(low?.94:2.0)+.2*random()};
}
/** The tiles of the wall from a to c, `s` metres along it, for whatever lies on them. */
export function wallTop(ground,w){
  const line=groundLine(ground,[...w.a,...w.c],w.length),{high}=wallLook(w);
  return s=>line(s)+high+.05;
}
// Same boxes for collisions, plants and footpaths.
export function yardBases(ground){
  return yardWalls().map(({a,c,length,low,gone},i)=>{
    const y=[a,c].map(p=>ground(...p));
    return {id:'yard-wall-'+(i+1),cx:(a[0]+c[0])/2,cz:(a[1]+c[1])/2,halfW:length/2,halfD:.24,
      rotY:Math.atan2(a[1]-c[1],c[0]-a[0]),minY:Math.min(...y)-.3,maxY:Math.max(...y)+(low?1.2:2.3),
      // The hero's house has walls of its own there (world/home-plot.js).
      // What is left of the old one lies deep in the ground.
      ...gone&&{collisionParts:[{cx:a[0],cz:a[1],halfW:.02,halfD:.02,rotY:0,minY:-99,maxY:-98}]}};
  });
}
// Everything drawn close up exists only near the walker. At this distance from
// the edge of a cell its stones and tiles are built, a little before they show,
// and they are freed again once well behind.
const BUILD=FAR_WALL+40,FREE=FAR_WALL+110,TILES=48;
// Beyond this the plain walls of sixteen cells are drawn as one mesh.
const QUILT=FAR_WALL+15,SPAN=4;
export function buildPlannedQuarters(ground,{stream=false}={}){
  const root=new Group(),cells=new Map();
  root.name='laid-out quarters';declareRole(root,{front:'own'});
  // One material of each kind for every cell, so the renderer need not
  // change state between two stretches of the same plaster.
  const shared=new Map();
  const share=mesh=>{
    const m=mesh.material;
    if(shared.has(m.name)){if(mesh.material!==shared.get(m.name))m.dispose();mesh.material=shared.get(m.name)}else shared.set(m.name,m);
  };
  share(new Mesh(undefined,declareFinish(new MeshStandardMaterial({name:'quarter-mudbrick-plaster',color:tints['mudbrick-plaster'],roughness:.92,vertexColors:true}),{kind:'plaster'})));
  for(const w of yardWalls()){
    const key=Math.floor(w.a[0]/64)+','+Math.floor(w.a[1]/64);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(w);
  }
  const loaded=[],patches=new Map();
  for(const [key,list] of cells){
    const group=new Group(),seed=4060+list.length*31+cells.size,random=mulberry32(seed);
    const [ox,oz]=list[0].a,base=ground(ox,oz),grade=(x,z)=>ground(x+ox,z+oz)-base;
    group.name='yard-walls:'+key;group.position.set(ox,base,oz);
    const far={position:[],normal:[],color:[]},walls=list.map(({a,c,length,low,paint,gone,gate,grow,hip})=>{
      const ends=[a[0]-ox,a[1]-oz,c[0]-ox,c[1]-oz];
      const look={length,gate,grow,hip,...wallLook({low,paint})};
      if(!gone)farWall(far,grade,ends,look);
      return {ends,look,gone};
    });
    const swap={cellKey:group.name,lodDistance:FAR_WALL,lodEverywhere:true,noMerge:true};
    const g=new BufferGeometry();
    for(const k of ['position','normal','color']){g.setAttribute(k,new Float32BufferAttribute(far[k],3));far[k]=null}
    ensureStoneUV(g);g.computeBoundingSphere();g.computeBoundingBox();
    const plain=new Mesh(g,shared.get('quarter-mudbrick-plaster'));
    plain.name=group.name+':far';
    plain.castShadow=plain.receiveShadow=plain.userData.castShadow=true;
    // The stones and tiles, in short steps.
    const detail=function*(){
      const parts=quarterParts(),tiles=new MeshBuilder(),random=mulberry32(seed^0x5f356495),made=[];
      for(const {ends,look,gone} of walls){yardWall(gone?{...quarterParts(),tiles:new MeshBuilder()}:{...parts,tiles},grade,random,ends,look);yield}
      const hold=new Group();hold.name=group.name;
      for(const [k,m] of Object.entries(parts))if(!m.empty){
        finish(hold,{[k]:m},random);yield;
      }
      for(const m of hold.children){share(m);Object.assign(m.userData,swap,{isNeighborhoodFull:true});made.push(m)}
      const fine=new Group();fine.name=group.name+':tiles';
      if(!tiles.empty)finish(fine,{terracotta:tiles},random);
      for(const m of fine.children){
        m.userData.streetDetailMaxDist=TILES;m.castShadow=m.userData.castShadow=false;m.userData.noMerge=true;m.userData.lodEverywhere=true;share(m);made.push(m);
      }
      return made;
    };
    if(stream){
      plain.userData.noMerge=true;
      const c=g.boundingSphere,r=Math.hypot(g.boundingBox.max.x-g.boundingBox.min.x,g.boundingBox.max.z-g.boundingBox.min.z)/2;
      const cell={key:group.name,group,plain,detail,x:c.center.x+ox,y:c.center.y+base,z:c.center.z+oz,r,made:null};
      loaded.push(cell);
      const patch=key.split(',').map(k=>Math.floor(k/SPAN)).join();
      if(!patches.has(patch))patches.set(patch,[]);
      patches.get(patch).push(cell);
    }else{
      const work=detail();let step;do step=work.next();while(!step.done);
      plain.visible=false;Object.assign(plain.userData,swap,{isNeighborhoodLod:true});
      if(step.value.length)group.add(...step.value);
    }
    group.add(plain);
    root.add(group);
  }
  if(stream)root.userData.stream=yardStream(loaded,[...patches].filter(([,cells])=>cells.length>1).map(([key,cells])=>quilt(root,key,cells)));
  for(const [i,s] of cityPlan().sites.entries())if(s.wings.length||s.edges.length){
    const group=buildCourt({...sitePlan(s),yard:{socle:.5,wash:1+i%3}},ground,mulberry32(80627+i));
    Object.assign(group.userData,{conjectural:true,lostPlaceId:s.id});
    root.add(group);
  }
  return root;
}


// The same corners with the same colours, moved to one common origin.
function quilt(root,key,cells){
  const g=new BufferGeometry(),o=cells[0].group.position,first=cells[0].plain.geometry;
  for(const [name,like] of Object.entries(first.attributes)){
    const size=like.itemSize,whole=new Float32Array(size*cells.reduce((n,c)=>n+c.plain.geometry.attributes.position.count,0));
    let at=0;
    for(const {plain,group} of cells){
      const a=plain.geometry.attributes[name],p=group.position;
      for(let i=0;i<a.count;i++)for(let k=0;k<size;k++)
        whole[at++]=a.getComponent(i,k)+(name==='position'?k===0?p.x-o.x:k===1?p.y-o.y:p.z-o.z:0);
    }
    g.setAttribute(name,new Float32BufferAttribute(whole,size));
  }
  g.computeBoundingSphere();g.computeBoundingBox();
  const mesh=new Mesh(g,cells[0].plain.material);
  mesh.name='yard-quilt:'+key;mesh.position.copy(o);mesh.visible=false;
  mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
  mesh.userData.noMerge=true;declareRole(mesh,{front:'none'});
  root.add(mesh);
  return {mesh,cells,far:false};
}

function yardStream(cells,quilts=[]){
  const free=c=>{
    for(const m of c.made){c.group.remove(m);m.geometry.dispose()}
    c.made=null;c.fit=false;c.plain.visible=true;
  };
  return {
    cells,quilts,reach:1,
    // Whether the renderer can draw this mesh now. A new kind of stone waits for its shader (src/core/late-shaders.js).
    drawable:()=>true,
    scan(x,z,want){
      for(const c of cells){
        const d=Math.hypot(x-c.x,z-c.z)-c.r;
        if(c.made){if(d>FREE*this.reach)free(c);continue}
        if(d<BUILD*this.reach)want(c.key,d,function*(){
          const made=yield* c.detail();
          for(const m of made){m.visible=false;m.userData.selfStreamed=true;c.group.add(m)}
          c.made=made;
        });
      }
    },
    // Swap by distance from the eye, height included. `reach` widens it for film.
    show(x,y,z){
      const {reach}=this;
      for(const c of cells)if(c.made){
        const d=Math.hypot(Math.max(0,Math.hypot(x-c.x,z-c.z)-c.r),Math.max(0,y-c.y-6));
        // The plain wall stands until every part of the fine one can be drawn: plaster without its stone foot would hover.
        // What still waits is shown to the renderer, which prepares it. This begins some way before the swap.
        if(!c.fit){
          const waiting=c.made.filter(m=>!this.drawable(m));
          if(waiting.length){c.plain.visible=true;for(const m of c.made)m.visible=waiting.includes(m);continue}
          c.fit=true;
        }
        c.plain.visible=!(d<=FAR_WALL*reach);
        for(const m of c.made)m.visible=!c.plain.visible&&(m.userData.streetDetailMaxDist===undefined||d<=TILES*reach);
      }
      for(const q of quilts){
        const far=q.cells.every(c=>Math.hypot(Math.max(0,Math.hypot(x-c.x,z-c.z)-c.r),Math.max(0,y-c.y-6))>QUILT*reach);
        if(!far&&!q.far)continue;
        q.far=q.mesh.visible=far;
        for(const c of q.cells){
          if(far){c.plain.visible=false;if(c.made)for(const m of c.made)m.visible=false}
          else if(!c.made)c.plain.visible=true;
        }
      }
    },
  };
}
