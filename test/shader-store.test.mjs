import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EXTENSIONS,join,pack,unpack,keepPrograms} from '../src/core/shader-store.js';
import {shareShaders} from '../src/core/shared-shaders.js';

const card=()=>{let n=0;const log={linked:0,sources:0,asked:[]};return {log,getExtension(e){log.asked.push([e,log.sources]);return {}},VERTEX_SHADER:1,FRAGMENT_SHADER:2,SHADER_TYPE:3,
  createShader:type=>({type,id:++n}),getShaderParameter:s=>s.type,shaderSource(){log.sources++},compileShader(){},deleteShader(){},createProgram:()=>({id:++n}),attachShader(){},bindAttribLocation(){},linkProgram(){log.linked++},
  isProgram:()=>true,deleteProgram(){},flush(){},getShaderInfoLog(){},getShaderSource(){}}};
// What three.js does for one program.
const link=(gl,v,f,names=['position'])=>{
  let p=gl.createProgram();for(const [t,s] of [[1,v],[2,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(p,x)}
  names.forEach((name,i)=>gl.bindAttribLocation(p,i,name));return gl.linkProgram(p)??p;
};
test('texts come back letter for letter',()=>{
  const rows=[['a\nb\n\nc','x\nb',"0 position",0],['a\nb\n\nc','x\nb\n','',1]];
  assert.deepEqual(unpack(pack(rows)),rows);
});
test('a program handed over early is given once, and only for the same texts and attributes',async()=>{
  const gl=card();shareShaders(gl);const store=keepPrograms(gl);
  const [early]=await store.warm([['v','f','0 position',0]]);
  assert.equal(link(gl,'v','f'),early);
  assert.notEqual(link(gl,'v','f'),early,'two programs with the same texts keep their own inputs');
  assert.notEqual(link(gl,'v','f',['normal']),early);
  assert.equal(store.stats.given,1);assert.equal(store.stats.late,2);
  assert.equal(gl.log.sources,2,'the same text goes to the driver once');
  assert.deepEqual(store.rows().map(r=>r[2]),['0 position','0 position','0 normal']);
});
test('every extension that a kept text can name is asked for before any text is translated',async()=>{
  const gl=card(),store=keepPrograms(gl);await store.warm([['v','f','',0]]);
  assert.deepEqual(gl.log.asked,EXTENSIONS.map(e=>[e,0]));
  // three.js names them in its own shaders. GL_ANGLE_x belongs to WEBGL_x.
  const three=readFileSync(new URL('../src/vendor/three.module.js',import.meta.url),'utf8'),named=[...three.matchAll(/#extension GL_ANGLE_(\w+)/g)].map(m=>'WEBGL_'+m[1]);
  assert.ok(named.length>1);for(const n of named)assert.ok(EXTENSIONS.includes(n),n);
});
test('what is not wanted is forgotten after some visits',()=>{
  const store=keepPrograms(card());let rows=[['v','f','',0]];const ages=[];
  while(rows.length){ages.push(rows[0][3]);rows=store.rows(rows)}
  assert.deepEqual(ages,[0,1,2]);
});
test('several starts become one list, the first one in front',()=>{
  const start=(rows,draws)=>Object.assign(rows,{draws:{layouts:[[[0,3]],[[1,2]]],targets:[{kind:null}],draws}});
  const gate=start([['v','a','',0],['v','b','',0],['v','c','',0]],[[0,0,0,'s',4],[1,1,0,'s',4]]);
  const zea=start([['v','d','',0],['v','b','',0],['v','c','',0]],[[0,0,0,'s',4],[1,1,0,'s',4],[2,1,0,'s',4],[1,0,0,'s',4]]);
  const all=unpack(pack(join([gate,zea])));
  assert.deepEqual(all.map(r=>r[1]),['a','b','d','c']);assert.equal(all.draws.gate,2);
  assert.deepEqual(all.draws.draws,[[0,0,0,'s',4],[1,1,0,'s',4],[2,0,0,'s',4],[3,1,0,'s',4],[1,0,0,'s',4]]);
});
