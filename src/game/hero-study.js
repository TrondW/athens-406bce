// A bare yard for looking at Lykos: a floor with a half-metre grid, a stair, a
// ramp, boxes to vault and two walls. Not part of the game.
//   ?at=body    turn him about, still
//   otherwise   the real walker, camera and keys
import * as T from 'three';
import {HeroMotion} from './hero-motion.js';
import {loadHeroBody} from './hero-body.js';

const query=new URLSearchParams(location.search),opt=k=>query.get(k);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
document.body.append(renderer.domElement);
const scene=new T.Scene(),world=new T.Group();scene.add(world);scene.background=new T.Color(0xa9bccb);
const camera=new T.PerspectiveCamera(40,innerWidth/innerHeight,.05,200);
const sun=new T.DirectionalLight(0xfff0d8,3.6);sun.position.set(4,7,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:30});sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;
scene.add(sun,sun.target,new T.HemisphereLight(0xbcd2ea,0x9a8468,1.5));
const c=document.createElement('canvas');c.width=c.height=256;{const x=c.getContext('2d');x.fillStyle='#b5a88f';x.fillRect(0,0,256,256);x.strokeStyle='#8d8069';x.lineWidth=3;x.strokeRect(0,0,256,256);x.lineWidth=1.5;x.beginPath();x.moveTo(128,0);x.lineTo(128,256);x.moveTo(0,128);x.lineTo(256,128);x.stroke()}
const grid=new T.CanvasTexture(c);grid.colorSpace=T.SRGBColorSpace;grid.wrapS=grid.wrapT=T.RepeatWrapping;grid.repeat.set(200,200);grid.anisotropy=8;
const stone=new T.MeshStandardMaterial({color:0xc9bda4,roughness:.9});
export const boxes=[];
const box=(x,z,w,d,h,y=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),stone);m.position.set(x,y+h/2,z);m.castShadow=m.receiveShadow=true;world.add(m);boxes.push({x,z,w,d,y0:y,y1:y+h});return m};
const floor=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:grid,roughness:1}));floor.receiveShadow=true;world.add(floor);
// Stair going up along -z from z=-6 at x=4..7, ramp at x=-7..-4.
const STEP=.17,TREAD=.34,FLIGHT=10;
export const heightAt=(x,z)=>{
  if(x>4&&x<7&&z<-6)return z<-6-20?0:z<-13?STEP*Math.max(0,FLIGHT-1-Math.floor((-13-z)/TREAD)):STEP*Math.min(FLIGHT,1+Math.floor((-6-z)/TREAD));
  if(x>-7&&x<-4&&z<-6)return z<-22?0:Math.min((-6-z)*.24,1.92,(z+22)*.24);
  return 0;
};
for(let i=0;i<FLIGHT;i++){const z=-6-TREAD*i,h=STEP*(i+1);const m=new T.Mesh(new T.BoxGeometry(3,h,i===FLIGHT-1?13-6-TREAD*i:TREAD),stone),d=m.geometry.parameters.depth;m.position.set(5.5,h/2,z-d/2);m.castShadow=m.receiveShadow=true;world.add(m)}
for(let i=0;i<FLIGHT-1;i++){const h=STEP*(FLIGHT-1-i),m=new T.Mesh(new T.BoxGeometry(3,h,TREAD),stone);m.position.set(5.5,h/2,-13-TREAD*(i+.5));m.castShadow=m.receiveShadow=true;world.add(m)}
{const s=new T.Shape([[6,0],[14,1.92],[22-8,1.92],[22,0]].map(([a,b])=>new T.Vector2(-a,b))),m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:3,bevelEnabled:false}).rotateY(-Math.PI/2).translate(-4,0,0),stone);m.castShadow=m.receiveShadow=true;world.add(m)}
window.__floor=floor;
export {T,renderer,scene,world,camera,sun};

if(opt('at')==='body'){
  const s={head:opt('head')??undefined};if(opt('beard'))s.beard=+opt('beard');
  const body=await loadHeroBody(s);world.add(body.root);
  const motion=new HeroMotion(body.pose,body.clips,{scale:body.height});motion.place(0,0,0,0,()=>0);
  // Hold one phase of a movement: ?v=4.6&phase=.2
  window.__pose=(speed,phase,turn=0,extra={})=>{
    motion.place(0,0,0,0,()=>0);body.reset();let z=0;const dt=1/120;
    for(let i=0;i<2400;i++){z+=speed*dt;motion.update(dt,{x:0,y:0,z,vx:0,vz:speed,grounded:true,vy:0,ground:()=>0,look:[0,0],...extra});body.follow(dt,motion);if(i>400&&(!speed||Math.abs(motion.phase-phase)<.012))break}
    motion.hands(1);body.pose.write();body.root.position.set(0,0,0);body.root.rotation.y=turn;
  };
  window.__see=(p,t,fov=30)=>{camera.fov=fov;camera.updateProjectionMatrix();camera.position.set(...p);camera.lookAt(...t);renderer.render(scene,camera)};
  window.__body=body;window.__motion=motion;window.__READY=true;
}else if(opt('at')==='horse'){
  const [{loadHorseBody},{HorseGait,gaits}]=await Promise.all([import('./horse-body.js'),import('./horse-gait.js')]),horse=await loadHorseBody();world.add(horse.root);
  // Ride on the spot of the picture: __go('trot', seconds, turning) and look with __see2(eye, at) in his own frame.
  let g;window.__go=(gait,seconds,spin=0)=>{
    g=new HorseGait();g.place(0,0,0,()=>0);let x=0,z=0,yaw=0,s=0;const v=gaits[gait].speed;
    for(let t=0;t<seconds;t+=1/60){s=Math.min(v,s+3/60);yaw+=spin/60*(v?s/v:0);x+=Math.sin(yaw)*s/60;z+=Math.cos(yaw)*s/60;g.update(1/60,{x,z,yaw,gait:gait==='halt'?'walk':gait,ground:()=>0});horse.pose(g,1/60)}
    horse.rein(null);
  };
  window.__see2=(p,t,fov=30)=>{const s=Math.sin(g.yaw),c=Math.cos(g.yaw),at=([x,y,z])=>new T.Vector3(g.x+x*c+z*s,y,g.z+z*c-x*s);camera.fov=fov;camera.updateProjectionMatrix();camera.position.copy(at(p));camera.lookAt(at(t));sun.target.position.set(g.x,.8,g.z);sun.position.set(g.x+4,7.8,g.z+3);sun.target.updateMatrixWorld();renderer.render(scene,camera)};
  window.__horseBody=horse;window.__READY=true;
}else import('./hero-study-walk.js'); // not awaited: it needs this module finished
