// A single inferred household, summer 406 BCE. Rolled earth is a local
// parallel. The shape and position of the shallow collecting hollow are
// conjectural. See docs/coordination/MASONRY-RUNOFF.md for phase limits.
import {declareFinish} from '../materials/finish.js';
import {MeshBuilder} from '../arch/geom.js';
import {paint,paintedMesh} from './household-objects.js';

const lotId='lot--2273--7542';
const cx=3.35,cz=.37;
// Extend just behind each inner face on template 12. Nothing projects
// beyond the enclosure. The original base stays below the entire surface.
const left=-2.22,right=4.56,back=-1.595,front=2.32;

function earth(){
  const m=new MeshBuilder();
  const angles=Array.from({length:36},(_,i)=>i*Math.PI/18-Math.PI);
  for(const x of [left,right])for(const z of [back,front])
    angles.push(Math.atan2(z-cz,x-cx));
  angles.sort((a,b)=>a-b);
  const rays=angles.map(a=>{
    const u=Math.cos(a),v=Math.sin(a);
    const end=Math.min((u>0?right-cx:cx-left)/Math.abs(u),
      (v>0?front-cz:cz-back)/Math.abs(v));
    // The floor and the hollow share an edge. No raised lip blocks
    // runoff and the low point is dry, with no implied storage below.
    const rim=(1+.025*Math.sin(5*a)) / Math.hypot(u/.41,v/.34);
    return {u,v,end,rim};
  });
  const middle=m.v(cx,.707,cz,0,1,0,paint(0x775039));
  let last;
  function ring(sample){
    const next=rays.map(({u,v,end,rim})=>{
      const [r,h,colour]=sample(rim,end);
      const x=cx+r*u,z=cz+r*v;
      // Pale, worn ground on the court side of the possible return
      // from the street. Treat the actual front room as a closed shell.
      const worn=Math.exp(-((z-1.93+.57*x)**2)*4)*Math.exp(-((x-1.3)**2)*.26);
      const gain=.97+.06*Math.sin(x*7+z*3)*Math.cos(z*13-x)+.12*worn;
      return m.v(x,h,z,0,1,0,paint(colour,gain));
    });
    for(let i=0;i<next.length;i++){
      const j=(i+1)%next.length;
      if(last)m.q(last[i],last[j],next[j],next[i]);
      else m.t(middle,next[j],next[i]);
    }
    last=next;
  }
  for(const [f,y,tint] of [[.38,.709,0x85604a],[.68,.721,0x9a6d4b],
    [.88,.743,0xb08159],[1,.753,0xb59470]])ring(r=>[f*r,y,tint]);
  for(let i=1;i<=9;i++){
    ring((r,end)=>{
      const d=(end-r)*i/9;
      return [r+d,.753+.011*d,i===9?0xa68864:0xc0a17c];
    });
  }
  const mesh=paintedMesh(m,'neighborhoods:lower-court-earth');declareFinish(mesh.material,{kind:'earth'});
  mesh.geometry.computeVertexNormals();
  mesh.castShadow=false;
  mesh.userData.streetDetailMaxDist=65;
  mesh.userData.lotId=lotId;
  return mesh;
}

// Keep the example tied to this one measured game pose. A new placement,
// lost frontage, raised terrain or any assigned court activity suspends it.
export function lowerCourtFinish(lots,atticaGround){
  const lot=lots.find(l=>l.id===lotId);
  if(!lot||lot.arch!==12||lot.role!=='home'||lot.water||lot.activity||
     !lot.access?.public||!atticaGround)return;
  const h=lot.house;
  if(!h||h.x!==-227.255||h.z!==-754.161||h.rotY!==1.09077||
     h.scaleX!==.9339||h.scaleZ!==.9604||Math.abs(h.scaleY-.903083)>.0001)return;
  const s=Math.sin(h.rotY),c=Math.cos(h.rotY);
  for(let i=0;i<=8;i++)for(let j=0;j<=5;j++){
    const x=(left+i*(right-left)/8)*h.scaleX,z=(back+j*(front-back)/5)*h.scaleZ;
    const grade=atticaGround(h.x+c*x+s*z,h.z-s*x+c*z);
    if(!(grade<h.y+.70*h.scaleY))return;
  }
  const mesh=earth();
  mesh.position.set(h.x,h.y,h.z);
  mesh.rotation.y=h.rotY;
  mesh.scale.set(h.scaleX,h.scaleY,h.scaleZ);
  return mesh;
}
