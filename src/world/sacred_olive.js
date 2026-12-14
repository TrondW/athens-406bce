import * as THREE from 'three/webgpu';
import { attribute, bumpMap, mix, mx_noise_float, vec3, positionGeometry, positionLocal, smoothstep, time, uv, sin } from 'three/tsl';
import { mulberry32 } from '../core/rng.js';

// Hand-set boughs keep a window onto the west wall through the fork. Sun and
// shadow pass through individual blades instead of crossing billboard planes.
export function sacredOlive(x,z) {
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
    for(let i=0;i<=steps;i++) {
      const t=i/steps, at=path.getPointAt(t);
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
        const ix=vertex(pt,0x786855,value,bark?-1-seed-t*length*.59:0,bark?seed+k*repeats/sides:0);
        if(k===sides){seams.push(ix-sides,ix);continue;}
        const next=k===stride-1 ? ix+1-stride : ix+1;
        if (i) indices.push(ix-stride,ix,next-stride,next-stride,ix,next);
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
    wood([V(q(a+bend)*reach,.13,s(a+bend)*reach),
      V(q(a+bend*.6)*reach*.76,.38+.06*s(i),s(a+bend*.6)*reach*.76),
      V(q(a)*.57,.59,s(a)*.64),V(q(a)*.26-.13,1.23,s(a)*.23)],.019,.17,12,9);
  }
  for(const [dx,dy,dz] of [[-2,2.92,.33],[1.65,3.1,1.38],[.72,4.4,-.22],[-1.12,3.63,-1.35],[1.8,3.25,-1.46],[-.46,3.13,1.95]]) {
    const elbow=V(dx*.58+.12,dy*.57+.54,dz*.45);
    const apex=V(dx,dy,dz);
    wood([fork.clone().add(V(0,-rnd()*.47,0)),elbow,V(dx*.82,dy-.52,dz*.89),apex],.22,.063,17,12);
    for (let j=0;j<8;j++) {
      const a=j*2.4;
      const bud=apex.clone().add(V(q(a)*1.12,rnd()*1.10-.2,s(a)*1.05));
      const start=elbow.clone().lerp(apex,.18+j*.103);
      const middle=start.clone().lerp(bud,.55);
      middle.y-=.18;
      wood([start,middle,bud],.07,.014);
      for (let k=0;k<14;k++) {
        const t=k*2.4+j;
        const root=middle.clone().lerp(bud,.32+rnd()*.68);
        const d=V(s(t)*.55,rnd()*.86-.39,q(t)*.55);
        const tip=root.clone().add(d);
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
  const woodMask = smoothstep(.02,.3,uv().y).oneMinus();
  const grain = mx_noise_float(positionGeometry.mul(vec3(37,5,36))).mul(.62)
    .add(mx_noise_float(positionGeometry.mul(vec3(123,24,100))).mul(.38));
  material.vertexColors=false;
  material.colorNode=attribute('color','vec3').mul(mix(1,grain.mul(.44).add(1),woodMask));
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
