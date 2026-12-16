import * as THREE from 'three/webgpu';
import { attribute, bumpMap, frontFacing, mix, mx_noise_float, vec3, positionGeometry, positionLocal, smoothstep, time, uv, sin } from 'three/tsl';
import { mulberry32 } from '../core/rng.js';

// Hand-set boughs keep a window onto the west wall through the fork. Sun and
// shadow pass through individual blades instead of crossing billboard planes.
export function sacredOlive(x,z,streetGrade=null) {
  const rnd = mulberry32(40671);
  const p = [], rgb = [], indices = [], weights = [], seams = [];
  const c = new THREE.Color();
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const { sin:s, cos:q, PI } = Math;
  // Positive V is leaf flexibility. Negative V follows the wood along
  // a bough and U wraps around its circumference. Twigs stay at (0,0).
  function vertex(point,hex,value,v=0,u=0) {
    p.push(point.x+x,point.y,point.z+z);
    c.setHex(hex).multiplyScalar(value);
    rgb.push(c.r,c.g,c.b);
    weights.push(u,v);
    return p.length/3-1;
  }
  function wood(points, r, end, sides=7, steps=6) {
    const path = new THREE.CatmullRomCurve3(points);
    const { normals, binormals } = path.computeFrenetFrames(steps,false);
    const seed=rnd()*17;
    const bark=sides>=12;
    const stride=bark?sides+1:sides;
    const repeats=Math.max(1,Math.round(PI*(r+end)/1.37));
    const length=path.getLength();
    const axis=[];
    for(let i=0;i<=steps;i++) {
      const t=i/steps, at=path.getPointAt(t);
      axis.push(at);
      const size=THREE.MathUtils.lerp(r,end,t);
      let firstValue;
      for(let k=0;k<stride;k++) {
        const a=(k%sides)*2*PI/sides;
        const furrow=s(a*6+seed+t*4)*.14+q(11*a-t*3)*.087+s(a*3+seed)*.11;
        const ring=a+t*.7;
        const pt=at.clone().addScaledVector(normals[i],size*s(ring)*(1+furrow))
          .addScaledVector(binormals[i],size*q(ring)*(1+furrow));
        const value=k===sides?firstValue:(.79+furrow*1.52)*(.88+rnd()*.24);
        if(!k)firstValue=value;
        const dark=streetGrade && pt.y<.97 ? .66+.34*THREE.MathUtils.smoothstep(pt.y,.39,.97) : 1;
        const ix=vertex(pt,0x786855,value*dark,bark?-1-seed-t*length*.59:0,bark?seed+k*repeats/sides:0);
        if(k===sides){seams.push(ix-sides,ix);continue;}
        const next=k===stride-1 ? ix+1-stride : ix+1;
        if (i) indices.push(ix-stride,ix,next-stride,next-stride,ix,next);
      }
    }
    return axis;
  }

  // Interpolate between the actual twig rings. A straight chord from
  // the crotch to the tip leaves the lower leaves hanging in the air.
  function station(axis,t){
    const f=t*(axis.length-1),i=Math.min(Math.floor(f),axis.length-2);
    return axis[i].clone().lerp(axis[i+1],f-i);
  }

  // The street crown is seen at arm's length. Use opposite pairs with
  // successive nodes at right angles. Keep each pair's foot almost fixed
  // in wind and turn its upper surface towards the sky.
  function shoot(axis,light){
    const spin=rnd()*PI,up=V(0,1,0);
    const tangent=axis.at(-1).clone().sub(axis[0]).normalize();
    const side=tangent.clone().cross(up).normalize();
    const cross=side.clone().cross(tangent);
    for(let j=0;j<18;j++){
      const u=(j+.62+.28*rnd())/18;
      const foot=station(axis,u);
      const a=spin+j*PI*.5+u*.6+(rnd()-.5)*.35;
      const spread=side.clone().multiplyScalar(q(a)).addScaledVector(cross,s(a));
      for(const sign of [-1,1]){
        const size=(.087+.022*rnd())*(1-.16*u*u);
        const stem=spread.clone().multiplyScalar(sign).addScaledVector(tangent,.54+u*.52);
        stem.y*=.84;
        stem.normalize();
        const edge=stem.clone().cross(up).normalize().applyAxisAngle(stem,(rnd()-.5)*1.61);
        const tip=foot.clone().addScaledVector(stem,size);
        const mid=foot.clone().lerp(tip,.49);
        mid.y-=.003+.002*rnd();
        const tone=[0x676f43,0x526039,0x859054,0x59663a,0x727f4f][Math.floor(rnd()*5)];
        const w=size*(.122+.042*rnd());
        const flex=.135+.09*rnd();
        const shade=light*(.75+u*.34);
        const k=vertex(foot,tone,shade*.58,.0001,1);
        vertex(mid.clone().addScaledVector(edge,w),tone,shade,.35*flex,1);
        vertex(tip,tone,shade*1.20,flex,1);
        vertex(mid.addScaledVector(edge,-w),tone,shade*.92,.35*flex,1);
        indices.push(k,k+1,k+2,k,k+2,k+3);
      }
    }
  }

  function tuft(base, direction, light) {
    for(let i=0;i<15;i++) {
      const a=rnd()*2*PI;
      const side=V(q(a)*.023,.01,-s(a)*.023);
      const stem=base.clone().addScaledVector(direction,rnd());
      const tip=stem.clone().add(V(.17*s(a),.16*rnd()-.08,.17*q(a))).addScaledVector(direction,.2);
      const mid=stem.clone().lerp(tip,.44);
      mid.y+=.016;
      const tone=[0x768043,0x53632c,0xaab078,0x50552b,0x858d55][Math.floor(rnd()*5)];
      const j=vertex(stem,tone,light*.58,.32);
      vertex(mid.clone().add(side),tone,light,.62);
      vertex(tip,tone,light*1.19,1);
      vertex(mid.sub(side),tone,light*.9,.62);
      indices.push(j,j+1,j+2,j,j+2,j+3);
    }
  }

  const fork=V(.24,1.96,-.24);
  wood([V(0,.31,0),V(-.11,.7,.04),V(-.18,1.04,.06),V(-.08,1.41,-.12),fork,V(.41,2.24,-.29)],.63,.28,44,22);
  for(let i=0;i<9;i++){
    const a=i*2.4;
    const reach=1.19+.20*q(i*4.31), bend=.17*s(i*1.91);
    const toe=V(q(a+bend)*reach,.13,s(a+bend)*reach);
    const ridge=V(q(a+bend*.6)*reach*.76,.38+.06*s(i),s(a+bend*.6)*reach*.76);
    const knee=V(q(a)*.57,.59,s(a)*.64);
    if(streetGrade){
      toe.y=streetGrade(toe)-.12;
      ridge.y=streetGrade(ridge)-.016+.028*s(i);
      knee.y=streetGrade(knee)+.09;
    }
    wood([toe,ridge,knee,V(q(a)*.26-.13,1.23,s(a)*.23)],.019,.17,12,9);
  }
  for(const [dx,dy,dz] of [[-2,2.92,.33],[1.65,3.1,1.38],[.72,4.4,-.22],[-1.12,3.63,-1.35],[1.8,3.25,-1.46],[-.46,3.13,1.95]]) {
    const elbow=V(dx*.58+.12,dy*.57+.54,dz*.45);
    const apex=V(dx,dy,dz);
    const limb=wood([fork.clone().add(V(0,-rnd()*.47,0)),elbow,V(dx*.82,dy-.52,dz*.89),apex],.22,streetGrade ? .045 : .063,17,12);
    for (let j=0;j<8;j++) {
      const a=j*2.4;
      const bud=apex.clone().add(V(q(a)*1.12,rnd()*1.10-.2,s(a)*1.05));
      const start=streetGrade ? station(limb,.47+j*.073) : elbow.clone().lerp(apex,.18+j*.103);
      const middle=start.clone().lerp(bud,.55);
      middle.y-=.18;
      const bough=wood([start,middle,bud],streetGrade ? .051 : .07,streetGrade ? .009 : .014);
      const shoots=streetGrade?22:14;
      for (let k=0;k<shoots;k++) {
        const t=k*2.4+j;
        // Fan the terminal shoots out of the bud itself. Stagger the
        // lower shoots in the outer third to leave gaps between limbs.
        const root=streetGrade ? station(bough,k<5?1:.68+.32*rnd()) : middle.clone().lerp(bud,.32+rnd()*.68);
        const d=V(s(t)*.55,rnd()*.86-.39,q(t)*.55);
        if(streetGrade){
          d.multiplyScalar(.65+.52*rnd());
          d.y+=.16;
        }
        const tip=root.clone().add(d);
        if(streetGrade){
          const axis=wood([root,root.clone().lerp(tip,.4).add(V(0,.067,0)),tip],.009,.002,3,3);
          shoot(axis,THREE.MathUtils.clamp(.57+(tip.y-2.4)*.25,.54,1.23));
          continue;
        }
        wood([root,root.clone().lerp(tip,.4).add(V(0,.07,0)),tip],.014,.003,4,3);
        tuft(root,d,THREE.MathUtils.clamp(.42+(tip.y-2.4)*.31,.46,1.17));
        tuft(tip,d.clone().multiplyScalar(.5),.72+rnd()*.52);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(weights,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Duplicate the texture seam only. Keep light continuous around the ring.
  const normal=g.attributes.normal, a=V(), b=V();
  for(let j=0;j<seams.length;j+=2){
    const start=seams[j], end=seams[j+1];
    a.fromBufferAttribute(normal,start).add(b.fromBufferAttribute(normal,end)).normalize();
    normal.setXYZ(start,a.x,a.y,a.z);
    normal.setXYZ(end,a.x,a.y,a.z);
  }
  const material=new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.88});
  material.userData.olive=true;
  const woodMask = streetGrade ? uv().y.greaterThan(0).select(0,1) : smoothstep(.02,.3,uv().y).oneMinus();
  const grain = mx_noise_float(positionGeometry.mul(vec3(37,5,36))).mul(.62)
    .add(mx_noise_float(positionGeometry.mul(vec3(123,24,100))).mul(.38));
  material.vertexColors=false;
  material.colorNode=attribute('color','vec3').mul(mix(1,grain.mul(.44).add(1),woodMask));
  if(streetGrade){
    const underside=uv().y.greaterThan(0).and(frontFacing.not());
    material.colorNode=mix(material.colorNode,vec3(.44,.46,.35),underside.select(.31,0));
  }
  material.normalNode=bumpMap(grain.mul(woodMask),.007);
  const phase=time.mul(2.6).add(positionLocal.x.mul(2.3)).add(positionLocal.z);
  const gust=sin(phase).mul(.037).add(sin(phase.mul(2.3)).mul(.013));
  material.positionNode=positionLocal.add(vec3(gust,gust.mul(.46),gust.mul(.35)).mul(uv().y.max(0)));
  const tree=new THREE.Mesh(g,material);
  tree.name='Pandroseion:sacred-olive';
  tree.userData.noMerge=true;
  tree.userData.castShadow=tree.castShadow=tree.receiveShadow=true;
  return tree;
}

// Transform each root into the street frame before querying the ground.
// The verge drops 31 cm between outer root tips. Its elevation does
// not follow the walking capsule.
export function streetOlive(ground){
  const x=215.74, z=60.39, y=ground(x,z)-.44, yaw=2.48;
  const scale=new THREE.Vector3(.95,1.04,.93);
  const localY=p=>{
    const dx=p.x*scale.x,dz=p.z*scale.z;
    return (ground(x+dx*Math.cos(yaw)+dz*Math.sin(yaw),z-dx*Math.sin(yaw)+dz*Math.cos(yaw))-y)/scale.y;
  };
  const tree=sacredOlive(0,0,localY);
  tree.position.set(x,y,z);
  tree.rotation.y=yaw;
  tree.scale.copy(scale);
  tree.name='Tripods:street-olive';
  tree.userData.streetDetailMaxDist=142;
  return tree;
}

// Fallen blades gather along the exposed roots and thin out into the
// wheel path. These details share the existing street vegetation draw.
export function oliveBed(batch,tree,ground){
  const rand=mulberry32(5283);
  const {sin,cos,PI}=Math,{x:cx,z:cz}=tree.position;
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const floor=(x,z)=>v(x,ground(x,z),z);
  const pick=palette=>palette[Math.floor(rand()*palette.length)];
  const litter=[0x877454,0xb1915c,0x75573c,0x937036,0xa89669,0x7a7f52];
  const grass=[0x717044,0x9b8f50,0x695f3a,0x898058,0x6b6a3f];
  for(let i=0;i<150;i++){
    const a=2*PI*rand(),r=.47+rand()**2*1.25;
    const t=a+rand()*.9;
    const x=cx+r*cos(a),z=cz+r*sin(a);
    const half=.025+rand()*.022,w=.005+.006*rand();
    const dx=half*sin(t),dz=half*cos(t);
    const start=floor(x-dx,z-dz),end=floor(x+dx,z+dz),mid=floor(x,z);
    // Reject a blade straddling a lip where the road meets exposed soil.
    if(Math.abs(mid.y-.5*(start.y+end.y))>.004)continue;
    start.y+=.001;
    end.y+=.003+rand()*.008;
    const side=v(-cos(t),0,sin(t)).multiplyScalar(w);
    const left=mid.clone().add(side),right=mid.clone().sub(side);
    left.y=ground(left.x,left.z)+.003;
    right.y=ground(right.x,right.z)+.003;
    batch.blade(start,left,end,right,pick(litter),0,0);
  }
  for(let i=0;i<24;i++){
    const angle=i*2.4,r=.48+rand()*.48;
    const x=cx+r*cos(angle),z=cz+r*sin(angle);
    const height=.065+rand()*.14;
    for(let j=0;j<13;j++){
      const a=j*2.4+i,reach=.02+rand()*.13;
      const base=floor(x+.029*cos(a),z+.029*sin(a));
      base.y-=.012;
      const d=v(cos(a)*reach,0,sin(a)*reach);
      const side=v(-sin(a),0,cos(a)).multiplyScalar(.002+rand()*.003);
      const end=base.clone().add(d);
      end.y+=height*(1.1-reach*4)+rand()*.048;
      const elbow=base.clone().lerp(end,.42);
      elbow.y+=.036;
      const tone=pick(grass);
      const l=elbow.clone().add(side),u=elbow.clone().sub(side);
      batch.blade(base.clone().add(side),base.clone().sub(side),u,l,tone,0,.008);
      side.multiplyScalar(.10);
      batch.blade(l,u,end.clone().sub(side),end.add(side),tone,.008,.021);
    }
  }
}
