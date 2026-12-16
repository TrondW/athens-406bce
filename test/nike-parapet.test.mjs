import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Mesh,Raycaster,Vector3} from 'three';
import {offlineMonument,visitMonument} from '../pipeline/monument-models.mjs';
import {reliefFigures} from '../pipeline/parthenon-bands.mjs';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildNikeBastion} from '../src/world/athens_monuments.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {nikeFaces,nikeRelief} from '../src/arch/nike-parapet.js';
import {nikePlan} from '../src/arch/nike-plan.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

const saved=globalThis.fetch;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=saved}

const figures=reliefFigures();
const positions=figures.map(g=>g.attributes.position.array.slice());
const site=offlineMonument(()=>buildNikeBastion(figures));
site.updateMatrixWorld(true);
const relief=site.getObjectByName('athena-nike:balustrade-reliefs');

test('the Three and offline paths share one interpretive Pentelic relief without modifying the source statues',()=>{
  const pieces=[];
  visitMonument(site,(label,g,frame,material)=>{
    if(label===relief.name)pieces.push({g,frame,material});
  },{local:true});
  assert.equal(pieces.length,1);
  const [{g,frame,material}]=pieces;
  assert.equal(g,relief.geometry);
  assert.equal(material,'stone:pentelic');
  assert.ok(new Vector3().applyMatrix4(frame).length()<1e-6);
  assert.deepEqual(figures.map(t=>t.attributes.position.array),positions);
  assert.deepEqual(nikeRelief(figures).attributes.position.array,g.attributes.position.array);
  for(const key of ['position','normal','uv'])assert.ok(g.attributes[key].array.every(Number.isFinite));
  assert.ok(nikeRelief(null).index.count<g.index.count/2);
});

test('the carved faces sit below the rail and project outward on three sides only',()=>{
  const mesh=new Mesh(relief.geometry),{min,max}=mesh.geometry.boundingBox;
  const rail=site.getObjectByName('athena-nike:parapet-rail');
  assert.ok(min.y>=-.63001&&max.y<rail.geometry.boundingBox.min.y);
  assert.ok(min.x>=-5.91&&max.x<=5.91&&min.z>=-6.81&&max.z<=6.75);
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getX(i))>5.71||p.getZ(i)<-6.61);
  for(const {side,origin,yaw,length,groups} of nikeFaces){
    const frame=new Matrix4().makeRotationY(yaw).setPosition(...origin);
    const dir=new Vector3(0,0,-1).transformDirection(frame);
    let carved=0;
    for(let i=0;i<groups.length;i++){
      const x=length*((i+.5)/groups.length-.5);
      const eye=new Vector3(x,-.15,.7).applyMatrix4(frame);
      const [hit]=new Raycaster(eye,dir,0,.7).intersectObject(mesh);
      assert.ok(hit,side+' slab '+i);
      if(hit.distance<.64)carved++;
    }
    assert.ok(carved>=3,side+' has raised forms');
  }
  for(const x of [-1.4,0,1.4]){
    const ray=new Raycaster(new Vector3(x,0,8),new Vector3(0,0,-1),0,3.3);
    assert.equal(ray.intersectObject(mesh).length,0);
  }
});

test('the east stair, landing and temple steps remain continuous in both directions, even along block joints',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  for(const sign of [-1,1]){
    const floor=buildAthensCrowds(null,{monuments:site},{people:false}).walkableHeightAt;
    for(const x of [0,-.1715,.82,-.82]){
      const start=x===0?3.25:5;
      const count=Math.round((13.85-start)*40);
      let prev=null;
      for(let i=0;i<=count;i++){
        const z=start+(sign>0?i:count-i)/40;
        const pt=new Vector3(x,0,z).applyMatrix4(site.matrixWorld);
        const y=floor(pt.x,pt.z),h=y-site.position.y;
        assert.equal(world.resolveCapsule(pt.x,pt.z,y).hitTag,null,'blocked at '+[x,z]);
        if(prev!==null)assert.ok(Math.abs(prev-h)<(z<5?.30:.20),'step at '+[x,z,prev,h]);
        if(z<4)assert.ok(Math.abs(h)<.025);
        if(z>5.1&&z<7.16)assert.ok(Math.abs(h+.63)<.001);
        if(z>13.7)assert.ok(h<-3.45);
        prev=h;
      }
    }
  }
});

test('the western porch has a solid back and both colonnades remain accessible outside the closed sanctuary',()=>{
  const plan=nikePlan(MONUMENTS_406BCE.athena_nike),world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  function contact(x,z,y=0){
    const p=new Vector3(x,y,z).applyMatrix4(site.matrixWorld);
    return world.resolveCapsule(p.x,p.z,p.y).hitTag;
  }
  function look(x,z,dir){
    const eye=new Vector3(x,1.62,z).applyMatrix4(site.matrixWorld);
    const forward=new Vector3(0,0,dir).transformDirection(site.matrixWorld);
    return new Raycaster(eye,forward,0,1.3).intersectObject(site)[0];
  }
  for(const side of [-1,1]){
    for(let i=29;i<=45;i++)assert.equal(contact(0,side*i/10),null);
    for(const x of plan.xs)assert.equal(contact(x,side*plan.zP),'monument:athena_nike-column');
    for(let i=-19;i<=19;i++){
      const x=i/10;
      assert.equal(contact(x,side*3.05),null);
      assert.equal(contact(x,side*2.45),'monument:athena_nike-cella');
    }
  }
  for(const x of [-1.95,-1,0,1,1.95]){
    const west=look(x,-3.1,1);
    assert.ok(Math.abs(west.distance-(3.1+plan.z0))<.002);
    assert.equal(west.object.name,'TempleOfAthenaNike:marble');
  }
  assert.equal(look(.23,3.1,-1).object.name,'TempleOfAthenaNike:bronze');
  for(const x of [-.95,.95])assert.equal(look(x,3.1,-1).object.name,'TempleOfAthenaNike:marble');
  assert.equal(contact(0,-6.5,-.63),'monument:athena_nike-parapet');
  assert.equal(contact(0,6.5,-.63),null);
});
