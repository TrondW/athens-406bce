// The masonry channel supports a strip of damp grass just outside its
// coping. Along the open Ilissos, wider stands follow the low terraces
// beside the shingle. Reserve the high bank for the riverside walk.
import {atBrook,brookDistance,brookLine} from './eridanos-bed.js';
import {declareFinish} from '../materials/finish.js';
import {InstancedMesh,MeshStandardMaterial,
  DoubleSide,Color,Object3D} from 'three/webgpu';
import {ANCIENT_STREAMS,ANCIENT_ROADS,distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {clearDoorsteps} from '../city/threshold-crafts.js';
import {originX,originZ,planSpan} from '../city/house-approaches.js';
import {agraiAbutment} from '../city/agrai.js';
import {RNG} from '../core/rng.js';
import {ilissosBoulders} from './ilissos-boulders.js';
import {hardRush,loosestrife,spikeMap} from './bank-herbs.js';
import {filterStaticInstances} from './tree-batches.js';
import {reedStand} from '../plants/reed.js';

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
          // Rushes stand close to the unwalled brook.
          const free=canal&&atBrook(cx)?1:0,roll=rng.range(.48,canal?3.5:5.4),drift=free?.75+.42*roll:limit+roll;
          // There they follow its own bends, not the middle of the old bed.
          const bend=free?brookLine(cx):null,shift=bend?(bend.x-cx)*-dz+(bend.z-cz)*dx:0;
          const vigor=rng.range(.7,1.21)*(.66+.61*wet);
          const count=rng.int(10,19)+Math.floor(13*wet);
          const flowers=rng.chance(.32);
          for(let i=0;i<count;i++){
            const [along,across]=rng.disk();
            const l=d+along*reach,w=shift+side*(drift+across*spread*(free?.5:1)+(free?.15:.53)*along);
            const x=a+l*dx-w*dz,z=b+l*dz+w*dx;
            const bloom=flowers&&rng.chance(.4);
            const size=Math.min(1.45,rng.range(.72,1.32)*vigor*(1-.34*Math.abs(along)));
            const radius=(bloom?.44:.57)*size+.04;
            // Draw before testing the path map. A repair to one
            // landing should not move the rest of this bank.
            const tall=!bloom&&(free||drift-limit<3.4);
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
            const brook=canal?brookDistance(x,z):undefined;
            if(free&&brook===undefined)continue;
            if(brook===undefined?dist<limit+radius:brook<1+radius*.4)continue;
            if(dist>limit+(canal?5:6.7)-radius)continue;
            const col=Math.floor((x-originX)*scale),row=Math.floor((z-originZ)*scale);
            if(col>=0&&row>=0&&col<width&&row<width){
              const k=2*(row*width+col);
              // The chart paints the banks of the old bed too; on the brook that is just where rushes stand.
              if(data[k+1]>13||!free&&data[k]>200)continue;
            }
            sites.push({name,x,z,bloom,radius,size,height,yaw,tint,wet,steep:brook!==undefined});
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
    const {x,z,size,steep}=p;
    for(let i=accepted.length-1;i>=0&&x-accepted[i].x<.54;i--){
      const q=accepted[i];
      if((x-q.x)**2+(z-q.z)**2<(.178*(size+q.size))**2)continue next;
    }
    const y=soil(x,z),r=.32*size;
    if(!Number.isFinite(y))continue;
    for(const [u,v] of [[r,0],[-r,0],[0,r],[0,-r]])
      if(Math.abs(soil(x+u,z+v)-y)>(steep?.7:.35)*r)continue next;
    p.y=y;
    accepted.push(p);
  }
  return accepted;
}

export function addRiparianGrowth(root,bases,chart,soil){
  const groups=new Map(),pose=new Object3D(),tint=new Color();
  const shapes=[hardRush(),loosestrife()];
  const mat=declareFinish(new MeshStandardMaterial({name:'riparian-growth',vertexColors:true,side:DoubleSide,roughness:.9}),{kind:'leaf'});
  mat.userData.groundFlora=true;
  const flower=mat.clone();
  flower.map=spikeMap();
  flower.alphaTest=.32;
  const sites=riparianSites(bases,chart,soil);
  for(const p of sites){
    const key=p.name+'-'+(p.bloom?'loosestrife':'rushes')+':'+Math.floor(p.x/184);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(p);
  }
  for(const [key,items] of groups){
    const {bloom}=items[0],range=bloom?54:106;
    const batch=new InstancedMesh(shapes[+bloom],bloom?flower:mat,items.length);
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
  // Canes over head height in broken beds at the wettest turns of the Ilissos.
  // Each root clump fits inside the clearance its rush was given. They keep clear of each other, so the water shows between them.
  const beds=new Map(),stood=[];
  for(const p of sites){
    const bed=Math.sin(p.x*.047+1.3)+Math.sin(p.z*.061-.7);
    if(p.name!=='ilissos'||p.bloom||p.wet<.5||p.size<.7||bed<.35)continue;
    if(stood.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<2.1))continue;
    stood.push(p);
    const key=stood.length%2+':'+Math.floor(p.x/420);
    if(!beds.has(key))beds.set(key,[]);
    beds.get(key).push(p);
  }
  const canes=[reedStand(1),reedStand(2)];
  for(const [key,items] of beds){
    const batch=new InstancedMesh(canes[+key[0]],mat,items.length);
    batch.name='ilissos-reeds-'+key;
    batch.castShadow=batch.userData.castShadow=false;batch.receiveShadow=true;
    batch.userData.streetDetailMaxDist=210;
    for(const [i,{x,y,z,size,yaw,wet,tint:light}] of items.entries()){
      const s=.72+.28*size;
      pose.rotation.y=yaw;pose.position.set(x,y-.05,z);pose.scale.set(s,s*(.8+.25*wet),s);pose.updateMatrix();
      batch.setMatrixAt(i,pose.matrix);batch.setColorAt(i,tint.setScalar(light));
    }
    filterStaticInstances(batch,.6,false,200);
    root.add(batch);
  }
}
