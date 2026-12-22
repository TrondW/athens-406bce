import {Float32BufferAttribute,Group,InstancedMesh,Matrix4,MeshStandardNodeMaterial,Object3D,PlaneGeometry,Vector3} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshBuilder,boxC,extrudeOutline,lathe} from '../arch/geom.js';
import {columnGeometry} from '../arch/orders.js';
import {inscription} from '../arch/summit-dedications.js';
import {grapeTrellis} from '../arch/grape-trellis.js';
import {arborFruit,festivalCoals,festivalTripod} from '../arch/dionysos-court.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {marbleMaterial} from '../materials/marble.js';
import {bronzeMaterial} from '../materials/metal.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {streetPose} from '../living/market-stock.js';
import {paintedPithos} from './storage-jars.js';
import {arborJar,shadedSeats,hillsideAltars,hillsideTripods,boundaryStones} from './peripatos-sites.js';

function boundary(){
  const m=new MeshBuilder(),colors=[];
  boxC(m,0,-.155,0,.68,.51,.42,.008);
  boxC(m,0,.132,0,.583,.064,.299,.006);
  // The generic boundary formula is interpretive. Cut it into the
  // upper part of the shaft, so it also reads in raking light.
  inscription(m,colors,'ΗΟΡΟΣ',{half:.27,face:.12,bevel:.008,y0:.164,y1:1.34,scale:1.5,top:1.21});
  boxC(m,0,1.36,0,.565,.04,.254,.004);
  boxC(m,0,1.418,0,.60,.076,.28,.007);
  const g=m.geometry(),tint=new Float32Array(m.count*3).fill(1);
  colors.forEach((rgb,i)=>tint.set(rgb,3*i));
  g.setAttribute('color',new Float32BufferAttribute(tint,3));
  return g;
}

// The altar sits at the downhill edge of a level terrace. Keep the working
// face within reach from the path, including the exposed retaining courses.
const tableTop=.825,altarZ=1.421;
function shrine(){
  const m=new MeshBuilder();
  // The terrace includes the altar. The low side has a retaining course,
  // the high side a short reveal above grade.
  boxC(m,0,-.626,.365,2.90,.988,3.03,.012);
  boxC(m,0,.01,.365,2.90,.284,3.03,.012);
  boxC(m,0,.254,0,2.56,.204,1.97,.013);
  boxC(m,0,1.531,-.68,2.10,2.35,.26,.008);
  for(const x of [-.946,.946])boxC(m,x,1.531,-.18,.208,2.35,.74,.007);
  const {geometry}=columnGeometry({order:'doric',height:2.35,detail:.26});
  for(const x of [-.828,.828])m.push().translate(x,.356,.644).merge(geometry).pop();
  boxC(m,0,2.85,0,2.42,.288,1.79,.009);
  boxC(m,0,3.022,0,2.53,.056,1.87,.006);
  boxC(m,0,3.113,0,2.67,.126,1.97,.008);
  m.push().translate(0,3.176,-.92);
  extrudeOutline(m,[[-1.28,0],[1.28,0],[0,.449]],1.84);
  m.pop();
  m.push().translate(0,3.176,-1.017);
  extrudeOutline(m,[[-1.36,-.028],[0,.449],[1.36,-.028],[1.36,.059],[0,.536],[-1.36,.059]],2.034);
  m.pop();
  // A bronze inside the niche and a separate brazier bed in front.
  boxC(m,0,.577,.045,.904,.442,.84,.009);
  boxC(m,0,.843,.045,.989,.09,.897,.007);
  boxC(m,0,.202,altarZ,1.314,.10,.834,.008);
  boxC(m,0,.285,altarZ,1.196,.066,.752,.006);
  boxC(m,0,.4865,altarZ,1.069,.337,.651,.008);
  boxC(m,0,.682,altarZ,1.181,.054,.733,.006);
  boxC(m,0,tableTop-.058,altarZ,1.287,.116,.832,.01);
  // Seat the ash in a shallow stone dish. Its inner rim meets the
  // 25.6 cm radius charcoal bed just above the lower edge.
  m.push().translate(0,tableTop,altarZ);
  lathe(m,[[.279,-.002],[.286,.004],[.286,.015],[.314,.038],[.316,.052],
    [.308,.061],[.286,.061],[.276,.055],[.254,.043],[.252,-.002]],40);
  m.pop();
  return m.geometry();
}

function pedestal(){
  const m=new MeshBuilder();
  for(const [base,top,width,arris] of [
    [-.78,.146,1.76,.013],[.146,.35,1.453,.01],[.35,.496,1.201,.008],
    [.496,.559,1.024,.006],[.559,1.90,.911,.008],[1.90,2.01,1.059,.007],[2.01,2.16,1.18,.009],
  ])boxC(m,0,(base+top)/2,0,width,top-base,width,arris);
  return m.geometry();
}

function stoneSeat(){
  const m=new MeshBuilder();
  for(const x of [-1.065,1.065]){
    boxC(m,x,-.053,0,.212,.754,.343,.012);
    boxC(m,x,.35,0,.334,.052,.419,.006);
    boxC(m,x,.392,0,.477,.032,.47,.005);
  }
  boxC(m,0,.464,0,3.04,.112,.56,.017);
  return m.geometry();
}

export function peripatosOfferings(ground,{vine,smoke}){
  const group=new Group();
  group.name='peripatos-south-slope-shrines-pergolas';
  const marble=marbleMaterial({variant:'pentelic',tint:0xd9ccb6,weatheredTrim:true});
  function batch(name,g,mat,poses,opaque=true){
    ensureStoneUV(g);
    const im=new InstancedMesh(g,mat,poses.length);
    im.name=name;
    im.castShadow=im.userData.castShadow=im.receiveShadow=opaque;
    poses.forEach((pose,i)=>im.setMatrixAt(i,pose));
    im.instanceMatrix.needsUpdate=true;
    filterStaticInstances(im,opaque?.15:.72,true,135);
    group.add(im);
  }
  function foot({x,z,rotY},half,back,front=back){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    let high=-Infinity;
    for(const i of [-half,0,half])for(const j of [-back,0,front])
      high=Math.max(high,ground(x+c*i+s*j,z-s*i+c*j));
    return new Matrix4().makeRotationY(rotY).setPosition(x,high,z);
  }
  batch('peripatos-marble-horoi',boundary(),
    marbleMaterial({variant:'pentelic',tint:0xd8cab6,vertexColors:true,weatheredTrim:true}),
    boundaryStones.map(p=>foot(p,.34,.21)));
  const prizes=hillsideTripods.map(p=>foot(p,.88,.88));
  const altars=hillsideAltars.map(p=>foot(p,1.45,1.15,1.88));
  batch('peripatos:pedestals',pedestal(),marble,prizes);
  batch('peripatos:shrines',shrine(),marble,altars);
  const crown=(pose,y,z,scale)=>pose.clone().multiply(new Matrix4().makeScale(scale,scale,scale).setPosition(0,y,z));
  batch('peripatos:bronzes',festivalTripod().geometry(),bronzeMaterial(),[
    ...prizes.map((p,i)=>crown(p,2.16,0,.78+i%4*.039)),
    ...altars.map(p=>crown(p,.888,.045,.613)),
  ]);
  const coal=festivalCoals(1.19);
  coal.geometry.scale(.71,.71,.71).translate(0,tableTop-.003-.71*1.19,altarZ);
  batch('peripatos:coals',coal.geometry,coal.material,altars);
  const plumes=[.3,.3+Math.PI/2].map(yaw=>
    new PlaneGeometry(.75,2.8,2,10).rotateY(yaw).translate(0,tableTop+1.45,altarZ));
  batch('peripatos:smoke',mergeGeometries(plumes),smoke,altars,false);

  const frames=[],seats=[],jars=[];
  for(const [i,p] of shadedSeats.entries()){
    const {x,z,rotY,span}=p;
    const pose=new Matrix4().makeRotationY(rotY).setPosition(x,ground(x,z),z);
    frames.push(pose.clone().scale(new Vector3(span,1,span)));
    seats.push(pose.scale(new Vector3(span,1,1)));
    const jar=arborJar(p),cup=new Object3D();
    const seat=streetPose(ground,jar.x,jar.z,rotY+1.1*i,.58+.032*(i%4));
    cup.position.set(seat.x,seat.y,seat.z);
    cup.rotation.set(seat.rx,seat.ry,seat.rz);
    cup.scale.setScalar(seat.sc);
    cup.updateMatrix();
    jars.push(cup.matrix);
  }
  const pithos=paintedPithos();
  batch('peripatos:water-jars',pithos.geometry,pithos.material,jars);
  const {frame,foliage}=grapeTrellis({festival:true});
  vine.vertexColors=true;
  batch('peripatos:timber',frame,marbleMaterial({variant:'timber',tint:0x7a5838}),frames);
  batch('peripatos:leaves',foliage,vine,frames);
  batch('peripatos:fruit',arborFruit(),new MeshStandardNodeMaterial({vertexColors:true,roughness:.58}),frames);
  batch('peripatos:benches',stoneSeat(),marbleMaterial({variant:'poros',tint:0xb7a68c}),seats);
  return group;
}
