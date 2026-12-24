// Repeated parts of the harbours: ship-sheds, circuit walls and moored hulls.
// Each kind is built once and set out in instances, with a plain shape for
// the far side of the water.
import {whole} from '../core/in-steps.js';
import {Color,InstancedMesh,Matrix4,Object3D} from 'three/webgpu';
import {MeshBuilder,boxC,cylinder,lathe} from '../arch/geom.js';
import {GeoBuilder} from '../city/geobuilder.js';
import {WOOD_ATTRS,SAIL_ATTRS} from '../city/shipmats.js';
import {buildShip,shipMatrix} from '../city/ships.js';
import {RNG} from '../core/rng.js';
import {finish,pigment,portMaterial,shipsheds} from './port-model.js';
import {filterStaticInstances} from './tree-batches.js';

const pose=new Object3D();
export function at(x,y,z,yaw=0,{pitch=0,sx=1,sy=1,sz=1,roll=0}={}){
  pose.position.set(x,y,z);
  pose.rotation.set(pitch,yaw,roll,'YXZ');
  pose.scale.set(sx,sy,sz);
  pose.updateMatrix();
  return pose.matrix.clone();
}

// `near` and `far` twins hold the same places and trade at `reach` metres, each
// place up to `spread` metres later. A `far` part with `until` gives way to the next at that range. `shade` parts throw a shadow but are not seen.
/** The same mesh as `scatter`, with rests for many thousand places. */
export function* scatterSteps(name,geometry,material,places,{colors,tier,reach=165,max=Infinity,cast=false,spread,until,ending=0,shade=false}={}){
  const mesh=new InstancedMesh(geometry,material,places.length);
  mesh.name=name;
  for(let i=0;i<places.length;i++){mesh.setMatrixAt(i,places[i]);if(i%8000===7999)yield}
  if(colors)for(let i=0;i<colors.length;i++){mesh.setColorAt(i,colors[i]);if(i%16000===15999)yield}
  mesh.castShadow=mesh.userData.castShadow=cast;
  mesh.receiveShadow=true;
  if(tier)mesh.userData.treeTier=tier;
  geometry.computeBoundingSphere();
  const rest=places.length>8000;
  mesh.computeBoundingBox();if(rest)yield;
  mesh.computeBoundingSphere();if(rest)yield;
  filterStaticInstances(mesh,.5,cast,max,cast,tier?places.map(()=>({detailReach:reach,detailSpread:spread,detailUntil:until,detailEnding:ending})):undefined);
  if(shade){let kept=0;mesh.onBeforeRender=()=>{kept=mesh.count;mesh.count=0};mesh.onAfterRender=()=>{mesh.count=kept}}
  return mesh;
}
export const scatter=(...a)=>whole(()=>scatterSteps(...a));

// Compose a part from the harbour finishes: {stone,timber,roof,...}.
export function kit(build){
  const B=Object.fromEntries(Object.keys(finish).map(k=>[k,new MeshBuilder()]));
  build(B);
  return Object.entries(B).filter(([,b])=>!b.empty).map(([key,b])=>{
    const [name,color,rough]=finish[key];
    return {key,geometry:pigment(b.geometry(),color),material:portMaterial(name,rough)};
  });
}
export const spread=(name,parts,places,options={})=>
  parts.map(p=>scatter(name+':'+p.key,p.geometry,p.material,places,options));

export function ship(type,{crew=0,sail='none',oars=false,seed=.4,oarCount}={}){
  const wood=new GeoBuilder(WOOD_ATTRS),cloth=new GeoBuilder(SAIL_ATTRS);
  buildShip(wood,cloth,shipMatrix(0,0,0,0),{type,seed,crew,sailState:sail,sailKind:0,yardYaw:.24,scale:1,oarsOut:oars,oarCount},new RNG('hull/'+type+seed));
  const parts=[{key:'timber',geometry:pigment(wood.toGeometry(),0x926540),material:portMaterial('timber-ships')}];
  if(!cloth.empty)parts.push({key:'linen',geometry:pigment(cloth.toGeometry(),0xe8dabc),material:portMaterial('linen-sails')});
  return parts;
}

export const shedPair=()=>kit(B=>shipsheds(B,{count:2,span:12.96,open:true,shore:[0,0],yaw:0}));
// The last row of columns, which closes a run of pairs.
export const shedEnd=()=>kit(B=>shipsheds(B,{count:0,span:0,shore:[0,0],yaw:0}));
// From across the water: the gable, its shadowed front and the ramps.
export const shedFar=()=>kit(({stone,roof,wall,timber})=>{
  const tilt=Math.atan(1/12),half=6.7,rise=1.72,mid=-15.88,run=57.6;
  for(const b of [stone,roof,wall,timber])b.push().translate(0,-mid/12,mid).rotateX(tilt);
  for(const s of [-1,1])roof.quadP([s*half,5.95,s*run/2],[s*half,5.95,-s*run/2],[0,5.95+rise,-s*run/2],[0,5.95+rise,s*run/2],[1,0,0,0]);
  for(const [x,w] of [[-6.48,.6],[0,.6]])boxC(stone,x,2.9,0,w,5.8,run-2,0,[.52,0,0,0],{bottom:false,nz:false});
  stone.quadP([-6.48,.1,run/2],[6.48,.1,run/2],[6.48,.1,-run/2],[-6.48,.1,-run/2],[.8,0,0,0]);
  for(const x of [-3.24,3.24])boxC(timber,x,1.5,-2,3.4,2.2,34,0,[.42,0,0,0],{bottom:false});
  timber.quadP([-half,5.95,run/2],[half,5.95,run/2],[.02,5.95+rise,run/2],[-.02,5.95+rise,run/2],[.62,0,0,0]);
  wall.quadP([6.6,-1,-run/2],[-6.6,-1,-run/2],[-6.6,6,-run/2],[6.6,6,-run/2],[1,0,0,0]);
  for(const b of [stone,roof,wall,timber])b.pop();
});

// One stretch of the sea wall. Themistocles built in squared blocks clamped
// with iron and lead, not in brick on a socle (Thuc. 1.93.5). The outer face
// is +z. Height, battlements and towers follow the excavated gates.
export const SPAN=6;
export const curtain=()=>kit(({stone,rubble})=>{
  const w=SPAN+.02;
  boxC(stone,0,-1.5,0,w,5,3.7,0,[.86,0,0,0],{px:false,nx:false,bottom:false});
  for(let j=0;j<6;j++)boxC(stone,0,1.5+j,0,w,1,3.35-.03*j,.025,[.9+.09*((j*7)%3)/2,0,0,0],{px:false,nx:false,bottom:false,top:j===5});
  boxC(stone,0,7.05,0,w,.16,3.4,0,[1,0,0,0],{px:false,nx:false});
  boxC(stone,0,7.55,1.38,w,.85,.52,0,null,{px:false,nx:false,bottom:false});
  for(const x of [-2,1])boxC(stone,x,8.38,1.38,1.7,.84,.52,.02,[1.03,0,0,0],{bottom:false});
  boxC(rubble,0,7.06,-.2,w,.17,2.6,0,[1.1,0,0,0],{px:false,nx:false,bottom:false});
});
export const tower=()=>kit(({stone,timber,roof})=>{
  boxC(stone,0,-1.5,0,7.6,5,7.6,0,[.86,0,0,0],{bottom:false});
  for(let j=0;j<10;j++)boxC(stone,0,1.5+j,0,7.1-.02*j,1,7.1-.02*j,.03,[.89+.12*((j*5)%3)/2,0,0,0],{bottom:false,top:j===9});
  boxC(stone,0,11.1,0,7.35,.22,7.35,.02);
  // Shuttered loops for archers and bolt-throwers' slings, on each open face.
  for(let k=0;k<4;k++){
    for(const b of [stone,timber])b.push().rotateY(k*Math.PI/2);
    for(const x of [-1.7,1.7]){
      boxC(timber,x,8.9,3.44,.9,1.15,.12,0,[.5,0,0,0]);
      boxC(stone,x,9.6,3.5,1.3,.25,.2,0);
    }
    for(const x of [-2.9,2.9])boxC(stone,x,11.75,3.3,1.3,1.1,.5,0,null,{bottom:false});
    boxC(stone,0,11.75,3.3,1.5,1.1,.5,0,null,{bottom:false});
    for(const b of [stone,timber])b.pop();
  }
  const y=12.35,h=1.55,r=4.05;
  for(let k=0;k<4;k++){
    roof.push().rotateY(k*Math.PI/2);
    roof.quadP([-r,y,r],[r,y,r],[.02,y+h,.02],[-.02,y+h,.02],[1,0,0,0]);
    roof.pop();
  }
  boxC(timber,0,y-.09,0,2*r-.2,.16,2*r-.2,0,[.7,0,0,0]);
});
export {Color,Matrix4,boxC,cylinder,lathe};
