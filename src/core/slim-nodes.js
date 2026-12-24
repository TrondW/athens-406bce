// The builders describe every surface as a WebGPU node graph. WebGL draws with
// its own finish and reads nothing from the graph but its textures. Once a
// material has its finish, a single node that keeps those textures, in the
// order in which they are found, takes the place of each graph. It is a real
// node: a builder who later adds to a shared material can still do so.
import {Node} from 'three/webgpu';

const done=new WeakMap();
export function texturesOf(root){const all=looking(root);for(;;){const s=all.next();if(s.done)return s.value}}
function *looking(root){
  const seen=new Set([root]),out=[];
  let count=0;
  for(const n of seen){
    if(++count%16===0)yield;
    if(n.isTextureNode&&n.value)out.push(n);
    if(n.getChildren)for(const child of n.getChildren())seen.add(child);
  }
  return out;
}
// The way in which a texture was laid out can be the largest part of a graph.
class Kept extends Node{
  constructor(value){super('vec4');this.isTextureNode=true;this.value=value}
  *getChildren(){}
}
class Slim extends Node{
  constructor(textures,type){super(type);this.textures=textures}
  *getChildren(){yield* this.textures}
}
export function slimNodes(material){for(const _ of slimming(material));}
function *slimming(material){
  if(!material?.isNodeMaterial)return;
  for(const k of Object.keys(material)){
    const n=material[k];
    if(!k.endsWith('Node')||!n?.isNode||n instanceof Slim)continue;
    if(!done.has(n)){const found=yield* looking(n);done.set(n,new Slim([...new Set(found.map(t=>t.value))].map(t=>new Kept(t)),n.nodeType))}
    if(material[k]===n)material[k]=done.get(n);
  }
}

// Looking through all graphs takes over a second, and frees memory only. It is
// done bit by bit once the visitor has control.
const line=new Set();let now=null;
export const slimLater=material=>{if(material?.isNodeMaterial)line.add(material)};
export function slimSome(ms=1,clock=()=>performance.now()){
  if(!line.size&&!now)return;
  const end=clock()+ms;
  do{
    if(!now){const [m]=line;if(!m)return;line.delete(m);now=slimming(m)}
    if(now.next().done)now=null;
  }while(clock()<end);
}
