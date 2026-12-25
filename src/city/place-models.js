// The page's side of place-model-worker.js. `ask` queues a model, `take`
// returns it once it is made. A kind that the worker cannot make is answered
// with false, and the page then builds that one itself.
import {BufferAttribute,BufferGeometry} from 'three/webgpu';
import {moduleWorker} from '../core/module-worker.js';

export const remote=kind=>/^(flower|trade|plot|step|booth|shut|gift|potters|open)\//.test(kind);
export function createPlaceModels(start=()=>moduleWorker('../city/place-model-worker.js')){
  let worker=null,failed=false,busy=null;const waiting=new Map(),done=new Map();
  const attribute=({array,size,normalized})=>new BufferAttribute(array,size,normalized);
  const fail=e=>{console.warn('[places] no worker, models are made on the page:',e?.message??e);failed=true;worker?.terminate();worker=null;waiting.clear();done.clear();busy=null};
  const pump=()=>{
    if(!worker||busy)return;
    // What nobody has asked for lately was left behind by a jump.
    const old=performance.now()-3000;for(const [k,w] of waiting)if(w.at<old)waiting.delete(k);
    if(!waiting.size)return;
    busy=[...waiting].reduce((a,b)=>b[1].distance<a[1].distance?b:a)[0];
    waiting.delete(busy);worker.postMessage(busy);
  };
  let started=false;
  const begin=()=>{started=true;Promise.resolve().then(start).then(w=>{
    worker=w;
    w.onmessage=({data})=>{
      busy=null;
      if(data.error)done.set(data.kind,false);
      else{
        const g=new BufferGeometry();
        for(const name in data.attributes)g.setAttribute(name,attribute(data.attributes[name]));
        if(data.index)g.setIndex(attribute(data.index));
        done.set(data.kind,g);
      }
      pump();
    };
    w.onerror=e=>{e.preventDefault?.();fail(e)};
    pump();
  },fail)};
  return {
    // True while the worker will deliver this model later.
    ask(kind,distance=0){
      if(failed||!remote(kind)||done.has(kind))return false;
      if(!started)begin();
      if(kind!==busy){waiting.set(kind,{distance,at:performance.now()});pump()}
      return true;
    },
    take(kind){const g=done.get(kind);if(g!==undefined)done.delete(kind);return g},
    get failed(){return failed},
  };
}
