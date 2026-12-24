// Runs inside the city page (bin/shoot.mjs --js). Walks into the temples, the Odeion, the Tholos
// and all furnished houses, so that rooms which load late are there, and lists every mesh with what
// its name used to decide and what its declaration decides. See tools/render-roles.mjs, job "rooms".
const A=window.__ATHENS,root=A.worldRoot,g=window.__heightAt,rooms=window.__INTERIORS;
const {explainRole,roleOf}=await import('/src/core/roles.js'),{explainFinish}=await import('/src/materials/finish.js');
const {sort}=await import('/src/world/house-fronts.js'),{suits}=await import('/src/core/gl-far-forms.js');
const lights=await import('/src/core/night-lights.js');
const wait=ms=>new Promise(q=>setTimeout(q,ms));
const seen=new Map(),visits=[],ids=new Set();
const walk=async(id,x,y,z,tx,tz,steps=80)=>{
  for(let i=0;i<steps;i++){window.__filmStep(1/60,[x,y,z],[tx,y,tz],60,0);if(i%4==3)await wait(20)}
  let fresh=0;const named={meshes:[],materials:[]};
  root.traverse(o=>{
    if(!o.isMesh||!o.geometry||!o.material||ids.has(o.uuid))return;
    ids.add(o.uuid);fresh++;
    const path=[];for(let a=o.parent;a&&a!==root;a=a.parent)path.unshift(a.name||a.type);
    const m=[].concat(o.material)[0],role=explainRole(o),finish=explainFinish(m,o,path.join('/')),f=sort(o);
    if(role.by==='name')named.meshes.push(o.name);
    if(finish.by==='name')named.materials.push(m.name||o.name+' (unnamed)');
    const row={path:path.join('/'),name:o.name,material:m.name,role:role.role,by:role.by,finish:finish.finish,fby:finish.by,
      clear:!!(m.transparent&&m.opacity<.5),lod:!!o.userData.isNeighborhoodLod,drawn:!!(o.geometry.attributes.position&&!o.isSkinnedMesh&&!o.isBatchedMesh),
      seat:!!o.geometry.attributes.fireSeat,sort:f&&[f.k,!!f.civic,f.near??null],suits:suits(o),count:o.isInstancedMesh?o.instanceMatrix.count:1};
    const key=JSON.stringify(row).replace(/\d+/g,'#');
    if(seen.has(key))seen.get(key).n++;else seen.set(key,{...row,n:1});
  });
  visits.push({id,fresh,...named});
};
await walk('street',182,1.7+g(182,-187),-187,168,-210,60);
const fires=[];root.updateMatrixWorld(true);const home=root.matrixWorld.clone().invert();
root.traverse(m=>{if(!m.isMesh||!/^(Parthenon|Hephaisteion|Nike|Ilissos|Odeion):.*flames$/.test(m.name))return;
  const p=m.geometry.attributes.position,q=m.position.clone().fromBufferAttribute(p,0).applyMatrix4(m.matrixWorld).applyMatrix4(home);fires.push([m.name.split(':')[0],q.x,q.y,q.z])});
for(const [id,x,y,z] of fires)await walk(id,x+1.5,y+.2,z+1,x,z);
const {MONUMENTS_406BCE:M}=await import('/src/data/monuments_406bce.js'),tholos=Object.values(M).find(m=>/^Tholos/.test(m.name));
{const [x,z]=tholos.enu;await walk('Tholos',x,g(x,z)+2.2,z,x+4,z)}
for(const e of [...rooms.entries]){
  const b=window.__openInterior(e.spec.id);if(!b)continue;
  await rooms.waitForAssets();await walk(b.id,b.x,b.y+1.6,b.z,b.x+Math.sin(b.rotY),b.z+Math.cos(b.rotY),60);
}
const lamps=lights.modelledFires(root).map(f=>[f.x,f.y,f.z,f.power].map(v=>+v.toFixed(2))),windows=lights.litWindows(root).length;
return {visits,fires,rows:[...seen.values()],lamps,windows};
