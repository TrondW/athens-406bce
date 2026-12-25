// The working water: moored hulls, wharf gear, boats hauled out, shore rock,
// the booms at the harbour mouths and the gulls.
import {setPalladion} from './small-places.js';
import {Color,DynamicDrawUsage,IcosahedronGeometry,InstancedMesh} from 'three/webgpu';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {ATTIC_MOLES} from '../geo/attic-coast.js';
import {quayPlan} from '../geo/port-quay.js';
import {cargo} from './port-cargo.js';
import {portFleet,boatStrand,shoreRocks} from '../geo/port-fleet.js';
import {at,boxC,cylinder,kit,lathe,scatter,ship,spread,tower} from './port-kit.js';
import {finish,pigment,portMaterial,ropeCoil} from './port-model.js';
import {afloat,hullSeed,stillAt} from './boats-afloat.js';

const rail=(b,x0,y0,z0,x1,y1,z1,r)=>{
  const dx=x1-x0,dy=y1-y0,dz=z1-z0,len=Math.hypot(dx,dy,dz);
  b.push().translate(x0,y0,z0).rotateY(Math.atan2(dx,dz)).rotateX(Math.acos(dy/len));
  cylinder(b,r,r*.86,0,len,6);
  b.pop();
};
const makers={
  // Shear-legs with a windlass, block and hook. Lifting gear of this kind was
  // in use from the late sixth century (Coulton, JHS 94, 1974). Conjectural here.
  crane:({timber,fittings,stone,canvas})=>{
    boxC(stone,0,.12,-.9,1.8,.24,.7,.02,[.95,0,0,0]);
    for(const s of [-1,1]){rail(timber,s*.95,0,-.4,s*.08,5.7,2.1,.115);boxC(stone,s*.95,.08,-.4,.42,.16,.42,.01)}
    rail(timber,0,.2,-1.9,.02,5.7,2.06,.1);
    rail(fittings,-.92,1.0,.05,.92,1.0,.05,.12);
    for(const s of [-1,1])for(const a of [0,1.57]){fittings.push().translate(s*.78,1,.05).rotateX(a);boxC(fittings,0,0,0,.05,1.15,.06,0);fittings.pop()}
    rail(canvas,0,1.12,.05,.04,5.55,2.0,.018);
    rail(canvas,.04,5.5,2.14,.04,2.9,2.14,.018);
    boxC(fittings,.04,5.42,2.12,.13,.34,.2,.02,[.8,0,0,0]);
    // Two sacks in a rope sling.
    for(const x of [-.17,.2]){canvas.push().translate(x,2.02,2.14).rotateZ(x*.5);lathe(canvas,[[.02,0,.8],[.15,.02,.9],[.20,.16,1],[.19,.42,1.05],[.13,.58,1],[.05,.65,.85],[.08,.74,.95],[.02,.72,.8]],14,{});canvas.pop()}
    for(const x of [-.36,.40])rail(canvas,.04,2.95,2.14,x,2.12,2.14,.013);
    ropeCoil(canvas,-.75,.02,.9,1.3);
  },
  nets:({timber,canvas})=>{
    for(const x of [-2.3,0,2.3])rail(timber,x,-.3,0,x+.06,2.25,.05,.055);
    rail(timber,-2.5,2.16,.04,2.5,2.2,.04,.045);
    // Knotted net hung in swags: open strands rather than a sheet.
    for(let i=0;i<=24;i++){const x=-2.3+4.6*i/24,sag=.55+.3*Math.abs(Math.sin(i*Math.PI/12)),z=.1+.08*Math.sin(i*2);boxC(canvas,x,2.16-(1.5-sag*.3)/2,z,.014,1.5-sag*.3,.014,0,[.72,0,0,0],{top:false,bottom:false})}
    for(let j=0;j<11;j++)for(let i=0;i<12;i++){const x=-2.1+4.6*i/12-.02;boxC(canvas,x+.02,2.08-.12*j-.05*Math.abs(Math.sin((i+.5)*Math.PI/6)),.11,.385,.012,.012,0,[.72,0,0,0],{px:false,nx:false})}
    for(let i=0;i<8;i++)boxC(timber,-2+.57*i,.82,.13,.13,.08,.08,0,[1.2,0,0,0]);
    canvas.push().translate(1.4,0,.75).scale(1.3,.6,1);lathe(canvas,[[.62,0,.6],[.5,.3,.7],[.12,.46,.66]],9,{});canvas.pop();
  },
};

// Heavy timber floats linked by chain. Each mouth could be shut in this way
// (kleithra; Thuc. 2.94.4 has booms made after the raid of 429).
// It lies open against one mole for the summer traffic.
function booms(root){
  const places=[];
  for(const [port,[a,b]] of Object.entries(ATTIC_MOLES)){
    const p=a.at(-1),q=b.at(-1),d=Math.hypot(q[0]-p[0],q[1]-p[1]),dir=Math.atan2(q[0]-p[0],q[1]-p[1]),bend=port==='mounichia'?-1.05:1.05;
    for(let i=0;i<Math.min(15,d/3.6);i++){
      const t=8+i*3.5,turn=dir+bend+.018*i;
      places.push(at(p[0]+t*Math.sin(turn),.02,p[1]+t*Math.cos(turn),turn));
    }
  }
  const parts=kit(({timber,fittings})=>{
    timber.push().rotateX(Math.PI/2).translate(0,-1.45,0);cylinder(timber,.27,.25,0,2.9,8,{capTop:true,capBottom:true});timber.pop();
    for(let i=0;i<4;i++)boxC(fittings,0,.02,1.5+.17*i,i%2?.05:.14,i%2?.14:.05,.2,0,[.4,0,0,0]);
  });
  for(const m of spread('port:boom',parts,places,{max:420}))root.add(m);
}

function gulls(close){
  const G=kit(({canvas})=>{
    canvas.push().rotateX(Math.PI/2).translate(0,-.24,0);
    lathe(canvas,[[.012,0,.5],[.05,.06,1],[.082,.20,1.05],[.07,.36,1.05],[.03,.46,.9],[.02,.56,.8]],7,{});
    canvas.pop();
  })[0].geometry;
  const W=kit(({canvas})=>{
    canvas.quadP([.04,0,.09],[.36,.05,.13],[.34,.05,-.04],[.04,0,-.10],[.86,0,0,0]);
    canvas.quadP([.36,.05,.13],[.74,.0,-.04],[.70,.0,-.09],[.34,.05,-.04],[.7,0,0,0]);
  })[0].geometry;
  const flocks=[[-7420,3000,60,15],[-7420,2860,48,11],[-6860,3860,75,12],[-7760,2620,40,9],[-5860,3800,60,8],[-3300,4070,80,10],[-6688,3860,24,7]],n=54;
  const birds=Array.from({length:n},(_,i)=>{const f=flocks[i%flocks.length],r=k=>{const v=Math.sin(i*12.9+k*78.2)*43758.5;return v-Math.floor(v)};return {x:f[0]+60*(r(1)-.5),z:f[1]+60*(r(2)-.5),y:f[3]+11*r(3),r:f[2]*(.35+.65*r(4)),a:6.28*r(5),w:(.10+.07*r(6))*(r(7)<.5?-1:1),f:7+2*r(8),s:1.25+.35*r(9)}});
  const material=portMaterial('linen-gull'),white=new Color(0xffffff);
  const meshes=[G,W,W].map((g,k)=>{
    const m=new InstancedMesh(g,material,n);
    m.name='port:gulls-'+k;m.frustumCulled=false;m.castShadow=m.userData.castShadow=false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    for(let i=0;i<n;i++)m.setColorAt(i,white);
    close.add(m);return m;
  });
  return time=>{
    for(let i=0;i<n;i++){
      const b=birds[i],a=b.a+b.w*time,x=b.x+b.r*Math.sin(a),z=b.z+.7*b.r*Math.cos(a),y=b.y+1.6*Math.sin(time*.31+i);
      const yaw=Math.atan2(Math.cos(a)*b.w,-.7*Math.sin(a)*b.w),bank=-.32*Math.sign(b.w);
      // Glide, then a few beats.
      const beat=Math.max(0,Math.sin(time*.42+i*1.7))*Math.sin(time*b.f+i)*.55+.10;
      meshes[0].setMatrixAt(i,at(x,y,z,yaw,{roll:bank,sx:b.s,sy:b.s,sz:b.s}));
      meshes[1].setMatrixAt(i,at(x,y,z,yaw,{roll:bank+beat,sx:b.s,sy:b.s,sz:b.s}));
      meshes[2].setMatrixAt(i,at(x,y,z,yaw,{roll:bank-beat,sx:-b.s,sy:b.s,sz:b.s}));
    }
    for(const m of meshes)m.instanceMatrix.needsUpdate=true;
  };
}

// Each hull was pitched, waxed and painted by its own yard.
const pitch=[0xffffff,0xf4dcc0,0xd8d4d0,0xffe6c4,0xc9c0b8,0xf2e8dc].map(c=>new Color(c));
/** Yields after each part. */
export function* harbourWorks(root,close,craft,ground){
  // The people aboard are townspeople (boats-afloat.js); the small boats move with the water.
  for(const m of afloat().draw(sail=>ship('boat',{sail,seed:hullSeed(sail)}),pitch))craft.add(m);
  for(const [type,sail] of [['merchant','furled'],['merchant','set'],['trireme','none']]){
    const list=portFleet().filter(v=>v.type===type&&v.sail===sail);
    if(!list.length)continue;
    yield;
    const places=list.map((v,i)=>{const p=stillAt(v,i);return at(p.x,p.y,p.z,p.yaw,{roll:p.roll})});
    if(type==='trireme')places.forEach(setPalladion);
    for(const m of spread(`port:${type}-${sail}`,ship(type,{sail,oars:type==='trireme',seed:hullSeed(sail)}),places,{max:2600,cast:true,colors:list.map((v,i)=>pitch[(i*7)%pitch.length])}))root.add(m);
  }
  yield;
  for(const m of spread('port:crane',kit(makers.crane),quayPlan().filter(g=>g.kind==='crane').map(g=>at(g.x,g.y,g.z,g.yaw)),{max:420,cast:true}))close.add(m);
  yield* cargo(close,quayPlan());
  yield;
  const strand=boatStrand(),on=(g,lift)=>at(g.x,ground(g.x,g.z)+lift,g.z,g.yaw);
  for(const m of spread('port:beached',ship('boat',{seed:.55}),strand.filter(s=>s.kind==='boat').map(s=>on(s,.42)),{max:420,cast:true}))craft.add(m);
  yield;
  for(const m of spread('port:nets',kit(makers.nets),strand.filter(s=>s.kind==='nets').map(s=>on(s,0)),{max:130,cast:true}))craft.add(m);
  yield;
  const rock=mergeVertices(new IcosahedronGeometry(1,2).deleteAttribute('normal').deleteAttribute('uv')),p=rock.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.17*Math.sin(5.1*x+2.3*y)+.14*Math.sin(6.3*z-3.1*y+1.2*x);p.setXYZ(i,x*k,y*k,z*k)}
  rock.computeVertexNormals();
  const rocks=shoreRocks();
  root.add(scatter('port:shore-rock',pigment(rock,0xffffff),portMaterial('fieldstone',finish.rubble[2]),rocks.map(r=>at(r.x,ground(r.x,r.z)-.1*r.size,r.z,r.yaw,{sx:r.size*1.25,sy:r.size*r.flat,sz:r.size})),
    {colors:rocks.map((r,i)=>new Color(0xb6a98f).multiplyScalar(.8+.3*((i*7)%10)/10)),max:900}));
  yield;
  booms(root);
  yield;
  for(const m of spread('port:mole-tower',tower(),['kantharos','zea'].flatMap(k=>ATTIC_MOLES[k]).map(l=>at(...[l.at(-1)[0],2.3,l.at(-1)[1]],0,{sx:.82,sy:.72,sz:.82})),{cast:true}))root.add(m);
  yield;
  return gulls(close);
}
