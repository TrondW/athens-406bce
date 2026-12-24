// A rope between two hands, or a hand and a halter. It hangs as rope hangs.
import {CatmullRomCurve3,Mesh,MeshStandardMaterial,TubeGeometry,Vector3} from 'three';
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';

/** Whether somebody stands by to hold it: one person for each of the acts, near its place. */
export const isHeld=(people,acts,x,z)=>acts.every(a=>people.some(p=>p.shown&&(p.act===a||p.base===a)&&Math.hypot(p.x-x,p.z-z)<6));
/** a and b: [x,y,z]. sag in metres at the middle, ends: loose length hanging from each hand. */
export function cord(name,a,b,{sag=.3,radius=.011,color=0x9a7d52,ends=0}={}){
  const p=[],from=new Vector3(...a),to=new Vector3(...b);
  if(ends)p.push(from.clone().add(new Vector3(0,-ends,0)),from.clone().add(new Vector3(0,-ends*.45,0)));
  for(let i=0;i<=16;i++){const t=i/16,q=from.clone().lerp(to,t);q.y-=sag*4*t*(1-t);p.push(q)}
  if(ends)p.push(to.clone().add(new Vector3(0,-ends*.45,0)),to.clone().add(new Vector3(0,-ends,0)));
  // Numbers near nought keep the thin tube smooth far from the city's middle.
  for(const q of p)q.sub(from);
  const m=declareFinish(new MeshStandardMaterial({color,roughness:.95}),{kind:'cloth'});m.name=name;
  const mesh=new Mesh(new TubeGeometry(new CatmullRomCurve3(p),p.length*3,radius,6),m);
  mesh.position.copy(from);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;return declareRole(mesh,{shadow:'street'});
}
