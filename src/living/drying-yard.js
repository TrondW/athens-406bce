import {declareRole} from '../core/roles.js';
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {festivalWind} from './festival-wind.js';
import {HERO_ENTERABLE_BUILDINGS,computeBuildingElevation} from '../streaming/hero-buildings.js';

const {sin,cos,PI}=Math;
const linen=[
  [[.16,.92,1.05,0xd8ccb4],[.32,.78,.88,0x8d4a3c],[.49,1.08,1.18,0xcec1a8],
    [.66,.72,.82,0x455868],[.82,.86,.94,0xb08b4c]],
  [[.22,.84,.96,0xc8bba2],[.44,.96,1.08,0x626b4b],[.65,.78,.90,0xd5c8b0],[.83,.82,.86,0x7d4c44]],
];

function drape(curve,[center,width,height,dye],phase,n=22){
  const start=curve.v0,end=curve.v2;
  const length=Math.hypot(end.x-start.x,end.z-start.z);
  const across=new T.Vector3(start.z-end.z,0,end.x-start.x).normalize();
  const cloth=new T.Color(dye),selvage=new T.Color(0xdcc6a0);
  const pos=[],paint=[],uv=[],faces=[];
  // Follow the short return up behind the rope, over the round fold
  // and down the long face. Both layers are fixed at the contact arc.
  const rows=[];
  for(let i=5;i>0;i--)rows.push([PI,i*.052]);
  for(let i=6;i>=0;i--)rows.push([i*PI/6,0]);
  for(const t of [.05,.13,.21,.29,.37,.45,.53,.61,.69,.77,.84,.90,.926,.953,.969,.982,1])
    rows.push([0,t]);
  for(let i=0;i<=n;i++){
    const u=i/n,t=center+width*(u-.5)/length;
    const pin=curve.getPoint(t);
    const up=curve.getTangent(t).cross(across).normalize().negate();
    for(const [j,[theta,f]] of rows.entries()){
      const p=pin.clone().addScaledVector(up,.016*sin(theta));
      const folds=sin(16*u+phase+.7*f)+.31*sin(33*u+2*f-phase);
      const fullness=.046*folds+.09*f+.025*sin(phase);
      p.addScaledVector(across,.016*cos(theta)+f*fullness);
      p.y-=height*f*(1-.012*folds-.021*f);
      const k=pos.length/3;
      p.toArray(pos,k*3);
      uv.push(u,f*f*.26);
      const edge=f===.926||f===.969;
      cloth.clone().lerp(selvage,edge?.47:.0)
        .multiplyScalar((edge?.76:1)*(.948+.054*folds)*(theta===PI?.91:1))
        .toArray(paint,k*3);
      if(i&&j){
        const prev=k-rows.length;
        faces.push(prev-1,prev,k-1,prev,k,k-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(paint,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

function hang(group,name,geometry,material){
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;
  if(group.name==='tripods-overhead')declareRole(mesh,{shadow:'always'});
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.userData.noMerge=true;
  mesh.userData.streetDetailMaxDist=100;
  group.add(mesh);
  return mesh;
}

function lineMaterial(){
  return new T.MeshStandardNodeMaterial({color:0x8e7c5d,roughness:.96});
}

function clothMaterial(){
  return festivalWind(new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide}));
}

// The west houses stand on terraces roughly four metres higher than
// their neighbours. Hang each line from the plaster under its own eave.
// The stagger keeps the cloth clear of the door shades and bronze tripods.
export function streetPennants(bronze){
  const group=new T.Group(),lines=[],anchors=[],sheets=[];
  group.name='tripods-overhead';
  const spans=[
    ['weavers-house',3.92,'pottery-of-euphronios',3.95,.81,0x914e3d,7],
    ['tripods-kapeleion',-4.15,'bakery-of-kriton',3.62,.62,0xb58749,5],
    ['sculptors-atelier',-4.13,'olive-press-house',3.80,.74,0x526878,6],
  ];
  function pin(id,u){
    const wall=HERO_ENTERABLE_BUILDINGS.find(b=>b.id===id);
    const {x,z,rotY,h,d}=wall;
    const y=computeBuildingElevation(wall).floorY+h-.49;
    const atWall=geometry=>geometry.rotateY(rotY).translate(x,y,z);
    anchors.push(
      atWall(new T.BoxGeometry(.095,.22,.115).translate(u,0,d/2)),
      atWall(new T.TorusGeometry(.077,.014,6,18).rotateY(PI/2).translate(u,0,d/2+.111)),
    );
    return new T.Vector3(u,0,d/2+.188).applyAxisAngle(new T.Vector3(0,1,0),rotY).add(new T.Vector3(x,y,z));
  }
  for(const [i,[west,u,east,v,sag,dye,count]] of spans.entries()){
    const a=pin(west,u),b=pin(east,v),mid=a.clone().lerp(b,.5);
    mid.y-=2*sag;
    const curve=new T.QuadraticBezierCurve3(a,mid,b);
    lines.push(new T.TubeGeometry(curve,64,.014,6,false));
    for(let j=0;j<count;j++){
      const phase=i*4.9+j*2.34;
      const t=.23+.54*j/(count-1)+.009*sin(phase);
      const color=j%3===1?0xd2c3a6:j%3===2?0xb09973:dye;
      sheets.push(drape(curve,[t,.90+.13*cos(phase),.72+.16*sin(phase),color],phase,12));
    }
  }
  for(const mesh of [hang(group,'tripods-overhead-garland-ropes',mergeGeometries(lines),lineMaterial()),
    hang(group,'tripods-overhead-garland-rings',mergeGeometries(anchors),bronze)])declareRole(mesh,{front:'none'});
  hang(group,'tripods-overhead-banners-linen',mergeGeometries(sheets),clothMaterial());
  return group;
}

export function dryingYard(heightAt,striped){
  const group=new T.Group(),lines=[],sheets=[];
  group.name='r39:tripods-alley-sunsail';
  // The ends follow the two oblique courtyard walls. Set a short length
  // of each line into the plaster and bind it just outside the wall.
  function anchors(id,side,h){
    const wall=HERO_ENTERABLE_BUILDINGS.find(b=>b.id===id);
    const c=cos(wall.rotY),s=sin(wall.rotY),u=side*(wall.w/2-.03);
    return [0,1].map(i=>{
      const v=wall.d/2-.20-i*3.70;
      const x=wall.x+c*u+s*v,z=wall.z-s*u+c*v;
      return new T.Vector3(x,heightAt(x,z)+h+.08*i,z);
    });
  }
  const south=anchors('choragos-house-south',-1,4.18);
  const north=anchors('house-of-nikias',1,4.22);
  for(const [i,line] of linen.entries()){
    const a=south[i],b=north[i],mid=a.clone().lerp(b,.5);
    mid.y-=i?1.30:1.44;
    const curve=new T.QuadraticBezierCurve3(a,mid,b);
    lines.push(new T.TubeGeometry(curve,48,.014,6,false));
    line.forEach((item,j)=>sheets.push(drape(curve,item,2.15*j+1.13*i)));
  }
  // The striped shade hangs between the lines on its own four ties.
  // The cloth turns inward between the knots along each unbraced edge.
  const corner=(u,v)=>{
    const along=.16+.68*u;
    const p=south[0].clone().lerp(south[1],along);
    return p.lerp(north[0].clone().lerp(north[1],along),v);
  };
  const shade=new T.PlaneGeometry(1,1,16,28);
  const {uv,position}=shade.attributes;
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i),su=sin(u*PI),sv=sin(v*PI);
    const p=corner(u+.048*sv*(1-2*u),.17+.66*v+.015*su*(1-2*v));
    p.y-=.14+.16*sv+.09*su+.16*su*sv+.015*sv*sin(30*u+2*v);
    position.setXYZ(i,p.x,p.y,p.z);
    if((u===0||u===1)&&(v===0||v===1))
      lines.push(new T.TubeGeometry(new T.LineCurve3(corner(u,v),p),2,.014,6,false));
  }
  shade.computeVertexNormals();
  for(const curve of lines.map(tube=>tube.parameters.path)){
    for(const t of [.008,.992]){
      const pin=curve.getPoint(t);
      lines.push(new T.SphereGeometry(.034,8,6).translate(pin.x,pin.y,pin.z));
    }
  }
  hang(group,'r33:laundry-hemp-lines',mergeGeometries(lines),lineMaterial());
  hang(group,'r33:laundry-cloth',mergeGeometries(sheets),clothMaterial());
  hang(group,'r39:tripods-alley-sunsail-cloth',shade,striped);
  return group;
}
