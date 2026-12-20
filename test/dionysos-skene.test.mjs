import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {buildPericleanTheatreOfDionysus,getTheatreTierLayout} from '../src/world/athens_monuments.js';
import {buildDionysosSkene,dionysosSkenePlan} from '../src/arch/dionysos-skene.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

let theatre,walk;
const world=new AthensCollisionWorld(),p=dionysosSkenePlan();
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' expected '+b);
const at=(x,y,z)=>theatre.localToWorld(new Vector3(x,y,z));
const stage=name=>theatre.getObjectByName('theatre:skene-'+name);
const hit=(x,z)=>{
  const a=at(x,p.floor,z);
  return world.resolveCapsule(a.x,a.z,a.y).hitTag;
};
const ray=(a,b,objects)=>{
  const from=at(...a),delta=at(...b).sub(from);
  const r=new Raycaster(from,delta.clone().normalize(),0,delta.length());
  return r.intersectObjects(objects).map(h=>theatre.worldToLocal(h.point));
};

before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    theatre=buildPericleanTheatreOfDionysus();
    theatre.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:theatre},{people:false}).walkableHeightAt;
  }finally{
    for(const [key,value] of Object.entries({fetch,document,Image})){
      if(value===undefined)delete globalThis[key];
      else globalThis[key]=value;
    }
  }
});

test('theatre front seats are uninscribed stone at the shared audience height',()=>{
  const seat=theatre.getObjectByName('theatre:stone-proedria');
  assert.ok(seat && !theatre.getObjectByName('theatre:wooden-proedria-trim'));
  seat.geometry.computeBoundingBox();
  near(seat.geometry.boundingBox.max.y,getTheatreTierLayout().tiers[0].seatTopY);
});

test('open central path through the skene matches the two real doorways and collision',()=>{
  const meshes=theatre.children.filter(o=>o.name.startsWith('theatre:skene-'));
  for(const x of [-.70,0,.70]){
    for(let z=11;z<26;z+=.125)assert.equal(hit(x,z),null,'center route at '+x+', '+z);
    assert.equal(ray([x,1.9,15],[x,1.9,26],meshes).length,0);
  }
  for(const b of p.barriers)assert.equal(hit(b.x,b.z),'monument:theatre-skene',JSON.stringify(b));
  for(const side of [-1,1]){
    const a=ray([side*2.7,1.9,16],[side*2.7,1.9,25],[stage('plaster')]);
    near(a[0].z,p.front-.0975);
    near(a.at(-1).z,p.rear-.0975);
    for(let z=12;z<=25;z+=.2)assert.equal(hit(side*12,z),null);
  }
});

test('packed earth is supported and walkable from the orchestra to the downhill rear lip',()=>{
  for(const x of [-.56,0,.56]){
    for(let z=11;z<=26;z+=.125){
      const a=at(x,0,z);
      const h=walk(a.x,a.z)-theatre.position.y;
      assert.ok(h>=p.floor-.001 && h<.244,'height at '+x+', '+z+' = '+h);
    }
  }
  const floorY=ray([0,1,24.5],[0,-8,24.5],[stage('earth')])[0].y;
  near(floorY,p.floor);
  near(ray([0,.10,24.5],[0,-8,24.5],[stage('fill')])[0].y,p.floor-.12);
  assert.ok(stage('earth').userData.noMerge);
});

test('resting crane is carried on a real pivot behind the skene and clears the roof deck',()=>{
  const {x,y,z}=p.pivot;
  const axle=ray([x-1,y,z],[x+1,y,z],[stage('bronze')]);
  near(axle[0].x,x-.36);
  const forks=ray([x-1,y,z],[x+1,y,z],[stage('frame')]);
  assert.equal(forks.length,2);
  assert.ok(forks[0].x<x && forks[1].x>x);
  const arm=ray([x,y,z-9],[x,y,z+2],[stage('cedar')]);
  near(arm[0].z,z-8.6);
  const deck=ray([0.4,8,21],[0.4,3,21],[stage('cedar'),stage('frame')]);
  near(deck[0].y,4.9);
  assert.ok(deck[0].y+.25<y-.134);
});

test('the sanctuary and both side paths see shallow cut joints with a continuous shaded bed',()=>{
  const stone=stage('poros'),g=stone.geometry;
  const {color,normal,position}=g.attributes;
  assert.ok(stone.material.vertexColors&&color.count===position.count);
  assert.ok(g.index.count/3<9000);
  const {rear,half,front,endOverlap,sideThickness}=p.apron;
  const tones=new Set();
  let drafts=0;
  for(let i=0;i<position.count;i++){
    if(position.getY(i)>=p.floor-.54||position.getZ(i)<rear+.16||Math.abs(position.getX(i))>half)continue;
    if(normal.getZ(i)>.999&&color.getY(i)>.8)tones.add(color.getY(i).toFixed(3));
    if(normal.getZ(i)>.01&&normal.getZ(i)<.999){
      // An exposed box return used to catch the light at grazing angles.
      assert.ok(normal.getZ(i)>.81&&color.getY(i)<.94);
      drafts++;
    }
  }
  assert.ok(tones.size>90&&drafts>2600);
  for(const side of [-1,0,1]){
    const bed=side?half+sideThickness/2-.013:rear+endOverlap;
    const point=(u,y,d)=>side?[side*(bed+d),y,(front+rear)/2+u]:[u,y,bed+d];
    for(let row=2;row<=11;row++){
      const y=p.floor-.53*row;
      for(const u of [-6.2,-3.17,0,3.1,6.6]){
        const [joint]=ray(point(u,y,1),point(u,y,-.4),[stone]);
        const [block]=ray(point(u,y+.26,1),point(u,y+.26,-.4),[stone]);
        const depth=h=>side?side*h.x:h.z;
        near(depth(joint),bed);
        assert.ok(depth(block)>=bed-.0001&&depth(block)<bed+.01);
      }
    }
  }
});

test('bake and renderer use the same finite local geometry',()=>{
  const {mb}=buildDionysosSkene();
  for(const [key,b] of Object.entries(mb)){
    const v=stage(key).geometry.attributes.position;
    assert.ok(v.array.every(Number.isFinite),key);
    assert.deepEqual(v.array,b.P.array,key);
  }
});

test('all five stair mouths keep 1.2 metres clear through the reserved front seats',()=>{
  const {aStart,tierSpan,bowlCenterZ,aisleFracs}=getTheatreTierLayout();
  const seat=theatre.getObjectByName('theatre:stone-proedria');
  for(const f of aisleFracs){
    const a=aStart+f*tierSpan;
    for(const u of [-.6,-.3,0,.3,.6]){
      const pt=r=>[Math.cos(a)*r+u*Math.sin(a),.685,bowlCenterZ-Math.sin(a)*r+u*Math.cos(a)];
      assert.equal(ray(pt(11.55),pt(13.25),[seat]).length,0,'aisle '+f+' at '+u);
    }
  }
});
