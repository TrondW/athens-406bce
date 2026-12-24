import {declareFinish} from '../materials/finish.js';
import {meliteCounter} from './curbside-stalls.js';
// The work yard between the long-fronted pottery and the marble counter.
// Scuffs and shelter are painted into the terrain field. Only the fine
// contact at each foot needs a smaller scale than the 58 cm texels.
import * as T from 'three/webgpu';
import {MeshBuilder} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {mulberry32} from '../core/rng.js';
import {sherd} from '../streaming/fired-clay.js';
import {streetWear} from './agora-footfall.js';
import {declareRole} from '../core/roles.js';

// The three-riser flight is 3.396 m across including its cheeks. Work
// outwards from its head. The end of the bottom tread is at v=.98.
const stair={x:-463.451,z:-301.477,ry:1.62794};
function local({x,z,ry,scaleX=1,scaleZ=1}){
  const c=Math.cos(ry),s=Math.sin(ry);
  return (u,v,...more)=>[x+c*u*scaleX+s*v*scaleZ,z-s*u*scaleX+c*v*scaleZ,...more];
}

export function workshopApron(root,ground,jars,counters,image){
  const step=local(stair);
  const table=counters.find(({x,z})=>Math.hypot(x-meliteCounter[0],z-meliteCounter[1])<.3);
  const stores=jars.filter(({x,z})=>Math.hypot(x+460.15,z+306.13)<1.6);
  const field=image&&streetWear(image);
  if(field){
    const {walk,daub}=field;
    // Fan out from the stairs to the two crossing points at the kerb.
    walk([step(.04,.73,1.58,.87),step(-.22,2.26,2.13,1),
      step(-.48,4.12,1.77,.94),[-456.1,-299.51,1.66,.80],
      [-454.19,-298.63,1.63,.72],[-452.57,-298.55,1.66,.19]]);
    walk([step(.51,1.18,1.83,.76),step(.85,2.83,1.55,.92),
      [-459.18,-305.03,1.72,.94],[-457.09,-306.55,1.43,.79],
      [-454.3,-307.08,1.15,.63],[-450.6,-307.7,1.57,.31]]);
    for(const side of [-1,1]){
      for(let j=0;j<=9;j++)daub(...step(side*(1.68+.42*j),-.12,1.45,.91,0));
      for(let i=0;i<4;i++)daub(...step(side*1.69,.26*i,.78,.95,0));
    }
    for(const {x,z} of stores)daub(x,z,1.17,.91,0);
  }

  const contact=new MeshBuilder(),litter=new MeshBuilder(),rng=mulberry32(66024);
  // Dark rings under solid feet fall away to zero at the outer edge.
  // Follow the actual soil triangles on both sides of a slope change.
  function patch(x,z,rx,rz,angle,strength){
    const c=Math.cos(angle),s=Math.sin(angle);
    function vertex(t,i,a){
      const theta=Math.PI*i/8,r=t*(1+.046*Math.sin(theta*5+x+z));
      const u=rx*r*Math.cos(theta),v=rz*r*Math.sin(theta);
      const px=x+c*u+s*v,pz=z-s*u+c*v;
      return contact.v(px,ground(px,pz)+.003,pz,0,1,0,[.027,.017,.011,a*strength]);
    }
    const center=vertex(0,0,1);
    let last;
    for(const [r,a] of [[.24,.93],[.41,.58],[.68,.17],[1,0]]){
      const row=Array.from({length:16},(_,i)=>vertex(r,i,a));
      for(let i=0;i<16;i++){
        const j=(i+1)%16;
        if(last)contact.q(last[i],last[j],row[j],row[i]);
        else contact.t(center,row[j],row[i]);
      }
      last=row;
    }
  }
  for(const {x,z,sc} of stores)patch(x,z,.53*sc,.51*sc,0,.79);
  for(const sign of [-1,1]){
    for(const v of [.24,.68])patch(...step(sign*1.67,v),.235,.64,stair.ry,.54);
    patch(...step(sign*3.5,-.02),2.21,.32,stair.ry,.56);
  }
  patch(...step(0,.99),2.06,.35,stair.ry,.69);

  const chip=new T.IcosahedronGeometry(1);
  function scatter(x,z,width,clay,i){
    if(stores.some(p=>Math.hypot(x-p.x,z-p.z)<.29*p.sc+width))return;
    const yaw=6.28*rng();
    const shard=clay&&i%3===0;
    const geo=shard?sherd(650+i,width,yaw):chip.clone()
      .scale(width*.58,width*.147,width*(.25+.21*rng())).rotateY(yaw);
    const {position:p}=geo.attributes;
    const pigment=new T.Color(clay?[0xb57555,0x95573f,0xe0ab79,0x633e32][i%4]:
      [0xd5c6aa,0xbdad96,0x978576,0xe4d9c5][i%4]);
    for(let j=0;j<p.count;j++){
      const px=x+p.getX(j),pz=z+p.getZ(j);
      p.setXYZ(j,px,ground(px,pz)+p.getY(j)+(shard?-.001:width*.058),pz);
    }
    litter.merge(geo,null,[pigment.r,pigment.g,pigment.b,1]);
    if(width>.083)patch(x,z,width*.94,width*.67,yaw,.41);
  }
  // Sweep broken pottery against the return and toward the storage jars.
  // Never dirty the stair itself or leave a fragment on its approach.
  for(const [u,v,w,d,n] of [[2.61,.63,.63,.54,18],[4.55,1.57,.68,1.12,19],
    [-2.41,.45,.5,.38,13],[3.92,4.61,.82,.47,9]]){
    for(let j=0;j<n;j++)scatter(...step(u+w*(rng()*2-1),v+d*(rng()*2-1)),
      .026+.131*rng()**2,j%4!==1,j);
  }
  if(table){
    const at=local(table);
    for(const sign of [-1,1]){
      for(const z of [-1.05,1.10]){
        const [x,v]=at(sign*1.65,z);
        patch(x,v,.28,.29,table.ry,.74);
        field?.daub(x,v,.9,.67,0);
      }
      for(const z of [-.129,.489])patch(...at(sign*1.22,z),.22,.23,table.ry,.72);
      for(let j=0;j<18;j++)scatter(...at(sign*(.49+.65*rng()),.03+1.11*rng()),
        .025+.108*rng()**2,false,j);
    }
    patch(...at(0,.18),1.97,.71,table.ry,.24);
    field?.walk([at(-1.82,2.76,1.14,.22),at(-.88,1.39,1.37,.83),
      at(.41,1.11,1.47,.94),at(1.76,1.61,1.31,.82),at(2.18,2.65,1.12,.28)]);
  }
  chip.dispose();
  for(const shadow of [true,false]){
    const g=(shadow?contact:litter).geometry();
    if(shadow)g.setAttribute('color',g.attributes.aux);
    else{
      const a=g.attributes.aux,c=new Float32Array(a.count*3);
      for(let i=0;i<a.count;i++)c.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);
      g.setAttribute('color',new T.BufferAttribute(c,3));
      ensureStoneUV(g);
    }
    g.deleteAttribute('aux');
    const mat=shadow?new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}):
      declareFinish(new T.MeshStandardMaterial({name:'Melite pottery fragments',vertexColors:true,roughness:.93}),{kind:'pottery'});
    const mesh=new T.Mesh(g,mat);
    mesh.name=shadow?'Melite:workshop-contact':'Melite:workshop-sweepings';
    mesh.receiveShadow=!shadow;if(shadow)declareRole(mesh,{front:'none'});
    mesh.userData.streetDetailMaxDist=53;
    root.add(mesh);
  }
}
