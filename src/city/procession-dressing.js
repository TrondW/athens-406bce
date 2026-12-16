// Temporary furnishings of the Agora are interpretations. Keep the centre
// of the unpaved processional road clear of goods and uprights.
import * as T from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt} from './athens_master_plan.js';

const {sin,cos,PI}=Math;
const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
const dyes=[0x9e4835,0x405575,0xad7033,0x506654,0xc5a26c,0x913733];

function batch(){
  const points=[],colors=[],uv=[],indices=[];
  const tint=new T.Color();
  function vertex(x,y,z,col,light,u=0,v=0){
    const i=points.length/3;
    points.push(x,y,z);
    tint.set(col).multiplyScalar(light);
    colors.push(tint.r,tint.g,tint.b);
    uv.push(u,v);
    return i;
  }
  function quad(a,b,c,d){
    indices.push(a,b,c,c,b,d);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  return {vertex,quad,finish,tri:(a,b,c)=>indices.push(a,b,c)};
}

// A sample of cloth at each wool dyer's threshold. Sample the actual ground
// down to the ends of the fringe. A single tilted plane can bridge a slope.
export function dyersRugs(dyers,sizes,ground,roads){
  const {vertex,quad,finish}=batch();
  const borders=['agora-perimeter-paving','athens-stone-road-curbs']
    .map(name=>roads?.getObjectByName(name)).filter(Boolean);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1);
  dyers.forEach(({x,z,rotY},i)=>{
    const [width,depth]=sizes[i%sizes.length];
    const c=cos(rotY),s=sin(rotY),dye=dyes[i%dyes.length];
    const off=1.17+depth/2;
    const cx=x+s*off,cz=z+c*off;
    const clearance=distToPolylineWithTangent(cx,cz,way.pts).dist-roadWidthAt(way,cx,cz)/2;
    if(clearance<Math.hypot(width/2,depth/2)+.6)return;
    // Skip pitches where the sample would straddle a kerb or raised apron.
    for(const dx of [-width/2,0,width/2])for(const dz of [-depth/2,0,depth/2]){
      const px=cx+c*dx+s*dz,pz=cz-s*dx+c*dz;
      ray.ray.origin.set(px,ground(px,pz)+1,pz);
      if(ray.intersectObjects(borders,true).length)return;
    }
    function weave(u,v,dye,light,height){
      const a=width*(u-.5)+.012*sin(i+v*6),b=depth*(v-.5)+.019*sin(12*u+i);
      const px=cx+c*a+s*b,pz=cz-s*a+c*b;
      return vertex(px,ground(px,pz)+height,pz,dye,light,u,v);
    }
    const cols=20,rows=12;
    const edges=[[],[]];
    for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
      const u=col/cols,v=row/rows,k=Math.min(col,cols-col);
      const light=.95+.07*sin(29*u+4*v+i)+.06*sin(17*v+i)+.025*cos(58*u);
      const h=.007+.002*sin(22*u+3*v+i)+.001*cos(14*v);
      const a=weave(u,v,k===1?0xd3b376:k===2?0x624333:dye,light,k&&row&&row<rows?h:.004);
      if(col&&row)quad(a-cols-2,a-1,a-cols-1,a);
      if(!col||col===cols)edges[col?1:0].push(a);
    }
    for(let side=0;side<2;side++)for(let row=0;row<rows;row++){
      const edge=edges[side],a=edge[row];
      // Three tapered knots per interval. The inside edge of each knot
      // overlaps the selvedge, with the outer tip resting on the dust.
      for(let k=0;k<3;k++){
        const v=(row+(k+.5)/3)/rows,sign=side?1:-1;
        const tip=side+sign*(.052+.012*cos(a+k))/width;
        const drift=.006*sin(a*9+k);
        const b=weave(side-sign*.002,v-.007,0xb49364,.84,.004);
        weave(side-sign*.002,v+.007,0xb49364,.84,.004);
        weave(tip,v+drift-.0026,0xcead70,.91,.002);
        weave(tip,v+drift+.0026,0xcead70,.91,.002);
        if(side)quad(b,b+1,b+2,b+3);
        else quad(b+1,b,b+3,b+2);
      }
    }
  });
  return finish();
}

// Distances measured along the road centreline. Keep the timber feet
// outside its shoulders and away from the drain and the carts' swept path.
export function agoraCrossings(){
  return [[-412,13,0xd4a030],[-356,11,0x3b5878],[-336,8,0xa23c34],[-331,8,0xd4a030],[-310,25,0x3b5878]]
    .map(([xStart,t,col])=>{
      const segment=way.pts.findIndex(([x])=>x===xStart);
      const [a,b]=way.pts[segment],[c,d]=way.pts[segment+1];
      const length=Math.hypot(c-a,d-b),dx=(c-a)/length,dz=(d-b)/length;
      const x=a+dx*t,z=b+dz*t;
      const r=roadWidthAt(way,x,z)/2+.9;
      return {x0:x-r*dz,z0:z+r*dx,x1:x+r*dz,z1:z-r*dx,h:4.2,col,agora:true};
    });
}

const vec=(x,y,z)=>new T.Vector3(x,y,z);
const up=vec(0,1,0);
const olive=[0x536235,0x7b884d,0x5e733a,0x46572e,0x8c995d];
const tau=PI*2;

// An olive shoot has opposite blades 3–9 cm long (Kew, Olea europaea).
// Model their folds instead of intersecting transparent rectangular cards:
// from below the viewer looks through gaps to the sky and silvery undersides.
export function agoraFestoons(spans,floor){
  const foliage=batch(),ties=batch();
  const rnd=mulberry32(406991);
  const add=(b,p,col,light=1,u,v)=>b.vertex(p.x,p.y,p.z,col,light,u,v);
  function rod(path,radius,sides,col){
    let last;
    for(let i=0;i<path.length;i++){
      const axis=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      const left=axis.clone().cross(Math.abs(axis.y)>.95?vec(1,0,0):up).normalize();
      const normal=axis.clone().cross(left);
      let start;
      for(let j=0;j<sides;j++){
        const a=tau*j/sides;
        const p=path[i].clone().addScaledVector(left,cos(a)*radius).addScaledVector(normal,sin(a)*radius);
        const k=add(foliage,p,col,.91+.14*sin(a));
        if(j===0)start=k;
        if(i)foliage.quad(last+j,last+(j+1)%sides,k,start+(j+1)%sides);
      }
      last=start;
    }
  }
  function blade(base,axis,side){
    const length=.052+rnd()*.035,width=.09+rnd()*.045;
    const normal=axis.clone().cross(side);
    const middle=base.clone().addScaledVector(axis,length*.48);
    const tip=base.clone().addScaledVector(axis,length).addScaledVector(normal,(rnd()-.58)*length*.17);
    const col=normal.y<-.25?0x939e78:olive[Math.floor(rnd()*olive.length)];
    const a=add(foliage,base,col,.55);
    add(foliage,middle.clone().addScaledVector(side,length*width),col,.78);
    add(foliage,middle.clone().addScaledVector(normal,length*.047),col,1.26);
    add(foliage,middle.clone().addScaledVector(side,-length*width),col,.96);
    add(foliage,tip,col,1.14);
    foliage.tri(a,a+2,a+1); foliage.tri(a,a+3,a+2);
    foliage.tri(a+2,a+4,a+1); foliage.tri(a+2,a+3,a+4);
  }
  for(const {x0,z0,x1,z1,h,col} of spans){
    const start=vec(x0,floor(x0,z0)+h,z0),end=vec(x1,floor(x1,z1)+h,z1);
    const length=start.distanceTo(end),tangent=end.clone().sub(start).normalize();
    const across=tangent.clone().cross(up).normalize();
    const radial=a=>up.clone().multiplyScalar(cos(a)).addScaledVector(across,sin(a));
    const cord=t=>start.clone().lerp(end,t).addScaledVector(up,-.78*4*t*(1-t));
    const segments=Math.ceil(length/.16);
    rod(Array.from({length:segments+1},(_,i)=>cord(i/segments)),.016,7,0x876642);
    const n=Math.round(length*10);
    for(let i=0;i<n;i++){
      const t=(i+.85+.35*rnd())/(n+1);
      const base=cord(t);
      const branch=radial(2.4*i+.49*rnd());
      const axis=tangent.clone().multiplyScalar(t<.5?1:-1).addScaledVector(branch,.32+.64*rnd()).normalize();
      const side=axis.clone().cross(branch).normalize(),normal=axis.clone().cross(side);
      const tip=base.clone().addScaledVector(axis,.144+.07*rnd());
      rod([base,tip],.0027,4,0x6e6433);
      for(let j=0;j<5;j++){
        const node=base.clone().lerp(tip,.14+j*.21);
        const a=j*PI/2+.69*rnd();
        const lateral=side.clone().multiplyScalar(cos(a)).addScaledVector(normal,sin(a));
        for(const sign of [-1,1]){
          const dir=axis.clone().addScaledVector(lateral,sign*(.66+.96*rnd())).normalize();
          blade(node,dir,dir.clone().cross(lateral).multiplyScalar(sign).normalize());
        }
      }
    }
    // Windings round each pole bind the main rope to its support.
    for(const p of [start,end]){
      const loop=Array.from({length:57},(_,i)=>{
        const a=i*PI/7;
        return p.clone().add(vec(.073*cos(a),-.036+.00126*i,.073*sin(a)));
      });
      rod(loop,.0098,5,0xc2995d);
    }
    // Folded cloth tails fastened to the rope, with two separate, twisted
    // ends below the same winding. Keep at least 2.8 m of headroom.
    for(let i=0;i<8;i++){
      const t=(i+.55+.28*(rnd()-.5))/8,p=cord(t);
      const length=.29+.13*rnd(),twist=.49+rnd()*.8;
      for(const sign of [-1,1])for(let j=0;j<=8;j++){
        const f=j/8,a=twist*sin(3*f+i)+sign*.4;
        const width=across.clone().multiplyScalar(cos(a)).addScaledVector(tangent,sin(a));
        const center=p.clone().addScaledVector(up,-length*f*(1+sign*.11))
          .addScaledVector(tangent,sign*(.006+.077*f)).addScaledVector(across,.048*sin(4*f)*f);
        for(let k=0;k<3;k++){
          const q=center.clone().addScaledVector(width,(k-1)*(.016+f*.011))
            .addScaledVector(tangent,k===1?.006:0);
          const index=add(ties,q,col,k===1?1.33:.81,.5*k,f);
          if(j&&k)ties.quad(index-4,index-3,index-1,index);
        }
      }
    }
  }
  return {leaves:foliage.finish(),ribbons:ties.finish()};
}

// Pitches measured along the same two straight runs as the olive sprays.
// The longer carts leave room for the ends of the shafts as well as wheels.
function pitch(segment,t,side,yaw=0){
  const [x,z]=way.frontages[segment],[u,v]=way.frontages[segment+1];
  const d=Math.hypot(u-x,v-z),a=(u-x)/d,b=(v-z)/d;
  return {x:x+t*a-side*b,z:z+t*b+side*a,rotY:Math.atan2(a,b)+yaw,agora:true};
}
export const parkedCarts=[
  pitch(3,13,-8.2,-.09),pitch(3,87,8.2,.03),pitch(4,26,-10.4,-.31),
  pitch(4,17,8.2,.11),pitch(3,49.45,7.82,.08),
];
export const roadsideSeats=[[3,39,7.5],[3,73,7.5],[3,94,7.5],[4,19,-7.5]]
  .map(args=>{
    const {x,z,rotY}=pitch(...args);
    return {x,z,ry:rotY-PI/2,agora:true};
  });

// The raised gravel verge and old market apron both cross the surrounding
// terrain. Set the wheel contacts on whichever surface is actually visible.
export function agoraSurface(roads,soil){
  const faces=['road-panathenaic_way','athens-road-moss-verges','agora-perimeter-paving']
    .map(name=>roads?.getObjectByName(name)).filter(Boolean);
  const ray=new T.Raycaster(vec(0,0,0),vec(0,-1,0),0,1);
  return (x,z)=>{
    const y=soil(x,z);
    ray.ray.origin.set(x,y+1,z);
    return ray.intersectObjects(faces,true)[0]?.point.y??y;
  };
}

// 620 mm axle height less the 640 mm iron band and its 22 mm section.
export const cartFeet=[[-.94,-.042,0],[.94,-.042,0],[0,-.042,1.72]];
export function parkedPose({x,z,rotY},ground){
  const pivot=vec(x,ground(x,z),z);
  const q=new T.Quaternion().setFromAxisAngle(up,rotY);
  for(let i=0;i<4;i++){
    const [left,right,rest]=cartFeet.map(pt=>{
      const p=vec(...pt).applyQuaternion(q);
      return ground(x+p.x,z+p.z)-p.y;
    });
    const centre=(left+right)*.5;
    pivot.y=centre-.003;
    const normal=vec((left-right)/1.88,1,(centre-rest)/1.72).normalize();
    q.multiply(new T.Quaternion().setFromUnitVectors(up,normal)).normalize();
  }
  return new T.Matrix4().compose(pivot,q,vec(1,1,1));
}

export function supplyCargo(pose,x,z,angle,sc){
  const p=vec(x,.90,z).applyMatrix4(pose);
  const quaternion=new T.Quaternion().setFromRotationMatrix(pose)
    .multiply(new T.Quaternion().setFromAxisAngle(up,angle));
  return {x:p.x,y:p.y,z:p.z,quaternion,sc};
}
