import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Raycaster,Triangle,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {CART_ROUTES} from '../src/city/cart-routes.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

function wagons(t){
  const dove=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url)));
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  const {document,Image}=globalThis;
  try{
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class{};
    const traffic=buildAthensLivingTraffic({},()=>0,dove.buffer);
    return traffic.group.children.filter(c=>c.name.startsWith('athens-traffic:ox-cart-'));
  }finally{
    if(document===undefined)delete globalThis.document;
    else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;
    else globalThis.Image=Image;
  }
}

test('all five cargo pieces ride on the moving deck, inside the side rails and shafts',t=>{
  const carts=wagons(t);
  assert.equal(carts.length,CART_ROUTES.length);
  const cart=carts[0],body=cart.children[0];
  cart.position.set(0,0,0);
  cart.rotation.set(0,0,0);
  cart.updateMatrixWorld(true);
  let triangles=0;
  for(const [kind,finish,count] of [['tied-sacks','cloth',3],['amphorae','pottery',2]]){
    const mesh=cart.getObjectByName('athens-traffic:'+kind);
    for(const wagon of carts){
      const part=wagon.getObjectByName(mesh.name);
      assert.equal(part.geometry,mesh.geometry);
      assert.ok(part.castShadow&&part.receiveShadow&&part.material.vertexColors);
      assert.equal(classifyFinish(part.material,part),finish);
    }
    const {position,color}=mesh.geometry.attributes;
    assert.equal(color.count,position.count);
    triangles+=mesh.geometry.index.count/3;
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.022);
    const contacts=new Array(count).fill(0);
    for(let i=0;i<position.count;i++){
      const point=ray.ray.origin.fromBufferAttribute(position,i);
      if(finish==='cloth'&&point.z>.50)continue; // lashings encircle the rails
      assert.ok(Math.abs(point.x)<.665&&point.z>-1.10&&point.z<.93);
      assert.ok(point.y>=.68-1e-6);
      if(point.y>.681)continue;
      point.y+=.01;
      const deck=ray.intersectObject(body)[0];
      assert.ok(deck&&Math.abs(deck.distance-.01)<1e-5);
      const id=finish==='cloth'&&point.z>-.30?2:Number(point.x>0);
      contacts[id]++;
    }
    assert.ok(contacts.every(n=>n>=16),kind+' support samples '+contacts);
  }
  assert.ok(triangles<7500);
});

test('each lashing bears on the outside jar handle and the upper timber rail',t=>{
  const cart=wagons(t)[0];
  const rope=cart.getObjectByName('athens-traffic:tied-sacks').geometry.attributes.position;
  const {index,attributes:{position}}=cart.getObjectByName('athens-traffic:amphorae').geometry;
  const point=new Vector3(),near=new Vector3();
  const faces=[];
  for(let i=0;i<index.count;i+=3){
    const face=new Triangle(...[0,1,2].map(k=>new Vector3().fromBufferAttribute(position,index.getX(i+k))));
    if(face.a.y>1.26&&Math.abs(face.a.x)>.4)faces.push(face);
  }
  const rail=new Box3(new Vector3(.665,1,-1.175),new Vector3(.735,1.10,1.175));
  for(const side of [-1,1]){
    let jarGap=1,railGap=1;
    for(let i=0;i<rope.count;i++){
      point.fromBufferAttribute(rope,i);
      if(point.z<.5||point.x*side<0)continue;
      if(point.y>1.27)for(const face of faces){
        jarGap=Math.min(jarGap,face.closestPointToPoint(point,near).distanceTo(point));
      }
      point.x*=side;
      railGap=Math.min(railGap,rail.distanceToPoint(point));
    }
    assert.ok(jarGap<.003,'gap to handle '+jarGap);
    assert.ok(railGap<.001,'gap to rail '+railGap);
  }
});
