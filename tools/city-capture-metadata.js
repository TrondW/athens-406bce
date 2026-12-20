// Capture state is copied from the running iframe; URL requests are not evidence.
const weatherNames=['clear','mist','rain'];
const weatherFields=['rainIntensity','wetness','puddleLevel','mistBoost','windStrength','godRayStrength'];
const finite=value=>Number.isFinite(value)?value:null;
const pick=(source,value)=>source?Object.fromEntries(weatherFields.map(key=>[key,finite(value(source[key]))])):null;

export function requestedWeather(params){
  if(!params.has('weather'))return null;
  const value=params.get('weather');
  if(!weatherNames.includes(value))throw Error('Unknown review weather: use clear, mist or rain');
  return value;
}
export function forwardReviewWeather(params,opts){
  const weather=requestedWeather(params);
  if(weather!==null)opts.set('weather',weather);
  return opts;
}
export function captureWeather(game,params){
  const weather=game.__WEATHER;
  const observed=game.__ATHENS?.post?.settings?.weather;
  return {
    requested:requestedWeather(params),
    mode:weatherNames.includes(weather?.mode)?weather.mode:null,
    target:pick(weather?.target,value=>value),
    actual:pick(observed,value=>value?.value),
    actualSource:observed?'WebGL post settings.weather':null,
    rainMeshVisible:typeof weather?.rainMesh?.visible==='boolean'?weather.rainMesh.visible:null,
  };
}
export function requireRequestedWeather(snapshot){
  if(snapshot.requested!==null&&snapshot.mode!==snapshot.requested)
    throw Error('Requested weather '+snapshot.requested+' but game reports '+(snapshot.mode??'unknown'));
  return snapshot;
}
export function captureBuild(params){
  // The current static server and game expose no verified build identifier.
  // A caller label is useful for later reconciliation, never proof of bytes.
  return {build:null,buildClaim:params.get('build')||null,
    buildSource:null,buildLimitation:'Runtime build identity is not exposed; pin source and asset hashes separately.'};
}
export function canResumeCapture(expected){
  const controlled=expected.weather?.requested!==null||expected.buildClaim!==null;
  if(!controlled)return true;
  return !!expected.build&&!!expected.buildSource&&
    (expected.weather?.requested===null||
      (!!expected.weather?.actual&&!!expected.weather?.target&&!!expected.weather?.actualSource));
}

function matchesWeather(a,b){
  if(!a||!b||!b.mode||a.mode!==b.mode||a.requested!==b.requested||
    a.actualSource!==b.actualSource||a.rainMeshVisible!==b.rainMeshVisible)return false;
  if(b.requested!==null&&b.mode!==b.requested)return false;
  for(const group of ['target','actual']){
    if((a[group]===null)!==(b[group]===null))return false;
    if(a[group]&&weatherFields.some(k=>
      !Number.isFinite(a[group][k])||!Number.isFinite(b[group]?.[k])||
      Math.abs(a[group][k]-b[group][k])>1e-6))return false;
  }
  return true;
}
// A timed survey may resume only within the same recorded weather envelope.
// Build labels are compared as claims, never promoted to verified identity.
export function matchesCaptureMetadata(report,expected){
  // An explicitly controlled weather/build run is evidence, not a casual
  // resumed survey. Without an actual runtime build ID, do not reuse it.
  // The stored record is not deleted and the unverified claim is retained.
  if(!canResumeCapture(expected))return false;
  return report?.build===expected.build&&report?.buildClaim===expected.buildClaim&&
    report?.buildSource===expected.buildSource&&
    matchesWeather(report.weather,expected.weather)&&
    matchesWeather(report.weatherEnd,expected.weather)&&
    report.frames?.every(f=>matchesWeather(f.weather,expected.weather))===true;
}
