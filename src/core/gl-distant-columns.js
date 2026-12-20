import {BufferAttribute,Vector3} from 'three';
import {box,lathe,MeshBuilder} from '../arch/geom.js';
import {columnGeometry,columnInfo,ORDER_DEFAULTS,shaftRadius} from '../arch/orders.js';
import {ensureStoneUV,shaftSource} from '../arch/temple-distance.js';
import {zeusSection} from '../arch/zeus-roof.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

const rings=[0,.42,.72,1];
const midpoints=rings.slice(1).map((t,i)=>(t+rings[i])/2);

// Keep the baked light at each shaft ring. Surface area matters here:
// counting samples gives the narrow neck grooves disproportionate weight.
// The upper face, sides and underside of the abacus have distinct exposure.
function transferLight(source,target,shaft,seat){
  const {position:p,color,normal}=source.attributes;
  if(!color)return;
  const row=(y,ny)=>{
    if(y>=seat-.001)return ny<-.85?6:ny>.85?7:5;
    if(y>shaft+.001)return 4;
    const t=y/shaft;
    return t<midpoints[0]?0:t<midpoints[1]?1:t<midpoints[2]?2:3;
  };
  const idx=source.index?.array,count=idx?.length??p.count;
  const sums=Array.from({length:8},()=>[0,0,0,0]);
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(let i=0;i<count;i+=3){
    a.fromBufferAttribute(p,idx?idx[i]:i);
    b.fromBufferAttribute(p,idx?idx[i+1]:i+1);
    c.fromBufferAttribute(p,idx?idx[i+2]:i+2);
    const area=b.sub(a).cross(c.sub(a)).length();
    for(let j=i;j<i+3;j++){
      const id=idx?idx[j]:j,s=sums[row(p.getY(id),normal.getY(id))];
      s[0]+=area*color.getX(id);
      s[1]+=area*color.getY(id);
      s[2]+=area*color.getZ(id);
      s[3]+=area;
    }
  }
  const {position:q,normal:n}=target.attributes;
  const values=new Float32Array(q.count*3);
  for(let i=0;i<q.count;i++){
    const s=sums[row(q.getY(i),n.getY(i))];
    for(let j=0;j<3;j++)values[3*i+j]=s[3]?s[j]/s[3]:1;
  }
  target.setAttribute('color',new BufferAttribute(values,3));
}

// The Stoa of Zeus has 24 circular flutes, including on the two returns.
// At sixty pixels high a flute spans at most 1.43 pixels. Use the same
// order with fewer samples along each arc, keeping the sharp arrises,
// all three neck grooves, four annulets and the chamfered abacus.
function distantZeus(mesh){
  const {order,doric:height}=zeusSection(MONUMENTS_406BCE.stoa_zeus);
  const spec={order:'doric',height,detail:.6,circularFlutes:true,...order.exterior};
  const g=mesh.geometry;
  // Only the original unbaked order qualifies. Leave any replacement or
  // light-bearing geometry intact, including a copy with the same bounds.
  if(g!==columnGeometry(spec).geometry||g.attributes.color)return;
  const geometry=columnGeometry({...spec,detail:0}).geometry.clone();
  if(g.attributes.uv)ensureStoneUV(geometry);
  return {geometry,height,enterPixels:54,leavePixels:60};
}

// Below eighteen pixels from the stylobate to the beam, the shaft spans
// at most 3.3 pixels. Follow the twenty arrises and the original entasis.
// The flutes, annulets and egg-and-dart relief are smaller than a sample.
export function distantDoric(mesh){
  if(mesh.name===MONUMENTS_406BCE.stoa_zeus.name+':exterior-columns')return distantZeus(mesh);
  const site=mesh.name==='Parthenon:columns'?MONUMENTS_406BCE.parthenon:
    mesh.name==='Hephaisteion:columns'?MONUMENTS_406BCE.hephaisteion:null;
  if(!site)return;
  const {height,D,abacus}=columnInfo({height:site.colH});
  const g=shaftSource(mesh.geometry);
  if(g.attributes.aux?.itemSize!==4)return;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  if(Math.abs(min.y)>.001||Math.abs(max.y-height)>.001||
    [max.x,max.z,-min.x,-min.z].some(r=>Math.abs(r-abacus/2)>.001))return;
  const {flutes,taper}=ORDER_DEFAULTS.doric;
  const mb=new MeshBuilder(),shaft=height-.458*D,seat=height-.17*D;
  const radius=t=>shaftRadius(D/2,taper,.012,t);
  lathe(mb,rings.map(t=>[radius(t),shaft*t,.12,.12]),flutes,{streak:.65});
  const shaftVertices=mb.count;
  const neck=radius(1),rim=.49*abacus;
  lathe(mb,[
    [neck,shaft,.22],[neck*1.06,seat-.22*D,.14],
    [neck*1.06*.21+rim*.79,seat-.077*D,.05],[rim,seat,0,.5],
  ],flutes,{streak:.3});
  const r=abacus*.5;
  box(mb,[-r,seat,-r],[r,height,r],0,[.05,0,.4,0]);
  const geometry=mb.geometry(),{aux,position}=geometry.attributes;
  for(let i=0;i<shaftVertices;i++)aux.setW(i,1+position.getY(i)/100);
  transferLight(g,geometry,shaft,seat);
  if(g.attributes.uv)ensureStoneUV(geometry);
  return {geometry,height,enterPixels:17,leavePixels:18};
}
