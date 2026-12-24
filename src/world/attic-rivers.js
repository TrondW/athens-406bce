// Outer Attica only. The urban hydrology has its own levels, bridge seats
// and covered reaches. See docs/ATTIC_WATERS.md for the evidence limits.
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {ATTIC_WATER_REACHES,waterSegments} from '../geo/attic-waters.js';
import {ANCIENT_ROADS,LONG_WALLS} from '../city/athens_master_plan.js';
import {heightAt} from './athens_heightfield.js';

const reaches=ATTIC_WATER_REACHES.filter(r=>!r.core);
const segments=waterSegments(reaches);
const samples=new WeakMap();
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const protectedLines=waterSegments([
  ...Object.values(LONG_WALLS).map(pts=>({pts,width:8})),
  ...ANCIENT_ROADS.filter(r=>r.pts.some(([x,z])=>Math.max(Math.abs(x),Math.abs(z))>1130)),
]);
function dist(x,z,s){
  const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.length*s.length)));
  return Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz);
}
function nearCrossing(x,z,pad){
  for(const s of protectedLines){
    const r=pad+(s.reach.width??8)/2;
    if(x<Math.min(s.x,s.u)-r||x>Math.max(s.x,s.u)+r||
       z<Math.min(s.z,s.v)-r||z>Math.max(s.z,s.v)+r)continue;
    if(dist(x,z,s)<r)return true;
  }
  return false;
}

// Only visit the cells in an expanded segment rectangle. A given vertex
// receives a single cut even at tight bends or the meeting of tributaries.
function carvePatch({position:p,cols,rows,offset=0},macro){
  const pitch=p.getX(offset+1)-p.getX(offset);
  const x0=p.getX(offset),z0=p.getZ(offset);
  const touched=new Map();
  for(const s of segments){
    const radius=1.24*pitch+s.reach.width;
    const lo=Math.max(1,Math.floor((Math.min(s.x,s.u)-x0-radius)/pitch));
    const hi=Math.min(cols-2,Math.ceil((Math.max(s.x,s.u)-x0+radius)/pitch));
    const a=Math.max(1,Math.floor((Math.min(s.z,s.v)-z0-radius)/pitch));
    const b=Math.min(rows-2,Math.ceil((Math.max(s.z,s.v)-z0+radius)/pitch));
    for(let j=a;j<=b;j++)for(let i=lo;i<=hi;i++){
      const k=offset+j*cols+i,x=p.getX(k),z=p.getZ(k),y=p.getY(k);
      // Do not lower the seam with the city, the Long Walls patch or
      // the coast. Both sides of each boundary retain identical heights.
      if(y<=.55||Math.max(Math.abs(x),Math.abs(z))<=1250)continue;
      if(macro&&x>=-1797&&x<=-1171&&z>=0&&z<=625)continue;
      if(macro&&x>=macro.x0&&x<=macro.x1&&z>=macro.z0&&z<=macro.z1)continue;
      const d=dist(x,z,s);
      if(d>=radius||nearCrossing(x,z,pitch*1.52+5))continue;
      const w=ease(1-d/radius)*ease((y-.55)/1.4);
      const incision=(.43+s.reach.width*.064)*w;
      // The broad mountain relief in the scenic mesh can add ridges
      // over the drainage. Recover the DEM only along the upper valley.
      const ridge=y>85?Math.max(0,y-heightAt(x,z))*ease((y-85)/80):0;
      const drop=incision+w*ridge;
      if(drop>(touched.get(k)??0))touched.set(k,drop);
    }
  }
  for(const [k,h] of touched)p.setY(k,p.getY(k)-h);
  if(touched.size)p.needsUpdate=true;
  return touched.size;
}

export function carveAtticRivers(geo,surface,port){
  if(samples.has(geo))return samples.get(geo);
  let edge=null;
  if(port){
    const {position:p,offset=0,cols,rows}=port;
    edge={x0:p.getX(offset),z0:p.getZ(offset),x1:p.getX(offset+cols-1),z1:p.getZ(offset+cols*(rows-1))};
  }
  let count=carvePatch({position:geo.attributes.position,cols:385,rows:385},edge??{});
  if(port)count+=carvePatch(port,null);
  if(count)geo.computeVertexNormals();
  geo.userData.riverCutVertices=count;
  // terrainSurface reads the same buffers, so collision and the rendered
  // faces share the new level without another lookup in the walk loop.
  samples.set(geo,surface);
  return surface;
}

function stations(reach,ground){
  const rows=[];
  const parts=segments.filter(s=>s.reach===reach);
  const total=parts.at(-1).start+parts.at(-1).length;
  let stage=Infinity;
  for(let i=0;i<parts.length;i++){
    const s=parts[i],steps=Math.ceil(s.length/4);
    const prev=parts[i-1]??s,next=parts[i+1]??s;
    for(let j=0;j<=steps;j++){
      if(i>0&&!j)continue;
      const t=j/steps,along=s.length*t,u=s.start+along;
      // Ease the turn through the nearby sections instead of shearing
      // the banks where a long straight changes direction.
      const before=.5*ease(1-along/21),after=.5*ease(1-(s.length-along)/21);
      const direction=key=>prev[key]/prev.length*before+s[key]/s.length*(1-before-after)+next[key]/next.length*after;
      const dx=direction('dx'),dz=direction('dz'),len=Math.hypot(dx,dz);
      const nx=-dz/len,nz=dx/len;
      const phase=u*.003+reach.pts[0][0];
      const sway=reach.width*(.09*Math.sin(phase*11)+.054*Math.cos(phase*5.4))*ease(Math.min(along,s.length-along)/20);
      const x=s.x+s.dx*t+nx*sway,z=s.z+s.dz*t+nz*sway;
      const half=reach.width*(.49+.045*Math.cos(phase*15)+.07*Math.sin(phase*4.74));
      const edge=d=>[x+nx*d,z+nz*d];
      const bed=d=>ground(...edge(d));
      const y=bed(0);
      // Ribbons stop at the existing core geometry. Keep the paved
      // margins and wall seats clear where a crossing is conjectural.
      const dry=nearCrossing(x,z,half+2)||y<.08||!Number.isFinite(y);
      const pool=Math.sin(phase*2.54)+.66*Math.sin(phase*9.83)+.31*Math.cos(phase*21.6);
      const taper=ease(Math.min(u,total-u)/18);
      const extent=ease((pool-(reach.regime==='summer-dry'?1.15:.20))/.48);
      const wet=half*.53*extent*taper;
      const left=bed(-wet),right=bed(wet);
      const high=Math.max(y,left,right),low=Math.min(y,left,right);
      // Short runs with a common, descending water surface separated by
      // exposed gravel. Do not force water uphill over a local DEM rise.
      stage=Math.min(stage-.0001,high+.122);
      const visible=!dry&&wet>.13&&high-low<.34&&stage>high+.071;
      rows.push({u,x,z,nx,nz,half,y,wet,visible,stage,dry,edge,bed});
    }
  }
  return rows;
}

// At Eleonas two outer reaches share a control but have separate widths
// and bearings. Bisect the turn at that dry seam only. Do not join nearby
// branches, extend a pool or change the terrain or walking surface.
function gravelJoins(ground){
  const joins=new Map();
  for(const a of reaches)for(const b of reaches){
    const point=a.pts.at(-1);
    if(a===b||a.river!==b.river||point!==b.pts[0])continue;
    const prev=segments.findLast(s=>s.reach===a),next=segments.find(s=>s.reach===b);
    const dx=prev.dx/prev.length+next.dx/next.length;
    const dz=prev.dz/prev.length+next.dz/next.length;
    const len=Math.hypot(dx,dz);
    if(!len)continue;
    const edge=d=>[point[0]-d*dz/len,point[1]+d*dx/len];
    joins.set(point,{edge,bed:d=>ground(...edge(d)),half:(a.width+b.width)/4,u:0});
  }
  return joins;
}

function geometry(){
  const xyz=[],uv=[],colour=[],indices=[];
  function add(x,y,z,u,v,tint){
    xyz.push(x,y,z);uv.push(u,v);
    if(tint)colour.push(...tint);
  }
  function strip(width){
    const first=xyz.length/3-2*width;
    for(let j=0;j<width-1;j++){
      const a=first+j,b=a+1,c=a+width;
      indices.push(a,b,c,b,c+1,c);
    }
  }
  function finish(){
    if(!indices.length)return null;
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    if(colour.length)g.setAttribute('color',new Float32BufferAttribute(colour,3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  return {add,strip,finish};
}

export function buildAtticRivers(geo,water){
  const ground=samples.get(geo)??heightAt;
  const joins=gravelJoins(ground);
  const root=new Group();
  root.name='attic-seasonal-rivers';
  const alluvium=new MeshStandardMaterial({name:'Attic gravel bars',roughness:.96,vertexColors:true});
  function append(g,material,reach,kind){
    if(!g)return;
    const mesh=new Mesh(g,material);
    mesh.name='attic-'+reach.id+'-'+kind;
    mesh.userData.castShadow=mesh.castShadow=false;
    mesh.receiveShadow=kind==='gravel';
    mesh.userData.reachId=reach.id;
    root.add(mesh);
  }
  for(const reach of reaches){
    const gravel=geometry(),pool=geometry(),rows=stations(reach,ground);
    let lastWet=false,lastBank=false;
    for(let i=0;i<rows.length;i++){
      const r=rows[i];
      if(r.dry){lastWet=lastBank=false;continue;}
      // Variegated channel of sun-bleached alluvium, darker near the
      // thread of water. Feather both edges into the unaltered terrain.
      const seam=i===0?joins.get(reach.pts[0]):i===rows.length-1?joins.get(reach.pts.at(-1)):null;
      const bank=seam??r;
      const spans=[-1,-.77,-.36,0,.36,.77,1];
      for(const v of spans){
        const d=bank.half*v,[x,z]=bank.edge(d),y=bank.bed(d);
        const rim=Math.abs(v),speckle=Math.sin(x*3.1+z*8.47)*.033;
        const tone=(.64+.24*rim+.11*Math.sin(.15*bank.u+v*7)+speckle)*(r.visible&&rim<.6?.69:1);
        const lift=rim===1?-.093:.024+.054*rim*rim;
        gravel.add(x,y+lift,z,(v+1)*.5,r.u,[.48*tone,.414*tone,.305*tone]);
      }
      if(lastBank)gravel.strip(spans.length);
      lastBank=true;
      const wet=r.visible&&(rows[i-1]?.visible||rows[i+1]?.visible);
      if(wet){
        const width=rows[i-1]?.visible&&rows[i+1]?.visible?r.wet:.12;
        for(const side of [-1,1]){
          const [x,z]=r.edge(side*width);
          pool.add(x,r.stage,z,side<0?0:1,r.u);
        }
        if(lastWet)pool.strip(2);
      }
      lastWet=wet;
    }
    append(gravel.finish(),alluvium,reach,'gravel');
    append(pool.finish(),water,reach,'water');
  }
  return root;
}
