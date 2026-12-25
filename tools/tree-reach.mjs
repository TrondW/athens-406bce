// Measures how far the leaves and boughs of every planted model reach, for the
// rule that keeps trees out of walls (src/world/tree-room.js).
//   node tools/tree-reach.mjs          writes src/data/tree-reach.js
//   node tools/tree-reach.mjs --check  exits 1 if a tree has changed since
// Run after any change to the form of a tree.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
/** Sectors round the trunk, height of a slice and unit of the radius in metres. */
const SECTORS=16,SLICE=.4,STEP=.04;
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const src=f=>import(pathToFileURL(path.join(root,'src',f)).href);
/** Farthest leaf or bough in each sector (from +x towards +z) of each slice above the soil. */
export function reachOf(meshes){
  let n=0;const far=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3();
  const mark=()=>{if(p.y<0)return;const j=Math.floor(p.y/SLICE),i=Math.floor((Math.atan2(p.z,p.x)/(2*Math.PI)+1)*SECTORS)%SECTORS,k=j*SECTORS+i;n=Math.max(n,j+1);far.set(k,Math.max(far.get(k)??0,Math.hypot(p.x,p.z)))};
  for(const {geometry:g,matrix} of meshes){
    const q=g.attributes.position,ix=g.index,get=(v,i)=>{v.fromBufferAttribute(q,ix?ix.getX(i):i);if(matrix)v.applyMatrix4(matrix)};
    for(let t=0,m=ix?ix.count:q.count;t<m;t+=3){get(a,t);get(b,t+1);get(c,t+2);
      const s=Math.min(24,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.12));
      for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){p.set(0,0,0).addScaledVector(a,(s-i-j)/s).addScaledVector(b,i/s).addScaledVector(c,j/s);mark()}}
  }
  const out=new Uint8Array(n*SECTORS);for(const [k,r] of far)out[k]=Math.min(255,Math.ceil(r/STEP));
  return Buffer.from(out).toString('base64');
}
/** Trunk and forks between knee and shoulder as at most four rounds [x,z,radius], for whoever walks against them. */
export function stemsOf(g){
  const p=g.attributes.position.array,ix=g.index?.array,n=ix?ix.length:p.length/3;let rounds=[];const wood=[];
  for(const h of [.5,.75,1,1.25]){
    // The cut through the wood at this height, as points a few centimetres apart.
    const cells=new Map();
    for(let t=0;t<n;t+=3){
      const cut=[];
      for(let k=0;k<3;k++){const a=3*(ix?ix[t+k]:t+k),b=3*(ix?ix[t+(k+1)%3]:t+(k+1)%3);if((p[a+1]-h)*(p[b+1]-h)<0){const f=(h-p[a+1])/(p[b+1]-p[a+1]);cut.push([p[a]+f*(p[b]-p[a]),p[a+2]+f*(p[b+2]-p[a+2])])}}
      if(cut.length<2)continue;const [[x,z],[u,v]]=cut,m=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.03));
      for(let i=0;i<=m;i++){const a=x+(u-x)*i/m,b=z+(v-z)*i/m,k=Math.floor(a/.07)+','+Math.floor(b/.07);if(!cells.has(k))cells.set(k,[]);cells.get(k).push([a,b])}
    }
    while(cells.size){
      const [first]=cells.keys(),queue=[first],points=[];
      for(let k;(k=queue.pop())!==undefined;){const l=cells.get(k);if(!l)continue;cells.delete(k);points.push(...l);const [i,j]=k.split(',').map(Number);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)queue.push((i+a)+','+(j+b))}
      const xs=points.map(q=>q[0]),zs=points.map(q=>q[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2,r=Math.max(...points.map(q=>Math.hypot(q[0]-x,q[1]-z)));
      // A twig, or a bough that hangs out sideways, bends when he passes.
      if(r>.04&&Math.hypot(x,z)<.68){rounds.push([x,z,r]);wood.push(...points)}
    }
  }
  const join=([x,z,r],[u,v,s])=>{const d=Math.hypot(u-x,v-z);if(d+s<=r)return [x,z,r];if(d+r<=s)return [u,v,s];const R=(d+r+s)/2,f=(R-r)/d;return [x+(u-x)*f,z+(v-z)*f,R]};
  for(;;){
    let best=null;
    for(let i=0;i<rounds.length;i++)for(let j=0;j<i;j++){const one=join(rounds[i],rounds[j]),more=one[2]**2-Math.max(rounds[i][2],rounds[j][2])**2;if(!best||more<best.more)best={more,one,i,j}}
    if(!best||rounds.length<=4&&best.more>.004)break;
    rounds=rounds.filter((_,k)=>k!==best.i&&k!==best.j).concat([best.one]);
  }
  const inside=([x,z],[u,v,r])=>Math.hypot(x-u,z-v)<=r+.005;
  for(const r of [...rounds].sort((a,b)=>a[2]-b[2]))if(rounds.length>1&&wood.every(q=>!inside(q,r)||rounds.some(o=>o!==r&&inside(q,o))))rounds=rounds.filter(o=>o!==r);
  // The walker is held an arm's breadth off. So the bark itself may stand a hand out of the round.
  return rounds.map(([x,z,r])=>[x,z,Math.max(.08,r-.08)].map(v=>Math.round(v*100)/100)).sort((a,b)=>b[2]-a[2]);
}
export async function measure(){
  const {kinds}=await src('world/shade-planting.js'),{treeForms}=await src('plants/tree-forms.js'),{treeShape}=await src('plants/trees.js'),{oliveCrown}=await src('world/olive-stand.js'),{groveOliveWood}=await src('world/grove-olive.js'),{scans}=await src('plants/scans.js');
  const table={},stems={};
  for(const kind of ['plane-a','plane-b','stone-pine',...kinds]){const s=treeShape(kind);table[kind]=reachOf([{geometry:s.leaves},{geometry:s.wood}]);if(!(treeForms[kind]?.height<=3))stems[kind]=stemsOf(s.wood)}
  for(const [kind,name] of [['olive-a','attica-olives-searsia'],['olive-b','attica-olives-island']]){const wood=groveOliveWood(name,'veteran');table[kind]=reachOf([{geometry:oliveCrown(name)},{geometry:wood}]);stems[kind]=stemsOf(wood)}
  const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new T.Texture()}));
  for(const [kind,url] of [['cypress',scans.cypress.url],['shrub',scans.maquis.url]]){
    const b=readFileSync(root+url),{scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),''),list=[];
    scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isMesh)list.push({geometry:o.geometry,matrix:o.matrixWorld})});table[kind]=reachOf(list);
  }
  return {table,stems};
}
export const text=({table,stems})=>'// Written by tools/tree-reach.mjs from the tree models. Radius of each sector, slice by slice.\nexport const SECTORS='+SECTORS+',SLICE='+SLICE+',STEP='+STEP+';\nexport const treeReach={\n'+Object.entries(table).map(([k,v])=>`  '${k}':'${v}',\n`).join('')+'};\n// What a walker meets of trunk and forks: rounds [x,z,radius] in the metres of the model.\nexport const treeStems={\n'+Object.entries(stems).map(([k,v])=>`  '${k}':${JSON.stringify(v)},\n`).join('')+'};\n';
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const at=path.join(root,'src/data/tree-reach.js'),now=text(await measure());let old='';try{old=readFileSync(at,'utf8')}catch{}
  if(old===now)console.log('tree reach: up to date');
  else if(process.argv.includes('--check')){console.error('A tree has changed its form. Run node tools/tree-reach.mjs');process.exit(1)}
  else{writeFileSync(at,now);console.log('wrote src/data/tree-reach.js',(now.length/1024).toFixed(1)+' kB')}
  process.exit(0);
}
