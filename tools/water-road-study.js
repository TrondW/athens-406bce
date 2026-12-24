import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const el=s=>document.querySelector(s);
const bath=new URLSearchParams(location.search).get('study')!=='road';
el(bath?'#bath':'#road').setAttribute('aria-current','page');
el('h1').textContent=bath?'Three connected cisterns':'Southern approach';
el('#source').href='/docs/coordination/'+(bath?'BATH29':'PHALERON29')+'.md';
const canvas=el('canvas'),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,2500);
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(1);
renderer.setClearColor(0x182329);
const controls=new OrbitControls(camera,canvas);
const group=await (async()=>{
 if(bath){
  const {buildRoundBathStudy}=await import('../src/city/round-bath-study.js');
  el('p').textContent='Z18 → Z21 → Z19 · Floors rise 0.15 m then 0.22 m. Local reconstruction with provisional spacing. No fixed surface openings or proven draw point.';
  return buildRoundBathStudy();
 }
 const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');
 await loadAthensTerrain();
 const {buildPhaleronStudy}=await import('../src/city/phaleron-study.js');
 el('#slice').hidden=true;el('#slice').style.display='none';
 el('p').textContent='Terrain study · 65 m search uncertainty. The model does not establish the ancient width, gate, crossing or a continuous route to the coast.';
 return buildPhaleronStudy(heightAt);
})();
scene.add(group);
const fill=new T.HemisphereLight(0xfff2dc,0xd5c4b6,1.75),sun=new T.DirectionalLight(0xffe2b4,2.2);
sun.position.set(-5,9,6);scene.add(fill,sun);
const box=new T.Box3().setFromObject(group),centre=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
if(box.isEmpty())throw Error('Study has no geometry');
const span=Math.max(size.x,size.z,size.y),plane=new T.Plane(new T.Vector3(0,-1,0),box.max.y+.01);
function section(){
 plane.constant=box.min.y+(size.y+.01)*Number(el('#cut').value)/100;
 renderer.clippingPlanes=bath?[plane]:[];
}
function pose(i=0){
 const direction=i===6?new T.Vector3(0,1,.0001):new T.Vector3(Math.sin(i*Math.PI/3+.4),bath?.85:1.8,Math.cos(i*Math.PI/3+.4));
 controls.target.copy(centre);
 camera.position.copy(centre).addScaledVector(direction.normalize(),span*(bath?1.65:1.84)/Math.min(1,camera.aspect));
 controls.update();
}
function draw(){renderer.render(scene,camera)}
function resize(){
 const {clientWidth:w,clientHeight:h}=canvas.parentElement;
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();
}
controls.addEventListener('change',draw);
el('#reset').onclick=()=>{el('#cut').value=100;section();pose();draw()};
el('#plan').onclick=()=>{pose(6);draw()};
el('#cut').oninput=()=>{section();draw()};
window.addEventListener('resize',resize);
resize();section();pose();draw();
window.study={pose,draw,renderer,group,controls,camera,span,centre};
const out=el('output');
out.textContent=bath?'Drag to orbit · Scroll to zoom · Slice to inspect the lining':'Drag to orbit · Scroll to zoom · Trial width 1.60 m';
el('#tour').onclick=async()=>{
 const btn=el('#tour');
 btn.disabled=true;controls.enabled=false;
 const samples=[];let previous;
 try{
  for(let i=0;i<=120;i++){
   const t=await new Promise(requestAnimationFrame);
   if(previous)samples.push(t-previous);
   previous=t;
   pose((i%120)/20);draw();
   out.textContent='Inspection '+Math.min(6,1+Math.floor(i/20))+' / 6';
  }
  const gl=renderer.getContext().getError();
  out.textContent='6 views · '+renderer.info.render.triangles.toLocaleString('en-US')+' triangles · Peak '+Math.round(Math.max(...samples))+' ms · GL '+gl;
 }finally{
  btn.disabled=false;controls.enabled=true;
 }
};
