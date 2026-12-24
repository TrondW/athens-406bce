// Six offerings at the tripod. Each profile describes a different thrown
// form. All are imagined wares, separate from the catalogued bridal hydria.
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {attribute,bumpMap,mix,mx_noise_float,positionGeometry,texture,uv} from 'three/tsl';

const {sin,cos,PI,abs}=Math, tau=2*PI;
export const offerings=[
  // x, z, height, turn, shape, terracotta, slip
  [218.63,54.98,.75,-.30,'amphora',0xc36937,0x291d18],
  [218.18,54.69,.41,.86,'pitcher',0xd0955e,0x9e5530],
  [218.61,54.43,.36,-.72,'jar',0xb46642,0x352019],
  [219.13,55.16,.50,.37,'stamnos',0xc07348,0x271914],
  [219.66,55.50,.32,1.37,'oil',0xbf7545,0x382018],
  [220.12,55.39,.64,-.62,'bowl',0xdf9963,0x6e3424],
];
const forms={
  amphora:[[.115,.08],[.134,.14],[.25,.38],[.283,.55],[.273,.64],[.228,.715],[.126,.78],[.122,.806],[.124,.917],[.173,.951]],
  pitcher:[[.145,.08],[.25,.142],[.319,.324],[.295,.475],[.212,.595],[.122,.661],[.095,.767],[.128,.935],[.156,.96]],
  jar:[[.175,.08],[.196,.123],[.346,.32],[.373,.535],[.346,.73],[.273,.814],[.222,.866],[.221,.94],[.245,.961]],
  stamnos:[[.168,.08],[.198,.141],[.346,.28],[.393,.548],[.362,.676],[.31,.749],[.202,.83],[.174,.88],[.212,.951]],
  oil:[[.094,.08],[.123,.127],[.145,.286],[.159,.582],[.149,.641],[.108,.694],[.057,.735],[.05,.893],[.092,.954]],
  bowl:[[.185,.08],[.132,.135],[.118,.17],[.144,.245],[.269,.32],[.344,.44],[.367,.61],[.33,.73],[.365,.874],[.411,.95]],
};
const handles={
  amphora:[[.116,.895],[.21,.92],[.256,.863],[.236,.7]],
  pitcher:[[.121,.91],[.272,.923],[.331,.816],[.268,.506]],
  stamnos:[[.362,.66],[.464,.69],[.466,.597],[.38,.535]],
  oil:[[.05,.884],[.139,.902],[.168,.81],[.117,.675]],
  bowl:[[.311,.734],[.439,.759],[.445,.662],[.34,.56]],
};

// A brush follows the wheel. The map stores slip coverage, with a few
// millimetres of variation in the borders and a continuous olive branch.
function paint(style,u,y){
  const a=u*tau;
  y+=.0027*sin(3*a+style)+.0011*sin(7*a)+.0009*sin(13*a+3*y);
  if(style===1||style===5)return y<.075||abs(y-.906)<.012||abs(y-.881)<.004||
    abs(y-.339)<.006||abs(y-.386)<.017||abs(y-.431)<.004||y>.973;
  if(style===2)return y>.893||abs(y-.756)<.018||abs(y-.672)<.009||y<.07;
  const center=style===4?.47:.535;
  const t=(y-center)/(style===4?.099:.122);
  if(abs(t)<1){
    if(abs(t)>.91)return false;
    if(abs(t)>.82)return true;
    if(abs(t)>.77)return false;
    const count=style===4?6:style===3?15:12;
    const f=u*count, px=f-Math.floor(f)-.5;
    if(style===3){
      const rim=abs(t-.35*sin(px*tau))<.098;
      return !(rim||Math.hypot((px+.18)*2.8,t-.33)<.18||Math.hypot((px-.18)*2.8,t+.33)<.18);
    }
    const stem=.06*sin(a*count);
    const vein=abs(t-stem)<.038;
    const l=abs(t-stem), w=px+.28-.84*l;
    const leaf=(w/.134)**2+((l-.32)/.31)**2<1;
    const fruit=Math.hypot((px-.30)*2.6,l-.15)<.112;
    return style===0 ? !(leaf||fruit||vein) : leaf||fruit||vein;
  }
  if(y<.112||y>.738)return !(abs(y-.055)<.008||abs(y-.789)<.01||abs(y-.954)<.006);
  if(y<.315)return y<.142+.151*(1-abs(2*((u*32)%1)-1));
  if(y>.675)return cos(a*27)>.18&&y<.715+.019*cos(a*27);
  return abs(y-.344)<.006||abs(y-.69)<.008;
}

let motif;
export function brushwork(){
  if(motif)return motif;
  const w=512,h=256;
  const data=new Uint8Array(w*h*offerings.length);
  for(let i=0;i<offerings.length;i++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    data[(i*h+y)*w+x]=paint(i,(x+.5)/w,(y+.5)/h)?255:0;
  }
  motif=new T.DataTexture(data,w,h*offerings.length,T.RedFormat);
  motif.wrapS=T.RepeatWrapping;
  motif.magFilter=T.LinearFilter;
  motif.minFilter=T.LinearMipMapLinearFilter;
  motif.generateMipmaps=true;
  motif.anisotropy=4;
  motif.needsUpdate=true;
  return motif;
}

// A split in the UV chart must not be visible as a stripe in the glaze.
// Both the body and grip are deformed after their regular lathe/sweep.
function closeSeam(g,start,end,step,count){
  g.computeVertexNormals();
  const n=g.attributes.normal,normal=new T.Vector3(),other=new T.Vector3();
  for(let i=0;i<count;i++){
    const a=start+i*step,b=end+i*step;
    normal.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize();
    n.setXYZ(a,normal.x,normal.y,normal.z);
    n.setXYZ(b,normal.x,normal.y,normal.z);
  }
}

// The festival sampler includes 12 mm of walking clearance. Estimate the
// local tangent at the diameter of the actual ring, then bed its highest
// point 1.5 mm into the soil. The vase, slip and grips stay rigid.
export function offeringSeat(floor,[x,z,h,,form]){
  const r=forms[form][0][0]*1.16*h;
  const normal=new T.Vector3(floor(x-r,z)-floor(x+r,z),2*r,floor(x,z-r)-floor(x,z+r)).normalize();
  const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal);
  let y=Infinity;
  const p=new T.Vector3();
  for(let i=0;i<12;i++){
    const angle=tau*i/12;
    p.set(r*sin(angle),.004*h,r*cos(angle)).applyQuaternion(rotation);
    y=Math.min(y,floor(x+p.x,z+p.z)-p.y);
  }
  return new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(x,y-.012-.0015,z);
}

function thrown(form,height){
  const shape=forms[form], foot=shape[0][0], rim=shape.at(-1)[0];
  const wall=new T.CatmullRomCurve3(shape.map(([r,y])=>new T.Vector3(r,y,0))).getPoints(35);
  const outline=[[.001,.012],[foot,.012],[foot*1.16,.004],[foot*1.21,.017],[foot*1.21,.049],[foot*1.17,.058],
    ...wall.map(p=>[p.x,p.y]),[rim+.008,.963],[rim+.008,.99],[rim,1],[rim-.032,1],
    [rim-.048,.986],[rim-.052,.961],...wall.slice(13,-1).reverse().map(p=>[p.x-.029,p.y]),[.001,.27]];
  const g=new T.LatheGeometry(outline.map(([r,t])=>new T.Vector2(r*height,t*height)),64);
  g.userData.innerLip=6+wall.length+3;
  g.userData.profile=wall;
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),a=u*tau,t=p.getY(i)/height;
    const d=height*(.0017*sin(3*a+t*4)+.0014*sin(a*2-t)+.0008*sin(8*a+t*7));
    const lip=form==='pitcher'?Math.max(0,t-.81)*.41* Math.max(0,-sin(a))**10:0;
    p.setXYZ(i,p.getX(i)+d*sin(a)-height*lip,p.getY(i)+height*.002*sin(4*a)*t,p.getZ(i)+d*cos(a));
    uv.setXY(i,u,t);
  }
  closeSeam(g,0,p.count-outline.length,1,outline.length);
  g.userData.ringCount=outline.length;
  return g;
}

// Slice the same thrown and seated inner wall used for the pottery.
// A level circle centred on the neck leaves a visible dry annulus in the
// flared bowl. At a slope the high and low sides intersect different rows.
export function offeringWater(floor,[x,z,h,turn=0,form]){
  const seat=offeringSeat(floor,[x,z,h,turn,form]);
  const g=thrown(form,h).rotateY(turn).applyMatrix4(seat);
  const p=g.attributes.position,{ringCount,innerLip}=g.userData;
  const level=new T.Vector3(0,h-.054,0).applyMatrix4(seat);
  const count=g.parameters.segments;
  let y=level.y;
  // Keep the meniscus below even the downhill edge of the lip.
  for(let i=0;i<count;i++)y=Math.min(y,p.getY(i*ringCount+innerLip)-.005);
  const center=new T.Vector3(0,h-.054+(y-level.y)/seat.elements[5],0).applyMatrix4(seat);
  const boundary=[];
  const a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<count;i++){
    const end=(i+1)*ringCount-1;
    let j=i*ringCount+innerLip;
    while(j<end&&p.getY(j)>y+.0015)j++;
    a.fromBufferAttribute(p,j-1);
    b.fromBufferAttribute(p,j);
    const contact=a.lerp(b,(y+.0015-a.y)/(b.y-a.y));
    // Tuck the edge 2 mm into the wall to cover its triangulated facets.
    const out=contact.clone().sub(center).setY(0).normalize();
    boundary.push(contact.clone().addScaledVector(out,.002));
  }
  g.dispose();
  return {level,center,boundary};
}

export function offeringForms(floor){
  const pieces=[];
  for(const [i,[,,h,angle,form,red,black]] of offerings.entries()){
    const clay=new T.Color(red),slip=new T.Color(black);
    const pose=offeringSeat(floor,offerings[i]);
    function add(g,handle=false){
      const {position:p,uv}=g.attributes;
      const colors=new Float32Array(p.count*3),dark=new Float32Array(p.count*3);
      for(let j=0;j<p.count;j++){
        const t=p.getY(j)/h;
        const inside=!handle&&(j%g.userData.ringCount)>46;
        const shade=inside?.26+.74*T.MathUtils.smoothstep(t,.78,1):
          handle?.71+.29*sin(uv.getX(j)*PI):.58+.42*T.MathUtils.smoothstep(t,.005,.176);
        for(const [tint,arr] of [[clay,colors],[slip,dark]]){
          arr[3*j]=tint.r*shade;
          arr[3*j+1]=tint.g*shade;
          arr[3*j+2]=tint.b*shade;
        }
        const row=handle?.98:T.MathUtils.clamp(t,.008,.992);
        uv.setY(j,(i+row)/offerings.length);
      }
      g.setAttribute('earth',new T.BufferAttribute(colors,3));
      g.setAttribute('slip',new T.BufferAttribute(dark,3));
      pieces.push(g.rotateY(angle).applyMatrix4(pose));
    }
    const body=thrown(form,h);
    const profile=body.userData.profile;
    add(body);
    if(handles[form])for(const side of (form==='pitcher'||form==='oil')?[1]:[-1,1]){
      const path=handles[form].map(([r,t])=>new T.Vector3(side*r*h,t*h,0));
      const loop=new T.TubeGeometry(new T.CatmullRomCurve3(path),21,.024*h,10,false);
      const {position:p,normal:n,uv}=loop.attributes;
      const point=new T.Vector3(),normal=new T.Vector3();
      for(let j=0;j<p.count;j++){
        const t=uv.getX(j),u=uv.getY(j);
        const volume=.024*h*(.7*Math.exp(-13*Math.min(t,1-t))+.14*sin(2*tau*u));
        point.fromBufferAttribute(p,j).addScaledVector(normal.fromBufferAttribute(n,j),volume);
        // Press the grip into the outer clay. A circular tube cut off at
        // the centreline can pierce the inside of a tapered neck.
        const y=point.y/h;
        let row=1;
        while(row<profile.length-1&&profile[row].y<y)row++;
        const a=profile[row-1],b=profile[row];
        const r=h*(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y)-.011);
        const join=side*Math.sqrt(Math.max(0,r*r-point.z**2));
        if(t===0||t===1||side*(point.x-join)<0)point.x=join;
        p.setXYZ(j,point.x,point.y,point.z);
      }
      const stride=loop.parameters.radialSegments+1;
      closeSeam(loop,0,stride-1,stride,p.count/stride);
      add(loop,true);
    }
  }
  return mergeGeometries(pieces);
}

export function paintedSlip(){
  const material=new T.MeshStandardNodeMaterial({side:T.DoubleSide});
  const slip=texture(brushwork(),uv()).r;
  const dark=attribute('slip','vec3'), clay=attribute('earth','vec3');
  const pores=mx_noise_float(positionGeometry.mul(293));
  const firing=mx_noise_float(positionGeometry.mul(16));
  const rubbed=slip.mul(firing.mul(.08).add(.96).clamp(0,1));
  material.colorNode=mix(clay,dark,rubbed).mul(pores.mul(.12).add(firing.mul(.23)).add(1));
  material.roughnessNode=pores.mul(.09).add(.72).sub(rubbed.mul(.33));
  material.normalNode=bumpMap(pores,.00043);
  return declareFinish(material,{kind:'pottery'});
}

export function votiveWares(floor){
  const geometry=offeringForms(floor);
  const material=paintedSlip();
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Tripods:painted-offerings';
  declareRole(mesh,{runs:'fittings'});
  mesh.userData.streetDetailMaxDist=112;
  mesh.userData.noMerge=true;
  mesh.receiveShadow=mesh.castShadow=true;
  return mesh;
}
