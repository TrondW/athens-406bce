// Runs inside the city page (bin/shoot.mjs --js). It lists what the renderer decided for every mesh:
// shadow, batching, distance, water, finish. See tools/render-roles.mjs.
const engine=window.__ATHENS,root=engine.worldRoot,streamer=engine.cityStreamer??window.__STREAMER??null;
const sections=await import('/src/core/gl-sections.js');
const roles=await import('/src/core/roles.js').catch(()=>null);
const finishes=await import('/src/materials/finish.js').catch(()=>null);
const n=v=>typeof v==='number'?+v.toFixed(4):v;
const listed=new Map(),casters=new Map();
if(streamer){
  for(const key of ['streetDetailMeshes','nearClutterMeshes','detailMeshes','monumentDetailMeshes','citizenBatches'])
    for(const row of streamer[key]??[])listed.set(row.obj,key+(row.maxDist===undefined?'':':'+n(row.maxDist)));
  for(const mesh of streamer.acropolisSummitMeshes??[])listed.set(mesh,'summit');
  for(const [key,cell] of streamer.neighborhoodCells??[]){
    for(const mesh of cell.full)listed.set(mesh,'full:'+key);
    for(const mesh of cell.lod)listed.set(mesh,'lod:'+key);
  }
  for(const row of streamer.shadowCasters??[])casters.set(row.obj,row.kind);
}
const meshes=[];
root.traverse(o=>{if(o.isMesh&&o.geometry&&o.material)meshes.push(o)});
const shadow=new Map(meshes.map(o=>[o,o.castShadow]));
// The page prepares what it has seen. Prepare the rest as well, so the record is complete.
for(const o of meshes)engine._prepareMesh(o);
const surface=m=>[m.type,m.name,m.userData?.glFinish??'',m.color?.getHexString?.()??'',n(m.roughness??-1),n(m.metalness??-1),
  +m.vertexColors,+m.transparent,m.side,m.aoMap?.name??'',m.customProgramCacheKey?.().replace(/\s+/g,' ').slice(0,260)??''].join('|');
const rows=meshes.map(o=>{
  const path=[];for(let a=o.parent;a&&a!==root;a=a.parent)path.unshift(a.name||a.type);
  const g=o.geometry,ud=o.userData,runs=sections.streetRuns(g);
  const row={path:path.join('/'),name:o.name,kind:o.isInstancedMesh?'I'+(ud.filteredTrees||ud.streetActors?'':o.instanceMatrix.count):o.isSkinnedMesh?'S':'M',
    size:g.index?.count??g.attributes.position?.count??0,
    cast:shadow.get(o)||casters.has(o),caster:casters.get(o)??'',receive:o.receiveShadow,street:engine.streetCells?.has(o)??false,
    list:listed.get(o)??'',far:ud.streetDetailMaxDist??'',
    batch:[ud.filteredTrees?'filtered':'',ud.occludePlacements?'placements':'',ud.actorEnvelope?`actor:${ud.actorCentre}:${ud.actorRadius}:${ud.actorStanding}`:'',
      runs?'runs'+runs.length+(runs.eyeIndex?'e':''):'',o._listeners?.dispose?.length?'tier'+o._listeners.dispose.length:''].filter(Boolean).join(','),
    depth:o.customDepthMaterial?.customProgramCacheKey?.().slice(0,60)??'',
    walk:ud.walkable??'',surface:[].concat(o.material).map(surface).join(' + ')};
  if(roles?.explainRole)row.role=roles.explainRole(o);
  return row;
});
const settled=finishes&&engine.finishes.sources?.().map(({source,mesh,context})=>({...finishes.explainFinish(source,mesh,context),mesh:mesh.name||mesh.parent?.name+'/'}));
const counts=roles?.roleCounts(root),materials=settled&&{materials:settled.length,maker:settled.filter(r=>r.by==='maker').length,name:settled.filter(r=>r.by==='name').length,named:settled.filter(r=>r.named).length};
return {meshes:rows,streamer:!!streamer,counts,materials,finishes:settled};
