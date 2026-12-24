import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {ilissosOptions} from '../src/arch/ilissos.js';
import {carveIlissos,ilissosField} from '../src/arch/ilissos-relief.js';
import {MeshBuilder} from '../src/arch/geom.js';
import {columnGeometry} from '../src/arch/orders.js';
import {prostyleTemple} from '../src/arch/temple.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {LONG_WALLS} from '../src/city/athens_master_plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {computeAthensSkyState} from '../src/geo/ephemeris.js';
import {SHOTS} from '../tools/city-views.mjs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildIlissosTemple} from '../src/world/athens_monuments.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

const s=MONUMENTS_406BCE.artemis_agrotera;
const options=ilissosOptions(s),p=options.plan;
const world=new AthensCollisionWorld();
before(async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  world.populateMonumentsAndProps();
  world.populateFortificationWalls();
});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);

function atAgrai(){
  const {document,Image}=globalThis;
  let temple;
  try{
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    temple=buildIlissosTemple();
  }finally{
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
  temple.updateMatrixWorld(true);
  return temple;
}

test('Ionic lips share light with the fillets without changing the cut or the cached order',()=>{
  const {order,colH:height,D:diameter,detail}=options;
  const {geometry:source}=columnGeometry({order,height,diameter,detail,head:Math.min(detail,.45)});
  const g=atAgrai().getObjectByName('IlissosTemple:columns').geometry;
  assert.equal(source.index,g.index);
  assert.equal(source.attributes.position,g.attributes.position);
  const {position,normal,aux}=g.attributes;
  const n=new Vector3(),old=new Vector3(),radial=new Vector3();
  let changed=0;
  for(let i=0;i<normal.count;i++){
    n.fromBufferAttribute(normal,i);
    old.fromBufferAttribute(source.attributes.normal,i);
    if(n.equals(old))continue;
    near(aux.getY(i),.7);
    assert.ok(aux.getW(i)>1&&aux.getW(i)<2);
    radial.set(position.getX(i),0,position.getZ(i)).normalize();
    assert.ok(n.dot(radial)>.42);
    near(n.length(),1);
    changed++;
  }
  assert.ok(changed>=24*2*10);
});

test('the roof, porch soffit, gable and columns at Agrai cast shadows over the approach',()=>{
  const temple=atAgrai();
  const caster=(origin,direction)=>{
    const ray=new Raycaster(temple.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(temple.matrixWorld));
    const [hit]=ray.intersectObject(temple);
    assert.equal(hit.object.castShadow,true,hit.object.name);
    assert.notEqual(hit.object.userData.castShadow,false,hit.object.name);
    return hit.object.name;
  };
  assert.equal(caster([0,10,p.zP-.45],[0,-1,0]),'IlissosTemple:roof');
  assert.equal(caster([0,1.65,p.zP-.45],[0,1,0]),'IlissosTemple:interior');
  assert.equal(caster([0,5.92,p.zP+4],[0,0,-1]),'IlissosTemple:marble');
  assert.equal(caster([0,1.65,p.zP],[1,0,0]),'IlissosTemple:columns');
  assert.equal(temple.getObjectByName('IlissosTemple:gold').castShadow,false);
});

test('the Ilissos porch view catches the frieze before the cornice shades the figures',()=>{
  const temple=atAgrai(),field=ilissosField(options);
  const shot=SHOTS.find(x=>x.id===87),[x,z]=shot.posXZ,[u,v]=shot.targetXZ;
  const camera=new PerspectiveCamera(shot.fov,16/9,.3,3500);
  assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitCount,0);
  camera.position.set(x,heightAt(x,z)+shot.dy,z);
  camera.lookAt(u,heightAt(u,v)+shot.tdy,v);
  camera.updateMatrixWorld();
  const sun=new Vector3(...computeAthensSkyState({localSolarHour:shot.hour}).sun.dir);
  const casters=[];
  temple.traverse(m=>{if(m.isMesh&&m.castShadow)casters.push(m)});
  const normal=new Vector3(0,0,-1).transformDirection(temple.matrixWorld);
  for(const [a,b] of [[.169,.395],[.512,.321],[.763,.337],[1.017,.341],[1.367,.391],[1.681,.394]]){
    const origin=temple.localToWorld(new Vector3(a-(field.B+field.C)/2,field.base+b,field.face+.12));
    const [hit]=new Raycaster(origin,normal).intersectObjects(casters,false);
    assert.ok(hit.distance<.114);
    const ndc=hit.point.clone().project(camera);
    assert.ok(Math.abs(ndc.x)<.9&&Math.abs(ndc.y)<.9&&ndc.z>0&&ndc.z<1);
    const sunlight=new Raycaster(hit.point.addScaledVector(sun,.0025),sun);
    assert.equal(sunlight.intersectObjects(casters,false).length,0);
  }
});

test('the graded approach, all three temple steps and the chamber carry the walker',()=>{
  const temple=atAgrai();
  const walk=buildAthensCrowds(null,{monuments:temple},{people:false}).walkableHeightAt;
  for(const x of [-.065,0,.065]){
    let previous=temple.position.y;
    for(let z=-3;z<=13;z+=.05){
      const point=temple.localToWorld(new Vector3(x,0,z));
      const y=walk(point.x,point.z);
      assert.ok(Math.abs(y-previous)<(z<7.25 ? .281 : .20),'unexpected step at '+[x,z,y,previous]);
      assert.equal(world.resolveCapsule(point.x,point.z,y).hitTag,null);
      previous=y;
    }
    for(const z of [-1,.15,2,4,6.1,6.51,6.85,7.4,8.18]){
      const point=temple.localToWorld(new Vector3(x,.25,z));
      const [top]=new Raycaster(point,new Vector3(0,-1,0)).intersectObject(temple);
      assert.ok(Math.abs(top.point.y-walk(point.x,point.z))<.025,'floor at '+[x,z,top.object.name,top.point.y-temple.position.y,walk(point.x,point.z)-temple.position.y]);
    }
  }
  // The open bronze leaves leave roughly 92 cm between the two faces.
  // A 76 cm capsule can pass the centre, with limited shoulder room.
  for(const side of [-1,1]){
    const point=temple.localToWorld(new Vector3(.19*side,0,0));
    assert.equal(world.resolveCapsule(point.x,point.z,point.y).hitTag,'monument:ilissos-door');
  }
});
test('measured room and asymmetric vestibule fit the two four-column elevations',()=>{
  const building=prostyleTemple(options);
  // The four at the corners carry their own capital.
  const [inner,outer]=['columns','cornerColumns'].map(k=>building.inst.get(k).matrices.map(m=>[m.elements[12],m.elements[14]]));
  const stands=(list,xs)=>{
    assert.equal(list.length,4);
    for(const x of xs)for(const z of [p.zP,-p.zP])assert.ok(list.some(q=>Math.hypot(q[0]-x,q[1]-z)<1e-6),'column at '+[x,z]);
  };
  stands(inner,[p.xs[1],p.xs[2]]);
  stands(outer,[p.xs[0],p.xs[3]]);
  near(p.xs[1]-p.xs[0],1.730);
  near(p.xs[2]-p.xs[1],1.679);
  near(p.cw-2*p.t,4.678);
  near(p.z1-p.z0-2*p.t,4.681);
  near(p.frontAntae,2.977);
  near(p.backAntae,0);
  // Probe actual geometry, not just the plan. The rear has no portal.
  const m=new MeshBasicMaterial({side:DoubleSide});
  const walls=[building.marble,building.mb.interior].map(b=>new Mesh(b.geometry(),m));
  const ray=new Raycaster(new Vector3(0,1,0),new Vector3(0,0,-1));
  near(ray.intersectObjects(walls)[0].distance,-p.z0-p.t);
  ray.ray.direction.z=1;
  assert.equal(ray.intersectObjects(walls).length,0);
});

test('the rear wall and all columns are solid, the front approach stays clear',()=>{
  const r=bearingToRotY(s.bearingDeg);
  const hit=(x,z)=>world.resolveCapsule(s.enu[0]+Math.cos(r)*x+Math.sin(r)*z,
    s.enu[1]-Math.sin(r)*x+Math.cos(r)*z,heightAt(...s.enu)+1.1);
  assert.equal(hit(0,p.z0+.15).hitTag,'monument:ilissos-wall');
  for(const z of [p.zP,-p.zP])for(const x of p.xs)
    assert.equal(hit(x+.01,z).hitTag,'monument:ilissos-column');
  for(let z=0;z<=p.zP+1;z+=.05)assert.equal(hit(0,z).hitCount,0);
});

test('the Phaleric curtain blocks passage through the rendered wall along its full course',()=>{
  const pts=LONG_WALLS.phaleric;
  for(let i=1;i<pts.length;i++){
    const [ax,az]=pts[i-1],[bx,bz]=pts[i];
    for(const t of [.1,.5,.9]){
      const x=ax+t*(bx-ax)+.12,z=az+t*(bz-az);
      assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitTag,'wall:long-phaleric');
    }
  }
});

test('the three Agrai fasciae keep their eased steps and close all four mitres',()=>{
  const mesh=new Mesh(prostyleTemple(options).marble.geometry(),new MeshBasicMaterial());
  const {width,length}=ilissosField(options);
  const {hA}=p.cornice;
  const {D,colH}=s;
  const fA=width/2-p.xs.at(-1);
  for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const run=v?p.xs.at(-1):p.zP;
    const axis=v?p.zP:p.xs.at(-1);
    const ray=new Raycaster(new Vector3(),new Vector3(-u,0,-v));
    function hit(y,x=0){
      ray.ray.origin.set(10*u+x*v,y,10*v-x*u);
      return ray.intersectObject(mesh)[0];
    }
    const frieze=hit(colH+hA+.25,1.4);
    near(10-frieze.distance,(v?length:width)/2);
    let face=fA-.06*D;
    for(const [i,t] of [.26,.58,1].entries()){
      const y=colH+t*(hA-.08*D);
      near(10-hit(y-.018).distance,axis+face);
      for(const side of [-1,1]){
        const corner=hit(y-.018,side*(run+face-.001));
        near(10-corner.distance,axis+face);
      }
      // A nearly vertical normal on the narrow underside caused the
      // whole band to break into dashes at street viewing distance.
      for(let j=-7;j<=7;j++){
        const {normal}=hit(y+j*.001);
        assert.ok(normal.normalize().y>-.6);
      }
      face+=(i===2?.02:.03)*D;
      near(10-hit(y+.018).distance,axis+face);
    }
  }
});

test('Ilissos preserves a continuous moulding above the full 47 cm frieze on all four sides',()=>{
  const temple=prostyleTemple(options);
  const mesh=new Mesh(temple.marble.geometry(),new MeshBasicMaterial({side:DoubleSide}));
  const {hF,hA,hC,cymaBed:{height,depth}}=p.cornice;
  near(hF,.47);
  near(depth/height,1/1.28);
  near(hA+hF+height+hC,s.entablature);
  const base=s.colH+hA+hF;
  for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const ray=new Raycaster(new Vector3(),new Vector3(-u,0,-v));
    function face(offset,y){
      ray.ray.origin.set(10*u+offset*v,y,10*v-offset*u);
      return 10-ray.intersectObject(mesh)[0].distance;
    }
    const z=face(0,base-.02);
    near(face(0,base-.45),z);
    for(const [t,d] of [[.12,.015],[.473,.512],[.932,.99]]){
      for(const x of [-1.4,-.2,.01,.54,1.3])near(face(x,base+t*height),z+d*depth);
    }
  }
});

test('only the two measured Ilissos groups rise from the marble, within the 45 mm relief limit',()=>{
  const field=ilissosField(options);
  near(field.B,.90);
  near(field.C,.96);
  near(field.height,.47);
  near(field.width,5.8553256);
  near(field.length,12.5646056);
  const panels=new MeshBuilder();
  carveIlissos(panels,options);
  assert.ok(panels.triangles<22000);
  const g=panels.geometry(),{position,normal}=g.attributes;
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  near(max.z-field.face,.045);
  assert.ok(min.z<field.face&&min.z>field.face-.002);
  assert.ok(min.x>-(field.B+field.C)/2&&max.x<(field.B+field.C)/2);
  assert.ok(min.y>field.base&&max.y<field.base+field.height);
  // Every open edge must return into the supporting stone. An exposed
  // edge under a draped arm would read as a separate hanging appliqué.
  const edges=new Set(),indices=g.index.array;
  for(let i=0;i<indices.length;i++){
    const a=indices[i],b=indices[i%3===2?i-2:i+1];
    assert.ok(normal.getZ(a)>0);
    if(!edges.delete(b*position.count+a))edges.add(a*position.count+b);
  }
  assert.ok(edges.size>0);
  for(const edge of edges)assert.ok(position.getZ(edge%position.count)<field.face);

  const temple=atAgrai(),stone=temple.getObjectByName('IlissosTemple:marble');
  function depth(x,y,side=1){
    const origin=temple.localToWorld(new Vector3(x,field.base+y,side*(field.face+.12)));
    const direction=new Vector3(0,0,-side).transformDirection(temple.matrixWorld);
    const [hit]=new Raycaster(origin,direction).intersectObject(stone);
    return .12-hit.distance;
  }
  for(const [u,v] of [[.17,.312],[.52,.26],[.76,.235],[1.025,.24],[1.335,.277],[1.64,.29]]){
    const x=u-(field.B+field.C)/2;
    assert.ok(depth(x,v)>.015);
    near(depth(x,v,-1),0);
  }
  for(const x of [-2.88,-1,.99,2.88])near(depth(x,.21),0);
});
