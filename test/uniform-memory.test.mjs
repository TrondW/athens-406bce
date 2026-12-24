import test from 'node:test';
import assert from 'node:assert/strict';
import {quads,rememberUniforms} from '../src/core/uniform-memory.js';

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

test('rows in memory order are flat for three.js and known by their stamp',()=>{
  const calls=[],gl={uniformMatrix4fv:(...a)=>calls.push(a)};for(const n of ['uniform1fv','uniform2fv','uniform3fv','uniform4fv'])gl[n]=(at,v)=>calls.push([n,[...v]]);
  const stats=rememberUniforms(gl),at={},{value,list}=quads(2);
  list[1].set(1,2,.1,4);gl.uniform4fv(at,value);assert.deepEqual(calls[0][1].slice(4),[1,2,Math.fround(.1),4]);
  const {stamp}=value;list[1].set(1,2,.1,4);assert.equal(value.stamp,stamp,'the same again is no change');
  gl.uniform4fv(at,value);assert.equal(calls.length,1);assert.equal(stats.spared,1);
  list[0].setComponent(2,7);gl.uniform4fv(at,value);assert.equal(calls.length,2);assert.equal(list[0].z,7);
  const other=quads(2);other.list[0].set(9,9,9,9);gl.uniform4fv(at,other.value);assert.equal(calls.length,3,'another list with a stamp of its own is looked at');
  gl.uniform4fv(at,value);assert.equal(calls.length,4);
  const m=new Float32Array(64).fill(1);gl.uniformMatrix4fv(at,false,m);gl.uniformMatrix4fv(at,false,m);assert.equal(calls.length,5);m[63]=2;gl.uniformMatrix4fv(at,false,m);assert.equal(calls.length,6);
  gl.uniformMatrix4fv(at,false,m.slice(0,16));gl.uniformMatrix4fv(at,false,m.slice(0,16));assert.equal(calls.length,8);
});
