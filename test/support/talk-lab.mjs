// A conversation without a picture: the real scenes, places and lenses of the
// story in the solid city, with people who only stand where they are put.
import {spots} from '../../src/game/story-acts.js';
globalThis.innerWidth??=1280;globalThis.innerHeight??=720;
const el=()=>new Proxy(function(){},{get:(t,k)=>k==='hidden'?false:k===Symbol.toPrimitive?()=>'':k==='length'?0:k===Symbol.iterator?function*(){}:el(),set:()=>true,apply:()=>el()});
/** world, ground: of buildCity. tall(id): of the cast. */
export async function talkLab({world,ground},{names,tall=()=>1}){
  const {Talk}=await import('../../src/game/talk.js');globalThis.document??={};document.body??={classList:{add(){},remove(){}}};document.createElement??=()=>el();
  const people=new Map(),low={sit:1.18,squat:.85,ground:.78,sleep:.2};
  const cast={people,extras:new Set(),place(id,{x,z,yaw=0,clip='idle'}){const s=people.get(id)??{id};Object.assign(s,{x,z,yaw,want:clip,turnTo:null});people.set(id,s)},has:id=>people.has(id),remove:id=>people.delete(id),
    head(id){const s=people.get(id);return {x:s?.x,z:s?.z,y:s?ground(s.x,s.z)+(low[s.want]??1.69)*tall(id):undefined,yaw:s?.yaw??0}},turn(id,x,z){const s=people.get(id);if(s)s.yaw=Math.atan2(x-s.x,z-s.z)},
    clip(id,c){const s=people.get(id);if(s)s.want=c},look(){},stay(){},feel(){},say(){},hush(){},clearView(){},showAll(){}};
  const w={worldPos:{x:0,y:0,z:0},velocity:{x:0,z:0,set(){}},yaw:0,pitch:0,eyeHeight:1.68,playerRadius:.28,playerHeight:1.75,baseFov:56,_groundYAt:ground,collisionWorld:world,_feetY:0};
  const hero={visible:true,away:false,faceTo(){},play(){},release(){}};
  const xp={walker:w,collision:world,getHour:()=>16,engine:{camera:{updateProjectionMatrix(){}},post:null},settings:{motion:'on'},touch:{on:false},closeLabel(){},arrival:{},_place(e,a,f){xp.placedAt={e,a,f}},lens:{u:1},root:{append(){}}};
  const g={xp,cast,names,hero,state:{flags:{},items:[]},at:new Map(),things:{},busy(){},free(){},met(){},sound(){},restore(){},clearNear(){},view(kind,talk){return g.mode?g.mode.call(g,kind,talk):null}};
  const talk=new Talk(g);talk.light=()=>{};talk._lamp=()=>{};
  return {talk,cast,hero,w,g,spots,/** Set him down there, looking at somebody. */stand(x,z,yaw){w.worldPos.x=x;w.worldPos.z=z;w._feetY=ground(x,z);w.worldPos.y=w._feetY+w.eyeHeight;w.yaw=yaw}};
}
