import test from 'node:test';
import assert from 'node:assert/strict';
import {shareShaders} from '../src/core/shared-shaders.js';
const context=()=>{const log=[];let n=0;const gl={VERTEX:1,FRAGMENT:2};
  for(const k of ['shaderSource','compileShader','attachShader','deleteShader'])gl[k]=(...a)=>{log.push([k,...a.map(x=>x?.id??x)])};
  gl.createShader=type=>({id:type+'/'+ ++n});for(const k of ['getShaderParameter','getShaderInfoLog','getShaderSource'])gl[k]=s=>s.id;return {gl,log}};
test('programs that share a half share its shader, and each kind keeps to itself',()=>{
  const {gl,log}=context(),stats=shareShaders(gl);assert.equal(shareShaders(gl),stats);
  const make=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);return s};
  const a=make(1,'wall'),b=make(2,'lime'),c=make(1,'wall'),d=make(2,'wall');
  assert.deepEqual(log.filter(l=>l[0]==='compileShader').map(l=>l[1]),['1/1','2/2','2/4']);
  const p={id:'p'};gl.attachShader(p,c);assert.deepEqual(log.at(-1),['attachShader','p','1/1']);
  assert.equal(gl.getShaderInfoLog(c),'1/1');assert.equal(gl.getShaderInfoLog(d),'2/4');
  // three.js gives its shaders back after the first use. Others may still ask for them.
  gl.deleteShader(a);const e=make(1,'wall');gl.attachShader(p,e);assert.deepEqual(log.at(-1),['attachShader','p','1/1']);
  assert.equal(stats.shared,2);assert.equal(stats.made,3);
  stats.close();assert.equal(log.filter(l=>l[0]==='deleteShader').length,3);
  const f=make(1,'wall');gl.attachShader(p,f);assert.deepEqual(log.at(-1),['attachShader','p',f.id]);gl.deleteShader(f);assert.deepEqual(log.at(-1),['deleteShader',f.id]);assert.ok(b);
});
