import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {standingParts} from '../pipeline/standing-detail.mjs';
import {buildAthensCrowds,HERO_CITIZEN_ARCHETYPES} from '../src/living/crowds.js';
import {aimPortrait,cornealHighlight,followVisitor} from '../src/living/attention.js';
import {corneaSamples,pupilRay} from '../src/living/portrait.js';
import {chorusListener,copyistStand} from '../src/living/market-arrival.js';
import {tableSpec} from '../src/living/trestle.js';
import {fitSoles,soleCenters} from '../src/living/sole-grade.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks,tripodsGround} from '../src/city/athens_roads.js';

let floor,ground,earth;
before(async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const roads=buildAthensRoadsAndWaterworks(null,{tripodsSurfaceOnly:true});
  ground=tripodsGround(roads,buildAtticaCoreGeometry().attributes.position);
  const monument=new T.Mesh(new T.BoxGeometry(2,.7,2),new T.MeshBasicMaterial());
  monument.name='tripodes:choregic-bronze-tripods';
  monument.position.set(copyistStand.x,heightAt(copyistStand.x,copyistStand.z),copyistStand.z);
  roads.add(monument);
  floor=buildAthensCrowds(null,{roads},{people:false}).walkableHeightAt;
  earth=buildAthensCrowds(null,{},{people:false}).walkableHeightAt;
});

test('walkers use the Street of Tripods and junction apron while the table retains its soil footing',()=>{
  for(const {x,z} of [copyistStand,tableSpec,{x:221.65,z:59.81},{x:221.85,z:56.15},{x:223.75,z:56.10}]){
    const y=floor(x,z),grade=ground(x,z);
    assert.ok(y>=grade-.0001&&y<grade+.015,'incorrect pedestrian grade at '+[x,z]);
    const support=floor(x,z,'stall');
    assert.equal(support,earth(x,z));
    assert.ok(y>support+.06);
    assert.equal(floor(x,z),y);
  }
  // Test the opposite order too. The two caches must stay independent.
  const {x,z}=copyistStand;
  for(let i=0;i<18;i++){
    const X=x-.125*i,Z=z+.06*i;
    const support=floor(X,Z,'stall');
    assert.equal(support,earth(X,Z));
    const step=floor(X,Z);
    assert.ok(Math.abs(step-ground(X,Z))<.016);
  }
});

const poses=[
  ['demosthenes',copyistStand.x,copyistStand.z,copyistStand.yaw,1.02],
  ['woman_hebe',221.85,56.15,.72,1],
  ['philosopher',223.75,56.10,-2.05,1.01],
  ['sophocles',chorusListener.x,chorusListener.z,chorusListener.yaw,1.01],
  ['woman_hebe',216.95,53.95,-1.18,.99],
  ['elder_staff',215.20,53.85,1.15,1.02],
  ['woman_chiton',224.25,50.65,-2.30,1],
];
const scans=poses.every(([id])=>existsSync(new URL('../external_assets/scans/citizens/hero_'+id+'.glb',import.meta.url)));
const portraits=HERO_CITIZEN_ARCHETYPES.every(s=>existsSync(new URL('..'+s.url,import.meta.url)));
test('the fitted portraits keep their glints visible, speech on the lip seam and gaze on the visitor',
  {skip:!portraits&&'Local actor scans unavailable'},()=>{
  const gaze=new T.InstancedBufferAttribute(new Float32Array(6),3);
  const Y=new T.Vector3(0,1,0), X=new T.Vector3(1,0,0);
  for(const {id,heightM} of HERO_CITIZEN_ARCHETYPES){
    const parts=standingParts(id);
    const eyes=parts.find(s=>s.slotName==='mat_eyes');
    const sight=pupilRay(eyes);
    assert.ok(sight,id);
    assert.ok(Math.abs(sight.direction.length()-1)<1e-6);
    assert.ok(Math.abs(sight.offset.y-.084)<.002&&Math.abs(sight.offset.z-.086)<.002);
    if(id==='hero_woman_weaver')assert.ok(sight.direction.x<-.29);
    const skin=new T.Mesh(parts.find(s=>s.slotName==='mat_skin').geometry,
      new T.MeshBasicMaterial({side:T.DoubleSide}));
    const lens=sight.pivot.clone().add(sight.offset).addScaledVector(sight.direction,1.65);
    const highlights=corneaSamples(eyes.geometry,...cornealHighlight);
    assert.equal(highlights.length,2);
    for(const {origin} of highlights){
      const ray=new T.Raycaster(origin,lens.clone().sub(origin).normalize(),0,.09);
      assert.equal(ray.intersectObject(skin).length,0,id+' lid obscures the catchlight');
    }
    const {eye,front,up,lip}=eyes.rawMaterial.userData.portrait;
    const outward=new T.Vector3(...front),vertical=new T.Vector3(...up);
    function mouthDepth(dy){
      const start=new T.Vector3(...eye).addScaledVector(outward,.06).addScaledVector(vertical,lip+dy);
      return new T.Raycaster(start,outward.clone().negate()).intersectObject(skin)[0].distance;
    }
    const crease=Math.max(...[-.0015,-.0005,.0005].map(mouthDepth));
    assert.ok(crease>Math.max(mouthDepth(-.0035),mouthDepth(.003))+.001,id+' misses lip crease');
    if(id==='hero_sophocles'){
      const {x,z,yaw}=chorusListener;
      const origin=sight.offset.clone().add(sight.pivot).applyAxisAngle(Y,yaw).multiplyScalar(1.01);
      const gaze=sight.direction.clone().applyAxisAngle(Y,yaw);
      const toLykon=new T.Vector3(215.20-x-origin.x,0,53.85-z-origin.z);
      assert.ok(gaze.angleTo(toLykon)<.15,'the listener faces away from Lykon');
    }
    for(const [distance,dy] of [[.6,.015],[.88,.11],[1.8,.015],[3.2,-.12]])
      for(const side of [-1,1]){
        const scale=side===1?1.02:.98, lean=.007*side, baseYaw=side*2.8;
        const r={sight,baseYaw,yaw:baseYaw,head:heightM*scale-.12,scale,
          index:1,gaze,lookYaw:0,lookPitch:0,attention:0};
        const target=new T.Vector3(0,r.head+dy,distance).applyAxisAngle(Y,baseYaw+side*.84);
        for(let i=0;i<120;i++)followVisitor(r,1/30,target.x,dy,target.z,true);
        aimPortrait(r,distance,lean);
        const yaw=gaze.getX(1),pitch=gaze.getY(1);
        assert.ok(Math.abs(yaw)<=.721&&Math.abs(pitch)<=.281,id);
        // Forward transform the same corneal point and normal as the pose
        // shader before its speech, breathing and glance offsets.
        const turn=v=>v.clone().applyAxisAngle(Y,yaw).applyAxisAngle(X,pitch);
        const world=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,r.yaw,lean,'YXZ'));
        const delta=turn(sight.offset).sub(sight.offset).applyAxisAngle(Y,r.yaw);
        const pupil=sight.offset.clone().add(sight.pivot).multiplyScalar(scale).applyMatrix4(world).add(delta);
        const ray=turn(sight.direction).transformDirection(world);
        const error=target.sub(pupil).angleTo(ray);
        assert.ok(error<.001,id+' missed the visitor by '+error+' radians');
        for(let i=0;i<120;i++)followVisitor(r,1/30,0,0,18,false);
        aimPortrait(r,18,lean);
        assert.ok(Math.abs(gaze.getX(1))<.001&&Math.abs(gaze.getY(1))<.001);
        assert.ok(gaze.getZ(1)<.001);
      }
  }
  assert.deepEqual([...gaze.array.slice(0,3)],[0,0,0]);
});

test('both leather soles retain contact as residents turn across the street slope',
  {skip:!scans&&'Local actor scans unavailable'},()=>{
  const a=new T.Object3D(),q=new T.Vector3(),feet=new T.InstancedBufferAttribute(new Float32Array(4),4);
  for(const [id,x,z,yaw,scale] of poses){
    const parts=standingParts('hero_'+id);
    const carry={woman_hebe:'pitcher',elder_staff:'stick',philosopher:'roll'}[id]??null;
    for(const {rawMaterial} of parts)assert.equal(rawMaterial.userData.portrait.carry,carry);
    const p=parts.find(s=>s.slotName==='mat_leather').geometry.attributes.position;
    const pair=soleCenters(p);
    a.position.set(x,floor(x,z),z);
    a.scale.setScalar(scale);
    for(let k=-14;k<=14;k++){
      a.rotation.set(0,yaw+k*.13,.024*Math.sin(k*.7),'YXZ');
      a.updateMatrix();
      fitSoles(feet,0,pair,a.matrix,ground);
      const touched=[0,0];
      for(let i=0;i<p.count;i++){
        q.fromBufferAttribute(p,i);
        const side=+(q.x>0);
        if(q.y>pair[side].y+.001)continue;
        const dy=feet.array[side]+q.x*feet.array[2]+q.z*feet.array[3];
        q.applyMatrix4(a.matrix);
        const gap=q.y+dy-ground(q.x,q.z);
        assert.ok(gap<.0001&&gap>-.004,id+' sole gap '+gap);
        touched[side]++;
      }
      assert.ok(touched[0]&&touched[1]);
    }
  }
});

test('Myrto’s open palm and wrist turn together without tugging the leading thigh',
  {skip:!scans&&'Local actor scans unavailable'},()=>{
  const skin=standingParts('hero_woman_hebe').find(p=>p.slotName==='mat_skin');
  const p=skin.geometry.attributes.position;
  const smooth=T.MathUtils.smoothstep;
  let hand=0,thigh=0;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const inset=.034*(1-smooth(y,.915,1.044));
    const weight=smooth(x-inset,.196,.204)*smooth(y,.795,.828)*(1-smooth(y,1.01,1.18));
    if(x>.233&&y>.80&&y<1.01&&z>.059){
      assert.equal(weight,1,'open hand has a split transform at '+[x,y,z]);
      hand++;
    }
    if(x>.16&&y<.94&&z<.02){
      assert.equal(weight,0,'thigh reached the elbow mask at '+[x,y,z]);
      thigh++;
    }
  }
  assert.ok(hand>1800&&thigh>100);
});

test('civic benches retain the fitted builds and stream independently of the Pnyx and theatre',async t=>{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {AthensCityStreamer}=await import('../src/streaming/city_streamer.js');
  // Inspect the actual placement matrices before asynchronous model upgrades.
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  const {group}=buildAthensCrowds(null);
  const local=group.children.filter(m=>m.name.startsWith('citizens:seated_'));
  const worldRoot=new T.Group(),citizens=new T.Group();
  citizens.name=group.name;
  worldRoot.add(citizens);
  citizens.add(...local);
  worldRoot.updateMatrixWorld(true);
  const districts=new Set(),sequence=new Map(),matrix=new T.Matrix4(),scale=new T.Vector3();
  for(const m of local){
    const [,actor,district]=m.name.split(':');
    districts.add(district);
    assert.ok(m.boundingSphere.radius<(district==='vendors'?125:55),m.name);
    let seat=sequence.get(actor)??0;
    for(let i=0;i<m.count;i++,seat++){
      m.getMatrixAt(i,matrix);
      scale.setFromMatrixScale(matrix);
      const width=.95+((seat*37)%11)*.01;
      assert.ok(Math.abs(scale.x/scale.y-width)<1e-6,m.name+' reset its width sequence');
    }
    sequence.set(actor,seat);
  }
  for(const d of ['agora','summit','pnyx','vendors'])assert.ok(districts.has(d),d);
  for(const d of districts)assert.ok(/^(agora|summit|pnyx|vendors|port-.+)$/.test(d),d);
  assert.ok(sequence.get('seated_man')>30);
  const stream=new AthensCityStreamer({worldRoot});
  const move=(x,z)=>{
    const eye=new T.Vector3(x,heightAt(x,z)+1.65,z);
    stream.update(eye,new T.Vector3(),new T.Vector3(0,0,-1),0,.016);
    return new Set(local.filter(m=>m.visible).map(m=>m.name.split(':')[2]));
  };
  assert.deepEqual(move(-635,-19),new Set(['pnyx']));
  assert.deepEqual(move(-365,-470),new Set(['agora','vendors']));
  assert.deepEqual(move(-55,-30),new Set(['summit']));
  assert.equal(move(-194,-599).size,0);
});
