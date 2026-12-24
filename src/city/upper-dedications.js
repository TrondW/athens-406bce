import {declareRole} from '../core/roles.js';
import {Float32BufferAttribute,Group,InstancedMesh,Matrix4} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {columnGeometry} from '../arch/orders.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {carveLetters,pitch,lead} from '../arch/attic-lettering.js';
import {mulberry32} from '../core/rng.js';
import {pedestalGeometry} from '../sculpt/props.js';
import {marbleMaterial} from '../materials/marble.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {plinthGrade,upperDedications} from './choregic-sites.js';

// The existing short dedication, cut into stone rather than printed on
// a separate panel in front of it. The letter forms are interpretive.
function tablet(){
  const m=new MeshBuilder(),colors=[],letters='ΧΟΡΕΓΟΣΕΝΙΚΑ';
  const w=.65,h=.148,depth=.042,margin=.008;
  boxC(m,0,0,0,2*w,2*h,depth*2,margin,null,{pz:false});
  const sx=1.02/(pitch*letters.length),sy=2.04,a=.51,b=lead*sy/2;
  const face=(u,v,x,y)=>m.quadP([u,v,depth],[x,v,depth],[x,y,depth],[u,y,depth]);
  face(margin-w,margin-h,w-margin,-b);
  face(margin-w,b,w-margin,h-margin);
  face(margin-w,-b,-a,b);
  face(a,-b,w-margin,b);
  m.push().translate(0,0,depth).scale(sx,sy,2);
  carveLetters(m,letters,mulberry32(406303),colors,0,lead/2);
  m.pop();
  const g=m.geometry(),rgb=new Float32Array(m.count*3).fill(1);
  colors.forEach((color,i)=>rgb.set(color,3*i));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  return g;
}

function retainingBase(half){
  const m=new MeshBuilder();
  boxC(m,0,-1,0,2*half,1.28,2*half,.013);
  boxC(m,0,-.175,0,2*half,.37,2*half,.012);
  return m.geometry();
}

function canopy(){
  const m=new MeshBuilder();
  for(let i=0;i<3;i++){
    const width=3.6-i*.36;
    boxC(m,0,.11+.22*i,0,width,.22,width,.012);
  }
  const {geometry}=columnGeometry({order:'doric',height:2.85,detail:.35});
  for(const x of [-1.1,1.1])for(const z of [-1.1,1.1])
    m.push().translate(x,.66,z).merge(geometry).pop();
  // The column abaci end at 3.51 m. Carry the architrave, projecting
  // cornice and the smaller bronze seat right up to the same 4.52 m.
  boxC(m,0,3.72,0,2.95,.42,2.95,.01);
  boxC(m,0,3.967,0,3.17,.074,3.17,.008);
  boxC(m,0,4.092,0,3.38,.176,3.38,.012);
  boxC(m,0,4.35,0,1.72,.34,1.72,.014);
  return m.geometry();
}

function pedestal(){
  const m=new MeshBuilder();
  boxC(m,0,.14,0,2.35,.28,2.35,.013);
  m.push().translate(0,.28,0).merge(pedestalGeometry({w:1.75,d:1.75,h:2.45})).pop();
  return m.geometry();
}

export function hillsidePrizes(ground,bronze,tripod){
  const group=new Group();
  group.name='street-of-the-tripods-choregic-monuments';
  const marble=marbleMaterial({variant:'pentelic',tint:0xd9cbb4,weatheredTrim:true});
  const poros=marbleMaterial({variant:'poros'});
  const lettering=marbleMaterial({variant:'pentelic',tint:0xd6c8ae,vertexColors:true,weatheredTrim:true});
  const short=[],tall=[],plaques=[],crowns=[];
  for(const site of upperDedications){
    const {x,z,yaw,kind}=site,high=kind==='shrine';
    const y=plinthGrade(site,high?2.1:1.4,ground)+.032;
    const pose=new Matrix4().makeRotationY(yaw).setPosition(x,y,z);
    (high?tall:short).push(pose);
    const onStone=(h,d)=>pose.clone().multiply(new Matrix4().makeTranslation(0,h,d));
    plaques.push(high?onStone(3.72,1.506):onStone(1.75,.906));
    crowns.push(onStone(high?4.52:2.73,0));
  }
  function batch(name,geometry,material,placements){
    ensureStoneUV(geometry);
    const m=new InstancedMesh(geometry,material,placements.length);
    m.name='tripodes:choregic-'+name;
    declareRole(m,name==='bronze-tripods'?{cull:'standing'}:{});
    m.castShadow=m.receiveShadow=m.userData.castShadow=true;
    placements.forEach((pose,i)=>m.setMatrixAt(i,pose));
    m.instanceMatrix.needsUpdate=true;
    filterStaticInstances(m,.12,true);
    group.add(m);
  }
  batch('canopy-base',retainingBase(2.1),poros,tall);
  batch('pedestal-base',retainingBase(1.4),poros,short);
  batch('canopy',canopy(),marble,tall);
  batch('pedestal',pedestal(),marble,short);
  batch('plaques',tablet(),lettering,plaques);
  batch('bronze-tripods',tripod,bronze,crowns);
  return group;
}
