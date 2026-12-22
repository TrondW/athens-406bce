// Three shallow limestone cavities under the northwest corner of the rock and
// the larger cave of Aglauros in the east face. Positions follow OpenStreetMap
// nodes 4670247190 to 4670247192 and 4851376265, moved up to four metres on to
// our slope. Profiles, depth and the individual cutting patterns are
// interpretive.
// https://www.theacropolismuseum.gr/en/sanctuaries/small-sanctuaries-acropolis-slopes
import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
import {mulberry32} from '../core/rng.js';
import {fbm3,vnoise3} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';

export const grottoes=[
  // The Apollo cave has numerous rectangular cuts, with one larger
  // central recess. The wreath plaques found here date to Roman times.
  // https://parthenonalive.culture.gov.gr/exhibit/sanctuary-apollo-hypakraios
  {name:'cave-apollo',x:-158.5,z:-58,yaw:Math.PI+.30,width:6.4,
    height:4.75,depth:3.33,shelf:1.71,seed:406117,
    cuts:[[2,12,2,2],[3,16,1,2],[5,13,2,2],[9,11,4,6],
      [15,14,2,2],[18,13,2,3],[16,18,2,1]]},
  {name:'cave-zeus',x:-148,z:-61.5,yaw:Math.PI+.42,width:6,
    height:4.25,depth:2.69,shelf:1.59,seed:406217,cuts:[]},
  // https://parthenonalive.culture.gov.gr/exhibit/sanctuary-pan
  {name:'cave-pan',x:-137,z:-66,yaw:Math.PI+.42,width:5.6,
    height:4.45,depth:3.05,shelf:1.45,seed:406317,
    cuts:[[4,14,2,2],[8,15,2,3],[14,13,2,2],[18,16,2,2]]},
  // The largest cave of the rock, about 14 m across. A decree found standing
  // here in 1980 fixed the sanctuary of Aglauros to the east face (Dontas,
  // Hesperia 52, 1983). The young men took their oath of arms in it.
  {name:'cave-aglauros',x:141,z:-10,yaw:2.0,width:7.2,
    height:4.5,depth:3.6,shelf:1.1,seed:406417,cuts:[],scale:1.75},
];

export function grottoGeometry(spec,ground){
  const {width,height,depth,cuts,shelf}=spec;
  const random=mulberry32(spec.seed);
  const jitter=r=>(random()-.5)*2*r;
  const phase=random()*6.28;
  const pos=[],tint=[],idx=[];
  function bed(x,y,z){
    return fbm3(.78*x+phase,.42*y+phase*.6,.81*z)-.5;
  }
  function vertex([x,y,z],tone){
    pos.push(x,y,z);
    const v=tone*(1+.19*bed(x,y,z)+.088*(vnoise3(x,3.3*y,z)-.5)+jitter(.026));
    tint.push(v,.984*v,.938*v);
    return pos.length/3-1;
  }
  const quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
  const copy=(i,tone)=>vertex(pos.slice(i*3,i*3+3),tone);
  const n=22;
  // The back wall has an open rectangular cut for every socket. Leave
  // the arrises sharp and carry the broken rock up to their edges.
  const rear=[];
  const edge=(i,j)=>cuts.some(([a,b,w,h])=>i>=a&&i<=a+w&&j>=b&&j<=b+h);
  for(let j=0;j<=n;j++){
    const row=[];
    for(let i=0;i<=n;i++){
      if(cuts.some(([a,b,w,h])=>i>a&&i<a+w&&j>b&&j<b+h)){
        row.push(null);
        continue;
      }
      const cut=edge(i,j),u=i-n/2;
      const x=.174*u+(cut?0:jitter(.039)+.052*Math.sin(j*.55+phase));
      // The three broad limestone outcrops in the terrain rise 1.4 to
      // 1.7 m above the underlying slope here. Set the niches above
      // those shelves, and keep the buried hem below the slope itself.
      const y=(j-8)*.20+shelf*Math.min(1,j/8)+(cut?0:jitter(.034)+.046*Math.cos(i*.37));
      const z=.095+.53*(u/11)**4+.39*(Math.max(0,j-19)/3)**2
        +.31*bed(x,y,0)+.19*(vnoise3(.96*x,2.3*y+.2*x,phase)-.5)
        +jitter(cut?.009:.034);
      row.push(vertex([x,y,z],.51-.055*Math.abs(u)/11));
    }
    rear.push(row);
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(cuts.some(([a,b,w,h])=>i>=a&&i<a+w&&j>=b&&j<b+h))continue;
    quad(rear[j][i],rear[j][i+1],rear[j+1][i+1],rear[j+1][i]);
  }
  for(const [i,j,w,h] of cuts){
    const ring=[];
    for(let k=0;k<w;k++)ring.push(rear[j][i+k]);
    for(let k=0;k<h;k++)ring.push(rear[j+k][i+w]);
    for(let k=0;k<w;k++)ring.push(rear[j+h][i+w-k]);
    for(let k=0;k<h;k++)ring.push(rear[j+h-k][i]);
    const x=(i+w/2-11)*.174,y=(j+h/2-8)*.2+shelf;
    const z=Math.min(...ring.map(k=>pos[3*k+2]))-(h>4?.22:.10);
    const centre=vertex([x,y,z],.157);
    const inside=ring.map(k=>vertex([
      pos[3*k]*.966+x*.034,pos[3*k+1]*.966+y*.034,z,
    ],.18));
    for(let k=0;k<ring.length;k++){
      const l=(k+1)%ring.length;
      quad(copy(ring[k],.36),copy(ring[l],.36),copy(inside[l],.196),copy(inside[k],.196));
      idx.push(centre,inside[k],inside[l]);
    }
  }

  // A continuous U-shaped section passes from the shadowed concavity
  // over the lip into the hillside. Both lower ends and the whole rear
  // edge are buried below the actual displaced ground triangles.
  const wall=[...rear.map(row=>row[0]),...rear[n].slice(1),
    ...rear.slice(0,n).reverse().map(row=>row[n])];
  const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
  function ledge(k){
    const u=Math.max(-1,Math.min(1,2*k/n-3));
    const v=Math.min(1,k/n,3-k/n);
    const bias=.22*Math.sin(phase*2+u*3.7)+.175*Math.cos(phase+u*4.5);
    const plane=vnoise3(u*3.55,phase,v*2.4)-.5;
    const x=width*.5*u*(.94-.29*v**4)+.31*Math.sin(5*v+phase)+.49*plane+jitter(.038);
    const z=depth+.82*Math.sin(phase+u*2.7+v*2.2)+1.18*plane+jitter(.055);
    const y=height-.56*u*u+bias-(1-v)*(height+3.71)+.68*plane+jitter(.039);
    const back=pos.slice(3*wall[k],3*wall[k]+3);
    const mouth=[x,y,z],edge=[x+u*.5,y+.51*v,z+.41];
    const crown=[x+u*(1.35+.53*Math.sin(v*11+phase)),y+v*(.95+.8*plane+jitter(.094)),z-.85];
    const tailX=x+u*(4.96+jitter(.14)),tailZ=-5.42*v+6.5*(1-v)+jitter(.21);
    const tail=[tailX,ground(tailX,tailZ)-.91,tailZ];
    const cut=(p,r)=>{
      const [px,py,pz]=p;
      const d=bed(px,py,pz),grain=vnoise3(px*.75+phase,py*2.5,pz*.61)-.5;
      const a=px+r*(u*2*d+jitter(.56)+2.1*grain*u),b=pz+r*(2.5*grain+2*d+jitter(.48));
      return [a,v===0?ground(a,b)-.93:py+r*(1.7*d+jitter(.63)),b];
    };
    return [
      [cut(mix(back,mouth,.26),.092),.46],
      [cut(mix(back,mouth,.54),.12),.52],
      [cut(mix(back,mouth,.84),.11),.62],
      [cut(mouth,.078),.72],
      [cut(mix(mouth,edge,.45),.062),.86],
      [cut(edge,.081),.95],
      [cut(mix(edge,crown,.19),.086),.96],
      [cut(mix(edge,crown,.51),.17),.94],
      [cut(mix(edge,crown,.62),.14),.88],
      [cut(crown,.115),.94],
      [cut(mix(crown,tail,.23),.18),.88],
      [cut(mix(crown,tail,.42),.21),.92],
      [cut(mix(crown,tail,.72),.24),.93],
      [tail,.86],
    ];
  }
  const rings=wall.map((id,k)=>[id,...ledge(k).map(([p,t])=>vertex(p,t))]);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    for(let j=1;j<a.length;j++)quad(a[j-1],b[j-1],b[j],a[j]);
  }
  // A limestone shelf narrows downhill in broken horizontal beds.
  // Its centre sits on the crag, with all four margins lost in earth.
  const nx=48;
  const strata=[[-.92,0],[-.57,.09],[-.31,.11],[.15,.12],[.72,.09],
    [1.33,.03],[2.18,-.072],[2.55,-.16],[2.8,-.41],[3.36,-.49],
    [3.66,-.73],[3.84,-.95],[4.23,-1.09],[4.76,-1.25],[5.18,-1.49],
    [5.46,-1.64],[5.89,-1.92],[6.48,-2.68],[6.71,-3.72],[7.22,-3.96],
    [7.52,-4.86],[8.48,-5.86],[9.85,0]];
  let prev;
  for(const [j,[d,rise]] of strata.entries()){
    const row=[];
    for(let i=0;i<=nx;i++){
      const u=2*i/nx-1;
      const x=u*(9.85+.27*Math.sin(d+phase))+jitter(.07);
      const grain=bed(x,0,d),joint=vnoise3(x,phase,d*.47)-.5;
      const z=d+Math.min(1,Math.max(0,d*.54))*(.91*grain+.66*joint+.37*Math.cos(x*.91+phase))+jitter(.038);
      const natural=ground(x,z)-.91;
      const bedTop=shelf+rise-.11*x+.10*grain
        +Math.min(1,d*.38)*(joint*.46+grain*.63+jitter(.083));
      const fade=Math.min(1,(1-Math.abs(u))/.32,j,(strata.length-j-1)/3);
      const y=natural+(bedTop-natural)*fade;
      row.push(vertex([x,y,z],Math.min(.96,.55+.14*z+.08*Math.abs(x))));
      if(i&&j)quad(prev[i-1],row[i-1],row[i],prev[i]);
    }
    prev=row;
  }

  // Split the normals along sharp joints. Keep the other vertices
  // indexed so the larger planes retain a continuous weathered surface.
  const fans=[],p=new Vector3(),a=new Vector3(),b=new Vector3();
  for(let i=0;i<idx.length;i+=3){
    p.fromArray(pos,3*idx[i]);
    a.fromArray(pos,3*idx[i+1]).sub(p);
    b.fromArray(pos,3*idx[i+2]).sub(p);
    a.cross(b).normalize();
    for(let j=i;j<i+3;j++){
      const v=idx[j],sides=fans[v]??=[];
      const side=sides.find(s=>s.normal.dot(a)>.72);
      if(side)idx[j]=side.id;
      else{
        if(sides.length){
          idx[j]=pos.length/3;
          pos.push(...pos.slice(3*v,3*v+3));
          tint.push(...tint.slice(3*v,3*v+3));
        }
        sides.push({id:idx[j],normal:a.clone()});
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('color',new Float32BufferAttribute(tint,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  ensureStoneUV(g);
  return g;
}
