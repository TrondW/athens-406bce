// The yard with the real controller, camera and keys. window.__playStep(dt)
// moves it on by one frame; ?run=1 lets it run by itself.
import {scene,world,camera,renderer,sun,boxes,heightAt,T} from './hero-study.js';
import {StreetWalkerController} from '../core/walker_controller.js';
import {AthensCollisionWorld as CollisionWorld} from '../core/collision_world.js';
import {loadHero} from './hero.js';

const stone=new T.MeshStandardMaterial({color:0xc9bda4,roughness:.9}),plaster=new T.MeshStandardMaterial({color:0xd8cdb8,roughness:1});
const cw=new CollisionWorld();
const solid=(x,z,w,d,h,{rot=0,mat=stone,tag='box'}={})=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,h/2,z);m.rotation.y=rot;m.castShadow=m.receiveShadow=true;world.add(m);
  cw.addOBB({cx:x,cz:z,halfW:w/2,halfD:d/2,rotY:rot,minY:0,maxY:h,tag});
};
void boxes;
// A low wall to go over, a block to climb, a lane between two houses, a corner.
solid(0,-8,3,.42,.85);solid(0,-14,2,1.6,.95);solid(-12,-10,4,14,5,{mat:plaster,tag:'house'});solid(-17.6,-10,4,14,5,{mat:plaster,tag:'house'});
solid(14,-10,.5,16,3.2,{mat:plaster,tag:'wall'});solid(18,-18.2,8,.5,3.2,{mat:plaster,tag:'wall'});
for(let i=0;i<4;i++){const m=new T.Mesh(new T.CylinderGeometry(.45,.5,5,28),stone);m.position.set(20+i*2.4,2.5,-8);m.castShadow=true;world.add(m);cw.addCylinder({cx:20+i*2.4,cz:-8,radius:.5,minY:0,maxY:5,tag:'column'})}
const origin={x:0,z:0,worldToLocalXZ:(x,z)=>[x-origin.x,z-origin.z],localToWorldXZ:(x,z)=>[x+origin.x,z+origin.z]};
const engine={renderer,scene,camera,worldRoot:world,floatingOrigin:origin,setViewMode(){}},controls={enabled:true,target:new T.Vector3(),update(){}};
const walker=new StreetWalkerController(engine,controls,{getWalkableY:heightAt,collisionWorld:cw,isModalOpen:()=>false});
walker.enterAt(0,3,0,-.12);
const hero=await loadHero({walker,engine});walker.setThirdPerson(true);
const steps=[];window.__steps=steps;(await import('./bus.js')).on('step',e=>steps.push(e));
// The city moves its origin every 512 m. Here it moves on request.
window.__rebase=(x,z)=>{const dx=x-origin.x,dz=z-origin.z;origin.x=x;origin.z=z;world.position.set(-x,0,-z);camera.position.x-=dx;camera.position.z-=dz};
window.__playStep=dt=>{walker.update(dt);const [x,z]=origin.worldToLocalXZ(walker.worldPos.x,walker.worldPos.z);sun.target.position.set(x,walker._feetY+.8,z);sun.position.set(x+4,walker._feetY+7.8,z+3);renderer.render(scene,camera)};
window.__side=(ox,oy,oz,fov=30,ty=.9)=>{const [x,z]=origin.worldToLocalXZ(walker.worldPos.x,walker.worldPos.z),y=walker._feetY,a=walker.hero.motion.yaw,f=camera.fov;
  camera.position.set(x+Math.cos(a)*ox+Math.sin(a)*oz,y+oy,z-Math.sin(a)*ox+Math.cos(a)*oz);camera.lookAt(x,y+ty,z);camera.fov=fov;camera.updateProjectionMatrix();const v=walker.hero.body.root.visible;walker.hero.body.root.visible=true;renderer.render(scene,camera);walker.hero.body.root.visible=v;camera.fov=f;camera.updateProjectionMatrix()};
Object.assign(window,{__WALKER:walker,__HERO:hero,__COLLISIONS:cw,__READY:true});
if(new URLSearchParams(location.search).get('run')==='1'){let then=performance.now();const loop=()=>{requestAnimationFrame(loop);const now=performance.now();window.__playStep(Math.min(.1,Math.max(.001,(now-then)/1000)));then=now};loop()}
