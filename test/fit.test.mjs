// Which devices are told that the city may be too large for them, and what they are offered.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {advice,device,fell,painted,trying} from '../src/ui/fit.js';
import {cleanSettings,defaults} from '../src/ui/settings.js';

test('phones, tablets and small computers are told apart from the rest',()=>{
  assert.equal(device({coarse:true,fine:false,side:390}),'phone');
  assert.equal(device({coarse:true,fine:false,side:820}),'tablet');
  assert.equal(device({fine:true,touches:5,platform:'MacIntel',side:1024}),'tablet','an iPad that says it is a Mac');
  assert.equal(device({fine:true,touches:10,platform:'Win32',memory:16,cores:8}),'','a laptop with a touch screen');
  assert.equal(device({memory:4,cores:8}),'weak');assert.equal(device({memory:8,cores:8}),'weak');
  assert.equal(device({memory:16,cores:2}),'weak');assert.equal(device({memory:32,cores:12}),'');
  assert.equal(device({}),'','a browser that tells nothing is believed');
  assert.ok(painted('Google SwiftShader')&&painted('llvmpipe (LLVM 15)')&&painted('Microsoft Basic Render Driver')&&!painted('Apple M4 Max')&&!painted(null));
});
test('nothing large is sent to a phone, or after a fall, before the visitor has chosen',()=>{
  for(const k of ['phone','tablet'])assert.ok(advice({kind:k}).held);
  assert.ok(advice({fallen:'whole'}).held&&advice({fallen:'light'}).held&&advice({gl:'none'}).held);
  assert.equal(advice({kind:'weak'}).held,false,'a small computer is told, and goes on loading');
  assert.equal(advice({}),null);assert.equal(advice({kind:'weak',light:true}),null,'who has the light version is not told again');
  assert.equal(advice({kind:'phone',fallen:'light'}).key,'light');
  for(const a of [{kind:'phone'},{kind:'tablet'},{kind:'weak'},{gl:'slow'},{gl:'none'},{fallen:'whole'},{fallen:'light'}])assert.equal(advice(a).words.length,2);
});
test('a page that is left in order leaves no note, one that falls does',()=>{
  const kept=new Map(),s={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v),removeItem:k=>kept.delete(k)};
  const on={},doc={hidden:false,addEventListener:(k,f)=>on[k]=f},page={document:doc,addEventListener:(k,f)=>on[k]=f};
  assert.equal(fell(s),null);trying(s,page);assert.equal(fell(s),'whole');
  doc.hidden=true;on.visibilitychange();assert.equal(fell(s),null,'browsers put hidden pages away');
  doc.hidden=false;on.visibilitychange();assert.equal(fell(s),'whole');
  on.pagehide();assert.equal(fell(s),null);
  assert.equal(fell(null),null);trying(null,{});
});
test('the light version is a setting like the others, and off',()=>{
  assert.equal(defaults.light,false);assert.equal(cleanSettings({light:true}).light,true);assert.equal(cleanSettings({light:'yes'}).light,false);
});
test('the page and the list of files wait for the choice',()=>{
  const page=readFileSync(new URL('../index.html',import.meta.url),'utf8'),list=readFileSync(new URL('../src/preload.js',import.meta.url),'utf8');
  assert.match(page,/await window\.__HOLD;\s*const \{ bring \} = await import\('\/src\/core\/again\.js'\);\s*await bring\(\(\) => import\('\/src\/athens_main\.js'\)\)/);
  assert.match(page,/onload="window\.__HOLD\|\|window\.__askForCity/);
  assert.match(list,/if\(!touch\)setTimeout\(\(\)=>window\.__HOLD\|\|askForCity\(\),1000\)/);
  assert.match(list,/window\.__HOLD\?window\.__HOLD\.then\(read\):read\(\)/);
});
