// Young, Hesperia 20 (1951), pp. 205–209, fig. 11 upper and pl. 68 b–d.
// House C only. Surviving work establishes differences of fabric. The
// individual joints, elevations and clearances here are illustrative.
import {mulberry32} from '../core/rng.js';

export const c6Pans=[
  {start:12.18,end:16.32,z:7.18,y:-.235},
  {start:12.72,end:16.64,z:5.47,y:.048},
];
export const c4South=1.86;
export const panFall=.059, panRise=.069, panHalf=.183;
export const panLimits=pan=>({bottom:pan.y-panFall-.025,top:pan.y+panRise+.025});
const bed=-.35; // below the floors and the lower of the two model drains

// Wall-local elevation. Both pan axes must clear the whole 0.45 m wall
// through its oblique eastern face. These voids give the modelled tiles
// breathing room. The masonry at the actual outlet is unknown.
export function c6Clearances([a,b]){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
  const half=(panHalf+.226*Math.abs(dx)+.02)/dz;
  return c6Pans.map(pan=>{
    const centre=(pan.z-a[1])/dz;
    return {left:centre-half,right:centre+half,...panLimits(pan)};
  }).reverse();
}

export function cStoneLayout(face,edge,left,right,toe,seat){
  const rng=mulberry32(0x436600+face),pieces=[];
  const rect=(kind,x0,x1,y0,y1)=>pieces.push({kind,points:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]});
  function row(kind,l,r,low,high,size){
    const n=Math.max(1,Math.round((r-l)/size)),span=(r-l)/n;
    let a=l;
    for(let i=1;i<=n;i++){
      const b=i===n?r:l+span*(i+.28*(rng()-.5));
      rect(kind,a,b,low,high);
      a=b;
    }
  }
  function course(kind,l,r,low,high){
    const west=kind==='fitted',size=west?.90+.28*rng():.37+.18*rng();
    const n=Math.max(1,Math.round((r-l)/size)),span=(r-l)/n;
    let start=[l,l];
    for(let i=1;i<=n;i++){
      const end=i===n,centre=end?r:l+span*(i+.24*(rng()-.5));
      const rake=end?0:span*(rng()-.5)*.20;
      const line=[centre-rake,centre+rake];
      const pack=!end&&west&&rng()<.59 ? span*(.16+rng()*.115) : 0;
      const next=line.map(x=>x-pack);
      pieces.push({kind,points:[[start[0],low],[next[0],low],[next[1],high],[start[1],high]]});
      if(pack){
        // Thin pieces fill the tapered spaces between larger fitted stones.
        const total=rng()<.45?2:3;
        const at=t=>[line[0]+(line[1]-line[0])*t,low+(high-low)*t];
        let prev=at(0);
        for(let k=1;k<=total;k++){
          const p=at(k===total?1:(k+.26*(rng()-.5))/total);
          pieces.push({kind:'packing',points:[[prev[0]-pack,prev[1]],prev,p,[p[0]-pack,p[1]]]});
          prev=p;
        }
      }
      start=line;
    }
  }
  function polygonal(l,r){
    // Interlock the two rows at a broken bed joint. A limestone face
    // above the poros is Young's interpretation of the surviving base.
    const n=Math.max(1,Math.round((r-l)/.77)),span=(r-l)/n;
    let x=l,y=(bed+seat)/2,foot=l,head=l;
    for(let i=1;i<=n;i++){
      const u=i===n?r:l+span*(i+.27*(rng()-.5));
      const v=(bed+seat)/2+(rng()-.5)*.14;
      const m=[x+(u-x)*(.4+rng()*.2),(y+v)/2+(rng()-.5)*.15];
      const nextFoot=i===n?r:u+span*(rng()-.5)*.42;
      const nextHead=i===n?r:u+span*(rng()-.5)*.42;
      pieces.push({kind:'polygonal',points:[[foot,bed],[nextFoot,bed],[u,v],m,[x,y]]});
      pieces.push({kind:'polygonal',points:[[x,y],m,[u,v],[nextHead,seat],[head,seat]]});
      x=u;y=v;
      foot=nextFoot;head=nextHead;
    }
  }
  if(face===2){
    row('poros',left,right,toe,bed,.93);
    let x=left;
    for(const {left:l,right:r,bottom,top} of c6Clearances(edge)){
      const bearing=.11;
      polygonal(x,l-bearing);
      rect('return',l-bearing,l,bed,top);
      rect('return',r,r+bearing,bed,top);
      rect('return',l,r,bed,bottom);
      rect('return',l-bearing,r+bearing,top,seat);
      x=r+bearing;
    }
    polygonal(x,right);
  }else if(face===1||face===4){
    const west=face===4,count=Math.ceil((seat-toe)/(west?.53:.29));
    // Limit the rough treatment to the fitted extent of Room 4.
    // Beyond it the robbed stretch is simply infill here.
    const [a,b]=edge;
    const limit=west?right:(c4South-a[1])*Math.hypot(b[0]-a[0],b[1]-a[1])/(b[1]-a[1]);
    for(let i=0;i<count;i++){
      const low=toe+(seat-toe)*i/count,high=toe+(seat-toe)*(i+1)/count;
      course(west?'fitted':'rough',left,limit,low,high);
      if(!west)row('restored',limit,right,low,high,.61);
    }
  }
  return pieces;
}

// All faces are drawn in the same 450 mm reservation. Material returns
// to a full bearing behind the cut arris. No thin decorative facing.
export function layCStones(parts,face,edge,u,v,toe,seat){
  const rng=mulberry32(0x431900+face);
  for(const {kind,points} of cStoneLayout(face,edge,u,v,toe,seat)){
    const m=kind==='poros'?parts['poros-bedding']:parts.fieldstone;
    const cx=points.reduce((a,p)=>a+p[0],0)/points.length;
    const cy=points.reduce((a,p)=>a+p[1],0)/points.length;
    const rough=kind==='rough'||kind==='packing';
    const inset=rough?.014+rng()*.012:.004+rng()*.006;
    const tone=(rough?.72:.84)+rng()*(rough?.34:.21);
    const shade=t=>[t*tone,0,0,0];
    const rear=points.map(([x,y])=>[x,y,.224]);
    const shoulder=points.map(([x,y])=>[x,y,-.226+inset*1.5]);
    const front=points.map(([x,y])=>{
      const r=Math.min(.14,inset/Math.min(.36,Math.max(.08,Math.hypot(x-cx,y-cy))));
      return [x+(cx-x)*r,y+(cy-y)*r,-.226+rng()*inset*.65];
    });
    const centre=[cx,cy,-.226];
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length;
      m.triP(centre,front[j],front[i],shade(1));
      m.quadP(front[i],front[j],shoulder[j],shoulder[i],shade(.84));
      m.quadP(shoulder[i],shoulder[j],rear[j],rear[i],shade(.8));
      m.triP([cx,cy,.224],rear[i],rear[j],shade(.96));
    }
  }
}
