// Gruben and Müller, Das Dipylon, ch. 4 and Beilage 12, sections I–I
// and K–K. The early feed was at most .56 m above grade. Its facing,
// the clay lip and the short exposed run of drain are interpretations.
import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildParabolicWaterJetGeometry,buildSplashCrownGeometry,createFountainSplashDiscMaterial} from '../core/webgpu_water.js';
import {MeshBuilder,tube} from '../arch/geom.js';
import {paint,vessel,paintedMesh} from './household-objects.js';
import {DIPYLON} from './athens_master_plan.js';

// Small table hydria and a drinking bowl put down on the head block.
// All three handles return to the vessel, leaving the bore and the
// sloping channel unobstructed. The forms and decoration are conjectural.
function waterVessels(){
  const m=new MeshBuilder();
  const clay=0xb56338,slip=0x38251e,ochre=0xd58d55;
  m.push().translate(.318,.689,.138).rotateY(-.61);
  vessel(m,[[.052,0,0x412a21],[.056,.014,slip],[.044,.022,clay],
    [.094,.118,clay],[.104,.161,ochre],[.105,.166,slip],[.106,.175,slip],
    [.106,.18,ochre],[.104,.192,clay],[.102,.2,slip],[.094,.219,slip],
    [.084,.23,ochre],[.047,.25,clay],[.043,.267,slip],[.047,.286,slip],
    [.058,.296,ochre],[.058,.304,slip],[.041,.304,slip],[.034,.263,0x281b17],
    [.045,.219,0x171210]],24);
  for(const side of [-1,1]){
    tube(m,(t,p)=>{
      const bend=t*Math.PI;
      p[0]=side*(.09+.049*Math.sin(bend));
      p[1]=.173+.027*Math.sin(bend);
      p[2]=.044*Math.cos(bend);
    },.009,10,6,{aux:paint(slip)});
  }
  tube(m,(t,p)=>{
    p[0]=0;p[1]=.219+.077*t+.033*Math.sin(t*Math.PI);p[2]=-.087+.045*t-.054*Math.sin(t*Math.PI);
  },.012,13,6,{aux:paint(slip)});
  m.pop();
  m.push().translate(-.29,.693,.171);
  vessel(m,[[.036,0,slip],[.042,.009,slip],[.035,.014,ochre],[.069,.037,clay],
    [.079,.06,slip],[.079,.066,ochre],[.072,.066,slip],[.066,.048,slip],[.029,.024,0x2b1b18]],20);
  m.pop();
  const mesh=paintedMesh(m,'dipylon-spring-vessels');
  mesh.userData.streetDetailMaxDist=45;
  return mesh;
}

export function dipylonSpring(ground,{stone,clay,damp,jet,water}){
  const {x,z,w,d,lip,axis}=DIPYLON.outlet;
  const site=(u,v)=>DIPYLON.point(x+u,z+v);
  const grade=(u,v)=>ground(...site(u,v));
  const [cx,cz]=site(0,0),base=grade(0,lip);
  const group=new T.Group();
  group.name='dipylon-spring';
  group.position.set(cx,base,cz);
  group.rotation.y=DIPYLON.rotY;
  function fit(name,material,parts,solid=true){
    const geo=parts.length===1?parts[0]:mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
    const mesh=new T.Mesh(geo,material);
    mesh.name='dipylon-spring-'+name;
    mesh.castShadow=mesh.userData.castShadow=solid;
    mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  const slab=(a,b,lo,hi,back,front,r=.009)=>
    new RoundedBoxGeometry(b-a,hi-lo,front-back,1,r).translate((a+b)/2,(lo+hi)/2,(back+front)/2);

  // A pierced block set into two bed stones. Keep the channel open all
  // the way to a covered outlet downhill, with no impounding sill.
  const facing=new T.Shape();
  facing.moveTo(-w/2,.292);
  facing.lineTo(w/2,.292);
  facing.lineTo(w/2,.657);
  facing.lineTo(w/2-.052,.691);
  facing.lineTo(-w/2+.026,.696);
  facing.lineTo(-w/2,.67);
  facing.closePath();
  const socket=new T.Path();
  socket.absarc(0,axis,.056,0,Math.PI*2,true);
  facing.holes.push(socket);
  const head=new T.ExtrudeGeometry(facing,{depth:d-.01,curveSegments:12,
    bevelThickness:.008,bevelSize:.006,bevelSegments:1});
  // The ground drops seven centimetres towards the gateway. Pitch the
  // whole channel with the street so the far end also meets the soil.
  const strike=.67;
  const upper=grade(.30,strike),lower=grade(-1.22,strike);
  const pitch=Math.max(.018,(upper-lower)/1.52);
  const bed=Math.max(upper-.30*pitch,grade(0,strike),lower+1.22*pitch)+.026-base;
  const drain=(g)=>{
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+p.getX(i)*pitch);
    g.computeVertexNormals();
    return g;
  };
  const blocks=fit('stone',stone,[
    head,slab(-.556,-.173,-.21,.285,-.018,.313),slab(-.169,.54,-.21,.285,-.018,.308),
    drain(slab(.317,.508,-.155,bed+.068,.312,.959)),
    drain(slab(-.553,.313,-.155,bed+.061,.311,.563)),
    drain(slab(-1.28,-.559,-.155,bed+.054,-.012,.563)),
    drain(slab(-.284,.313,-.155,bed+.067,.777,.945)),
    drain(slab(-1.28,-.29,-.155,bed+.059,.777,.953)),
    drain(slab(-1.28,-.93,bed+.053,bed+.115,.377,.928,.006)),
  ]);
  // A narrow run below the nozzle and a wider stain across the splash
  // zone. Keep the outer faces and the upper part of the pier dry.
  const refined=new TessellateModifier(.105,6).modify(blocks.geometry);
  const p=refined.attributes.position,stain=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i),y=p.getY(i),rise=y-bed-u*pitch;
    const grain=Math.sin(u*89+v*50)*.013+Math.sin(v*67+y*42)*.011;
    const near=(r,a,b)=>1-T.MathUtils.smoothstep(r+grain,a,b);
    const drip=near(Math.hypot(u+.014*Math.sin(y*32),Math.max(0,y-axis)),.018,.12)
      *T.MathUtils.smoothstep(v,.23,.28);
    const splash=near(Math.hypot(.69*u,v-strike,1.35*rise),.14,.35);
    const line=near(Math.abs(v-strike),.095,.165)*near(rise,.036,.098)
      *T.MathUtils.smoothstep(u,-1.1,-.9);
    const wet=Math.max(drip*.72,splash,.95*line);
    stain.set([1-.48*wet,1-.42*wet,1-.52*wet],3*i);
  }
  refined.setAttribute('color',new T.BufferAttribute(stain,3));
  blocks.geometry=refined;
  blocks.material=blocks.material.clone();
  blocks.material.vertexColors=true;
  fit('channel',damp,[
    drain(slab(-1.275,.318,-.155,bed,.556,.784)),
    new T.CircleGeometry(.039,20).translate(0,axis,.05),
  ]);
  const profile=[[.051,.037],[.052,d-.004],[.064,d+.006],[.064,d+.028],
    [.051,d+.038],[.041,lip-.029],[.047,lip-.02],[.046,lip-.004],
    [.041,lip],[.028,lip],[.027,lip-.017],[.034,.037]];
  fit('outlet',clay,[new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28)
    .rotateX(Math.PI/2).translate(0,axis,0)]);

  // Level departure under gravity. The stream narrows as it accelerates.
  const arc=new T.QuadraticBezierCurve3(new T.Vector3(0,axis,lip-.022),
    new T.Vector3(0,axis,(lip+strike-.022)/2),new T.Vector3(0,bed+.002,strike));
  fit('flow',jet,[buildParabolicWaterJetGeometry(arc,{rStart:.019,rEnd:.011})],false);
  fit('runoff',water,[drain(new T.PlaneGeometry(1.56,.218).rotateX(-Math.PI/2)
    .translate(-.46,bed+.012,strike))],false);
  // Aeration follows the slope of the exposed drain. Bias its centre
  // downstream, leaving the full width of the stone rim visible.
  const foam=buildSplashCrownGeometry(.084,.019).scale(1.57,1,1)
    .translate(-.018,bed+.015,strike);
  fit('splash',createFountainSplashDiscMaterial(),[drain(foam)],false).renderOrder=1;
  group.add(waterVessels());
  return group;
}
