// Athena's owl at the gates: cloths on the tower fronts, one at eye level
// inside, pennants above, shields under the eaves.
//
// ATTESTED. A cloth or standard raised as a signal (semeion): the Council's own
// was taken down when its meeting began (Andokides 1.36). Woven figured hangings
// (Eur. Ion 1141-1165). The owl with the olive sprig and ΑΘΕ on the silver.
// NOT ATTESTED. Any flag of Athens, and any emblem on her walls or gates. That
// the owl hung here, its colours, sizes and places are OUR INVENTION. A letter
// on a shield is known for other cities; the A for Athens is ours too.
import {THEMISTOCLEAN_WALL_RING as RING,HISTORIC_GATES,gatePlan,gateClosure,gateCourt} from '../city/athens_master_plan.js';
import {roadGateStyles} from '../city/road-gates.js';
import {PORT_FEATURES} from '../geo/port-layout.js';
import {dryWallSpans} from '../geo/wall-channels.js';
import {heightAt} from '../world/athens_heightfield.js';

// Every cloth is cut from one picture, data/textiles/owl-hangings.webp: two
// designs side by side, each 1250 by 3000 mm. Whoever redraws it must keep
// these rows and columns (mm from the top left of a design).
export const SHEET={w:1250,h:3000,
  tall:[[0,1972],[2588,3000]],      // the wide cloth leaves out the field of stars
  owl:[173,1077,249,1748],          // the owl in its frame: x0, x1, y0, y1
  leaves:[35,1215,1798,1972],stars:[150,1102,1978,2590],
  crimson:[60,1190,2807,2838],cream:[60,1190,160,175],
  face:[672,925,345]};              // round the owl's head and breast: x, y, radius

// Fading and stains, 0 new to 1 old. The two western gates receive the
// procession and get the best; the small gates one modest cloth.
const rich={dipylon:.12,sacred:.2};
const turnOf=(dx,dz)=>Math.atan2(dx,dz);

function ringGate(gate,i){
  const [x,z]=RING[gate.idx],[a,b]=RING[(gate.idx+1)%RING.length],len=Math.hypot(a-x,b-z),dx=(a-x)/len,dz=(b-z)/len;
  const at=(u,v)=>[x+u*dx-v*dz,z+u*dz+v*dx],y=heightAt(x,z),yaw=-Math.atan2(dz,dx);
  const {tw,td,offset}=gatePlan(gate),closure=gateClosure(gate),style=roadGateStyles[gate.id];
  const inner=[],towers=[-1,1].map((side,k)=>{
    // The stepped foot as the wall builders set it on the slope.
    let high=heightAt(...at(side*offset,0))-y;
    for(const p of [-1,1])for(const q of [-1,1])high=Math.max(high,heightAt(...at(side*offset+p*(tw/2+.82),q*(td/2+.82)))-y);
    const top=style?style.tops[k]:gate.major?15:12.2;
    const crown=style?{open:0,hip:1.5,gable:1.85}[style.roofs[k]]:1.36;
    return {u:side*offset,front:td/2,w:tw,top,crown,foot:Math.max(1.08,high+.42)+.92};
  });
  if(closure){
    // The people wait in the court: a cloth on each of its long walls.
    const all=gateCourt(gate),mid=[0,1].map(k=>all.reduce((n,s)=>n+s.a[k]+s.b[k],0)/(2*all.length));
    const long=all.map(s=>({...s,l:Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])})).sort((p,q)=>q.l-p.l).slice(0,2);
    for(const [n,s] of long.entries())for(const f of gate.id==='dipylon'&&s.l>9?[.32,.7]:[.5]){
      const px=s.a[0]+(s.b[0]-s.a[0])*f,pz=s.a[1]+(s.b[1]-s.a[1])*f;let nx=-(s.b[1]-s.a[1])/s.l,nz=(s.b[0]-s.a[0])/s.l;
      if((mid[0]-px)*nx+(mid[1]-pz)*nz<0){nx=-nx;nz=-nz}
      const d=s.width/2+.24;inner.push({x:px+nx*d,z:pz+nz*d,y:heightAt(px+nx*1.2,pz+nz*1.2)+4.62,yaw:turnOf(nx,nz),cloth:(n+(f>.5?1:0))%2});
    }
  }else{
    // Two gates have the guard's shelter before that tower, so theirs hangs on the other.
    const t=towers[(i+(gate.id==='melitides'||gate.id==='phaleric'))%2],v=td/2+.24,[px,pz]=at(t.u,v);
    inner.push({x:px,z:pz,y:y+t.foot+3.4,yaw,cloth:gate.major?1-i%2:i%2});
  }
  const major=!!gate.major,size=major?3:2.1;
  return {id:gate.id,x,z,y,yaw,passage:gate.width,major,towers,inner,age:rich[gate.id]??(major?.45:.72),
    // From outside, u runs the other way: the sheet's owl still looks at you.
    cloths:(major?[0,1]:[i%2]).map(k=>({k,u:towers[k].u,front:td/2,w:size,rod:towers[k].top-(style?5.05:4.95),cloth:major?k:(i>>1)%2}))};
}
function harbourGate(f,ground,i){
  const [x,z]=f.shore,c=Math.cos(f.yaw),s=Math.sin(f.yaw),at=(u,v)=>[x+c*u+s*v,z-s*u+c*v],y=ground(x,z);
  const u=(f.span+f.court)/4,front=f.width/2+3.38;
  return {id:f.id,x,z,y,yaw:f.yaw,passage:f.gap,major:true,harbour:true,age:.55,
    towers:[-1,1].map(e=>({u:e*u,front,w:6.52,top:15.7,crown:.4,foot:1.2,back:f.width/2+1.22})),
    cloths:[0,1].map(k=>({k,u:(k?1:-1)*u,front,w:3,rod:11.6,cloth:(k+i)%2})),
    inner:[-1,1].map((e,n)=>{const [px,pz]=at(e*(f.court/2-.24),0);return {x:px,z:pz,y:ground(px,pz)+4.62,yaw:turnOf(-e*c,e*s),cloth:n}})};
}
export function hungGates(portGround){
  const list=HISTORIC_GATES.map(ringGate);
  if(portGround)list.push(...PORT_FEATURES.filter(f=>f.kind==='gate').map((f,i)=>harbourGate(f,portGround,i)));
  return list;
}

// Some of the open towers between the gates carry a pennant as well.
export function pennantTowers(){
  const out=[],gates=new Map(HISTORIC_GATES.map(g=>[g.idx,g]));let n=0;
  const far=(x,z,d,all)=>all.every(p=>Math.hypot(p[0]-x,p[1]-z)>d),sites=HISTORIC_GATES.map(g=>RING[g.idx]);
  for(const span of dryWallSpans(RING,gates,1.6*.58))for(const t of span.towers){
    if(!(n++%2)||!far(t.x,t.z,110,sites)||!far(t.x,t.z,300,out.map(o=>[o.x,o.z])))continue;
    const c=Math.cos(t.rotY),s=Math.sin(t.rotY);let y=heightAt(t.x,t.z);
    for(const a of [-t.half,t.half])for(const b of [-t.half,t.half])y=Math.max(y,heightAt(t.x+c*a+s*b,t.z-s*a+c*b));
    out.push({x:t.x,z:t.z,yaw:t.rotY,deck:y+(7.4+9.5-1.95)*t.sy,cloth:out.length%2});
  }
  return out;
}
