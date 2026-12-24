// Small fixed works in the ground of the Agora: the row of starting posts on
// the Panathenaic Way, and the watered earth round Kimon's plane trees.
//
// Starting line. T. L. Shear Jr. reported a row of square stone bases, each
// with a socket for a wooden post, set across the Way in the north-west of the
// square and dated to the later fifth century (Hesperia 44, 1975, pp. 363-365).
// From general knowledge, not re-read for this file: the exact spot, five posts,
// their spacing and the rope are ours. The Way was the racecourse, the dromos.
//
// Planes. Kimon planted the Agora with plane trees (Plutarch, Cimon 13.8). A
// plane needs water all summer here, so each has a dished bed with an earth
// rim, wet when it was last filled. The beds are ours (conjectural).
import {BoxGeometry,BufferAttribute,BufferGeometry,Group,Mesh} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit,kitMaterial,MADE} from './sanctuary-surface.js';
import {tread} from '../city/trodden.js';
import {ANCIENT_ROADS} from '../city/athens_master_plan.js';

const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way').pts;
// Across the Way between the Altar of the Twelve Gods and the Painted Stoa.
const from=way.findIndex(([x])=>x===-356),[a,b]=[way[from],way[from+1]];
const run=Math.hypot(b[0]-a[0],b[1]-a[1]),along=[(b[0]-a[0])/run,(b[1]-a[1])/run],across=[-along[1],along[0]];
export const startingPosts=[-2,-1,0,1,2].map(i=>({
  x:a[0]+along[0]*9.5+across[0]*i*1.72,z:a[1]+along[1]*9.5+across[1]*i*1.72,yaw:Math.atan2(along[0],along[1]),
}));
// Planes that stand in or beside the square (src/world/athens_flora.js). A bed
// is laid only where the tree itself is found.
export const planeBeds=[
  [-384,-464],[-364,-449],[-377,-450],[-342,-447],[-382,-500],[-366,-508],[-356,-492],[-394,-448],[-352,-526],
  [-376,-444],[-315,-451],[-286,-446],[-372,-398],[-338,-382],[-298,-372],[-368,-356],[-334,-328],[-346,-426],
  [-348,-396],[-322,-400],[-332,-392],[-316,-386],[-310,-414],[-302,-396],
].map(([x,z],i)=>({x,z,r:1.02+.18*((i*7)%5)/4,seed:i}));

const wet=[.17,.120,.078],dry=[.36,.272,.180],rim=[.29,.212,.137];
// One dished bed: damp floor, raised rim, and a skirt that dies into the ground.
function bed({x,z,r,seed},ground){
  // The bank is a spade's depth of loose earth, slumped and trodden down on the
  // sides people pass. It dies away over half a metre with no edge to see.
  const rings=[[.10,.030,wet],[.50,.024,wet],[.78,.030,rim],[.93,.054,dry],[1.04,.062,dry],[1.18,.046,dry],[1.36,.016,dry],[1.56,-.05,dry]],n=40;
  const pos=[],col=[],uv=[],index=[];
  for(const [k,[f,h,c]] of rings.entries())for(let i=0;i<=n;i++){
    const t=i%n/n*Math.PI*2,wave=1+.08*Math.sin(3*t+seed)+.06*Math.sin(5*t+2*seed)+.04*Math.sin(11*t+seed+k)+.02*Math.sin(19*t+k*5),d=r*f*wave;
    const px=x+Math.cos(t)*d,pz=z+Math.sin(t)*d,worn=h>.04?.45+.55*Math.max(0,Math.sin(2*t+seed)*.6+.4*Math.sin(5*t+seed*2)+.35):1,lump=k>1&&k<7?.012*Math.sin(9*t+seed*3+k*2)+.008*Math.sin(17*t+k*4):0;
    pos.push(px,ground(px,pz)+h*worn+lump,pz);uv.push(px,pz);
    const tone=.92+.16*Math.sin(7*t+seed+k);col.push(...c.map(v=>v*tone));
    if(k&&i){const q=pos.length/3-1;index.push(q,q-n-1,q-n-2,q,q-n-2,q-1)}
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
  g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
  g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));
  const surf=new Float32Array(pos.length/3*2);for(let i=0;i<surf.length;i+=2){surf[i]=MADE.earth;surf[i+1]=.3}
  g.setAttribute('surf',new BufferAttribute(surf,2));
  g.setIndex(index);g.computeVertexNormals();
  // The sides may be wound either way after a mirror; the light must be above.
  const normal=g.attributes.normal;
  if(normal.getY(0)<0){for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];g.setIndex(index);g.computeVertexNormals()}
  return g.toNonIndexed();
}
export function agoraGround(ground,treeAt=()=>true){
  const k=kit('agora ground'),poros=[.40,.34,.25],oak=[.235,.155,.095],parts=[];
  for(const p of startingPosts){
    const y=ground(p.x,p.z);
    k.add(new BoxGeometry(.66,.30,.60),poros,[p.x,y-.118,p.z],[0,p.yaw,0]);
    k.as('wood',()=>k.rod([p.x,y-.05,p.z],[p.x,y+1.22,p.z],.058,oak,10,.050));
    k.as('cloth',()=>k.rod([p.x,y+1.02,p.z],[p.x,y+1.05,p.z],.066,[.42,.10,.07],10));
  }
  const cloth=startingPosts.map(p=>[p.x,ground(p.x,p.z)+1.035,p.z]);
  // The rope stands slack between the posts: nobody races today. One bay is
  // left open so that carts and walkers keep the middle of the road.
  for(const i of [0,3]){const [p,q]=[cloth[i],cloth[i+1]];
    k.as('cloth',()=>k.cord([p,[(p[0]+q[0])/2,(p[1]+q[1])/2-.20,(p[2]+q[2])/2],q],.011,[.50,.41,.27],10,5));}
  const beds=planeBeds.filter(({x,z})=>treeAt(x,z));
  for(const o of beds){parts.push(bed(o,ground));tread(o.x,o.z,o.r*1.75)}
  return {posts:k.done(),beds:parts};
}

export function createAgoraGround({root,ground,collisionWorld}){
  const group=new Group();group.name='agora-ground';root.add(group);
  const trunk=(x,z)=>!collisionWorld||/tree|trunk/.test(collisionWorld.resolveCapsule(x,z,ground(x,z),.35)?.hitTag??'');
  const {posts,beds}=agoraGround(ground,trunk),stone=kitMaterial();
  const add=(name,g,shadow)=>{const m=new Mesh(g,stone);m.name='agora:'+name;m.castShadow=m.userData.castShadow=shadow;m.receiveShadow=true;group.add(m)};
  add('starting-posts',posts,true);
  if(beds.length)add('plane-tree-beds',mergeGeometries(beds),false);
  group.userData.beds=beds.length;
  return {group,update(camera){
    group.visible=Math.hypot(camera.position.x-root.position.x+345,camera.position.z-root.position.z+430)<230;
  }};
}
