import {readFileSync} from 'node:fs';
export const R=new URL('../../',import.meta.url).pathname;
export const T=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
globalThis.self??=globalThis;
export function plain(file){ // drop pictures so that Node can read it
  const b=readFileSync(R+'external_assets/people-web/'+file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n));
  delete j.images;delete j.textures;delete j.samplers;j.extensionsUsed=j.extensionsRequired=undefined;
  j.materials=j.materials?.map(m=>({name:m.name}));
  let s=Buffer.from(JSON.stringify(j));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);const rest=b.subarray(20+n),h=Buffer.alloc(20);
  h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(20+s.length+rest.length,8);h.writeUInt32LE(s.length,12);h.writeUInt32LE(0x4e4f534a,16);
  const o=Buffer.concat([h,s,rest]);return o.buffer.slice(o.byteOffset,o.byteOffset+o.length);
}
export const glb=f=>new Promise((a,b)=>new GLTFLoader().parse(plain(f),'',a,b));
const fromDisk=u=>glb('../'+u.split('external_assets/')[1]);
/** The horse's body as it is drawn, with the points of its four soles. Without pictures. */
export async function saddled(){
  T.TextureLoader.prototype.load=()=>new T.Texture();GLTFLoader.prototype.loadAsync=fromDisk;
  const {loadHorseBody}=await import('../../src/game/horse-body.js'),horse=await loadHorseBody();
  const skin=horse.root.getObjectByName('horse-body'),at=skin.geometry.attributes.position,soles=[[],[],[],[]],v=new T.Vector3();
  for(let i=0;i<at.count;i++){v.fromBufferAttribute(at,i);if(v.y<.012)soles[(v.x>0?0:2)+(v.z>0?1:0)].push(i)}
  /** Sole n in the world: its middle, and its lowest point over the ground. */
  horse.sole=(n,ground)=>{const c=new T.Vector3();let low=9;for(const i of soles[n]){v.fromBufferAttribute(at,i);skin.applyBoneTransform(i,v);skin.localToWorld(v);c.add(v);low=Math.min(low,v.y-ground(v.x,v.z))}return {x:c.x/soles[n].length,z:c.z/soles[n].length,low}};
  return horse;
}
/** The whole dressed man in Node, without pictures. how: {level:'light'} as loadHeroBody() takes it. */
export async function dressed(how={}){
  globalThis.fetch=async u=>{const b=readFileSync(R+String(u).replace(/^\//,''));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b)}};
  T.TextureLoader.prototype.loadAsync=async()=>new T.Texture();GLTFLoader.prototype.loadAsync=fromDisk;
  const {loadHeroBody}=await import('../../src/game/hero-body.js'),{HeroMotion}=await import('../../src/game/hero-motion.js');
  const body=await loadHeroBody(how);return {body,motion:new HeroMotion(body.pose,body.clips,{scale:body.height})};
}
