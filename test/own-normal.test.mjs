// A surface hands its normal to the lamps in the fourth channel of the picture (src/core/gl-own-normal.js).
// The same whole numbers as in the shaders, here in script: every number must survive a half float.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {DataUtils,MeshStandardMaterial,MeshBasicMaterial} from 'three';
import {FRESH,HAIR,STEPS,attachOwnNormal,packNormal,readNormal} from '../src/core/gl-own-normal.js';
import {resolve} from '../src/core/gl-optics-shaders.js';
const f=new Float32Array(1),b=new Int32Array(f.buffer);
const write=whole=>{b[0]=((128+(whole>>10))<<23)|((whole&1023)<<13);return f[0]};
const read=mark=>{f[0]=mark;return ((((b[0]>>23)&255)-128)<<10)|((b[0]>>13)&1023)};
test('every step of the normal comes back out of a half float as it went in',()=>{
  let last=0;
  for(let i=0;i<STEPS*STEPS;i++){const v=write(i),half=DataUtils.fromHalfFloat(DataUtils.toHalfFloat(v));assert.equal(half,v,'step '+i);assert.equal(read(half),i);assert.ok(v>=2&&v>last);last=v}
  assert.ok(last<=65504);
});
test('the normal comes back within two and a half degrees, wherever it looks',()=>{
  const c=(x,a=0,z=1)=>Math.min(z,Math.max(a,x));let worst=0;
  for(let i=0;i<4000;i++){
    const u=(i*.61803398875)%1,h=(i+.5)/4000,r=Math.sqrt(1-h*h),n=[r*Math.cos(6.2831853*u),r*Math.sin(6.2831853*u),h];
    const s=Math.abs(n[0])+Math.abs(n[1])+n[2],x=n[0]/s,y=n[1]/s,k=[x+y,x-y].map(q=>c(Math.floor((c(q,-1)*.5+.5)*(STEPS-1)+(i*.37)%1),0,STEPS-1));
    const q=k.map(k=>k/(STEPS-1)*2-1),m=[(q[0]+q[1])/2,(q[0]-q[1])/2];m[2]=1-Math.abs(m[0])-Math.abs(m[1]);const l=Math.hypot(...m);
    worst=Math.max(worst,Math.acos(Math.min(1,(m[0]*n[0]+m[1]*n[1]+m[2]*n[2])/l))*57.29578);
  }
  assert.ok(worst<2.4,'worst '+worst.toFixed(2));
});
test('only what is solid hands it over, once, and a statue with its own mark keeps the mark',()=>{
  const m=new MeshStandardMaterial(),key=m.customProgramCacheKey();
  assert.equal(attachOwnNormal(m),true);assert.equal(attachOwnNormal(m),false);assert.notEqual(m.customProgramCacheKey(),key);
  const s={fragmentShader:'#include <common>\nvoid main(){\n#include <dithering_fragment>\ngl_FragColor.a=.25;\n}',uniforms:{}};m.onBeforeCompile(s,null);
  assert.ok(s.fragmentShader.includes(packNormal)&&s.fragmentShader.indexOf('ownNormal(normal)')<s.fragmentShader.indexOf('=.25'));
  assert.equal(attachOwnNormal(new MeshStandardMaterial({transparent:true})),false);assert.equal(attachOwnNormal(new MeshBasicMaterial()),false);
  assert.ok(readNormal.includes('mark>=2.'));
});
test('hair has a number of its own between the statue and the first step: no normal reads as hair and no hair as a normal',()=>{
  assert.equal(DataUtils.fromHalfFloat(DataUtils.toHalfFloat(HAIR)),HAIR);assert.ok(HAIR>1.1&&HAIR<1.9&&write(0)>=2);
  assert.ok(readNormal.indexOf('isHair(mark))return vec3(0.)')<readNormal.indexOf('mark>=2.'),'hair is asked for first, or it gets the flat normal of the depth and the lamps make gold grains of it');
});
// The lid of a wink is four pictures old when it is shut; what stood there before was the white of the eye, and it spotted the lid.
test('a place that has just moved over another says so, and keeps its normal',()=>{
  assert.match(FRESH,/gl_FragColor\.a=-abs\(gl_FragColor\.a\)/);
  assert.ok(readNormal.indexOf('mark=abs(mark)')>0&&readNormal.indexOf('mark=abs(mark)')<readNormal.indexOf('mark>=2.'),'the lamps read the normal of it as of any other');
  assert.match(resolve,/resolveHistory\(p,rgb,ambient,air,field\.x,mark<0\.\)/);assert.match(resolve,/if \(fresh \|\|/);
});
// By starlight the eye takes the colour out of a picture. A lid on its way is made of the pixels beside it, and those came straight from the drawing: orange in a silver face.
test('by night the pixels beside one lose their colour as it does, before they stand in for it',()=>{
  const body=resolve.slice(resolve.indexOf('vec3 resolveHistory('),resolve.indexOf('void main()')),taps=body.match(/texture\(tScene,/g).length;
  assert.equal(taps,4);assert.equal(body.match(/byNight\(texture\(tScene,/g).length,taps,'all of them');
  const main=resolve.slice(resolve.indexOf('void main()'));assert.match(main,/seen=byNight\(seen\)/);
  assert.ok(main.indexOf('rods=')>0&&main.indexOf('rods=')<main.indexOf('resolveHistory('),'how much is known before they are asked');
});
