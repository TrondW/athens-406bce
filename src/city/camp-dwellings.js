// The camp between the Long Walls: four kinds of dwelling on the sites that
// long-wall-camp.js lays out. From a distance each is one light mesh, drawn
// in blocks along the road. Near the walker the full household takes its
// place. Which family has which kind is conjectural.
import {DoubleSide,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {campDwelling,campFar,campKinds} from '../world/camp-kit.js';
import {freshKit,surfaced} from '../world/sanctuary-surface.js';
import {campSites} from './long-wall-camp.js';
import {shelterCloth} from './long-wall-shelters.js';
import {partBefore} from '../game/hero-fade.js';

// Sailcloth and hair tents, reed huts, and huts of old house timber.
const share=[.34,.58,.80,1],block=300,near=40,gone=new Matrix4().makeScale(0,0,0);
let group=null,linen=null;
const full=new Map();
// Boards, reeds and poles of the huts part before the camera as the cloth does, for it may stand behind them.
let timber=null;
const campTimber=()=>timber??=partBefore(freshKit());

export function campLinen(){
  if(linen)return linen;
  linen=new MeshStandardMaterial({color:0xffffff,roughness:.94,side:DoubleSide,vertexColors:true});
  linen.name='refugee-weathered-canvas';linen.map=linen.bumpMap=shelterCloth();linen.bumpScale=.007;
  linen.userData.partsBefore='cloth'; // it parts between him and the camera, as an awning does
  return linen;
}
export function campDwellings(){
  group=new Group();group.name='long-walls:dwellings';
  const rnd=mulberry32(4060218),blocks=new Map(),sites=[];
  for(const t of campSites().tents){
    const r=rnd(),k=share.findIndex(v=>r<v),key=k+'/'+Math.floor(t.x/block)+'/'+Math.floor(t.z/block);
    if(!blocks.has(key))blocks.set(key,[]);
    const o={tent:t,kind:campKinds[k],x:t.x,z:t.z};blocks.get(key).push(o);sites.push(o);
  }
  const shapes=campKinds.map(campFar);
  for(const [key,list] of blocks){
    const mesh=new InstancedMesh(shapes[+key[0]],campLinen(),list.length);
    mesh.name='long-walls:dwellings-'+list[0].kind;
    for(const [i,o] of list.entries()){mesh.setMatrixAt(i,o.tent.matrix);o.far=mesh;o.index=i}
    mesh.computeBoundingSphere();
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;mesh.userData.filteredTrees=true;
    group.add(mesh);
  }
  group.userData.sites=sites;
  return group;
}
// Sites for the walker's surroundings, shown and hidden by outworks.js.
export function campNearSites(){
  const swap=(o,matrix)=>{o.far.setMatrixAt(o.index,matrix);o.far.instanceMatrix.needsUpdate=true};
  return (group?.userData.sites??[]).map(o=>({kind:'dwelling:'+o.kind,x:o.x,z:o.z,far:near,show(){
    const made=!full.has(o.kind);if(made){const d=campDwelling(o.kind);full.set(o.kind,{...d,things:surfaced(d.things)})}
    const {cloth,things}=full.get(o.kind),mesh=new Group();mesh.name='camp-dwelling:'+o.kind;
    for(const [g,m] of [[cloth,campLinen()],[things,campTimber()]]){
      const part=new Mesh(g,m);part.castShadow=part.receiveShadow=part.userData.castShadow=true;part.name=mesh.name;mesh.add(part);
    }
    mesh.matrixAutoUpdate=false;mesh.matrix.copy(o.tent.matrix);
    swap(o,gone);
    return {mesh,made};
  },hide(){swap(o,o.tent.matrix)}}));
}
// People of the camp for the townspeople's posts (src/living/folk-city.js):
// washing, pounding grain, spinning at the door, children at their games.
export function campPosts(){
  const posts=[];
  for(const [i,{tent:t,kind}] of (group?.userData.sites??[]).entries()){
    if(i%3===1)continue;
    const at=(u,v,turn,act,who,things=[],more={})=>{const c=Math.cos(t.rotY),s=Math.sin(t.rotY),a=u*t.scale,b=v*t.scale;return {x:t.x+a*c+b*s,z:t.z-a*s+b*c,yaw:t.rotY+turn,act,who,things,trusted:true,...more}};
    const people=[];
    if(i%2)people.push(at(3.3,.5,Math.PI/2,'idle',{sex:'women'}));
    else people.push(at(.95,3.35,.3,'spin',{sex:'women',age:i%4?'adult':'elder'},['spindle','distaff']));
    if(kind==='hair'||kind==='reed')people.push(at(kind==='hair'?1.95:-1.1,4.05,Math.PI,'pound',{sex:'women'},['pestle','mortar']));
    if(i%5<2)people.push(at(-.75,4.0,Math.PI,'squat',{sex:i%2?'men':'women',age:'child'}));
    if(i%7===0)people.push(at(-1.5,3.2,0,'lean',{sex:'men',age:'elder',dress:'himation'},['staff']));
    posts.push({x:t.x,z:t.z,when:'rest',talk:false,people});
  }
  return posts;
}
