// Shared cooking place on the trampled strip between the shelters.
// One local mesh keeps the small details together when the road streams.
import {declareFinish} from '../materials/finish.js';
import {paint,paintedMesh,vessel} from './household-objects.js';
import {DataTexture,Float32BufferAttribute,LinearFilter} from 'three/webgpu';
import {MeshBuilder,tube} from '../arch/geom.js';
import {mulberry32} from '../core/rng.js';
import {atticaGround} from '../world/attica-ground.js';
import {campPoint,cookSite} from './long-wall-camp.js';
import {campContact} from './camp-contacts.js';
import {rod} from './long-wall-shelters.js';
import {fires} from '../materials/fire-kit.js';

const tau=Math.PI*2;

function hearth(m,ground){
  const rnd=mulberry32(406119);
  // Broken ring with an opening for raking the coals. Each lowest face
  // sits below the actual terrain triangle, even on the cross slope.
  for(let i=0;i<15;i++){
    const a=.32+tau*i/16,c=Math.cos(a),s=Math.sin(a);
    const r=.51+.072*rnd(),x=r*c,z=r*s;
    const w=.078+.045*rnd(),h=.108+.125*rnd(),d=.067+.05*rnd();
    const tint=[0x92765a,0xaa967c,0x817567,0x766751][i%4];
    const layers=[];
    for(const [scale,lift] of [[1,-.04],[1,.52],[.68,1]]){
      const pts=[];
      for(let j=0;j<6;j++){
        const u=scale*d*Math.cos(j*tau/6)*(1+.18*rnd());
        const v=scale*w*Math.sin(j*tau/6)*(1+.22*rnd());
        const px=x+c*u-s*v,pz=z+s*u+c*v;
        pts.push([px,ground(px,pz)+(lift<0?lift:h*lift*(.86+.19*rnd())),pz]);
      }
      layers.push(pts);
    }
    for(let j=0;j<6;j++){
      const k=(j+1)%6;
      for(let l=0;l<2;l++){
        const b=layers[l],t=layers[l+1];
        const smoke=.68+.26*Math.cos(j*tau/6);
        m.quadP(b[j],t[j],t[k],b[k],paint(tint,smoke*(l?.97:.62)));
      }
    }
    for(let j=1;j<5;j++)m.triP(layers[2][0],layers[2][j+1],layers[2][j],paint(tint));
  }
  // Ashes with radial cracks and a few unburned ends of split timber.
  let last;
  for(let i=0;i<=22;i++){
    const a=tau*i/22,r=.451+.045*Math.sin(a*9);
    const x=r*Math.cos(a),z=r*Math.sin(a),p=[x,ground(x,z)+.009,z];
    if(last)m.triP([0,.061,0],p,last,paint(i%3?0x403834:0x504842,.78+.22*rnd()));
    last=p;
  }
  for(let j=0;j<8;j++){
    const a=j*tau/8+.05*rnd(),c=Math.cos(a),s=Math.sin(a);
    const x=.422*c,z=.422*s;
    rod(m,[x,ground(x,z)+.068,z],[.094*c,.11+.04*rnd(),.094*s],.046,
      j%3?0x342820:0x5c4435,2);
  }
}

// Charred split branches shelter the last orange coals. The open pot
// and bowl each hold a shallow layer of food below their inside return.
function cooking(m,ground){
  const rnd=mulberry32(11944);
  for(let i=0;i<18;i++){
    const a=tau*i/18,r=.077+.093*rnd(),u=r*Math.cos(a),v=r*Math.sin(a);
    const tip=[u,.15+.031*rnd(),v],spread=.041+.033*rnd();
    const point=t=>[u+spread*Math.sin(t),.108,v+spread*Math.cos(t)];
    for(let j=0;j<4;j++){
      const t=j*Math.PI/2;
      m.triP(tip,point(t),point(t+Math.PI/2),paint(j===1?0x4a3830:i%4?0x984420:0xeb812e));
    }
  }
  const lastCoal=m.count;
  function fill(r,y,col){
    const edge=t=>[r*Math.sin(t),y-.003,r*Math.cos(t)];
    for(let j=0;j<20;j++)
      m.triP([0,y,0],edge(j*tau/20),edge((j+1)*tau/20),paint(col,.85+.14*rnd()));
  }
  fill(.192,.579,0x75472b);
  m.push().translate(-.09,ground(-.09,1.34)-.018,1.34);
  // Set by the same bowl placement in provisions.
  fill(.133,.092,0xb58d50);
  m.pop();
  return lastCoal;
}

function stand(m,ground){
  // Three individually cut branches extend a little beyond the lashing.
  for(let j=0;j<3;j++){
    const a=.15+j*tau/3,c=Math.cos(a),s=Math.sin(a),x=.81*c,z=.81*s;
    campContact(cookSite,x,z,.07);
    const ankle=[x,ground(x,z)-.06,z],joint=[.065*c,1.31,.065*s];
    rod(m,ankle,joint,.042,j===1?0x644228:0x755137);
    rod(m,joint,[-.185*c,1.78+.073*j,-.185*s],.043,0x684933,1);
  }
  tube(m,(t,p)=>{
    const angle=tau*4*t,r=.114-.041*t;
    p[0]=r*Math.cos(angle);p[1]=1.295+.105*t;p[2]=r*Math.sin(angle);
  },.016,40,5,{aux:paint(0xbb9866)});
  rod(m,[0,1.49,0],[0,.915,0],.013,0x382d26);
  tube(m,(t,p)=>{
    p[0]=0;p[1]=.63+.3*Math.sin(t*Math.PI);p[2]=.236*Math.cos(t*Math.PI);
  },.014,14,6,{aux:paint(0x52453a)});
  vessel(m,[[.108,.354,0x241f1b],[.193,.389,0x2a211e],[.244,.486,0x463128],
    [.233,.601,0x6d3f2e],[.215,.624,0x845036],[.21,.637,0x332721],[.203,.658,0x332721],
    [.198,.671,0xa36642],[.19,.69,0x7e452b],[.217,.706,0xad7548],[.216,.723,0x986038],
    [.184,.722,0x59341e],[.173,.698,0x301e17],[.192,.56,0x1d1716]]);
  for(const s of [-1,1]){
    tube(m,(t,p)=>{
      p[0]=.059*Math.cos(Math.PI*t);p[1]=.62+.031*Math.sin(t*Math.PI);
      p[2]=s*(.207+.054*Math.sin(t*Math.PI));
    },.018,8,5,{aux:paint(0x75472e)});
  }
}

function provisions(m,ground){
  // Stack slender branches in the lee of the hearth, and lash the
  // bundle twice. The two ends sample the slope independently.
  const pile=-1.34;
  for(let j=0;j<3;j++)for(let i=0;i<6-2*j;i++){
    const z=pile+.082*(i+j-2.5),x=.51+.12*Math.sin(i*3+j);
    const rise=.037+.065*j;
    rod(m,[-x,ground(-x,z)+rise,z],[.59,ground(.59,z)+rise,z],.043,
      (i+j)%2?0x815734:0x644934,2);
  }
  for(const x of [-.29,.29]){
    campContact(cookSite,x,pile,.19);
    tube(m,(t,p)=>{
      p[0]=x;p[1]=ground(x,pile)+.067+.153*Math.sin(t*tau);
      p[2]=pile+.252*Math.cos(t*tau);
    },.016,14,5,{aux:paint(0xc2a878)});
  }
  // Short split ends and the charcoal that has been pushed clear of
  // the hearth. Lay each chip into the ground on its own footprint.
  for(const [x,z,u,v,r] of [[-.71,-.86,-.36,-.95,.029],[-.83,-1.21,-.58,-.94,.023],
    [-.78,-.74,-.64,-.48,.018],[-.84,-.48,-.68,-.27,.015]]){
    rod(m,[x,ground(x,z)+r*.86,z],[u,ground(u,v)+r*.86,v],r,
      z<-.8?0x795533:0x372d25,2);
  }
  const rng=mulberry32(406199);
  for(let j=0;j<29;j++){
    const a=tau*rng(),d=.57+.41*rng();
    const x=d*Math.cos(a),z=d*Math.sin(a),r=.017+.055*rng();
    const p=[x-r,ground(x-r,z)-.007,z],q=[x+.3*r,ground(x,z+r)-.012,z+r];
    const b=[x+r,ground(x+r,z-r)-.012,z-r*.35],t=[x,ground(x,z)+r*.53,z];
    const tint=j%3?0x4b4034:0x82705a;
    m.triP(p,q,t,paint(tint,.82));
    m.triP(q,b,t,paint(tint));
    m.triP(b,p,t,paint(tint,.66));
  }
  // A little grain jar and a shallow black-slipped bowl.
  const x=.42,z=1.25;
  campContact(cookSite,x,z,.19);
  m.push().translate(x,ground(x,z)-.03,z);
  vessel(m,[[.123,0,0x5f3523],[.148,.078,0x9a4f2e],[.247,.247,0xb4693d],
    [.251,.319,0xb96d3e],[.246,.326,0x572e21],[.243,.346,0x4b2920],
    [.239,.353,0xd59355],[.21,.414,0xc47d45],[.134,.455,0xa96536],
    [.155,.492,0xcb925e],[.128,.497,0xaa7046],[.116,.476,0x603620],[.146,.391,0x2a1812]]);
  m.pop();
  campContact(cookSite,-.09,1.34,.116);
  m.push().translate(-.09,ground(-.09,1.34)-.018,1.34);
  vessel(m,[[.087,0,0x2b211a],[.083,.045,0x392b21],[.18,.133,0x433531],
    [.18,.147,0xd09458],[.166,.147,0x3a2821],[.118,.085,0x251d1c]]);
  m.pop();
}

// Coals give off a little light even in the morning. Bake the warm
// return into the inside of the ring, cut wood and sooted underside
// of the vessel. One linear ramp works on both renderers without a
// point light reaching through the stones or lighting the whole camp.
function emberLight(mesh,firstCoal,lastCoal){
  const g=mesh.geometry,{position:p,normal:n}=g.attributes;
  const uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)-.159,z=p.getZ(i);
    const d=Math.hypot(x,y,z);
    const facing=Math.max(0,-(n.getX(i)*x+n.getY(i)*y+n.getZ(i)*z)/Math.max(.01,d));
    const heat=Math.max(0,1-d/.74);
    const coal=i>=firstCoal&&i<lastCoal;
    const light=coal ? .33+.67*Math.max(0,1-Math.abs(y)/.067) : .32*heat**2*(.17+.83*facing);
    uv[2*i]=.25+.5*light;
    uv[2*i+1]=.5;
  }
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const ramp=new DataTexture(new Uint8Array([0,0,0,255,255,255,255,255]),2,1);
  ramp.name='long-walls:ember-light';
  ramp.minFilter=ramp.magFilter=LinearFilter;
  ramp.needsUpdate=true;
  mesh.material.emissiveMap=ramp;
  mesh.material.emissive.setRGB(1.54,.208,.013);
  mesh.material.addEventListener('dispose',()=>ramp.dispose());
}

export function campKitchen(){
  const {x,z,rotY}=cookSite,y=atticaGround(x,z);
  const ground=(u,v)=>atticaGround(...campPoint(cookSite,u,v))-y;
  const m=new MeshBuilder();
  hearth(m,ground);
  stand(m,ground);
  provisions(m,ground);
  const firstCoal=m.count,lastCoal=cooking(m,ground);
  const mesh=paintedMesh(m,'long-walls:common-hearth');declareFinish(mesh.material,{kind:'earth'});
  emberLight(mesh,firstCoal,lastCoal);
  mesh.add(fires([['hearth',{y:.17,bowl:.20,height:.30,smoke:.4}]],'long-walls:hearth-fire'));
  mesh.position.set(x,y,z);
  mesh.rotation.y=rotY;
  mesh.userData.streetDetailMaxDist=110;
  mesh.userData.castShadow=true;
  return mesh;
}
