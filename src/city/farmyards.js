// Farm courts sit outside the circuit and follow slopes beyond the house
// terrace. Reject a yard as a unit if it would cross a road or another
// enclosure. Keep the farmhouse and its original opening in either case.
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,roadWidthAt} from './athens_master_plan.js';
import {streetSegments} from './house-approaches.js';
import {yard} from './kerameikos-yard.js';
import {touchesBurialPlot} from './kerameikos-plots.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {hewnHouseGeometry} from './hewn-house.js';
import {declareRole} from '../core/roles.js';

const streets=streetSegments(ANCIENT_ROADS),water=streetSegments(Object.values(ANCIENT_STREAMS));
function reserved(x,z,r){
  const dx=x-yard.x,dz=z-yard.z,c=Math.cos(yard.rotY),s=Math.sin(yard.rotY);
  if(Math.abs(dx*c-dz*s)<15.8+r&&Math.abs(dx*s+dz*c)<9+r)return true;
  if(x< -630&&z< -710&&touchesBurialPlot(x,z,r+.35))return true;
  for(const list of [streets,water])for(const seg of list){
    if(x<seg.minX||x>seg.maxX||z<seg.minZ||z>seg.maxZ)continue;
    const a=x-seg.x,b=z-seg.z,t=Math.max(0,Math.min(1,(a*seg.dx+b*seg.dz)*seg.inv));
    const border=list===water?seg.radius+2:roadWidthAt(seg.road,x,z)/2+.8;
    if((a-t*seg.dx)**2+(b-t*seg.dz)**2<(border+r)**2)return true;
  }
  return false;
}

export function farmCourts(farms,soil){
  const masonry=[],pots=[];
  for(const f of farms){
    const c=Math.cos(f.rotY),s=Math.sin(f.rotY);
    const world=(u,v)=>[f.x+u*c+v*s,f.z-u*s+v*c];
    const parcel=[],jars=[];
    let free=true;
    function panel(u,v,w,d,h){
      const [x,z]=world(u,v);
      if(reserved(x,z,Math.hypot(w,d)*.5)){free=false;return}
      // Each short length has its own level coping. Extend the stone
      // down past the lowest corner, including intermediate samples.
      let low=Infinity,high=-Infinity;
      for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
        const y=soil(...world(u+i*w,v+j*d));
        low=Math.min(low,y);high=Math.max(high,y);
      }
      if(!Number.isFinite(low+high)||high-low>1.05){free=false;return}
      const foot=low-.19,top=high+h;
      parcel.push({x,y:foot,z,rotY:f.rotY,w,d,h:top-foot});
    }
    for(const side of [-1,1]){
      for(let i=0;i<4;i++)panel(side*7.8*f.scaleX,(4+1.9*(i+.5))*f.scaleZ,
        .55,1.9*f.scaleZ+.015,.89+.025*Math.cos(i*8+f.x));
      // Keep the gate in line with the flight, even at the deepest
      // terrace. The farmhouse entrance is offset towards one side.
      const pier=(f.doorX+side*2.3)*f.scaleX;
      const length=7.8*f.scaleX-side*pier;
      const count=Math.round(length/(1.8*f.scaleX)),run=length/count;
      for(let i=0;i<count;i++)panel(pier+side*run*(i+.5),11.4*f.scaleZ,
        run+.015,.55,.91+.034*Math.sin(i*4+f.z));
      panel(pier,11.4*f.scaleZ,.85,.85,1.31);
    }
    if(!free)continue;
    for(const [x,z,k] of [[-6.4,8.2,1.35],[-5.5,8.9,1.1],[6.2,8.4,1.25],[5.3,9.2,1.05]]){
      const [u,v]=world(x*f.scaleX,z*f.scaleZ);
      const y=soil(u,v);
      if(!Number.isFinite(y)||reserved(u,v,.34))continue;
      jars.push({x:u,y:y-.035,z:v,rotY:f.rotY,w:k,d:k,h:k});
    }
    masonry.push(...parcel);
    pots.push(...jars);
  }
  return {masonry,pots};
}

// Preserve the gate opening and space between jars for the planted
// ground. Use the widest coping and the belly of the vessel.
export function farmCourtBases({masonry,pots}){
  return masonry.map(({x,z,rotY,w,d})=>({
    cx:x,cz:z,rotY,halfW:w*.513,halfD:d*.513,exposure:.68,fade:.80,
  })).concat(pots.map(({x,z,rotY,w})=>({
    cx:x,cz:z,rotY,halfW:w*.227,halfD:w*.227,exposure:.48,fade:.56,
  })));
}

export function addFarmCourts(group,{masonry,pots},stone){
  if(!masonry.length)return 0;
  const dummy=new T.Object3D(),light=new T.Color();
  function scatter(name,geometry,material,sites,range){
    if(!sites.length)return;
    const mesh=new T.InstancedMesh(geometry,material,sites.length);
    mesh.name='neighborhoods:farmyard-'+name+':all';declareRole(mesh,{front:'own'});
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=range;
    for(const [i,{x,y,z,rotY,w,d,h}] of sites.entries()){
      dummy.position.set(x,y,z);
      dummy.rotation.set(0,rotY,0);
      dummy.scale.set(w,h,d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,light.setScalar(.8+.16*Math.sin(x*6.1+z*12.2)));
    }
    filterStaticInstances(mesh,.12,false,range);
    group.add(mesh);
  }
  const panel=mergeGeometries([
    new T.BoxGeometry(1,.892,1).translate(0,.446,0),
    new T.BoxGeometry(1.026,.114,1.026).translate(0,.943,0),
  ]);
  scatter('stone',hewnHouseGeometry(panel.toNonIndexed(),{seed:76,quality:.82}),stone,masonry,140);
  const profile=[[.124,0],[.132,.031],[.143,.12],[.203,.35],[.224,.48],
    [.227,.49],[.223,.506],[.214,.513],[.21,.542],[.203,.578],[.174,.635],
    [.124,.692],[.107,.712],[.107,.776],[.128,.783],[.128,.809],[.094,.814],
    [.086,.79],[.086,.705],[.103,.662],[.001,.611]];
  const clay=new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),16);
  const colors=[],pos=clay.attributes.position;
  for(let i=0;i<pos.count;i++){
    const j=i%profile.length;
    const k=j>16 ? .19 : j===0 ? .28 : j===5||j===15 ? .65 : 1;
    colors.push(k,k*.97,k*.93);
  }
  clay.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  scatter('clay',clay,declareFinish(new T.MeshStandardMaterial({
    name:'farm pottery',vertexColors:true,color:0xbe724b,roughness:.76,
  }),{kind:'pottery'}),pots,68);
  return pots.length?2:1;
}
