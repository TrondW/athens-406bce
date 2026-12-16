// Gruben and Müller, Das Dipylon, ch. 4 and Beilage 12, sections I–I
// and K–K. The early feed was at most .56 m above grade. Its facing,
// the clay lip and the short exposed run of drain are interpretations.
import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildParabolicWaterJetGeometry} from '../core/webgpu_water.js';
import {DIPYLON} from './athens_master_plan.js';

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
  fit('stone',stone,[
    head,slab(-.556,-.173,-.21,.285,-.018,.313),slab(-.169,.54,-.21,.285,-.018,.308),
    drain(slab(.317,.508,-.155,bed+.068,.312,.959)),
    drain(slab(-.553,.313,-.155,bed+.061,.311,.563)),
    drain(slab(-1.28,-.559,-.155,bed+.054,-.012,.563)),
    drain(slab(-.284,.313,-.155,bed+.067,.777,.945)),
    drain(slab(-1.28,-.29,-.155,bed+.059,.777,.953)),
    drain(slab(-1.28,-.93,bed+.053,bed+.115,.377,.928,.006)),
  ]);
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
  return group;
}
