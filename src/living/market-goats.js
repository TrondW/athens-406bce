// Torlonia scan in GLTF metres. The original cut plane supports the folded
// legs and belly. Keep that plane rigid and animate above the shoulder.
import * as T from 'three/webgpu';
import {attribute,bumpMap,mx_noise_float,positionGeometry,vec3} from 'three/tsl';

export const kidPlacements=[
  [216.82,58.59,.67,.97],[-357.63,-472.31,2.73,.86],[214.23,60.04,3.03,.72],
];

export function goatMaterial(){
  const mat=new T.MeshStandardNodeMaterial({roughness:.87});
  const fluff=mx_noise_float(positionGeometry.mul(vec3(148,53,184)));
  mat.colorNode=attribute('color','vec3').mul(fluff.mul(.32).add(1));
  mat.normalNode=bumpMap(fluff,.0016);
  return mat;
}

const smooth=T.MathUtils.smoothstep;
const eyes=[
  [-.3434,.6629,.0949,-.971,.24],
  [-.2641,.6532,.1501,-.052,.999],
];

// The plaster scan has a smooth depression at the eye. Set a convex
// oval into each socket with a dark horizontal pupil and amber iris.
function addEye(pos,normals,colors,index,[cx,cy,cz,nx,nz]){
  const count=20,start=pos.length/3;
  const rings=[
    [.002,.001,.010,[.008,.005,.003]],
    [.010,.0019,.009,[.010,.007,.004]],
    [.011,.003,.008,[.093,.048,.014]],
    [.013,.0065,.006,[.152,.081,.028]],
    [.016,.008,.004,[.011,.008,.005]],
    [.019,.010,-.003,[.035,.020,.009]],
    [.020,.012,-.014,[.053,.032,.014]],
  ];
  for(let j=0;j<rings.length;j++){
    const [rx,ry,depth,c]=rings[j];
    for(let k=0;k<count;k++){
      const t=k*2*Math.PI/count, u=Math.cos(t),v=Math.sin(t);
      pos.push(cx+u*rx*nz+depth*nx,cy+v*ry,cz-u*rx*nx+depth*nz);
      const n=new T.Vector3(nx+u*nz*rx*40,v*ry*115,nz-u*nx*rx*40).normalize();
      normals.push(n.x,n.y,n.z);
      colors.push(...c);
      const a=start+count*j+k,b=start+count*j+(k+1)%count;
      if(j)index.push(a-count,a,b,b,b-count,a-count);
      else if(k>0&&k+1<count)index.push(start,a,b);
    }
  }
}

function coat(geo){
  const {position:p,color:c,normal:n}=geo.attributes;
  const pos=Array.from(p.array),normals=Array.from(n.array),colors=[],index=Array.from(geo.index.array);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const muzzle=Math.hypot((x+.377)/.064,(y-.593)/.049,(z-.204)/.062);
    const socket=Math.min(...eyes.map(([u,v,w])=>Math.hypot((x-u)/.054,(y-v)/.042,(z-w)/.047)));
    const face=Math.min(smooth(muzzle,.36,1.02),smooth(socket,.21,1.23));
    // Mistaken stone-coloured patches are especially apparent at the
    // nose, lower lip and hooves. Preserve baked light in the coat.
    const hoof=(1-smooth(y,.064,.117))*
      Math.max(1-smooth(x,-.57,-.48),smooth(z,.209,.268)*(1-smooth(x,-.438,-.32)));
    const weight=(.13+.87*face)*(1-.72*hoof);
    colors.push(c.getX(i)*weight,c.getY(i)*weight,c.getZ(i)*weight);
  }
  for(const eye of eyes)addEye(pos,normals,colors,index,eye);
  const g=new T.BufferGeometry();
  g.setIndex(index);
  for(const [name,data] of Object.entries({position:pos,normal:normals,color:colors}))
    g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  return g;
}

// Two relative shapes carry the sin and (1-cos) terms of the neck
// rotation. Their combination preserves the length of the horns at
// every angle. Both renderers and the shadow pass see identical poses.
function rig(source){
  const g=coat(source),p=g.attributes.position,n=g.attributes.normal;
  function shape(name){
    const a=new T.BufferAttribute(new Float32Array(p.count*3),3);
    a.name=name;
    return a;
  }
  const names=['turn','arc','breath','chew','blink'];
  const [turn,arc,breath,chew,blink]=g.morphAttributes.position=names.map(shape);
  const [nt,na]=g.morphAttributes.normal=names.map(shape);
  g.morphTargetsRelative=true;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const shoulder=smooth(x,-.23,-.13);
    const w=smooth(y,.283+.039*shoulder,.436-.038*shoulder),dx=x+.271,dz=z-.018;
    turn.setXYZ(i,dz*w,0,-dx*w);
    arc.setXYZ(i,-dx*w,0,-dz*w);
    nt.setXYZ(i,n.getZ(i)*w,0,-n.getX(i)*w);
    na.setXYZ(i,-n.getX(i)*w,0,-n.getZ(i)*w);
    const ribs=smooth(y,.07,.22)*(1-w)*smooth(x,-.3,-.06)*(1-smooth(x,.18,.46));
    breath.setXYZ(i,0,.004*ribs,(z-.045)*.026*ribs);
    const jaw=w*smooth(z,.104,.163)*(1-smooth(y,.53,.584))*(1-smooth(x,-.306,-.24));
    chew.setXYZ(i,.003*jaw,-.006*jaw,.003*jaw);
    if(i>=source.attributes.position.count){
      const [,cy,,nx,nz]=eyes[i<(source.attributes.position.count+p.count)*.5?0:1];
      blink.setXYZ(i,-.014*nx,(cy-y)*.93,-.014*nz);
    }
  }
  return g;
}

export function createMarketGoats(geometry,floor,tripodsGround=floor){
  const g=rig(geometry),mat=goatMaterial();
  return kidPlacements.map(([x,z,yaw,size],i)=>{
    const kid=new T.Mesh(g,mat);
    const surface=x>0?tripodsGround:floor;
    const d=.32*size;
    const normal=new T.Vector3(surface(x-d,z)-surface(x+d,z),2*d,surface(x,z-d)-surface(x,z+d)).normalize();
    kid.name='Market:goat';
    kid.position.set(x,surface(x,z)-.006,z);
    kid.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);
    kid.rotateY(yaw);
    kid.scale.setScalar(size);
    kid.castShadow=kid.receiveShadow=true;
    kid.userData.noMerge=true;
    kid.userData.streetDetailMaxDist=54;
    kid.userData.poseAt=seconds=>{
      const t=seconds*(1+i*.052)+i*5.27;
      const angle=.232*Math.sin(.47*t)+.057*Math.sin(1.23*t);
      const weights=kid.morphTargetInfluences;
      weights[0]=Math.sin(angle);
      weights[1]=1-Math.cos(angle);
      weights[2]=.5+.5*Math.sin(2.37*t+.1*Math.sin(t));
      weights[3]=smooth(Math.sin(.48*t),-.34,.36)*(.5+.5*Math.sin(6.43*t+.52*Math.sin(t)));
      weights[4]=1-smooth(Math.abs((t+.23*Math.sin(1.64*t))%5.17-2.8),.01,.11);
    };
    kid.userData.poseAt(0);
    return kid;
  });
}
