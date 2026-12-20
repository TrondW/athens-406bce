// The masonry channel supports a strip of damp grass just outside its
// coping. Along the open Ilissos, wider stands follow the low terraces
// beside the shingle. Reserve the high bank for the riverside walk.
import {BufferGeometry,Float32BufferAttribute,InstancedMesh,MeshStandardMaterial,
  DoubleSide,Color,Object3D} from 'three/webgpu';
import {ANCIENT_STREAMS,ANCIENT_ROADS,distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {clearDoorsteps} from '../city/threshold-crafts.js';
import {originX,originZ,planSpan} from '../city/house-approaches.js';
import {agraiAbutment} from '../city/agrai.js';
import {RNG} from '../core/rng.js';
import {ilissosBoulders} from './ilissos-boulders.js';
import {sedgeLight} from './ilissos-margins.js';
import {filterStaticInstances} from './tree-batches.js';

const tau=Math.PI*2;

export function riparianSites(bases,{width,data},soil){
  const scale=width/planSpan,sites=[],rocks=new Map();
  for(const rock of ilissosBoulders()){
    const k=Math.floor(rock.x/8);
    for(let j=k-1;j<=k+1;j++){
      if(!rocks.has(j))rocks.set(j,[]);
      rocks.get(j).push(rock);
    }
  }
  for(const name of ['ilissos','eridanos']){
    const {pts,width:channelWidth}=ANCIENT_STREAMS[name],canal=name==='eridanos';
    const limit=channelWidth*.5+(canal?.97:.12);
    for(let j=1;j<pts.length;j++){
      const [a,b]=pts[j-1],[u,v]=pts[j];
      const length=Math.hypot(u-a,v-b),dx=(u-a)/length,dz=(v-b)/length;
      for(const side of [-1,1]){
        const rng=new RNG(name+'/silt/'+j+'/'+side);
        for(let d=rng.range(0,3);d<length;d+=rng.range(2.2,5.3)){
          const cx=a+dx*d,cz=b+dz*d;
          const wet=.5+.29*Math.sin(.14*cx+.23*cz+side*2)+.21*Math.sin(.34*cx-.47*cz);
          const reach=rng.range(1.4,4.6),spread=rng.range(.49,1.56);
          const drift=limit+rng.range(.48,canal?3.5:5.4);
          const vigor=rng.range(.7,1.21)*(.66+.61*wet);
          const count=rng.int(10,19)+Math.floor(13*wet);
          const flowers=rng.chance(.32);
          for(let i=0;i<count;i++){
            const [along,across]=rng.disk();
            const l=d+along*reach,w=side*(drift+across*spread+.53*along);
            const x=a+l*dx-w*dz,z=b+l*dz+w*dx;
            const bloom=flowers&&rng.chance(.4);
            const size=Math.min(1.45,rng.range(.72,1.32)*vigor*(1-.34*Math.abs(along)));
            const radius=(bloom?.44:.57)*size+.04;
            // Draw before testing the path map. A repair to one
            // landing should not move the rest of this bank.
            const tall=!bloom&&drift-limit<3.4;
            const height=size*rng.range(.8,1.25)*(tall?1.32:.84)*(canal?.83:1);
            const yaw=tau*rng.random(),tint=rng.range(.78,1.12);
            // Keep the footbridge and both covered reaches clear. At
            // Agrai reserve the approaches to the ford and the stairs.
            if(canal){
              if(x>-471&&x<-317)continue;
            }else{
              if(Math.abs(x-560.12)<4.8+radius||agraiAbutment(x,z,radius+.75))continue;
              if(rocks.get(Math.floor(x/8))?.some(r=>
                  (x-r.x)**2+(z-r.z)**2<(r.rad*1.82+radius)**2))continue;
            }
            // Leave the old path thirteen metres from the centre of
            // the bend and the worn descent from Agrai unobstructed.
            const dist=distToPolylineWithTangent(x,z,pts).dist;
            if(dist<limit+radius||dist>limit+(canal?5:6.7)-radius)continue;
            const col=Math.floor((x-originX)*scale),row=Math.floor((z-originZ)*scale);
            if(col>=0&&row>=0&&col<width&&row<width){
              const k=2*(row*width+col);
              if(data[k+1]>13||data[k]>200)continue;
            }
            sites.push({name,x,z,bloom,radius,size,height,yaw,tint,wet});
          }
        }
      }
    }
  }
  // Keep nearby shoots in a common patch but let the bases breathe.
  // Each grass fan has a much smaller footprint than its arching leaves.
  const accepted=[],ordered=clearDoorsteps(sites,bases,[],ANCIENT_ROADS);
  ordered.sort((a,b)=>a.x-b.x);
  next:for(const p of ordered){
    const {x,z,size}=p;
    for(let i=accepted.length-1;i>=0&&x-accepted[i].x<.54;i--){
      const q=accepted[i];
      if((x-q.x)**2+(z-q.z)**2<(.178*(size+q.size))**2)continue next;
    }
    const y=soil(x,z),r=.32*size;
    if(!Number.isFinite(y))continue;
    for(const [u,v] of [[r,0],[-r,0],[0,r],[0,-r]])
      if(Math.abs(soil(x+u,z+v)-y)>.35*r)continue next;
    p.y=y;
    accepted.push(p);
  }
  return accepted;
}

// Arching leaf blades, with a darker heart and a few sunlit dry tips.
// On lower broad-leaved herbs the flowering stems carry lilac whorls.
function fan(bloom){
  const rng=new RNG('river fan/'+bloom),pos=[],rgb=[],tri=[];
  function point(x,y,z,tint){
    pos.push(x,y,z);rgb.push(tint.r,tint.g,tint.b);
    return pos.length/3-1;
  }
  const blades=bloom?11:17;
  for(let i=0;i<blades;i++){
    const q=Math.sqrt(i/blades),angle=i*2.4+rng.range(-.24,.24);
    const c=Math.cos(angle),s=Math.sin(angle);
    const reach=(.16+.35*q)*rng.range(.8,1),h=rng.range(.63,1.13)*(1-.43*q)*(bloom?.51:1);
    const width=bloom?rng.range(.043,.075):rng.range(.013,.025);
    const green=new Color(rng.pick(bloom?[0x497839,0x45814a,0x649641]:[0x678e32,0x729840,0x4b7938,0x629637]));
    const tip=new Color(q>.83&&rng.chance(.48)?0xc5ab67:0xa4be51);
    const twist=rng.range(-.91,1.13);
    for(const t of [0,.43,.77,1]){
      // Outlying shoots spread at the base while the tallest blades
      // lean together above the water. Stay inside the existing reserve.
      const spread=bloom?.046:.103;
      const r=spread*q+reach*(bloom?.73:1)*t*(.45+.55*t)-Math.max(0.,spread-.046)*q*t;
      const y=t?h*t*(1.71-.71*t-.6*q*t*t):-.116;
      const w=width*(bloom?.14+3.5*t*(1-t):1.06-.54*t);
      const tint=green.clone().lerp(tip,t**4*.83).multiplyScalar(.48+.68*t);
      const a=angle+twist*t,k=pos.length/3;
      for(const sign of t===1?[0]:[-1,1])
        point(c*r-sign*w*Math.sin(a)+.12*(1.-q)*t*t,y,s*r+sign*w*Math.cos(a),tint);
      if(t){
        tri.push(k-2,k-1,k);
        if(t<1)tri.push(k-1,k+1,k);
      }
    }
  }
  if(bloom)for(let i=0;i<3;i++){
    const a=tau*i/3,c=Math.cos(a),s=Math.sin(a),h=rng.range(.44,.77);
    const mid=t=>[.18*c*t,t*h,.18*s*t];
    const stem=new Color(0x659448),bud=new Color(0xac70ae);
    const k=pos.length/3;
    for(const t of [-.22,1]){
      const [x,y,z]=mid(t);
      for(const sign of [-1,1])point(x-.008*sign*s,y,z+.008*sign*c,stem);
    }
    tri.push(k,k+1,k+2,k+1,k+3,k+2);
    for(let j=0;j<7;j++){
      const [x,y,z]=mid(.71+.045*j),b=a+j*2.4,r=.053-.003*j;
      const u=Math.cos(b)*r,v=Math.sin(b)*r;
      const f=point(x,y,z,stem);
      const tint=bud.clone().lerp(new Color(0xf9d5f6),.29+.083*j);
      point(x+u-.44*v,y+.04,z+v+.44*u,tint);
      point(x+u+.44*v,y+.04,z+v-.44*u,tint);
      point(x+1.13*u,y+.064,z+1.13*v,tint);
      tri.push(f,f+1,f+2,f+1,f+3,f+2);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  g.setIndex(tri);
  g.computeVertexNormals();
  return sedgeLight(g);
}

export function addRiparianGrowth(root,bases,chart,soil){
  const groups=new Map(),pose=new Object3D(),tint=new Color();
  const shapes=[fan(false),fan(true)];
  const mat=new MeshStandardMaterial({name:'riparian-growth',vertexColors:true,side:DoubleSide,roughness:.9});
  mat.userData.groundFlora=true;
  for(const p of riparianSites(bases,chart,soil)){
    const key=p.name+'-'+(p.bloom?'loosestrife':'rushes')+':'+Math.floor(p.x/184);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(p);
  }
  for(const [key,items] of groups){
    const {bloom}=items[0],range=bloom?54:106;
    const batch=new InstancedMesh(shapes[+bloom],mat,items.length);
    batch.name=key;
    batch.castShadow=batch.userData.castShadow=false;
    batch.receiveShadow=true;
    batch.userData.streetDetailMaxDist=range+4;
    for(const [i,{x,y,z,size,height,yaw,wet,tint:light}] of items.entries()){
      pose.rotation.y=yaw;
      pose.position.set(x,y-.018,z);
      pose.scale.set(size,height,size);
      pose.updateMatrix();
      batch.setMatrixAt(i,pose.matrix);
      batch.setColorAt(i,tint.setRGB(1.26-.46*wet,.93+.18*wet,.74+.49*wet).multiplyScalar(light));
    }
    filterStaticInstances(batch,.08,false,range);
    root.add(batch);
  }
}
