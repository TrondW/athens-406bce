import {BoxGeometry,IcosahedronGeometry,Vector3} from 'three';
import {mulberry32} from '../core/rng.js';
import {GeoBuilder,tube} from '../flora/util.js';
import {plantSurface} from './court-olive.js';

const point=(...p)=>new Vector3(...p);
const berry=new IcosahedronGeometry(1).attributes.position;
const pi=Math.PI;

// Both the live vine by the entrance and the cut canes in the tavern
// carry the same four-leaf tips as the vines outside the Dipylon.
function grapevine(seed){
  const rand=mulberry32(seed),wood=new GeoBuilder({color:false,sway:false});
  const leaves=new GeoBuilder({sway:false}),fruit=new GeoBuilder({sway:false});
  function shoot(p,yaw,incline,size){
    const c=Math.cos(yaw),s=Math.sin(yaw),warm=.80+.42*rand();
    const sag=.065+.18*rand(),roll=.28*(rand()-.5),fold=.22+.24*rand();
    for(let i=0;i<=3;i++)for(let j=0;j<=2;j++){
      const u=(j-1)*.5,t=i/3;
      const a=size*t*Math.cos(incline),b=size*u;
      const y=size*(t*Math.sin(incline)-sag*t*t-fold*u*u+roll*u);
      const tone=.64+.40*t;
      leaves.c=[tone*warm,tone,tone*(2-warm)];
      const n=leaves.v(p.x+c*a-s*b,p.y+y,p.z+s*a+c*b,u+.5,t);
      if(i&&j)leaves.quad(n-4,n-3,n,n-1);
    }
  }
  function cane(pts,r,tip){
    tube(wood,pts,t=>r+(tip-r)*t,r>.02?8:5,{cap:true,
      rough:(i,j)=>1+.081*Math.cos(i*.53+j*2.35)});
  }
  function bunch(p){
    const stem=p.clone().add(point(.038*rand()-.019,-.032-.073*rand(),.007));
    const rows=rand()>.51?6:5;
    cane([p,stem,stem.clone().add(point(0,-.022*(rows-1),0))],.004,.002);
    const v=point();
    const phase=rand()*2*pi;
    for(let row=0;row<rows;row++){
      const count=rows-row;
      for(let i=0;i<count;i++){
        const a=phase+2*pi*i/count+row*2.4;
        const r=count===1?0:.012/Math.sin(pi/count),size=.012+.003*rand();
        const x=stem.x+r*Math.cos(a),z=stem.z+r*Math.sin(a);
        const y=stem.y-row*.022+.004*rand();
        const tone=.62+.52*rand();
        fruit.c=[tone,tone,tone*(.74+.49*rand())];
        for(let k=0;k<berry.count;k++){
          v.fromBufferAttribute(berry,k).multiplyScalar(size);
          const idx=fruit.v(x+v.x,y+1.14*v.y,z+v.z);
          if(k%3===2)fruit.tri(idx-2,idx-1,idx);
        }
      }
    }
  }
  const surfaces=()=>({branches:plantSurface(wood),foliage:plantSurface(leaves),grapes:plantSurface(fruit)});
  return {rand,cane,shoot,bunch,surfaces};
}

// These two points coincide with the ends of the ropes below the tie.
export function tavernVine(){
  const {rand,cane,shoot,bunch,surfaces}=grapevine(163);
  const path=[];
  for(let i=0;i<=24;i++){
    const t=i/24;
    const p=point(1.516*(t-.5),-.27*4*t*(1-t),.026*Math.sin(4*pi*t));
    path.push(p);
    if(i===0||i===24)continue;
    for(const s of [-1,1])shoot(p,s*pi/2+rand()-.5,rand()-.74,.135+.093*rand());
    if([5,13,19].includes(i))bunch(p);
  }
  cane(path,.012,.008);
  return surfaces();
}

export const vineRoot={x:4.89,z:.24};

// Leave a continuous strip beside the shutter for the diagonal and the
// trunk. The ledger and the forward beam support both ends of each slat.
export function porchVine(ground){
  const frame=[],slats=[],braces=[];
  const y=3.46,span=9.63;
  for(const z of [.04,1.12])frame.push(new BoxGeometry(span,.11,.11).translate(0,y,z));
  for(const x of [-4.56,-1.76,1.76,4.56]){
    const rise=.585,reach=.589;
    frame.push(new BoxGeometry(.10,.10,1.18).translate(x,y-.102,.59));
    // Vertical timber wall cleat completing the 3-member gallows bracket against the plaster facade.
    frame.push(new BoxGeometry(.10,.80,.075).translate(x,y-.44,.0375));
    braces.push(new BoxGeometry(.08,Math.hypot(rise,reach),.08)
      .rotateX(Math.atan2(reach,rise)).translate(x,y-.434,.305));
  }
  // Lower timber corbel blocks + oak dowel pegs appended after the arm/cleat pairs.
  for(const x of [-4.56,-1.76,1.76,4.56]){
    frame.push(new BoxGeometry(.12,.09,.12).translate(x,y-.885,.06));
    frame.push(new BoxGeometry(.032,.032,.032).translate(x,y-.71,.086));
  }
  for(let i=-6;i<=6;i++)slats.push(new BoxGeometry(.077,.066,1.306)
    .translate(i*.76,y+.088,.638));

  const {rand,cane,shoot,bunch,surfaces}=grapevine(405);
  const {x,z}=vineRoot;
  const path=[point(x,ground-.09,z),point(x+.03,.19,.233),point(x-.021,.73,.322),
    point(x+.028,1.03,.224),point(x-.074,1.41,.195),point(x-.022,1.87,.184),
    point(x+.036,2.33,.187),point(x-.053,2.74,.173),point(x-.08,3.10,.324),
    point(x-.058,3.347,.62),point(x-.021,3.53,.861),point(x-.059,3.603,1.112)];
  cane(path,.047,.021);
  for(let j=2;j<path.length;j++)for(const s of [-1,1]){
    const shootYaw=pi*.5+s*(.44+.49*rand());
    shoot(path[j],shootYaw,.47+rand()*.78,.238+.097*rand());
  }
  for(const [start,direction] of [[1,-1],[3,1],[6,-1],[7,1]]){
    const twig=[path[start]];
    for(let k=1;k<=6;k++){
      const q=path[start].clone().add(point(direction*.056*k,.109*k,
        .082+.077*Math.sin(k*.52)));
      twig.push(q);
      const s=k%2?1:-1;
      shoot(q,pi*.5+s*(.82+.66*rand()),-.46+.87*rand(),.16+.117*rand());
    }
    cane(twig,.011,.004);
  }
  const runner=[path.at(-1)];
  for(let i=0;i<=72;i++){
    const t=i/6;
    const p=point(4.56-.76*t,y+.137+.031*Math.abs(Math.sin(t*pi)),1.112+.037*Math.sin(i*.87));
    runner.push(p);
    shoot(p,pi/2+rand()-.5,.66*rand(),.24+.16*rand());
    if(i%6===0||[4,19,44,68].includes(i)){
      // Root a shoot over each cross slat. Let some hang over the
      // leading rail and others run back along the horizontal timber.
      const twig=[p],trailing=[4,12,19,30,44,48,60,68].includes(i);
      const tips=trailing?5+Math.floor(5*rand()):7;
      const drift=(rand()-.5)*.073;
      for(let k=1;k<=tips;k++){
        const q=p.clone().add(point(.033*Math.sin(i+2*k)+k*drift,trailing?
          .023-.081*Math.max(k-2,0):.034*Math.sin(k*pi/7),trailing?
          .155+.061*Math.sin(.42*k):-.121*k));
        twig.push(q);
        const angle=(k%2?pi:0)+rand()-.5;
        shoot(q,angle,trailing?-.9*rand():.23+.54*rand(),.18+.15*rand());
        if(trailing&&k===4&&i!==12&&i!==44)bunch(q);
      }
      cane(twig,.011,.004);
    }
  }
  cane(runner,.021,.012);
  return {frame,slats,braces,...surfaces()};
}
