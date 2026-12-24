import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/world/green-ground.js';
import {curve,habits,habitOf,hangFruit,land,meadow,setYear,sheds,standing,stateOf,yearDay,yearOf} from '../src/plants/year.js';
import {date,green,slot,START} from '../src/life/calendar.js';
import {turnYear} from '../src/world/seasons.js';
import {installYear,yearShade} from '../src/materials/year-finish.js';
import {MeshStandardMaterial,ShaderLib,Texture} from 'three';

const day=(m,d,y=0)=>yearDay(date(slot(m,d,y)).sky);
test('without a date, and on the first day of the story, the land is as it was built',()=>{
  for(const name of Object.keys(habits)){
    assert.deepEqual(stateOf(name,null).year,[0,0,0,0],name);
    const {year}=stateOf(name,yearDay(date(START).sky),0);assert.ok(year.every(v=>Math.abs(v)===0),name+' '+year);
  }
  setYear(null);assert.deepEqual(land.value,[0,0,1,0]);
  assert.equal(green(START),1);assert.equal(green(slot('Pyanopsion',1)),1);
});
test('vines and figs stand bare in winter, olives, bay and ivy never',()=>{
  for(const m of ['Poseideon','Gamelion'])for(const y of [0,1])for(const k of ['vine','fig','plane-a','elm','pomegranate'])assert.equal(stateOf(habitOf(k),day(m,12,y)).year[0],1,k+' '+m);
  for(const k of ['olive','laurel','ivy','stone-pine','lentisk','kermes-oak'])assert.equal(habitOf(k),'none');
  assert.ok(!sheds('olive')&&!sheds('oleander')&&sheds('vine')&&sheds('plane-b'));
  // They turn first and are half bare about the end of November.
  const nov=stateOf('vine',day('Maimakterion',6)).year;assert.ok(nov[0]>.3&&nov[0]<.95&&nov[1]>.9,nov.join());
  assert.equal(stateOf('vine',day('Thargelion',12)).year[0],0);
});
test('no rose is open from Maimakterion to Anthesterion, and all are in Mounichion',()=>{
  for(const m of ['Maimakterion','Poseideon','Gamelion','Anthesterion'])for(const k of ['rose','briar','oleander'])assert.equal(stateOf(k,day(m,12)).year[2],1,k+' '+m);
  assert.equal(stateOf('rose',day('Mounichion',12)).year[2],0);
  // Almond first, on bare wood, in Gamelion or Anthesterion.
  assert.ok(stateOf('almond',day('Gamelion',30)).year[3]>.8);
});
test('the meadow flowers in Elaphebolion, and nothing jumps from one lived day to the next',()=>{
  assert.equal(meadow(day('Boedromion',12)),0);assert.ok(meadow(day('Elaphebolion',12))>.9);
  let last=null;
  for(let s=START;s<slot('Mounichion',30,1);s++){
    const d=yearDay(date(s).sky),now=[green(s),standing(d),meadow(d)];
    if(last)now.forEach((v,i)=>assert.ok(Math.abs(v-last[i])<.36,'slot '+s+' '+i+': '+last[i]+' > '+v));last=now;
  }
  assert.equal(curve([[350,1],[10,0]],0),curve([[350,1],[10,0]],365));
  // The barley is up in winter, the straw beaten down.
  assert.ok(stateOf('field',day('Gamelion',12)).year[1]<-.7);assert.ok(standing(day('Poseideon',12))<.6);
});
test('another day reaches every material through the uniforms it already holds',()=>{
  const u=yearOf('vine'),m=hangFruit(new MeshStandardMaterial(),'vine'),before=u.year.value;
  turnYear(date(slot('Gamelion',12)));
  assert.equal(u.year.value,before);assert.equal(before[0],1);assert.equal(m.visible,false);assert.ok(land.value[0]>.7);
  turnYear(null);assert.equal(before[0],0);assert.equal(m.visible,true);assert.equal(land.value[0],0);
});
test('the season is one program for painted sprays and one for painted corners',()=>{
  const make=(map,name)=>{const m=new MeshStandardMaterial({map,vertexColors:!map});m.customProgramCacheKey=()=>'k';installYear(m,name,{painted:!map});return m};
  const t=new Texture(),a=make(t,'vine'),b=make(t,'fig'),c=make(null,'rose');
  assert.equal(a.customProgramCacheKey(),b.customProgramCacheKey());
  for(const m of [a,c]){
    const s={uniforms:{},vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};m.onBeforeCompile(s);
    assert.match(s.fragmentShader,/if\(yrState\.x/);assert.equal(s.fragmentShader.split('void main() {').length,2);assert.match(s.vertexShader,/yr(Card|Paint)=/);
    assert.ok(s.uniforms.yrState.value.length===4);
  }
  const src=new MeshStandardMaterial({map:t}),d=yearShade(src,'vine');assert.equal(d,yearShade(src,'vine'));assert.ok(d.userData.still);
  const s={uniforms:{},vertexShader:ShaderLib.depth.vertexShader,fragmentShader:ShaderLib.depth.fragmentShader};d.onBeforeCompile(s);assert.match(s.fragmentShader,/discard/);
});
