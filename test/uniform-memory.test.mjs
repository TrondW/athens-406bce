import test from 'node:test';
import assert from 'node:assert/strict';
import {rememberUniforms} from '../src/core/uniform-memory.js';

test('a list is sent once to each place and again only when it changes',()=>{
  const calls=[],gl={};for(const n of ['uniform1fv','uniform2fv','uniform3fv','uniform4fv'])gl[n]=(at,v,...r)=>calls.push([n,at,[...v],...r]);
  const stats=rememberUniforms(gl),a={},b={},list=new Float32Array([1,2,3,4,5,6,7,8]);
  gl.uniform4fv(a,list);gl.uniform4fv(a,list);assert.equal(calls.length,1);
  gl.uniform4fv(b,list);assert.equal(calls.length,2,'another program has its own copy');
  list[7]=9;gl.uniform4fv(a,list);assert.deepEqual(calls.at(-1)[2],[1,2,3,4,5,6,7,9],'the caller may write into the same array');
  gl.uniform4fv(a,list.slice(0,4));gl.uniform4fv(a,list.slice(0,4));assert.equal(calls.length,5,'single vectors pass, three.js compares those');
  gl.uniform4fv(a,list,0,2);assert.deepEqual(calls.at(-1).slice(3),[0,2],'a call for part of a list passes');
  list[0]=NaN;gl.uniform4fv(a,list);gl.uniform4fv(a,list);assert.equal(calls.length,8,'a broken number is never held to be the same');
  gl.uniform4fv(null,list);assert.equal(calls.length,9);assert.equal(rememberUniforms(gl),stats);
});
