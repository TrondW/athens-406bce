// Torlonia scan in GLTF metres. The original cut plane supports the folded
// legs and belly. Keep that plane rigid and animate above the shoulder.
import {declareRole} from '../core/roles.js';
import * as T from 'three/webgpu';
import {attribute,bumpMap,materialColor,mx_noise_float,positionGeometry,smoothstep,vec3} from 'three/tsl';
import {mulberry32} from '../core/rng.js';

export const kidPlacements=[
  [216.82,58.59,.67,.97],[-359.97,-473.62,2.73,.86],[214.23,60.04,3.03,.72],
];

export function goatMaterial(color=0xffffff){
  const mat=new T.MeshStandardNodeMaterial({roughness:.87,color});
  const finish=attribute('coatRoughness','float');
  mat.roughnessNode=finish;
  const fluff=mx_noise_float(positionGeometry.mul(vec3(148,53,184))).mul(smoothstep(.53,.80,finish));
  mat.colorNode=attribute('color','vec3').mul(materialColor.rgb).mul(fluff.mul(.32).add(1));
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
    [.011,.003,.008,[.188,.090,.022]],
    [.013,.0065,.006,[.317,.154,.038]],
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

// The plaster cast is smooth across the flanks. Grow a sparse nap from
// area-weighted samples on the actual scan. Interpolate the underlying
// pigment and comb the coat towards the hindquarters and down the chest.
// A buried root and a single tapered triangle keep each fibre in the
// animal's original draw, including in the sun and reflection passes.
function addNap(geo,pos,normals,colors,index){
  const {position:p,normal:n}=geo.attributes;
  const source=geo.index.array,random=mulberry32(4061059);
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),temp=a.clone(),at=a.clone(),normal=a.clone();
  const along=a.clone(),side=a.clone(),pt=a.clone(),tint=a.clone();
  for(let i=0;i<source.length;i+=3){
    const j=source[i],k=source[i+1],l=source[i+2];
    a.fromBufferAttribute(p,j);
    b.fromBufferAttribute(p,k).sub(a);
    c.fromBufferAttribute(p,l).sub(a);
    const count=Math.floor(temp.crossVectors(b,c).length()*5100+random());
    for(let h=0;h<count;h++){
      const u=Math.sqrt(random()),v=random()*u;
      at.copy(a).addScaledVector(b,u-v).addScaledVector(c,v);
      if(at.y<.072||at.y>.582||(at.y>.414&&at.x>-.152))continue;
      tint.fromArray(colors,j*3).multiplyScalar(1-u)
        .addScaledVector(temp.fromArray(colors,k*3),u-v)
        .addScaledVector(temp.fromArray(colors,l*3),v);
      if(tint.x<.11)continue;
      normal.fromBufferAttribute(n,j).multiplyScalar(1-u)
        .addScaledVector(temp.fromBufferAttribute(n,k),u-v)
        .addScaledVector(temp.fromBufferAttribute(n,l),v).normalize();
      const chest=smooth(at.y,.265,.47)*(1-smooth(at.x,-.3,-.11));
      along.set(.72-.86*chest,-.93-.32*chest,.21*Math.sin(51*at.x+17*at.y)+.48*(random()-.5));
      along.addScaledVector(normal,-normal.dot(along));
      if(along.lengthSq()<.04)continue;
      along.normalize();
      side.crossVectors(normal,along);
      const len=(.009+.012*random())*(1+.56*chest);
      const width=.00072+.00119*random(),lift=.0027+.0048*random();
      const shade=.85+.33*random(),start=pos.length/3;
      for(const edge of [1,-1,0]){
        pt.copy(at).addScaledVector(side,width*edge)
          .addScaledVector(normal,edge?-.00089:lift).addScaledVector(along,edge?0:len);
        pos.push(pt.x,pt.y,pt.z);
        temp.copy(normal).addScaledVector(side,edge*.22).addScaledVector(along,-.19).normalize();
        normals.push(temp.x,temp.y,temp.z);
        const value=shade*(edge?.84:1.17);
        colors.push(tint.x*value,tint.y*value,tint.z*value);
      }
      index.push(start,start+1,start+2);
    }
  }
}

function coat(geo){
  const {position:p,color:c,normal:n}=geo.attributes;
  const pos=Array.from(p.array),normals=Array.from(n.array),colors=[],index=Array.from(geo.index.array);
  const roughness=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const muzzle=Math.hypot((x+.377)/.064,(y-.593)/.049,(z-.204)/.062);
    const socket=Math.min(...eyes.map(([u,v,w])=>Math.hypot((x-u)/.054,(y-v)/.042,(z-w)/.047)));
    const nose=1-smooth(muzzle,.36,.97);
    const lid=1-smooth(socket,.24,.61);
    const face=1-Math.max(nose,lid);
    // Mistaken stone-coloured patches are especially apparent at the
    // nose, lower lip and hooves. Preserve baked light in the coat.
    const hoof=(1-smooth(y,.064,.117))*
      Math.max(1-smooth(x,-.57,-.48),smooth(z,.209,.268)*(1-smooth(x,-.438,-.32)));
    // The source scan paints everything above the brow as dark horn.
    // Soften that cut across the forehead and keep a pale stripe above
    // each eye, without painting over the occlusion in the actual lids.
    const stripe=Math.max(...eyes.map(([u,v,w])=>1-smooth(
      Math.hypot((x-u)/.054,(y-v-.024)/.026,(z-w)/.055),.18,1.12)));
    const horn=(y>.414&&x>-.152)||(y>.677&&x>-.209);
    const weight=(.21+.79*face)*(1-.72*hoof)*(horn?1.31:1);
    const brow=face*(stripe*.214+.054*smooth(y,.664,.689)*(1-smooth(x,-.263,-.20)));
    colors.push(c.getX(i)*weight+brow,c.getY(i)*weight+.65*brow,c.getZ(i)*weight+.33*brow);
    roughness.push(horn?.47:.87-.46*nose-.32*hoof);
  }
  addNap(geo,pos,normals,colors,index);
  const g=new T.BufferGeometry();
  g.userData.eyeStart=pos.length/3;
  for(const eye of eyes)addEye(pos,normals,colors,index,eye);
  // A scalar float keeps the attribute word-aligned on WebGPU. The
  // wet cornea, dark rim and soft coat stay in the same animated draw.
  const finish=new Float32Array(pos.length/3).fill(.87);
  finish.set(roughness);
  finish.fill(.155,g.userData.eyeStart);
  g.setAttribute('coatRoughness',new T.BufferAttribute(finish,1));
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
    if(i>=g.userData.eyeStart){
      const [,cy,,nx,nz]=eyes[i<(g.userData.eyeStart+p.count)*.5?0:1];
      blink.setXYZ(i,-.014*nx,(cy-y)*.93,-.014*nz);
    }
  }
  return g;
}

export function createMarketGoats(geometry,floor,tripodsGround=floor){
  const g=rig(geometry),coats=[0xfff8ef,0xd0b6a4,0xe2dedb];
  return kidPlacements.map(([x,z,yaw,size],i)=>{
    const kid=new T.Mesh(g,goatMaterial(coats[i]));
    const surface=x>0?tripodsGround:floor;
    const d=.32*size;
    const normal=new T.Vector3(surface(x-d,z)-surface(x+d,z),2*d,surface(x,z-d)-surface(x,z+d)).normalize();
    kid.name='Market:goat';
    declareRole(kid,{look:'goat'});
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
