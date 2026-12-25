// The light version: directions and tints in a byte each, and pictures that rest on the card.
import test from 'node:test';import assert from 'node:assert/strict';
import {BoxGeometry,BufferAttribute,BufferGeometry,Color,Group,Mesh,MeshBasicMaterial,SphereGeometry,Vector3} from 'three';
import {packColours,packNormals,packShapes} from '../src/core/pack-shapes.js';
import {createPictureRest} from '../src/core/rest-pictures.js';

test('packed directions turn by less than half a degree, packed tints by less than a 255th',()=>{
  const g=new SphereGeometry(1,40,30),a=g.attributes.normal,p=packNormals(a),u=new Vector3(),v=new Vector3();
  assert.equal(p.itemSize,3);assert.equal(p.count,a.count);assert.ok(p.normalized&&p.data.stride===4);
  for(let i=0;i<a.count;i++){u.fromBufferAttribute(a,i);v.fromBufferAttribute(p,i).normalize();assert.ok(u.angleTo(v)<.0088)}
  const tints=new BufferAttribute(Float32Array.from({length:300},(_,i)=>i/299),3),c=packColours(tints),q=new Color();
  for(let i=0;i<100;i++){q.fromBufferAttribute(c,i);assert.ok(Math.abs(q.r-tints.getX(i))<=.5/255+1e-6)}
  assert.equal(packColours(new BufferAttribute(new Float32Array([1.4,0,0]),3)),null,'brighter than white stays as it is');
});
test('shapes that share a list still share it, and what moves or is water stays whole',()=>{
  const world=new Group(),m=new MeshBasicMaterial(),a=new BoxGeometry(),b=new BufferGeometry();
  for(const k in a.attributes)b.setAttribute(k,a.attributes[k]);b.setIndex(a.index);
  const morph=new BoxGeometry();morph.morphAttributes.position=[morph.attributes.position.clone()];
  world.add(new Mesh(a,m),new Mesh(b,m),new Mesh(morph,m));const positions=a.attributes.position,kept=morph.attributes.normal;
  const steps=packShapes(world);let s;do s=steps.next();while(!s.done);
  assert.equal(a.attributes.normal,b.attributes.normal);assert.ok(a.attributes.normal.isInterleavedBufferAttribute);
  assert.equal(a.attributes.position,positions);assert.equal(morph.attributes.normal,kept);assert.equal(s.value,24*8);
});

// A card that keeps bytes by texture.
class Bitmap{constructor(w,h){this.width=w;this.height=h}close(){this.width=this.height=0;this.closed=true}}
function card(){
  const dropped=[],store=new Map();let at=null;
  return {dropped,store,READ_FRAMEBUFFER:1,READ_FRAMEBUFFER_BINDING:2,COLOR_ATTACHMENT0:3,TEXTURE_2D:4,PIXEL_PACK_BUFFER:5,PIXEL_PACK_BUFFER_BINDING:6,RGBA:7,UNSIGNED_BYTE:8,
    deleteTexture(t){dropped.push(t)},createFramebuffer:()=>({}),deleteFramebuffer(){},getParameter:()=>null,bindFramebuffer(){},bindBuffer(){},
    framebufferTexture2D(a,b,c,t){at=t},readPixels(x,y,w,h,f,k,out){out.set(store.get(at).subarray(0,4*w*h))}};
}
test('a resting picture gives back its memory, keeps its size and comes back from the card when it is wanted',()=>{
  const g=globalThis,had=[g.ImageBitmap,g.document,g.ImageData];let drawn=null;
  g.ImageBitmap=Bitmap;g.ImageData=class{constructor(d,w,h){Object.assign(this,{data:d,width:w,height:h})}};
  g.document={createElement:()=>({getContext:()=>({putImageData:i=>drawn=i})})};
  try{
    const gl=card(),there={},bytes=Uint8Array.from({length:16},(_,i)=>i);gl.store.set(there,bytes);
    const source={data:new Bitmap(2,2)},texture={source,flipY:true},was=source.data,rest=createPictureRest(gl,t=>t===texture?there:null);
    assert.equal(rest.rest({source:{data:new Bitmap(4,4)}}),false,'not on the card yet');
    assert.equal(rest.rest(texture),true);assert.ok(was.closed);assert.deepEqual([source.data.width,source.data.height],[2,2]);assert.equal(rest.stats.bytes,16);
    gl.deleteTexture(there);assert.equal(gl.dropped.length,0,'the only copy is not thrown away');
    assert.equal(source.data.complete,false,'three.js is told to come again');
    assert.equal(source.data.width,2);assert.equal(rest.stats.back,1);assert.deepEqual(gl.dropped,[there]);
    assert.deepEqual([...drawn.data],[8,9,10,11,12,13,14,15,0,1,2,3,4,5,6,7],'turned over, because a canvas will be turned over again');
  }finally{[g.ImageBitmap,g.document,g.ImageData]=had}
});
test('the engine lets its pictures rest after a start, when `pictures` is still the promise of the first ones',async()=>{
  const {AthensGLEngine}=await import('../src/core/gl-engine.js'),was=globalThis.ImageBitmap;globalThis.ImageBitmap=Bitmap;
  try{
    const picture=new Bitmap(4,4),t={isTexture:true,version:1,flipY:false,source:{data:picture}},known=new Map([[t,{__version:1,__webglTexture:{}}]]),gl=card();
    const engine={pictures:Promise.resolve([1]),renderer:{properties:{get:o=>known.get(o)??{}},capabilities:{maxTextureSize:4096},getContext:()=>gl},scene:{traverse:f=>f({isMesh:true,material:{map:t}})}};
    for(let n=0;n<2;n++){const steps=AthensGLEngine.prototype.restPictures.call(engine);while(!steps.next().done);}
    assert.ok(picture.closed);assert.equal(engine.pictureRest.stats.resting,1);assert.ok(engine.pictures instanceof Promise);
  }finally{globalThis.ImageBitmap=was}
});
