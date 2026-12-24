// Runs in the page once it has settled: stands beside plants of every kind that
// has a coarse form and lists any coarse plant drawn within 4 m of the eye.
//   node shoot.mjs COPY OUT --js tools/near-plants-page.js "id:x,h,z;x,h,z;fov"
// `bad` must be empty. The rule itself is held by test/near-plants.test.mjs.
const {allPlacements}=await import('/src/world/tree-batches.js');
const A=window.__ATHENS,g=window.__heightAt,out={bad:[],draws:0,nearest:1e9,eyes:0,fineNear:new Set(),coarse:0},M=[],seen={},eyes=[];
let top=window.__COURTS.group;while(top.parent)top=top.parent;
const fine=[];top.traverse(m=>{if(m.isInstancedMesh&&m.userData.treeTier==='near')fine.push(m)});
top.traverse(m=>{if(m.isInstancedMesh&&(m.userData.treeTier==='far'||m.userData.shrubTier?.role==='far'))M.push(m)});out.coarse=M.length;
for(const m of M){
  const kind=(m.name||'').replace(/-t[-\d_]+$/,''),a=allPlacements.get(m);
  if(!a?.count||(seen[kind]=(seen[kind]??0)+1)>2)continue;
  // The city moves under a floating origin. Take that shift out again.
  m.updateWorldMatrix(true,false);const w=m.matrixWorld.elements,o=window.__COURTS.group.parent.position;
  for(const i of [0,a.count>>1])eyes.push([a.matrices[16*i+12]+w[12]-o.x+1.6,a.matrices[16*i+14]+w[14]-o.z+.9]);
}
// Read each list at the moment of its draw call: a batch that is hidden or out
// of view keeps the list of an earlier eye, and nobody sees it.
let eye=null;
for(const m of M){
  const before=m.onBeforeRender;
  m.onBeforeRender=function(renderer,scene,camera,...rest){
    before.call(this,renderer,scene,camera,...rest);if(!eye||camera!==A.camera)return;out.draws++;
    const w=m.matrixWorld.elements,a=m.instanceMatrix.array,c=camera.matrixWorld.elements;
    for(let i=0;i<m.count;i++){const d=Math.hypot(a[16*i+12]+w[12]-c[12],a[16*i+14]+w[14]-c[14]);
      if(d<out.nearest)out.nearest=+d.toFixed(2);if(d<4)out.bad.push([m.name,+d.toFixed(2),eye.map(v=>+v.toFixed(1))])}
  };
}
for(const m of fine){const before=m.onBeforeRender;m.onBeforeRender=function(r,s,camera,...rest){before.call(this,r,s,camera,...rest);if(!eye||camera!==A.camera||out.fineNear.has(eye))return;
  const w=m.matrixWorld.elements,a=m.instanceMatrix.array,c=camera.matrixWorld.elements;for(let i=0;i<m.count;i++)if(Math.hypot(a[16*i+12]+w[12]-c[12],a[16*i+14]+w[14]-c[14])<4){out.fineNear.add(eye);return}}}
const step=Math.max(1,Math.ceil(eyes.length/170)); // a page run lasts nine minutes at most
for(const [x,z] of eyes.filter((_,i)=>i%step===0)){
  const s=[x,g(x,z)+1.65,z],t=[x-1.6,g(x,z)+1.2,z-.9];
  for(let i=0;i<2;i++)window.__filmStep(1/60,s,t,60,0);
  await new Promise(q=>setTimeout(q,15));eye=[x,z];window.__filmStep(1/60,s,t,60,0);eye=null;out.eyes++;
}
// How often the fine twin stood within 4 m: shows that the eyes were where they should be.
out.fineNear=out.fineNear.size;return out;
