// What closes a laid-out quarter: yard walls along the street wherever no
// house stands. Each is one wall of plastered mudbrick on a rubble socle that
// follows the slope, with worn corners and a row of tiles against the rain.
import {Group} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {cityPlan} from './city-plan.js';
import {buildCourt,finish,quarterParts,wall} from './agora-quarters.js';
import {sitePlan} from './lost-sites.js';
import {MeshBuilder} from '../arch/geom.js';
import {buildSocle} from './house-socle.js';

// Distance along a yard wall to the middle of its gate, or null.
export function gateAt(length,low){
  const n=Math.max(1,Math.round(length/5.5));
  return !low&&length/n>3.2?((n>>1)+.5)*length/n:null;
}
const GATE=1.18,PIER=.42;
// One stretch without a gate, from s=a to s=b along the wall.
function stretch(parts,line,random,a,b,{T,high,socle,colour,wash,dado,low}){
  const clay=parts['mudbrick-plaster'],stone=parts.fieldstone,cap=parts.terracotta,tile=parts.tiles,L=b-a;
  if(L<.05)return;
  // Rubble courses follow the ground, so no step shows at the foot.
  for(let s=a;s<b-.01;){
    const e=b-s<3.4?b:s+2.4;
    buildSocle({min:[s,-.34,-T/2-.012],max:[e,socle,T/2+.013]},random,(p,q,r,k,edge)=>{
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
  for(const [r,out] of [[ring(a),-1],[last,1]])for(let j=1;j<9;j++)out>0?clay.triP(r[0],r[j+1],r[j],paint):clay.triP(r[0],r[j],r[j+1],paint);
  if(low)return;
  // One plain ridge seen from afar, with single tiles over it near the walker.
  for(let i=0;i<n;i++){
    const s=a+L*i/n,e=a+L*(i+1)/n,y=line(s)+top(s),t=line(e)+top(e),w=T/2+.07,k=[.94+.08*random(),0,0,0];
    cap.quadP([s,y-.045,w],[e,t-.045,w],[e,t+.066,0],[s,y+.066,0],k);
    cap.quadP([e,t-.045,-w],[s,y-.045,-w],[s,y+.066,0],[e,t+.066,0],k);
  }
  // Cover tiles laid across the wall, each with a slight tilt of its own.
  for(let s=a+.02;s<b-.12;s+=.27){
    const y=line(s+.13)+top(s+.13)+.002,lift=line(s+.26)+top(s+.26)-line(s)-top(s),k=[.80+.34*random(),0,0,0],o=.012*random(),w=T/2+.075+.02*random();
    const p=(u,z,v)=>[s+u,y+(u-.13)*lift/.26+v+o,z];
    for(const [z,q] of [[w,-1],[-w,1]]){
      const e=[p(-.01,z,-.028),p(.285,z,-.022),p(.285,0,.081),p(-.01,0,.075)],d=[p(-.01,z,-.052),p(.285,z,-.046)];
      if(q<0){tile.quadP(...e,k);tile.quadP(d[0],d[1],e[1],e[0],k)}else{tile.quadP(e[1],e[0],e[3],e[2],k);tile.quadP(d[1],d[0],e[0],e[1],k)}
    }
    if(s+.27>=b-.12)tile.quadP(p(.285,w,-.044),p(.285,-w,-.044),p(.285,0,.081),p(.285,0,.081),k);
    if(s<a+.03)tile.quadP(p(0,-w,-.05),p(0,w,-.05),p(0,0,.075),p(0,0,.075),k);
  }
}
function yardWall(parts,grade,random,[x,z,u,v],{length,low,...options}){
  // The line of the ground, smoothed over a few metres.
  const n=Math.max(1,Math.ceil(length/1.5)),raw=Array.from({length:n+1},(_,i)=>grade(x+(u-x)*i/n,z+(v-z)*i/n));
  const soft=raw.map((y,i)=>i&&i<n?(raw[i-1]+2*y+raw[i+1])/4:y);
  const line=s=>{const t=Math.min(n-1e-6,Math.max(0,s/length*n)),i=Math.floor(t);return soft[i]+(soft[i+1]-soft[i])*(t-i)};
  const gate=gateAt(length,low),T=low?.42:.43;
  const run=(a,b)=>{
    for(const m of Object.values(parts))m.push().translate(x,0,z).rotateY(Math.atan2(z-v,u-x));
    stretch(parts,line,random,a,b,{T,low,...options});
    for(const m of Object.values(parts))m.pop();
  };
  if(gate===null)return run(-.05,length+.05);
  const half=GATE/2+PIER,at=s=>[x+(u-x)*s/length,z+(v-z)*s/length];
  run(-.05,gate-half);run(gate+half,length+.05);
  // The gate has piers of its own and a lintel a little over the wall.
  wall(parts,grade,random,[...at(gate-half),...at(gate+half)],[[half,GATE]],Math.max(line(gate-half),line(gate+half))+options.high+.24,{socle:options.socle,wash:options.wash,thickness:.52});
}

export function yardWalls(){
  return cityPlan().blocks.flatMap(b=>(b.walls??[]).map(([a,c])=>({low:b.low,a,c,length:Math.hypot(c[0]-a[0],c[1]-a[1])}))).filter(w=>w.length>.4);
}
// Same boxes for collisions, plants and footpaths.
export function yardBases(ground){
  return yardWalls().map(({a,c,length,low},i)=>{
    const y=[a,c].map(p=>ground(...p));
    return {id:'yard-wall-'+(i+1),cx:(a[0]+c[0])/2,cz:(a[1]+c[1])/2,halfW:length/2,halfD:.24,
      rotY:Math.atan2(a[1]-c[1],c[0]-a[0]),minY:Math.min(...y)-.3,maxY:Math.max(...y)+(low?1.2:2.3)};
  });
}
export function buildPlannedQuarters(ground){
  const root=new Group(),cells=new Map();
  root.name='laid-out quarters';
  for(const w of yardWalls()){
    const key=Math.floor(w.a[0]/64)+','+Math.floor(w.a[1]/64);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(w);
  }
  for(const [key,list] of cells){
    const group=new Group(),parts=quarterParts(),tiles=new MeshBuilder(),random=mulberry32(4060+list.length*31+cells.size);
    const [ox,oz]=list[0].a,base=ground(ox,oz),grade=(x,z)=>ground(x+ox,z+oz)-base;
    group.name='yard-walls:'+key;group.position.set(ox,base,oz);
    for(const {a,c,length,low} of list){
      const wash=[1,1,2,1,2,3,4,5][Math.floor(random()*8)],dado=!low&&random()<.38?[6,6,4,7][Math.floor(random()*4)]:0;
      yardWall({...parts,tiles},grade,random,[a[0]-ox,a[1]-oz,c[0]-ox,c[1]-oz],{length,low,wash,dado,socle:.40,colour:.919+.11*random(),high:(low?.94:2.0)+.2*random()});
    }
    finish(group,parts,random);
    const fine=new Group();fine.name=group.name+':tiles';
    finish(fine,{terracotta:tiles},random);
    for(const m of [...fine.children]){
      m.userData.streetDetailMaxDist=48;m.castShadow=m.userData.castShadow=false;m.userData.noMerge=true;group.add(m);
    }
    root.add(group);
  }
  for(const [i,s] of cityPlan().sites.entries())if(s.wings.length||s.edges.length){
    const group=buildCourt({...sitePlan(s),yard:{socle:.5,wash:1+i%3}},ground,mulberry32(80627+i));
    Object.assign(group.userData,{conjectural:true,lostPlaceId:s.id});
    root.add(group);
  }
  return root;
}
