import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {forwardReviewWeather,captureWeather,captureBuild,requireRequestedWeather,matchesCaptureMetadata,canResumeCapture} from '../tools/city-capture-metadata.js';
import {reusable,surveyKey} from '../tools/city-checkpoints.js';

const fields={rainIntensity:1,wetness:.9,puddleLevel:.8,mistBoost:.48,windStrength:1.85,godRayStrength:.1};
const makeGame=(mode='rain',actual=fields)=>({
  __WEATHER:{mode,target:{...fields},rainMesh:{visible:mode==='rain'}},
  __ATHENS:{post:{settings:{weather:Object.fromEntries(Object.entries(actual).map(([k,value])=>[k,{value}]))}}},
});
const params=new URLSearchParams('weather=rain&build=operator-sha');
test('forward only effective supported weather requests, not malformed or omitted ones',()=>{
  for(const mode of ['clear','mist','rain']){
    const opts=new URLSearchParams('review=city-weather&renderer=webgpu');
    assert.equal(forwardReviewWeather(new URLSearchParams('weather='+mode),opts),opts);
    assert.equal(opts.get('weather'),mode);
    assert.equal(opts.get('renderer'),'webgpu');
  }
  assert.equal(forwardReviewWeather(new URLSearchParams(),new URLSearchParams()).has('weather'),false);
  for(const bad of ['','toString','unknown','RAIN'])
    assert.throws(()=>forwardReviewWeather(new URLSearchParams('weather='+bad),new URLSearchParams()),/Unknown review weather/);
});
test('snapshot distinguishes requested, selected, target and current values and does not mutate',()=>{
  const game=makeGame('rain',{...fields,wetness:.32,puddleLevel:.11});
  const state=captureWeather(game,params);
  assert.deepEqual(state,{requested:'rain',mode:'rain',target:fields,
    actual:{...fields,wetness:.32,puddleLevel:.11},actualSource:'WebGL post settings.weather',rainMeshVisible:true});
  game.__ATHENS.post.settings.weather.wetness.value=.5;
  assert.equal(state.actual.wetness,.32);
  assert.equal(requireRequestedWeather(state),state);
  assert.throws(()=>requireRequestedWeather({...state,mode:'clear'}),/Requested weather rain but game reports clear/);
  assert.throws(()=>requireRequestedWeather({...state,mode:null}),/unknown/);
});
test('WebGPU without exposed live uniforms and missing runtime do not become preset-proven weather',()=>{
  const gpu=makeGame();
  delete gpu.__ATHENS.post.settings;
  assert.equal(captureWeather(gpu,params).mode,'rain');
  assert.equal(captureWeather(gpu,params).target.wetness,.9);
  assert.equal(captureWeather(gpu,params).actual,null);
  assert.equal(captureWeather(gpu,params).actualSource,null);
  const missing=captureWeather({},params);
  assert.equal(missing.mode,null);
  assert.equal(missing.target,null);
  assert.equal(missing.actual,null);
  assert.equal(missing.rainMeshVisible,null);
});
test('operator build label is not promoted to a verified runtime or asset hash',()=>{
  const built=captureBuild(params);
  assert.equal(built.build,null);
  assert.equal(built.buildSource,null);
  assert.equal(built.buildClaim,'operator-sha');
  assert.match(built.buildLimitation,/not exposed/);
  assert.equal(captureBuild(new URLSearchParams()).buildClaim,null);
});
test('new checkpoint namespace retains old v2 keys but separates requested weather and build labels',()=>{
  const route=[{id:'ilissos',views:[{id:'v085'}]}];
  const make=flags=>surveyKey(new URLSearchParams(flags),route);
  const old=JSON.stringify([2,'build=one&weather=rain',route]);
  assert.notEqual(make('build=one&weather=rain'),old);
  assert.equal(JSON.parse(make('build=one&weather=rain'))[0],3);
  assert.notEqual(make('build=one&weather=rain'),make('build=two&weather=rain'));
  assert.notEqual(make('build=one&weather=rain'),make('build=one&weather=clear'));
});
const scene={id:'ilissos',views:[{id:'v085'}]};
function eligible(context){
  return {scene:scene.id,round:'weather-proof',people:false,animals:false,backend:'WebGL 2',
    width:1440,height:810,visible:true,errors:[],failedResources:[],...context,
    weatherEnd:context.weather,frames:[{id:'v085',weather:context.weather,data:'data:image/jpeg;base64,fixture'}]};
}
test('explicit proof with unknown runtime build is never eligible for checkpoint reuse, even same operator label',()=>{
  const context={...captureBuild(params),weather:captureWeather(makeGame(),params)};
  const report=eligible(context);
  assert.equal(canResumeCapture(context),false);
  assert.equal(matchesCaptureMetadata(report,context),false);
  assert.equal(reusable(report,scene,report.round,false,report.backend,false,false,context),false);
});
test('the effective-state guard rejects missing, stale, wrong-weather, transition or changed-frame results',()=>{
  // A future trustworthy runtime ID is simulated to exercise the comparison
  // independently from the current server's fail-closed unknown-build policy.
  const context={...captureBuild(params),build:'verified-fixture-sha',buildSource:'test fixture ID',weather:captureWeather(makeGame(),params)};
  const report=eligible(context);
  const check=r=>reusable(r,scene,report.round,false,report.backend,false,false,context);
  assert.equal(check(report),true);
  for(const change of [{build:'old-source'},{buildSource:'other'},{buildClaim:'other'},{weather:'clear'},{weather:undefined},
    {weatherEnd:{...context.weather,mode:'clear'}},
    {frames:[{...report.frames[0],weather:{...context.weather,actual:{...fields,wetness:.2}}}]},
    {frames:[{...report.frames[0],weather:undefined}]}])assert.equal(check({...report,...change}),false);
  const clear={...context,weather:{...context.weather,mode:'clear'}};
  assert.equal(matchesCaptureMetadata(eligible(clear),clear),false,'same wrong effective mode still fails');
  const unobserved={...context,weather:{...context.weather,actual:null,actualSource:null}};
  assert.equal(canResumeCapture(unobserved),false);
});
test('ordinary same-round survey retains new-schema resume with explicitly unknown build',()=>{
  const p=new URLSearchParams(),game=makeGame('clear',{...fields,rainIntensity:0,wetness:0,puddleLevel:0,mistBoost:0});
  game.__WEATHER.target={rainIntensity:0,wetness:0,puddleLevel:0,mistBoost:0,windStrength:1,godRayStrength:.34};
  const context={...captureBuild(p),weather:captureWeather(game,p)};
  const report=eligible(context);
  assert.equal(canResumeCapture(context),true);
  assert.equal(reusable(report,scene,report.round,false,report.backend,false,false,context),true);
  assert.equal(reusable({...report,weather:undefined},scene,report.round,false,report.backend,false,false,context),false);
});
test('real capture driver calls the forwarding, snapshot and state-aware resume functions',()=>{
  const source=readFileSync(new URL('../tools/city-review.js',import.meta.url),'utf8');
  assert.match(source,/forwardReviewWeather\(params,opts\);[\s\S]*?frame\.src='\/\?\'\+opts/);
  assert.match(source,/requireRequestedWeather\(captureWeather\(game,params\)\)/);
  assert.match(source,/if\(canResumeCapture\(context\(\)\)\)/);
  assert.match(source,/reusable\(saved,scene,round,people,engine\.backendName,animals,scout,current\)/);
  assert.match(source,/report\.weather=captureWeather\(game,params\)/);
  assert.match(source,/report\.weatherEnd=captureWeather\(game,params\)/);
  assert.match(source,/photo\.weather=captureWeather\(game,params\)/);
  assert.match(source,/Object\.assign\(report,captureBuild\(params\)\)/);
  assert.match(source,/Requested weather changed during capture/);
});
