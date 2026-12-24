// Reconstructed public draw wells. The pulley, timber cover, bucket and
// tooling are interpretive. All dimensions below are local metres.
import {BufferAttribute,Group,Mesh,QuadraticBezierCurve3,Vector3} from 'three/webgpu';
import {MeshBuilder,boxC,disk,lathe,tube} from '../arch/geom.js';
import {lionHeadRelief} from '../arch/ornament.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {publicWells} from './civic-fixtures.js';
import {wellRing} from '../world/base-reliefs.js';

const {sin,cos,PI}=Math;

// Two related stone basins. Keep the edge of each water disk buried
// 3 mm in the inside wall, leaving the centre of the bowl open.
export function turnedBasin(sanctuary=false){
  const stone=new MeshBuilder(),water=new MeshBuilder();
  const segments=80,base=sanctuary?.56:.38,h=sanctuary?.92:.74;
  const bowl=sanctuary?[
    [.245,.958],[.272,.998],[.373,1.026],[.486,1.060],[.560,1.094],
    [.627,1.139],[.660,1.182],[.666,1.195,.18],[.696,1.199],[.712,1.22],
    [.715,1.249],[.705,1.275],[.685,1.292],[.664,1.295],
    [.632,1.29],[.613,1.268],[.606,1.225],[.587,1.197],[.546,1.159],
    [.436,1.125],[.252,1.107],[.084,1.104],
  ]:[
    [.221,.766],[.259,.814],[.311,.838],[.469,.889],[.555,.934],
    [.616,.982],[.644,1.018],[.651,1.034,.17],[.668,1.039],
    [.68,1.056],[.68,1.111],[.67,1.131],[.651,1.14],[.621,1.139],
    [.609,1.129],[.602,1.094],[.592,1.06],[.566,1.026],[.499,.985],
    [.381,.951],[.215,.928],[.072,.921],
  ];
  lathe(stone,[
    [base,-.12],[base,.073],[base-.009,.09],[base-.044,.114],[.286,.128],
    [.256,.153,.1],[.257,.169],[.248,.183],[.227,.193],[.22,.211,0,0,true],
    [.218,.233],[.215,.268],[.187,h-.065],[.186,h-.026],[.186,h,0,0,true],
    [.211,h+.003],[.215,h+.013],[.219,h+.019,.12],...bowl,
  ],segments,{capTop:true});
  disk(water,sanctuary?.609:.595,sanctuary?1.225:1.06,segments);
  const body=stone.geometry(),surface=water.geometry(),{position:p,normal:n}=body.attributes;
  const tint=new BufferAttribute(new Float32Array(p.count*3),3);
  const normal=new Vector3();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),r=Math.hypot(x,z);
    let shade=y<.08?.67:y<h+.025?.88:1;
    if(y>.2111&&y<h-.0001){
      // Fade the fluting into the collars and carry the slope around the
      // shaft in the normals as well as cutting it into the silhouette.
      const a=Math.atan2(x,z),d=Math.min(y-.211,h-y),blend=Math.min(1,d/.055);
      const cut=.007*(1-cos(16*a));
      const across=blend*.112*sin(16*a)/r,up=d<.055?cut/.055*(y<h/2?1:-1):0;
      p.setXYZ(i,x*(1-blend*cut/r),y,z*(1-blend*cut/r));
      normal.fromBufferAttribute(n,i);
      normal.x+=across*z/r;
      normal.z-=across*x/r;
      normal.y+=up;
      normal.normalize();
      n.setXYZ(i,normal.x,normal.y,normal.z);
      shade*=1-9*blend*cut;
    }
    if(y>h+.028&&r<.6)shade*=n.getY(i)<0?.76:.88;
    tint.setXYZ(i,shade,shade,shade*.98);
  }
  body.setAttribute('color',tint);
  ensureStoneUV(body);
  ensureStoneUV(surface);
  return {body,surface};
}

function shaft(){
  const b=new MeshBuilder();
  // From the buried toe to the worn coping and down the inside face.
  // The dark return masks the terrain beneath the opening.
  lathe(b,[[1.26,0],[1.26,.175],[1.245,.205],[1.208,.233],[1.196,.24,0,0,true],
    [.90,.24,0,0,true],[.881,.256],[.873,.273],[.87,.301],[.851,.317],
    [.827,1.01],[.834,1.028],[.877,1.04],[.902,1.071],[.903,1.087],
    [.936,1.12],[.949,1.153],[.944,1.185],[.928,1.211],[.886,1.235],
    [.828,1.247],[.757,1.244],[.709,1.231],[.675,1.194],[.653,1.142],
    [.646,1.019],[.644,.72],[.646,.45],[.648,.20]],48);
  disk(b,.648,.20,48,true);
  const g=b.geometry(),p=g.attributes.position;
  const tint=new BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);
    const wear=Math.max(0,(y-1.18)/.07)*(.012*Math.exp(-58*x*x)+.002*sin(17*z+9*x));
    p.setY(i,y-wear);
    // Sky visibility falls with the depth of the throat. The waterline
    // is out of sight, well beneath the opening.
    const light=r<.68 ? .012+.8*Math.max(0,y-.2)**3 : y<.32 ? .72 : 1;
    tint.setXYZ(i,light,.985*light,.96*light);
  }
  g.setAttribute('color',tint);
  ensureStoneUV(g);
  return g;
}

function frame(){
  const wood=new MeshBuilder(),bronze=new MeshBuilder();
  for(const side of [-1,1]){
    boxC(wood,side*1.025,1.255,0,.138,2.03,.146,.006);
    wood.push().translate(side*.839,2.103,0).rotateZ(side*PI/4);
    boxC(wood,0,0,0,.087,.46,.102,.005);
    wood.pop();
    for(const z of [-.075,.075])boxC(bronze,side*1.025,2.198,z,.033,.033,.013,.004);
  }
  boxC(wood,0,2.34,0,2.28,.14,.16,.007);
  wood.push().translate(0,2.463,0).rotateX(.16);
  for(let i=-2;i<=2;i++)boxC(wood,0,0,i*.19,2.46,.091,.19,.004);
  wood.pop();

  // The sheave is offset by one rope radius plus the groove radius,
  // so the vertical fall is centred over the bucket.
  const axis=.125,cy=2.09;
  for(const side of [-1,1])boxC(bronze,axis,2.185,side*.048,.05,.245,.018,.004);
  bronze.push().translate(axis,cy,0).rotateX(PI/2);
  lathe(bronze,[[.024,-.07],[.024,.07]],16,{capTop:true,capBottom:true});
  lathe(bronze,[[.083,-.027],[.131,-.027],[.132,-.019],[.113,0],
    [.132,.019],[.131,.027],[.083,.027],[.083,-.027]],24);
  for(let i=0;i<3;i++){
    bronze.push().rotateY(i*PI/3);
    boxC(bronze,0,0,0,.18,.032,.018,.003);
    bronze.pop();
  }
  bronze.pop();
  // The bucket tensions both runs. Leave the groove on the tangent
  // toward the tie on the right post instead of hanging a slack loop.
  const dx=1.025-axis,dy=1.8-cy;
  const exit=Math.atan2(dy,dx)+Math.acos(axis/Math.hypot(dx,dy));
  const tx=axis*cos(exit),ty=axis*sin(exit);
  tube(wood,(t,p)=>{
    const a=PI+(exit-PI)*t;
    p[0]=axis+axis*cos(a);p[1]=cy+axis*sin(a);p[2]=0;
  },.011,14,7);
  tube(wood,(t,p)=>{
    p[0]=0;p[1]=1.545+t*(cy-1.545);p[2]=0;
  },.011,1,7);
  tube(wood,(t,p)=>{
    p[0]=axis+tx+t*(dx-tx);p[1]=cy+ty+t*(dy-ty);p[2]=.084*t;
  },.011,2,7);
  tube(wood,(t,p)=>{
    const a=6*PI*t,x=sin(a),z=cos(a),r=(x**8+z**8)**(-.125);
    p[0]=1.025+.080*r*x;p[1]=1.8-.069*t;p[2]=.084*r*z;
  },.011,60,6);
  lathe(wood,[[.012,1.527],[.022,1.542],[.021,1.564],[.011,1.578]],10);

  // Open staves, two binding hoops, and a bail pivoting just below the lip.
  lathe(wood,[[.136,1.08],[.176,1.40],[.162,1.40],[.124,1.105]],24,
    {capBottom:true,capTop:true});
  for(let i=0;i<12;i++)lathe(wood,[[.136,1.08],[.141,1.083],[.181,1.396],[.176,1.40]],2,
    {a0:i*PI/6+.006,a1:(i+1)*PI/6-.006});
  for(const h of [1.119,1.354]){
    const r=.143+.125*(h-1.08);
    lathe(bronze,[[r-.007,h],[r+.003,h],[r+.006,h+.023],[r-.004,h+.023]],24);
  }
  tube(bronze,(t,p)=>{
    p[0]=.178*cos(PI*t);p[1]=1.366+.178*sin(PI*t);p[2]=0;
  },.011,18,7);
  const parts=[wood.geometry(),bronze.geometry()];
  for(const part of parts)ensureStoneUV(part);
  return parts;
}

export function addPublicWells(root,ground,{marble,timber,bronze}){
  const stone=marble.clone(),base=shaft(),[frameGeo,hardware]=frame();
  stone.vertexColors=true;
  for(const {x,z,rotY} of publicWells){
    const well=new Group(),y=ground(x,z);
    well.name='civic:draw-well';
    well.position.set(x,y,z);
    well.rotation.y=rotY;wellRing(well);
    const g=base.clone(),p=g.attributes.position;
    // Only the buried toe follows the grade. The top of the step,
    // the coping and both post bearings remain level.
    const c=cos(rotY),s=sin(rotY);
    for(let i=0;i<p.count;i++)if(p.getY(i)===0){
      const u=p.getX(i),v=p.getZ(i);
      p.setY(i,Math.min(0,ground(x+c*u+s*v,z-s*u+c*v)-y)-.024);
    }
    for(const [part,geo,mat] of [['stone',g,stone],['frame',frameGeo,timber],['pulley',hardware,bronze]]){
      const m=new Mesh(geo,mat);
      m.name='civic:draw-well:'+part;
      m.castShadow=m.receiveShadow=true;
      well.add(m);
    }
    root.add(well);
  }
}

// Interpretive bronze masks for the two small spring houses. Reuse the
// carved model for the face, then cast a hollow socket under the muzzle.
export const springMouths=[-.98,0,.98];
const mouthY=1.69,mouthZ=-.416,pitch=.12;
export function springSpouts(mouths=springMouths){
  const b=new MeshBuilder();
  for(const x of mouths){
    b.push().translate(x,1.784,-.685).scale(.80,.80,.67);
    lionHeadRelief(b);
    b.pop();
    b.push().translate(x,mouthY,mouthZ).rotateX(PI/2+pitch);
    lathe(b,[[.045,-.247],[.044,-.142],[.036,-.062],
      [.035,-.033],[.039,-.029],[.039,-.022],[.035,-.019],
      [.036,-.009],[.04,-.006],[.039,-.002],[.035,0],
      [.027,0],[.026,-.006],[.028,-.172]],20);
    b.pop();
  }
  const g=b.geometry();
  // The shallow relief closes the back of the socket. Shade the metal
  // inside the bore in proportion to the sky visible through its lip.
  const p=g.attributes.position,shade=new BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)-mouthY,z=p.getZ(i)-mouthZ;
    const depth=y*sin(pitch)-z*cos(pitch);
    let dx=Infinity;
    for(const cx of mouths)dx=Math.min(dx,Math.abs(x-cx));
    const radial=Math.hypot(dx,y*cos(pitch)+z*sin(pitch));
    const light=radial<.032&&depth>0 ? .035+.965/(1+(depth/.027)**2) : 1;
    shade.setXYZ(i,light,light,light);
  }
  g.setAttribute('color',shade);
  ensureStoneUV(g);
  return g;
}

export function springFlow(x,{dy=0,dz=0,hit=.18,water=1.01}={}){
  // The jet starts inside the open pipe, tangent to its bore. Place the
  // control point halfway along the horizontal run for constant forward
  // velocity under gravity. Terminate just below the water surface.
  const start=mouthZ+dz-.018,y=mouthY+dy+.018*Math.tan(pitch);
  const run=(hit-start)/2;
  return new QuadraticBezierCurve3(new Vector3(x,y,start),
    new Vector3(x,y-run*Math.tan(pitch),start+run),new Vector3(x,water-.004,hit));
}
