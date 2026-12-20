// Earlier recordings always had animals, including architecture passes.
export function samePopulation(a,b){
  return a.people===b.people&&(a.animals??true)===(b.animals??true);
}

// The two signs of an orientation quaternion represent the same rotation.
// Keep reshoots separate from changes to a scene's framing and solar time.
export function matchesCamera(a,b){
  if((a.renderScale??1)!==(b.renderScale??1))return false;
  if(a.hour!==b.hour || !Number.isFinite(a.hour) || !(Math.abs(a.fov-b.fov)<.01))return false;
  if(a.eye?.length!==3||b.eye?.length!==3||a.direction?.length!==4||b.direction?.length!==4)return false;
  if(!a.eye.every((x,i)=>Math.abs(x-b.eye[i])<.002))return false;
  const dot=Math.abs(a.direction.reduce((n,x,i)=>n+x*b.direction[i],0));
  return dot>.999999 && dot<1.000001;
}

export function median(numbers){
  const values=numbers.filter(Number.isFinite).sort((a,b)=>a-b);
  const n=values.length;
  if(!n)return null;
  return (values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2;
}

// A matched pair is a comparison, never an automatic visual score.
export function compareSurvey(data){
  const views=data.flatMap(s=>s.views).filter(v=>Number.isFinite(v.fps)&&Number.isFinite(v.before?.fps));
  const same=views.filter(v=>v.before.same);
  const work=same.filter(v=>v.before.triangles>0&&v.triangles>0);
  return {pairs:views.length,matched:same.length,work:work.length,
    oldFps:median(same.map(v=>v.before.fps)),newFps:median(same.map(v=>v.fps)),
    oldTriangles:median(work.map(v=>v.before.triangles)),newTriangles:median(work.map(v=>v.triangles)),
    reduction:median(work.map(v=>100*(1-v.triangles/v.before.triangles)))};
}
