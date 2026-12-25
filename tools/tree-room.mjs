// Walks round every tree and shrub of the city, gives each room beside what is
// built (src/world/tree-room.js) and writes down what was decided, so that the
// page need not look again.
//   node tools/tree-room.mjs          writes src/data/tree-places.js
//   node tools/tree-room.mjs --check  exits 1 if the answers have changed since
// Run after any change to houses, walls, monuments or planting. Takes a minute.
// Where houses or trees have changed and nobody ran this, the page looks for
// itself, which takes a second or two if it is the whole city.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Texture,TextureLoader} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const src=f=>import(pathToFileURL(path.join(root,f)).href);
/** The planted city and, of every group of plants, what the gardener decided. `fresh` ignores what is written. */
export async function plantCity({fresh=true}={}){
  const read=u=>{const b=fs.readFileSync(path.join(root,String(u).replace(/^\.?\/*/,'').replace(/\?.*/,'')));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
  const old={fetch:globalThis.fetch,load:TextureLoader.prototype.load,model:GLTFLoader.prototype.loadAsync,call:GLTFLoader.prototype.load,log:console.log,warn:console.warn};
  const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
  globalThis.fetch=async u=>new Response(read(u));TextureLoader.prototype.load=()=>new Texture();
  GLTFLoader.prototype.loadAsync=async u=>loader.parseAsync(read(u),'');
  GLTFLoader.prototype.load=function(u,ok,_,fail){this.loadAsync(u).then(ok,fail)};console.log=console.warn=()=>{};
  try{
    const {loadAthensTerrain,heightAt}=await src('src/world/athens_heightfield.js');await loadAthensTerrain();
    const {afresh}=await src('src/world/tree-room.js');afresh.on=fresh;
    await src('src/city/athens_neighborhoods.js');
    const {buildAtticaFlora,waitForFloraModels}=await src('src/world/athens_flora.js'),{buildAtticaCoreGeometry}=await src('src/world/athens_terrain_mesh.js');
    const {terrainSurface}=await src('src/world/ground-dressing.js'),{offlineMonument}=await src('pipeline/monument-models.mjs');
    const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt),flora=offlineMonument(()=>buildAtticaFlora(soil));
    await waitForFloraModels();afresh.on=false;
    return {flora,soil,made:{...afresh.made}};
  }finally{globalThis.fetch=old.fetch;TextureLoader.prototype.load=old.load;GLTFLoader.prototype.loadAsync=old.model;GLTFLoader.prototype.load=old.call;console.log=old.log;console.warn=old.warn}
}
export const written=made=>`// Written by tools/tree-room.mjs: where trees and shrubs without room went, and
// how they grow there. src/world/tree-room.js reads it.
export const treePlaces={
${Object.entries(made).sort(([a],[b])=>a<b?-1:1).map(([k,v])=>`  ${k}:{shapes:'${v.shapes}',squares:'${v.squares}',rows:'${v.rows}'}`).join(',\n')}
};
`;
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const at=path.join(root,'src/data/tree-places.js'),{flora,made}=await plantCity(),text=written(made);
  if(fs.readFileSync(at,'utf8')===text)console.log('tree places: up to date',JSON.stringify(flora.userData.treeRoom));
  else if(process.argv.includes('--check')){console.error('Trees, houses or walls have changed since src/data/tree-places.js was written. Run node tools/tree-room.mjs');process.exit(1)}
  else{fs.writeFileSync(at,text);console.log('tree places written',(text.length/1e3).toFixed(0)+' kB',JSON.stringify(flora.userData.treeRoom))}
  process.exit(0);
}
