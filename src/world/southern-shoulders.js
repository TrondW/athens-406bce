// Dry pockets of exposed bedding, splinters and summer grass. The groups
// follow the terrain and road margins, with independent seeds per site.
import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {RNG} from '../core/rng.js';
import {atticaGround} from './attica-ground.js';

const {sin,cos,PI}=Math;
const tau=PI*2;
const rock=[0x9b8064,0xa99578,0xb29c7a,0xc4b39c,0xaf9372,0xcab9a3];
const straw=[0xbd9559,0xada268,0x929351,0xbaa466,0xc3aa72,0x87843c];
const scrub=[0x626633,0x7a7d39,0x5d642f,0x848145,0x696c37];
const gate=ANCIENT_ROADS.find(r=>r.id==='phaleron_road');
const corridor=ANCIENT_ROADS.find(r=>r.id==='piraeus_highway');

function batch(name){
  const position=[],color=[],indices=[],rgb=new T.Color();
  function vertex(x,y,z,tint,gain){
    const id=position.length/3;
    position.push(x,y,z);
    rgb.set(tint).multiplyScalar(gain);
    color.push(rgb.r,rgb.g,rgb.b);
    return id;
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93});
    m.name=name;if(name.endsWith('-grass'))grows(declareFinish(m,{kind:'leaf'}),'grass');
    const mesh=new T.Mesh(g,m);
    mesh.name=name;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=true;
    mesh.userData.streetDetailMaxDist=178;
    return mesh;
  }
  return {vertex,indices,finish,position};
}

export function southernShoulders(soil){
  const result=new T.Group();
  result.name='southern-shoulders';
  const floor=(x,z)=>atticaGround(x,z,soil);
  function site(name,road,patches,station){
    const rng=new RNG('summer/'+name);
    const stones=batch(name+'-scree'),grass=batch(name+'-grass'),rush=batch(name+'-thatch');
    const flakes=[],tufts=[];
    function clear(x,z,radius){
      if(!road)return true;
      return distToPolylineWithTangent(x,z,road.pts).dist>road.width*.5+radius+1;
    }
    function flake(x,z,r,angle){
      if(!clear(x,z,r*1.2))return;
      const tint=rng.pick(rock),c=cos(angle),s=sin(angle),n=rng.int(5,8);
      const y=floor(x,z),depth=rng.range(.26,.69),height=r*rng.range(.22,.49);
      flakes.push({x,z,c,s,along:r*1.12,across:r*depth});
      const left=.28*(floor(x+r,z)-floor(x-r,z)),back=.28*(floor(x,z+r)-floor(x,z-r));
      const top=stones.vertex(x,y+height,z,tint,1.17);
      for(let i=0;i<n;i++){
        const a=tau*(i+rng.range(-.17,.17))/n;
        const u=cos(a)*rng.range(.79,1.12),v=sin(a)*depth;
        const dx=c*u+s*v,dz=c*v-s*u;
        const high=y+height*rng.range(.68,.98)+left*dx+back*dz;
        const lip=rng.range(.72,.93);
        const k=stones.vertex(x+r*dx*lip,high,z+r*dz*lip,tint,rng.range(.8,1.1));
        const foot=floor(x+r*dx,z+r*dz);
        stones.vertex(x+r*dx,Math.min(foot-.024,high-.017),z+r*dz,tint,.38);
        const next=top+1+((i+1)%n)*2;
        stones.indices.push(top,next,k,k,next,k+1,next,next+1,k+1);
      }
    }
    function tussock(x,z,size,dry){
      if(!clear(x,z,size))return;
      const b=dry?rush:grass,palette=dry?straw:scrub;
      const blades=dry?15:24;
      tufts.push({x,z,size,p:b.position,first:b.position.length,blades});
      for(let j=0;j<blades;j++){
        const a=j*2.4+rng.range(-.25,.25),dx=cos(a),dz=sin(a);
        const spread=rng.range(.09,.52);
        const u=x+dx*spread*size*.42,v=z+dz*spread*size*.42;
        const y=floor(u,v),tint=rng.pick(palette);
        const width=size*(dry?.015:.034)*rng.range(.67,1.2);
        const height=size*(1.08-spread)*rng.range(.6,1.2);
        const bend=.5*spread*size;
        const k=b.vertex(u-width*dz,y-.022,v+width*dx,tint,.38);
        b.vertex(u+width*dz,y-.022,v-width*dx,tint,.39);
        b.vertex(u+dx*bend*.34-width*dz,y+height*.64,v+dz*bend*.34+width*dx,tint,.88);
        b.vertex(u+dx*bend*.34+width*dz,y+height*.64,v+dz*bend*.34-width*dx,tint,1.03);
        b.vertex(u+dx*bend*1.6+.13*height,y+height,v+dz*bend*1.6,tint,1.22);
        b.indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
      }
    }
    for(let i=0;i<patches;i++){
      const {x,z,yaw,scale}=station(rng,i);
      const c=cos(yaw),s=sin(yaw);
      const extent=scale*rng.range(.65,1.83);
      const n=rng.int(6,18);
      const ledge=rng.chance(.45);
      for(let j=0;j<n;j++){
        const [a,b]=rng.disk(),u=a*extent,v=b*extent*.48;
        const r=scale*(j===0&&ledge?.53:.032+.21*rng.random()**3);
        flake(x+c*u+s*v,z+c*v-s*u,r,yaw+rng.range(-.37,.37));
      }
      for(let j=0;j<5;j++){
        const [a,b]=rng.disk();
        tussock(x+a*extent,z+b*.84*extent,scale*rng.range(.16,.44),j>=2);
      }
    }
    // Later outcrops can cover the roots of an earlier tuft. Move only
    // those clumps into a neighbouring crack, preserving the stone beds,
    // blade variation and seed sequence across the hillside.
    for(const {x,z,size,p,first,blades} of tufts){
      const near=flakes.filter(f=>Math.abs(f.x-x)<3&&Math.abs(f.z-z)<3);
      function exposed(u,v){
        for(const f of near){
          const a=u-f.x,b=v-f.z;
          const dx=Math.max(0,Math.abs(a*f.c-b*f.s)-f.along);
          const dz=Math.max(0,Math.abs(a*f.s+b*f.c)-f.across);
          if(dx*dx+dz*dz<(.36*size+.012)**2)return false;
        }
        return true;
      }
      if(exposed(x,z))continue;
      for(let j=1;j<=144;j++){
        const a=2.4*j+z,d=.105*Math.sqrt(j),dx=d*cos(a),dz=d*sin(a);
        if(!exposed(x+dx,z+dz)||!clear(x+dx,z+dz,size))continue;
        for(let i=first;i<first+blades*15;i+=15){
          const u=(p[i]+p[i+3])*.5,v=(p[i+2]+p[i+5])*.5;
          const dy=floor(u+dx,v+dz)-.022-p[i+1];
          for(let k=i;k<i+15;k+=3){
            p[k]+=dx;p[k+1]+=dy;p[k+2]+=dz;
          }
        }
        break;
      }
    }
    for(const b of [stones,grass,rush])result.add(b.finish());
  }
  // Shallow, similarly oriented beds exposed between houses on the slope.
  site('mouseion',null,31,(rng,i)=>{
    const along=rng.range(2,21),offset=(i%2?1:-1)*rng.range(2.3,5.4);
    return {x:-465+along*.75+offset*.66,z:389-along*.66+offset*.75,
      scale:rng.range(.35,.95),yaw:rng.range(-.32,.16)};
  });
  // Isolated clumps on the steep sides. Keep the stair, gateway and
  // Ilissos crossing unobstructed, including the width of the gutter.
  site('itonian',gate,74,(rng,i)=>{
    const z=rng.range(626,672),x=125+(z-615)*95/345;
    return {x:x+(i%2?1:-1)*(5+rng.random()**2*16),z,
      scale:rng.range(.58,1.59),yaw:rng.range(-.24,.24)};
  });
  // The road between the Long Walls crosses a gentler, drier slope.
  site('long-walls',corridor,105,(rng,i)=>{
    if(i>=81){
      // Sparser growth on either side of the path past the shelters.
      // Leave its centre and the openings in front of the tents clear.
      const t=rng.range(8,38),d=i%3===0?rng.range(2.6,4.1):-rng.range(2.8,8.2);
      return {x:-1222-.92*t-.39*d,z:539+.39*t-.92*d,scale:rng.range(.36,.79),yaw:rng.range(-.65,.19)};
    }
    // Beside the first reaches of the road beyond the Koile Gate.
    const along=rng.range(24,205),side=(i%2?1:-1)*(6+rng.random()**2*15);
    let left=along,k=1;
    while(k<corridor.pts.length-1){
      const l=Math.hypot(corridor.pts[k][0]-corridor.pts[k-1][0],corridor.pts[k][1]-corridor.pts[k-1][1]);
      if(left<l)break;
      left-=l;k++;
    }
    const [a,b]=corridor.pts[k-1],[c,e]=corridor.pts[k],l=Math.hypot(c-a,e-b),u=(c-a)/l,v=(e-b)/l;
    return {x:a+u*left-v*side,z:b+v*left+u*side,yaw:rng.range(-.4,.3),scale:rng.range(.48,1.33)};
  });
  return result;
}
