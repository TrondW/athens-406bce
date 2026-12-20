import {matchesCaptureMetadata} from './city-capture-metadata.js';

// Save each location atomically. A run name is an operator label, not a
// verified build fingerprint. Keep pre-metadata keys intact, but never
// silently restore them into a new schema run.
export function surveyKey(params,route){
  const flags=new URLSearchParams(params);
  flags.sort();
  return JSON.stringify([3,flags.toString(),route]);
}

export function reusable(report,scene,round,people,backend,animals=true,scout=false,metadata=null){
  return report?.scene===scene.id && report.round===round && report.people===people &&
    (!metadata||matchesCaptureMetadata(report,metadata)) &&
    !!report.scout===scout &&
    (report.animals??true)===animals && report.backend===backend && report.width===1440 && report.height===810 &&
    report.visible===true && report.errors?.length===0 && report.failedResources?.length===0 &&
    report.frames?.length===scene.views.length &&
    scene.views.every((v,i)=>report.frames[i]?.id===v.id&&
      report.frames[i].data?.startsWith('data:image/jpeg;base64,')) &&
    (scout?report.frames.every(f=>f.fps===null&&f.settled>=12):
      (scene.id!=='parthenon'||!!(report.ascent&&report.east)) &&
      (scene.id!=='market'||!!report.walk) && (scene.id!=='copyist'||(people?!!report.visit:report.architectureOnly===true)));
}

export async function openCheckpoints(params,route){
  if(params.get('resume')!=='1'||route.length<2)return null;
  const run=surveyKey(params,route);
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('athens-scene-captures',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('locations');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  db.onversionchange=()=>db.close();
  function access(id,report){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('locations',report?'readwrite':'readonly');
      const store=tx.objectStore('locations');
      const key=[run,id];
      const req=report?store.put(report,key):store.get(key);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  return {get:id=>access(id),save:report=>access(report.scene,report),close:()=>db.close()};
}
