// Modern form analogues only. Neither the species nor their exact stations
// on the two ancient banks are established (see docs/coordination/bank79.md).
import {BufferGeometry,Color,DataTexture,Float32BufferAttribute,LinearFilter,
  LinearMipmapLinearFilter,SRGBColorSpace} from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {sedgeLight} from './ilissos-margins.js';

function herb(){
  const pos=[],rgb=[],uv=[],tri=[];
  function point(x,y,z,color,u=.5,v=.5){
    pos.push(x,y,z);
    rgb.push(color.r,color.g,color.b);
    uv.push(u,v);
    return pos.length/3-1;
  }
  function finish(mapped=false){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    if(mapped)g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setIndex(tri);
    g.computeVertexNormals();
    return sedgeLight(g);
  }
  return {point,tri,finish};
}

// Two views of a Lythrum spike. Paint from the stalk out, keeping the
// brown lower calyces, fresh flowers and green apical buds at different ages.
export function spikeMap(){
  const rng=new RNG('bank/whorls'),size=512,data=new Uint8Array(size*size*4);
  function oval(x,y,a,b,angle,hex){
    const c=Math.cos(angle),s=Math.sin(angle),r=Math.ceil(Math.max(a,b));
    for(let j=Math.floor(y)-r;j<=y+r;j++)for(let i=Math.floor(x)-r;i<=x+r;i++){
      const u=((i-x)*c+(j-y)*s)/a,v=((j-y)*c-(i-x)*s)/b;
      if(u*u+v*v>1)continue;
      const k=4*(j*size+i);
      data[k]=hex>>16;data[k+1]=hex>>8;data[k+2]=hex;data[k+3]=255;
    }
  }
  // Opaque sample for untextured green tissue, with room for mip filtering.
  oval(256,256,60,60,0,0xffffff);
  for(const axis of [96,416]){
    for(let y=0;y<488;y++)oval(axis,y,6-y/135,1,0,0x846346);
    for(let j=0;j<15;j++){
      const y=23+43*j-.87*j*j,reach=47-2.65*j;
      for(const side of [-1,1]){
        const x=axis+side*reach*rng.range(.58,1);
        const rise=rng.range(14,29);
        oval((axis+x)/2,y+rise/2,Math.hypot(x-axis,rise)*.59,5,Math.atan2(rise,x-axis),0x677937);
        oval(x,y+rise,7,14,-side*.42,j<2?0x88543e:0x8f5364);
        if(j>11||j<1||rng.chance(.15))continue;
        const cy=y+rise+7,phase=rng.range(0,Math.PI),r=rng.range(10,14);
        for(let p=0;p<6;p++){
          const a=phase+p*Math.PI/3;
          oval(x+r*Math.cos(a),cy+r*Math.sin(a),r*1.13,r*.53,a,
            rng.pick([0xcd3981,0xe95c9f,0xb73478,0xdb478f,0xeb79ad]));
        }
        oval(x,cy,6,6,0,0x902860);
        oval(x+2,cy+1,3,3,0,0xffdda1);
      }
    }
  }
  const map=new DataTexture(data,size,size);
  map.colorSpace=SRGBColorSpace;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

export function loosestrife(){
  const {point,tri,finish}=herb(),rng=new RNG('bank/lythrum');
  for(const side of [-1,1]){
    const h=side<0?.93:.71,neck=h*.72;
    const stem=(y,x=0,z=0)=>[side*(.029+.113*y)+x,y,.052*y+z];
    // Four separate faces keep the creases of the square stem.
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let i=0;i<4;i++){
      const edge=(j,y,w,color)=>point(...stem(y,...corners[j%4].map(v=>v*w)),new Color(color));
      const a=edge(i,-.12,.004,0x624537),b=edge(i+1,-.12,.004,0x624537);
      const c=edge(i,neck,.003,0x967049),d=edge(i+1,neck,.003,0x967049);
      tri.push(a,b,c,c,b,d);
    }
    for(let j=0;j<10;j++){
      const t=j/10,y=neck*(.12+.95*t),angle=j*Math.PI/2+side*.59+rng.range(-.19,.19);
      for(const sign of [-1,1]){
        const c=sign*Math.cos(angle),s=sign*Math.sin(angle);
        const length=rng.range(.064,.082)*(1-.48*t*t),w=length*.135;
        const rise=length*(t*.86+rng.range(-.32,.17));
        const leaf=new Color(rng.pick([0x547832,0x447138,0x568340,0x638533]));
        const a=point(...stem(y),leaf.clone().multiplyScalar(.58));
        const flank=k=>point(...stem(y+.42*rise+.009,c*length*.39-k*s*w,s*length*.39+k*c*w),leaf);
        const b=flank(-1),d=flank(1);
        const tip=point(...stem(y+rise,c*length,s*length),leaf.clone().lerp(new Color(0xa4ac56),.37));
        tri.push(a,b,d,d,b,tip);
      }
    }
    for(let i=0;i<3;i++){
      const a=i*Math.PI/3+side*.45,u=(i%2?416:96)/512;
      const edge=(y,k,v)=>point(...stem(y,.044*k*Math.cos(a),.044*k*Math.sin(a)),
        new Color(0xffffff),u+k*96/512,v);
      const b=edge(neck-.009,-1,0),c=edge(neck-.009,1,0),d=edge(h,-1,1),e=edge(h,1,1);
      tri.push(b,c,d,d,c,e);
    }
  }
  return finish(true);
}

// Juncus inflexus. Round leafless culms reduced to triangular sections,
// with a stem-like bract continuing above the lateral fruiting spray.
export function hardRush(){
  const {point,tri,finish}=herb(),rng=new RNG('bank/juncus');
  for(let i=0;i<8;i++){
    const angle=i*2.4,q=Math.sqrt(i/8),c=Math.cos(angle),s=Math.sin(angle);
    const h=rng.range(.73,1)*(1-.31*q),r=q*rng.range(.15,.36);
    const base=new Color(0x704837),green=new Color(rng.pick([0x648269,0x68805c,0x809268,0x58785d]));
    const ring=(y,radius,w,color)=>Array.from({length:3},(_,j)=>{
      const a=angle+j*2*Math.PI/3;
      return point(c*radius+w*Math.cos(a),y,s*radius+w*Math.sin(a),color);
    });
    // Keep a narrow section through the bract. A pale triangle tapering
    // all the way to zero broke into bright dashes as the walker backed up.
    const roots=ring(-.12,.084*q,.006,base),joint=ring(.74*h,r*.71,.0052,green);
    const tip=ring(h,r,.0039,green.clone().lerp(new Color(i===7?0xb2975a:0x85945e),.43));
    for(let j=0;j<3;j++){
      const k=(j+1)%3;
      tri.push(roots[j],roots[k],joint[j],joint[j],roots[k],joint[k],
        joint[j],joint[k],tip[j],tip[j],joint[k],tip[k]);
    }
    if(i%3!==0)continue;
    // Two splayed fruit clusters share the outer edge of the same joint.
    for(const offset of [-.56,.56]){
      const a=angle+offset,x=Math.cos(a),z=Math.sin(a);
      const reach=rng.range(.029,.052),rise=rng.range(.022,.057);
      const bud=(t,w,color)=>point(c*(r*.71+.0052)+x*reach*t-z*w,.74*h+rise*t,
        s*(r*.71+.0052)+z*reach*t+x*w,new Color(color));
      const b=bud(.75,-.006,0x77452a),d=bud(.82,.006,0xa57743),e=bud(1,0,0x472d22);
      tri.push(joint[0],b,d,b,e,d);
    }
  }
  return finish();
}
