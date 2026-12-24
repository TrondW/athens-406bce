// The hero's house in the city: one stage at a time, with its colliders and
// beasts. The shapes are made in a worker (home-worker.js, home-build.js). The
// page only puts them together: a mesh at a time, its programs linked, its
// arrays sent to the graphics card one by one, and then the new house takes the
// place of the old one. No step of that is longer than a few milliseconds
// (test/home-smooth.test.mjs).
import {BufferAttribute,BufferGeometry,Camera,Group,Mesh,MeshBasicMaterial,Scene,Sphere,Vector3,WebGLRenderTarget} from 'three';
import {layPebbles} from '../arch/pebble-floor.js';
import {moduleWorker} from '../core/module-worker.js';
import {frameShare} from '../core/frame-share.js';
import {HOME,homeAt} from './home-site.js';
import {herm,homeSolids,levelAt,raise,STAGES} from './home-build.js';
import {soilAround} from './home-pack.js';
import {lampsDrawn,look,prepareLooks,twoRanges} from './home-look.js';
import {setHome} from './small-places.js';

export * from './home-build.js';

/** A cock, three hens, a goat, and the cat on the street wall: [kind of living/beasts.js, x, z, turn, more, from which stage]. */
export const yardBeasts=[['cat_resting',-2.05,-.25,1.3,{yOff:2.34},2],['chicken_stand',1.2,-8.1,.4,{},6],...[[.2,-7.7,2.1],[-1.6,-8.6,4],[-2.2,-4.6,1]].map(a=>['chicken_stand',...a,{hen:true},6]),['goat_standing',-5.6,-5.75,1.9,{},6]];
const WAIT='wait';

/** Asks the worker for a house. Resolves to its parts, or to null when there is no worker. */
export function homeMaker(start=()=>moduleWorker('../world/home-worker.js')){
  let worker=null,serial=0,rest=0;const asked=new Map();
  const over=e=>{console.warn('[home] no worker, the page builds the house itself:',e?.message??e);worker=null;for(const yes of asked.values())yes(null);asked.clear()};
  return (plan,low)=>{
    clearTimeout(rest);
    worker??=Promise.resolve().then(start).then(w=>{w.onmessage=({data})=>{const yes=asked.get(data.id);asked.delete(data.id);if(data.error)console.warn('[home]',data.error);yes?.(data.error?null:data);
      // It holds a good deal of the city's code; a house is wanted once in a few days.
      if(!asked.size)rest=setTimeout(()=>{w.terminate();worker=null},45000)};w.onerror=e=>{e.preventDefault?.();w.terminate();over(e)};return w});
    return new Promise(yes=>{const id=++serial;asked.set(id,yes);worker.then(w=>w.postMessage({id,plan,low}),over)});
  };
}

export class HomePlot {
  constructor({root,collision,ground,herds=()=>globalThis.__FOLK?.herds,add=g=>root.add(g),link=null,upload=null,make=null}){
    Object.assign(this,{root,herds,add,link,upload,make,stage:-1,choice:'workshop',key:'',group:null,making:null,next:null,beasts:[],pace:2.5,longest:0,linked:new Set()});
    this.ground=(x,z)=>ground(...homeAt(x,z))-HOME.level;
    for(const b of homeSolids()){
      const [cx,cz]=homeAt(b.x,b.z),isPassable=()=>!(this.stage>=b.from&&this.stage<=(b.to??99)&&(!b.only||b.only.includes(this.choice))),
        box={cx,cz,minY:HOME.level-2,maxY:HOME.level+b.h,tag:'home:'+b.id,isPassable,blocksCamera:!!b.eye};
      if(b.r)collision?.addCylinder({...box,radius:b.r});else collision?.addOBB({...box,halfW:b.w,halfD:b.d,rotY:HOME.yaw+(b.turn??0)});
    }
  }
  /** What should stand. It comes a few milliseconds at a time (work) and takes the old one's place when it is whole. */
  show({stage=0,choice='workshop',placed=[],building=false}={}){
    const key=[stage,choice,[...placed].sort().join(),building?1:0].join('|');if(key===this.key)return false;
    this.key=key;this.drop();this.making=this.build({stage,choice,placed:[...placed],building});return true;
  }
  get ready(){return !this.making}
  *build(plan){
    this.low??=soilAround(raise,this.ground);yield 'soil';
    yield* prepareLooks();
    let answer;this.make?.(plan,this.low).then(a=>answer=a??false,()=>answer=false);if(!this.make)answer=false;
    while(answer===undefined)yield WAIT;
    let next;
    if(answer)next=yield* assemble(answer,plan);else next=yield* raise({...plan,ground:this.ground});
    this.next=next;next.position.set(HOME.x,HOME.level,HOME.z);next.rotation.y=HOME.yaw;next.updateMatrixWorld(true);yield 'group';
    const meshes=[];next.traverse(o=>{if(o.isMesh)meshes.push(o)});
    // A program is linked once for a material and a set of arrays; most are there since the first house.
    if(this.link)for(const o of meshes){const kind=[o.material.name||o.material.uuid,...Object.keys(o.geometry.attributes),o.receiveShadow,!!o.isInstancedMesh,!!o.geometry.index].join();if(this.linked.has(kind))continue;this.linked.add(kind);let done=false;Promise.resolve(this.link([o])).catch(e=>console.warn('[home] shaders',e)).then(()=>{done=true});yield WAIT;while(!done)yield WAIT}
    if(this.upload)for(const o of meshes){if(!o.isInstancedMesh)this.upload(o.geometry);yield WAIT}
    this.place(next,plan);
  }
  /** Once a frame while there is something to do; ms: how much of the frame it may take. */
  work(ms=3){
    if(!this.making)return;const end=performance.now()+ms;let from=performance.now();
    do{
      let r;try{r=this.making.next()}catch(e){console.error('[home]',e);this.making=null;return}
      const now=performance.now();this.longest=Math.max(this.longest,now-from);from=now;
      if(r.done){this.making=null;return}
      if(r.value===WAIT)return;
    }while(performance.now()<end);
  }
  place(next,{stage,choice}){
    this.next=null;const old=this.group;
    if(old){this.root.remove(old);this.clear(old)}
    Object.assign(this,{stage,choice,group:next,smoke:next.getObjectByName('home:smoke'),small:next.children.filter(o=>/fittings|cobble|entry-|small-/.test(o.name))});
    this.add(next);if(this.smoke)this.smoke.visible=false;this.keep();
  }
  // Only what was made for this house is thrown away.
  clear(g){g.traverse(o=>{if(o.isMesh&&o.geometry&&!o.geometry.userData?.shared)o.geometry.dispose()})}
  drop(){this.making=null;if(this.next){this.clear(this.next);this.next=null}}
  /** Twice a second: from far off only the walls, roofs and trees are drawn. Smoke rises while supper is on the fire. */
  near(x,z,hour=12){
    if(!this.group)return;const d=Math.hypot(x-HOME.x,z-HOME.z)-9;
    for(const o of this.small)o.visible=d<26;
    if(this.smoke)this.smoke.visible=hour>17&&hour<20.6||hour>6&&hour<7.2;
  }
  // The city's own living animals, one more of each.
  keep(){
    const herds=this.herds();if(!herds)return;
    const want=yardBeasts.filter(b=>this.stage>=b[5]);
    if(want.length===this.beasts.length)return;
    for(const b of this.beasts){const i=herds.herd?.indexOf(b)??-1;if(i>=0)herds.herd.splice(i,1)}
    this.beasts=want.map(([kind,x,z,yaw,more],i)=>{const at=homeAt(x,z);return herds.add(kind,...at,HOME.yaw+yaw,7.1+i,{...more,home:at})}).filter(Boolean);
  }
}
/** The parts from the worker as a house. Rests after every mesh. */
export function* assemble({meshes,pebbles,herm:stands,goods},plan){
  const root=new Group(),fit=new Group(),attribute=l=>new BufferAttribute(l[0],l[1],l[2]);root.name='the house next door';root.userData.conjectural=true;fit.name='home-next-door:fittings';root.add(fit);
  for(const o of meshes){
    const g=new BufferGeometry();for(const k in o.attributes)g.setAttribute(k,attribute(o.attributes[k]));if(o.index)g.setIndex(attribute(o.index));
    const [x,y,z,r]=o.sphere;g.boundingSphere=new Sphere(new Vector3(x,y,z),r);
    const mesh=new Mesh(g,look(o.name,!!o.attributes.uv));mesh.name=o.name;mesh.castShadow=o.cast;mesh.receiveShadow=o.receive;Object.assign(mesh.userData,o.data,{noMerge:true});
    if(o.levels){g.userData.levels=o.levels;twoRanges(mesh,o.levels)}
    if(o.name.endsWith(':lamps'))mesh.onBeforeRender=lampsDrawn();
    (o.fit?fit:root).add(mesh);yield 'mesh';
  }
  for(const p of pebbles){const m=layPebbles({y:.012,name:'home:'+p.file,...p});m.userData.noMerge=true;root.add(m);yield 'pebbles'}
  if(stands){root.add(herm(...stands));yield 'herm'}
  setHome(fit,'home-next-door',goods,levelAt(plan.stage));yield 'images';
  return root;
}
/** Sends one shape to the graphics card, so that the frame that first shows the house has nothing left to send. */
function sender(renderer){
  const scene=new Scene(),eye=new Camera(),target=new WebGLRenderTarget(1,1),plain=new MeshBasicMaterial(),one=new Mesh(new BufferGeometry(),plain);one.frustumCulled=false;one.matrixAutoUpdate=false;scene.add(one);
  // Its own small shader is linked behind the title, not when the first shape is sent.
  {const was=renderer.getRenderTarget();try{renderer.setRenderTarget(target);renderer.compile?.(scene,eye)}finally{renderer.setRenderTarget(was)}}
  return g=>{const was=renderer.getRenderTarget(),range={...g.drawRange};one.geometry=g;g.setDrawRange(0,3);renderer.setRenderTarget(target);renderer.render(scene,eye);renderer.setRenderTarget(was);g.setDrawRange(range.start,range.count);one.geometry=null};
}
/** Put it in the city, a step at a time. engine.homePlot is where the story finds it. */
export function* homeSteps({engine,collision,ground,hour=()=>12}){
  const send=engine.renderer?.isWebGLRenderer?sender(engine.renderer):null;
  const plot=engine.homePlot=new HomePlot({root:engine.worldRoot,collision,ground,add:g=>engine.addWorld(g),link:l=>engine.linkMeshes?.(l),upload:send,make:typeof Worker==='undefined'?null:homeMaker()});
  plot.show(finished);
  let next=0;engine.onUpdate(t=>{if(plot.making)frameShare.give('home',plot.pace,ms=>plot.work(Math.min(ms,plot.pace)));if(t<next&&t>next-1)return;next=t+.5;
    const o=engine.worldRoot.position,c=engine.camera.position;plot.near(c.x-o.x,c.z-o.z,hour());plot.keep()});
}
/** What stands there for somebody who walks through the city without the story. */
export const finished={stage:STAGES-1,choice:'kiln',placed:['lamp','herm','wreath','kline','vase','waterjar','cushions']};
