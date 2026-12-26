// The whole city in Node, solid and without pictures, with a walker, a man and
// his horse in it. Used to go over real ways the way a visitor does.
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Texture,TextureLoader,Vector3,Group} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareWorld} from '../../tools/city-geometry.mjs';
import {offlineMonument} from '../../pipeline/monument-models.mjs';

const R=new URL('../../',import.meta.url),read=u=>readFileSync(new URL('.'+u,R)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

/** {world, ground, houses, soil, height, roads}: the colliders and floors of the finished city. */
export async function buildCity({trees=true}={}){
  const {loadDoorwayHerm}=await import('../../src/streaming/doorway-herm.js'),was=globalThis.fetch,load=TextureLoader.prototype.load,log=console.log;
  const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
  TextureLoader.prototype.load=()=>new Texture();
  GLTFLoader.prototype.loadAsync=async url=>{const b=read(url);return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
  GLTFLoader.prototype.load=function(url,ok,progress,fail){this.loadAsync(url).then(ok,fail)};
  console.log=()=>{};
  try{
    globalThis.fetch=async url=>new Response(read(url));
    await loadDoorwayHerm();
    const {world,houses}=await prepareWorld();
    const {heightAt}=await import('../../src/world/athens_heightfield.js'),{atticaGround}=await import('../../src/world/attica-ground.js');
    const {buildAthensRoadsAndWaterworks}=await import('../../src/city/athens_roads.js'),{buildAthensLivingProps}=await import('../../src/city/athens_living_props.js');
    const {buildAthensCrowds}=await import('../../src/living/crowds.js'),{buildIlissosTemple}=await import('../../src/world/athens_monuments.js'),{buildOutworks}=await import('../../src/city/outworks.js');
    const {buildAtticaCoreGeometry}=await import('../../src/world/athens_terrain_mesh.js'),{terrainSurface}=await import('../../src/world/ground-dressing.js'),soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
    const population={people:false,animals:false};
    const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks()),livingProps=offlineMonument(()=>buildAthensLivingProps(roads,population)),monuments=offlineMonument(()=>buildIlissosTemple());
    const {group,ground}=buildAthensCrowds(null,{soil,roads,livingProps,monuments,neighborhoods:Object.assign(new Group(),{userData:{houseColliders:houses}})},population);
    world.populateStreetObstacles(group.userData.streetObstacleColliders);
    const outworks=offlineMonument(()=>buildOutworks({ground:(x,z)=>atticaGround(x,z,heightAt),courses:[],world}));
    if(trees){
      const {buildAtticaFlora,waitForFloraModels}=await import('../../src/world/athens_flora.js');
      const flora=offlineMonument(()=>buildAtticaFlora(soil));
      await waitForFloraModels();world.populateTreeTrunks(flora.userData.treeColliders);
    }
    return {world,ground,houses,soil,roads,outworks,height:heightAt,floor:(x,z,by,from)=>ground.support(x,z,by,from)};
  }finally{globalThis.fetch=was;TextureLoader.prototype.load=load;console.log=log}
}

/** A man with his horse in that city, moved by keys like a visitor. */
export async function buildRider({world,floor}){
  const {dressed}=await import('./hero-rig.mjs'),listeners={},add=(n,f)=>(listeners[n]??=[]).push(f),dom={addEventListener:add,style:{},requestPointerLock(){}};
  globalThis.window??=globalThis;window.addEventListener=add;globalThis.document={addEventListener:add,body:{classList:{toggle(){},add(){},remove(){}}},getElementById:()=>null,querySelector:()=>null};
  const {FloatingOrigin}=await import('../../src/geo/enu.js'),{StreetWalkerController}=await import('../../src/core/walker_controller.js'),{Hero}=await import('../../src/game/hero.js'),{Horse}=await import('../../src/game/horse.js'),{SIZE}=await import('../../src/game/horse-gait.js');
  const {body}=await dressed(),engine={camera:new PerspectiveCamera(56),floatingOrigin:new FloatingOrigin(),renderer:{domElement:dom},setViewMode(){}};
  const walker=new StreetWalkerController(engine,{target:new Vector3(),update(){}},{getWalkableY:floor,collisionWorld:world}),group=new Group(),hero=new Hero(walker);
  hero.embody(body,group);const file=readFileSync(new URL('assets/vendor/stride/lykos-moves.bin',R));if(process.env.MOVES!=='0')hero.learn((await import('../../src/game/hero-moves.js')).readMoves(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)));const horse=hero.horse=new Horse(hero,group);hero.ready=true;
  const root=new Group(),v=(x,y,z)=>new Vector3(x,y,z);root.scale.setScalar(SIZE);group.add(root);
  horse.body={root,seat:v(0,1.09,-.13),withers:v(0,1.13,.14),bits:[v(.05,1.25,.7),v(-.05,1.25,.7)],pose(g){root.position.set(g.x,g.y,g.z);root.rotation.y=g.yaw},rein(){}};
  const names={KeyW:'w',ShiftLeft:'Shift',KeyE:'e'},fire=(n,code)=>{for(const f of listeners[n]??[])f({code,key:names[code]??code,target:null,preventDefault(){}})};
  return {walker,hero,horse,engine,down:c=>fire('keydown',c),up:c=>fire('keyup',c),/** Any event of window, page or picture. */event:(n,e={})=>{for(const f of listeners[n]??[])f({target:null,preventDefault(){},...e})},dom};
}

/** Follow a line of points. `by` is 'foot', 'ride' or 'lead'. On foot `third` says whether one looks from behind Lykos; without it the view stays as it was. */
export function follow(rig,line,by,{dt=1/60,limit=3,run=false,third}={}){
  const {walker:w,horse,hero}=rig,s=[0];for(let i=1;i<line.length;i++)s.push(s[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  const total=s.at(-1),at=q=>{let i=1;while(i<line.length-1&&s[i]<q)i++;const t=Math.min(1,(q-s[i-1])/(s[i]-s[i-1]));return [line[i-1][0]+(line[i][0]-line[i-1][0])*t,line[i-1][1]+(line[i][1]-line[i-1][1])*t]};
  const face=(p,x,z)=>Math.atan2(x-p[0],z-p[1]),[x0,z0]=line[0],yaw=face(at(2),x0,z0);
  rig.up('KeyW');if(horse.ridden){horse.dismount(true)}horse.state='none';horse.speed=0;hero.kind='foot';
  w.enterAt(x0,z0,yaw,-.1);if(by!=='foot'||third!==undefined)w.setThirdPerson(by!=='foot'||third);
  const out={by,reached:0,length:total,step:0,at:null,tags:{},stuck:null,time:0};
  if(by==='lead'){const [x,z]=line[0];horse.put(x,z,yaw+Math.PI,'Korax');horse._take()}
  if(by==='ride'){horse.put(x0,z0,yaw+Math.PI,'Korax');horse.state='ridden';hero.kind='horse';horse.want=0;horse.seenShift=w._shiftAt;horse.seenAlt=w._altAt}
  rig.down('KeyW');if(run)rig.down('ShiftLeft');
  // His own start may lie on a stall or in a hedge; the way counts from where he stands.
  const height=o=>rig.walker._groundYAt(o.x,o.z);
  let gone=0,idle=0,last=null,lastH=null;
  for(let n=0;n<(total/.9+20)/dt;n++){
    const p=w.worldPos;while(gone<total&&Math.hypot(at(gone)[0]-p.x,at(gone)[1]-p.z)<(by==='foot'?.9:2.2))gone+=.2;
    if(gone>=total){out.reached=total;break}
    w.yaw=Math.atan2(p.x-at(gone)[0],p.z-at(gone)[1]);w.update(dt);out.time+=dt;
    if(gone>out.reached+.15){out.reached=gone;idle=0}else if((idle+=dt)>limit){const o=by==='foot'?p:horse;out.stuck=[o.x,o.z].map(v=>+v.toFixed(1));break}
    const tag=w.lastCollision?.hitTag;if(tag)out.tags[tag]=(out.tags[tag]??0)+1;
    const o=by==='foot'?p:horse,y=by==='foot'?height(p):horse._ground(horse.x,horse.z);
    if(last&&n>20){const d=Math.abs(y-last.y),m=Math.hypot(o.x-last.x,o.z-last.z);if(m<.5&&d>out.step){out.step=d;out.at=[o.x,o.z].map(v=>+v.toFixed(1))}}
    last={x:o.x,z:o.z,y};
  }
  if(by==='lead')out.near=horse.near;
  rig.up('KeyW');if(run)rig.up('ShiftLeft');return out;
}
export {wrap};
