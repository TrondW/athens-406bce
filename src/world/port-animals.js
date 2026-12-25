// Dogs on the wharves and in the lanes, pack donkeys by the porticoes and
// pigeons after the spilt grain: the city's own animal models (see
// ATTRIBUTIONS.md). With the townspeople they breathe, look about and walk
// (portBeasts, for living/beasts.js). Without them the plain models stand in,
// fetched when the visitor first comes near the harbour.
import {patient} from '../core/in-steps.js';
import {at as addressOf} from '../core/address.js';
import {InstancedMesh,Color} from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PORT_FEATURES,PORT_STREETS,portSurface,quayBay} from '../geo/port-layout.js';
import {onGoods,porterPaths} from '../geo/port-quay.js';
import {square} from '../geo/port-places.js';
import {at} from './port-kit.js';
import {filterStaticInstances} from './tree-batches.js';

const hash=(a,b)=>{const v=Math.sin(a*33.1+b*87.7)*43758.5453;return v-Math.floor(v)};
export function animalPlaces(){
  const out={dog_standing:[],dog_resting:[],donkey_laden:[],pigeon_pecking:[],cat_resting:[]};
  const put=(kind,x,z,yaw,size=1)=>{if(!onGoods(x,z,.45))out[kind].push([x,z,yaw,size])};
  for(const f of PORT_FEATURES)if(f.kind==='quay')for(let i=1;i<f.count;i++){
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw),u=quayBay(f,i),go=(kind,du,v,yaw,size)=>put(kind,f.shore[0]+(u+du)*c+v*s,f.shore[1]-(u+du)*s+v*c,yaw,size),h=hash(i,f.shore[0]);
    if(i%5===1)go('dog_standing',0,-2,6.28*h,.98);
    if(i%5===4)go('dog_resting',-2.1,-6.7,6.28*h);
    if(i%6===3)go('donkey_laden',.6,-11.3,f.yaw+1.57+.3*h);
    if(i%7===2)go('cat_resting',2.4,-6.6,6.28*h,1.05);
    if(i%3===2)for(let k=0;k<4;k++)go('pigeon_pecking',-.8+1.7*hash(i,k),1.0+1.0*hash(k,i),6.28*hash(k,h));
  }
  for(const [u,v,kind] of [[-24,-3,'dog_standing'],[6,-1,'dog_resting'],[24,2,'dog_standing'],[-27,15,'donkey_laden'],[28,19,'donkey_laden']])put(kind,...square(u,v),u);
  for(let i=0;i<16;i++)put('pigeon_pecking',...square(2+3.2*hash(i,1)+(i%2)*9,-14+3*hash(i,2)),6.28*hash(i,3));
  for(const f of PORT_STREETS)if(/avenue|cross/.test(f.id)){
    const [a,b]=f.pts,len=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
    for(let t=40,i=0;t<len;t+=83,i++){const o=i%2?4.1:-4.1;put(['dog_standing','dog_resting','donkey_laden'][i%3],a[0]+tx*t-tz*o,a[1]+tz*t+tx*o,Math.atan2(tx,tz)+(i%2)*3.1)}
  }
  return out;
}
const besidePorters=(x,z,r)=>porterPaths().some(pts=>pts.slice(1).some(([c,d],i)=>{
  const [a,b]=pts[i],l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));
  return Math.hypot(a+(c-a)*t-x,b+(d-b)*t-z)<r;
}));
/** The same places for the animals that move: [id,x,z,yaw]. Pigeons keep off the porters' way. */
export const portBeasts=()=>Object.entries(animalPlaces()).flatMap(([kind,list])=>{
  const bird=kind==='pigeon_pecking';
  return list.filter(([x,z])=>!bird||!besidePorters(x,z,1)).map(([x,z,yaw])=>[bird?'pigeon_perched':kind,x,z,yaw]);
});
export function portAnimals(root,ground){
  let asked=false;
  return ()=>{
    if(asked)return;
    asked=true;
    const loader=patient(new GLTFLoader()),tint=[0xffffff,0xe8d2b4,0xc9b29a,0xf6efe6].map(c=>new Color(c));
    for(const [kind,list] of Object.entries(animalPlaces()))if(list.length)loader.loadAsync(addressOf(`/external_assets/pbr/models/animals/${kind}.glb`)).then(({scene})=>{
      scene.updateMatrixWorld(true);
      const parts=[];let low=Infinity;
      scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.computeBoundingBox();low=Math.min(low,g.boundingBox.min.y);parts.push([g,o.material])});
      for(const [g,material] of parts){
        g.translate(0,-low,0);
        const mesh=new InstancedMesh(g,material,list.length);
        mesh.name='port:animal-'+kind;
        list.forEach(([x,z,yaw,size],i)=>{const y=portSurface(x,z,ground)??ground(x,z);mesh.setMatrixAt(i,at(x,y,z,yaw,{sx:size,sy:size,sz:size}));mesh.setColorAt(i,tint[i%4])});
        mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=true;
        mesh.computeBoundingSphere();
        filterStaticInstances(mesh,.5,true,kind.startsWith('pigeon')?45:85,true);
        root.add(mesh);
      }
    }).catch(()=>{});
  };
}
