// The camp between the Long Walls: four kinds of dwelling on the sites that
// long-wall-camp.js lays out. From a distance each is one light mesh, drawn
// in blocks along the road. Near the walker the full household takes its
// place. Which family has which kind is conjectural.
import {DoubleSide,Group,IcosahedronGeometry,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {campDwelling,campFar,campKinds} from '../world/camp-kit.js';
import {freshKit,kit,surfaced} from '../world/sanctuary-surface.js';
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
// What lies round a cooking fire of the camp: field stones as they were picked
// up, black where the flames reach them, ash and charcoal between and before them.
let ring=null;
export function campRing(){
  const k=kit('camp fire ring'),{rng}=k,stone=[.40,.35,.27],soot=[.030,.026,.023],ash=[.27,.25,.225],v=new Vector3();
  for(let i=0,a=.2;a<6.15;i++){
    const w=rng.range(.13,.23),h=rng.range(.09,.17),d=rng.range(.10,.17),r=.76+rng.range(-.04,.06),x=r*Math.cos(a+w/r),z=r*Math.sin(a+w/r),turn=-(a+w/r)+rng.range(-.3,.3);
    const g=new IcosahedronGeometry(1,1),p=g.attributes.position,cuts=Array.from({length:6},()=>[new Vector3(...rng.sphere()).normalize(),rng.range(.60,.88)]);
    for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j);for(const [n,l] of cuts){const o=v.dot(n)-l;if(o>0)v.addScaledVector(n,-o)}p.setXYZ(j,v.x,v.y,v.z)}
    g.computeVertexNormals();
    const tint=rng.range(.72,1.12),part=k.add(g,stone.map(c=>c*tint),[x,h*.45,z],[rng.range(-.2,.2),turn,rng.range(-.2,.2)],[d,h,w],.04),q=part.attributes.position,c=part.attributes.color;
    for(let j=0;j<q.count;j++){const near=Math.hypot(q.getX(j),q.getZ(j)),black=Math.max(0,Math.min(1,(r+.02-near)/.12+.25*Math.sin(9*q.getY(j)+31*q.getX(j))));c.setXYZ(j,...[c.getX(j),c.getY(j),c.getZ(j)].map((o,e)=>o+(soot[e]-o)*black*.92))}
    a+=2*w/r+rng.range(.01,.10);
  }
  // Raked out through the gap towards the cook.
  k.as('ash',()=>{k.turn([[1.02,-.05],[.86,.012],[.55,.03],[0,.035]],ash,[0,0,0],[],22);k.ball(.34,ash,[.93,-.01,-.06],[1.25,.16,.8],[],2)});
  for(let i=0;i<26;i++){const a=i*2.4,r=i%3?rng.range(.60,.98):rng.range(.9,1.25),s=rng.range(.014,.034);k.ball(s,i%4?soot:ash,[r*Math.cos(a),.025,r*Math.sin(a)],[1.3,.7,1],[a,a,0],0)}
  for(const [a,l] of [[.9,.5],[2.7,.44],[4.6,.52]]){const c=Math.cos(a),s=Math.sin(a);k.rod([.62*c,.20,.62*s],[(.62+l)*c,.06,(.62+l)*s],.032,[.16,.11,.07],7,.038)}
  return [k.done(),ring??=freshKit()];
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
