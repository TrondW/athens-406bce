// Interpretive updraft kilns and work yard. All dimensions are in metres.
// Keep a single layout for the grade, rendered fixtures and collision.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const yard={x:-642,z:-823,rotY:.34};
const c=Math.cos(yard.rotY),s=Math.sin(yard.rotY);
export const yardPoint=(u,v)=>[yard.x+u*c+v*s,yard.z-u*s+v*c];
const walls=[
  [0,-8.2,30.6,.6],[0,8.2,30.6,.6],[15,0,.6,15.8],
  [-15,-5.35,.6,5.1],[-15,5.35,.6,5.1],
];
const rack=[0,-4.8,13.3,1.86],tank=[-10.5,-4.6,3.4,2.2];
export const kilns=[
  {u:-10.9,v:.2,angle:.86,scale:.43,uncovered:true},
  {u:.3,v:.95,angle:-1.12,scale:.73},
  {u:10.3,v:.1,angle:-.56,scale:.65},
];
const stokeAndFuel=[[0,2.65,1.39,1.61],[2.08,1.97,1.55,1.58]];
// Test the same three footprints as collision, including the projecting
// stoking arches. Leave the remainder of the yard and its verges alone.
export function insideKiln(x,z,pad=.38){
  if(Math.abs(x-yard.x)>16+pad||Math.abs(z-yard.z)>9+pad)return false;
  for(const {u,v,angle,scale:k} of kilns){
    const [cx,cz]=yardPoint(u,v),dx=x-cx,dz=z-cz;
    const sn=Math.sin(yard.rotY+angle),cs=Math.cos(yard.rotY+angle);
    if(dx*dx+dz*dz<(2.15*k+pad)**2)return true;
    const a=dx*cs-dz*sn,b=dx*sn+dz*cs;
    for(const [du,dv,w,d] of stokeAndFuel){
      if(Math.abs(a-k*du)<k*w*.5+pad&&Math.abs(b-k*dv)<k*d*.5+pad)return true;
    }
  }
  return false;
}
export function yardObstacles(world,heightAt){
  for(const fixture of [...walls,rack,tank]){
    const [u,v,w,d]=fixture;
    const [cx,cz]=yardPoint(u,v),h=heightAt(cx,cz);
    world.addOBB({cx,cz,rotY:yard.rotY,halfW:w/2,halfD:d/2,
      minY:h-1.6,maxY:h+(fixture===rack?3:1.9),tag:'prop:potters-yard'});
  }
  for(const {u,v,angle,scale:k,uncovered} of kilns){
    const [cx,cz]=yardPoint(u,v),rotY=yard.rotY+angle,h=heightAt(cx,cz);
    world.addCylinder({cx,cz,radius:2.15*k,minY:h-.7,maxY:h+(uncovered ? .66 : 3.82*k),tag:'prop:kiln'});
    for(const [x,z,w,d] of stokeAndFuel){
      world.addOBB({cx:cx+k*(x*Math.cos(rotY)+z*Math.sin(rotY)),cz:cz+k*(z*Math.cos(rotY)-x*Math.sin(rotY)),
        rotY,halfW:k*w/2,halfD:k*d/2,minY:h-.6,maxY:h+1.4*k,tag:'prop:kiln'});
    }
  }
}

const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
const turn=(pts,n=40,start=0,span=2*Math.PI)=>
  new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n,start,span);
function batch(parent,name,parts,material,shadows=true){
  const g=parts.length===1?parts[0]:mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p));
  const m=new T.Mesh(g,material);
  m.name='kerameikos-'+name;
  m.castShadow=m.userData.castShadow=shadows;
  m.receiveShadow=true;
  parent.add(m);
  return m;
}

// A channel beneath the ware floor opens into the lower chamber. Leave a
// real void here. The upper chamber is closed except at the vent.
function kiln(group,materials,seed,ground){
  const {stone,clay,wood,ash,embers}=materials;
  const cut=.23,span=2*Math.PI-2*cut;
  const footing=[],brick=[],soot=[],fuel=[],cuts=[];
  for(let row=0;row<3;row++){
    const radius=2.16-row*.055,top=.31+.302*row,low=row?top-.299:-.44;
    const n=17-row;
    for(let j=0;j<n;j++){
      const a=span*j/n+cut,b=span/n-.002;
      const r=radius+.018*Math.cos(j*37.1+seed);
      footing.push(turn([[1.68,low],[r,low],[r-.018,top-.028],[r-.046,top],[1.68,top],[1.68,low]],4,a,b));
    }
  }
  // Soot-stained lining and stubby central support under the ware floor.
  soot.push(turn([[1.69,.93],[1.69,-.28]],32,cut,span),
    new T.CylinderGeometry(.35,.4,1.2,14).translate(0,.38,0),
    new T.CylinderGeometry(.43,.43,.14,24).translate(0,.936,0),
    box(.91,.22,2.68,0,.02,1.98));
  // Perforations through the eschara connect the two chambers. The smallest
  // kiln is between firings, with the temporary cover dismantled.
  for(const [r,R,n] of [[.425,.84,10],[.84,1.26,15],[1.26,1.70,20]]){
    const step=2*Math.PI/n;
    for(let j=0;j<n;j++){
      const a=j*step;
      const pierced=new T.Shape();
      pierced.absarc(0,0,R,a,a+step,false);
      pierced.absarc(0,0,r,a+step,a,true);
      pierced.closePath();
      const hole=new T.Path(),mid=(r+R)/2;
      hole.absarc(mid*Math.cos(a+step/2),mid*Math.sin(a+step/2),.084,0,2*Math.PI,true);
      pierced.holes.push(hole);
      brick.push(new T.ExtrudeGeometry(pierced,{depth:.14,bevelEnabled:false,curveSegments:3})
        .rotateX(-Math.PI/2).translate(0,.865,0));
    }
  }
  const profile=[[1.66,.91],[1.93,.92],[1.95,1.12],[1.91,1.46],[1.82,1.79],[1.66,2.12],
    [1.50,2.41],[1.27,2.68],[.98,2.91],[.65,3.06],[.41,3.13],[.36,3.39],[.35,3.47],
    [.30,3.51],[.23,3.48],[.225,3.39]];
  const dome=turn(profile,48);
  const p=dome.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
    const radial=1+.009*Math.sin(5*a+y+seed)+.004*Math.sin(8*a-y*6);
    p.setXYZ(i,x*radial,y+.008*Math.cos(a*7+seed),z*radial);
  }
  dome.computeVertexNormals();
  if(kilns[seed].uncovered){
    brick.push(turn([[1.68,.91],[1.933,.91],[1.89,1.065],[1.69,1.065],[1.68,.91]]));
  }else{
    brick.push(dome);
    soot.push(turn([[.227,3.405],[.25,3.04],[.82,2.82],[1.31,2.36],[1.67,1.64],[1.67,.935]]));
  }
  // Vaulted throat with a return inside each jamb. Six radial pieces on
  // each side meet a cap at the crown. The tunnel slopes with the yard.
  for(const sign of [-1,1])for(let ix=0;ix<3;ix++)for(let iy=0;iy<3;iy++){
    const low=iy===0?-.41:.04+.2*iy,top=.236+.2*iy;
    brick.push(box(.25,top-low,.588,sign*.545,(low+top)/2,1.93+.594*ix));
  }
  for(let i=0;i<13;i++){
    const a=i*Math.PI/13-Math.PI/2+.002;
    brick.push(turn([[.42,-.887],[.66,-.887],[.67,.858],[.65,.887],[.42,.887],[.42,-.887]],
      2,a,Math.PI/13-.004).rotateX(-Math.PI/2).translate(0,.634,2.523));
  }
  // A short infill of daub above the throat closes the junction at the dome.
  brick.push(box(1.14,.32,.44,0,.966,1.78));
  for(let i=0;i<10;i++){
    const x=.28*Math.sin(i*2.4),z=1.82+i*.111;
    soot.push(new T.DodecahedronGeometry(.1,0).scale(1.25,.66,1.4).translate(x,.143,z));
  }
  // The foot of the outer channel meets the grade at the mouth.
  const rise=ground(0,3.4);
  for(const part of [...brick,...soot]){
    const p=part.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=Math.max(0,Math.min(1,(p.getZ(i)-1.9)/1.5));
      if(p.getY(i)<1.55)p.setY(i,p.getY(i)+rise*t);
    }
    part.computeVertexNormals();
  }
  batch(group,'kiln-footing',footing,stone);
  batch(group,'kiln-brick',brick,clay);
  batch(group,'charcoal',soot,ash);
  if(!kilns[seed].uncovered)batch(group,'embers',[box(.61,.045,.85,0,.148,2.17)],embers,false);
  // Split billets are stacked by hand on two transverse runners. Vary
  // lengths and exposed ends so the stack reads as fuel from either side.
  const high=Math.max(...[1.38,2.76].flatMap(x=>[1.34,2.6].map(z=>ground(x,z))));
  for(const z of [1.46,2.48])fuel.push(box(1.52,.21,.16,2.08,high-.055,z));
  for(let row=0;row<4;row++)for(let j=0;j<6-row;j++){
    const n=j*7+row*13+seed;
    const r=.105+.009*Math.sin(n),len=1.34+.19*Math.cos(7*n);
    const x=2.08+(j-(5-row)*.5)*.226,y=high+.153+.19*row,z=1.97+.045*Math.sin(n*.6);
    fuel.push(new T.CylinderGeometry(r,r*1.04,len,7,1,true).rotateX(Math.PI/2).translate(x,y,z));
    for(const sign of [-1,1])cuts.push(new T.CircleGeometry(r*(sign>0?1:1.04),7)
      .rotateY(sign>0?0:Math.PI).translate(x,y,z+sign*len/2));
  }
  batch(group,'fuel-timber',fuel,wood);
  batch(group,'fuel-ends',cuts,materials.endgrain,false);
}

export function buildPottersYard(heightAt,materials,pools){
  const group=new T.Group();
  group.name='kerameikos-firing-yard';
  const y0=heightAt(yard.x,yard.z);
  group.position.set(yard.x,y0,yard.z);
  group.rotation.y=yard.rotY;
  const floor=(x,z)=>heightAt(...yardPoint(x,z))-y0+.105;
  const apron=new T.PlaneGeometry(30,16.4,36,20).rotateX(-Math.PI/2);
  const pos=apron.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,floor(pos.getX(i),pos.getZ(i)));
  apron.computeVertexNormals();
  batch(group,'earth-apron',[apron],materials.earth,false);
  const blocks=[];
  for(const [x,z,w,d] of walls){
    const run=w>d?w:d,n=Math.ceil(run/1.4),step=run/n;
    for(let j=0;j<n;j++){
      const u=x+(w>d?(j+.5)*step-run/2:0),v=z+(w>d?0:(j+.5)*step-run/2);
      const top=Math.round(floor(u,v)*8)/8+1;
      blocks.push(box(w>d?step-.004:w,1.35,w>d?d:step-.004,u,top-.675,v));
      blocks.push(box(w>d?step-.005:w+.08,.105,w>d?d+.08:step-.005,u,top+.052,v));
    }
  }
  const [tx,tz,tw,td]=tank,h=floor(tx,tz);
  for(const sign of [-1,1]){
    blocks.push(box(tw,1.08,.25,tx,h+.08,tz+sign*(td-.25)/2));
    blocks.push(box(.25,1.08,td-.5,tx+sign*(tw-.25)/2,h+.08,tz));
  }
  batch(group,'yard-wall',blocks,materials.stone);
  batch(group,'settling-water',[box(tw-.48,.05,td-.48,tx,h+.48,tz)],materials.water,false);
  const timber=[];
  // Two stepped drying bays keep the shelf surfaces level while their posts
  // follow the fall of the yard. All ware uses the same local shelf datum.
  for(const side of [-1,1]){
    const x=side*3.32,z=-4.8,h=floor(x,z);
    for(const offset of [-3.15,0,3.15])for(const edge of [-1,1]){
      const u=x+offset,v=z+edge*.88,low=floor(u,v)-.17,top=h+2.35-edge*.122;
      timber.push(box(.126,top-low,.126,u,(low+top)/2,v));
      if(edge===1)timber.push(box(.15,.14,2.3,0,0,0).rotateX(.14).translate(u,h+2.33,z));
    }
    for(let k=-5;k<=5;k++)
      timber.push(box(6.58,.055,.226,0,0,0).rotateX(.14).translate(x,h+2.43-k*.033,z+k*.23));
    for(let i=0;i<2;i++){
      const y=h+.79+.68*i;
      timber.push(box(6.56,.09,1.82,x,y-.045,z));
      if(!pools)continue;
      for(let j=0;j<6;j++){
        const [wx,wz]=yardPoint(x+(j-2.5)*1.02,z+.12*Math.sin(j+i));
        const pool=[pools.ceramicVase2,pools.ceramicVase3,pools.jugs][(i+j)%3];
        pool.push({x:wx,y:y0+y,z:wz,ry:j*.53,sc:.59+.08*((j+i)%2)});
      }
    }
  }
  batch(group,'rack-timber',timber,materials.wood);
  for(const [i,{u,v,angle,scale:k}] of kilns.entries()){
    const kg=new T.Group(),h=floor(u,v);
    kg.name='kerameikos-kiln-'+i;
    kg.position.set(u,h,v);kg.rotation.y=angle;kg.scale.setScalar(k);
    group.add(kg);
    const localGround=(x,z)=>(floor(u+k*(x*Math.cos(angle)+z*Math.sin(angle)),v+k*(z*Math.cos(angle)-x*Math.sin(angle)))-h)/k;
    kiln(kg,materials,i,localGround);
  }
  if(pools)for(const x of [-6.3,3.7,8.3])for(let i=0;i<8;i++){
    const u=x+.73*(i%4),v=-2.65+.9*Math.floor(i/4);
    const [wx,wz]=yardPoint(u,v);
    const pool=[pools.ceramicPot,pools.ceramicVase4,pools.jugs][i%3];
    pool.push({x:wx,y:y0+floor(u,v),z:wz,ry:i*1.6,sc:.79+.08*(i%2)});
  }
  return group;
}
