import {serviceAtlasMatches} from '../docs/coordination/evidence/service-atlas-binding.mjs';
// Diagnostic only. Never add these straight probes to the walking network.
// Run via node tools/service-walk.mjs --lane-probes --carts
import assert from 'node:assert/strict';
import {followGateRoute} from './west-gates-route.js';

export function candidates(register){
  const rows=[];
  for(const {id:pocket,first} of register.pockets){
    if(!['grade','perimeter'].includes(first.action))continue;
    const lot=register.plots.find(p=>p.id===first.lot);
    const f=lot.fronts.find(p=>p.index===first.index);
    assert.equal(lot.status,'isolated');
    assert.equal(f.pocket,pocket);
    const ref=f[first.kind];
    assert.equal(ref.action,first.action);
    assert.equal(ref.id,first.id);
    assert.deepEqual(ref.flags,[]);
    const [x,z]=f.landing,[u,v]=ref.at;
    const length=Math.hypot(u-x,v-z);
    // Endpoint centimetres, landing millimetres and offset centimetres
    // were independently rounded by the reference export.
    const roundingBound=Math.SQRT2*(.005+.0005)+.005;
    assert.ok(length>.2&&Math.abs(length-first.offset)<=roundingBound);
    rows.push({...first,pocket,from:f.landing,to:ref.at,length});
  }
  return rows.sort((a,b)=>a.length-b.length);
}

// Sample at no more than 10 cm. A height change can also be a step, so
// preserve the raw profile separately from the moving controller evidence.
export function profile([x,z],[u,v],getY){
  const length=Math.hypot(x-u,z-v),n=Math.ceil(length*10);
  return Array.from({length:n+1},(_,i)=>{
    const y=getY(x+(u-x)*i/n,z+(v-z)*i/n);
    assert.ok(Number.isFinite(y));
    return y;
  });
}

export function probeLanes({walker,traffic,walkableHeightAt,read,signature,print}){
  // The six new links change path indices. Never apply the archived
  // unsolved probes to a later network, even if the atlas still loads.
  const binding=JSON.parse(read('/docs/coordination/evidence/six-entrances.json'));
  const file='/docs/coordination/evidence/lanes-1dc42c9e.json';
  assert.equal('/'+binding.file,file);
  assert.equal(signature(file),binding.register);
  const register=JSON.parse(read(file));
  assert.deepEqual(register.sources,binding.sources);
  assert.equal(binding.atlas,register.sources['docs/Reconstruction.html']);
  assert.ok(serviceAtlasMatches(binding.atlas,signature('/docs/Reconstruction.html')),'Stale lane evidence, docs/Reconstruction.html');
  for(const path of ['src/city/residential-paths.js','out/reconstruction/residential-paths.json']){
    assert.equal(signature('/'+path),register.sources[path],'Stale lane evidence, '+path);
  }
  const rows=candidates(register);
  let tick=0;
  print({lanes:signature(file),probe:signature('/tools/service-lanes.mjs'),pockets:rows.length,rate:60,tolerance:.08});
  // The support sampler caches 10 cm cells. Save the complete walks before
  // querying any profiles so an inspection cannot pick a tread for a foot.
  const results=[];
  for(const row of rows){
    const {from:[x,z],to:[u,v],length}=row;
    const trials=[];
    for(const side of [0,-.12,.12]){
      const dx=side*(z-v)/length,dz=side*(u-x)/length;
      const a=[x+dx,z+dz],b=[u+dx,v+dz];
      const {advance,record,targets}=followGateRoute(walker,[a,b],.08);
      walker.keys.add('alt');
      let lateral=0,paused=0;
      const budget=60*(2*length/walker.strollSpeed+12);
      while(record.ticks<budget){
        const distance=record.moved;
        walker.update(1/60);
        tick++;
        traffic?.update(tick/60,1/60,walker.worldPos,walker.active);
        const pos=walker.worldPos;
        lateral=Math.max(lateral,Math.abs((pos.x-a[0])*(v-z)-(pos.z-a[1])*(u-x))/length);
        if(advance())break;
        paused=record.moved-distance<.0002?paused+1:0;
        if(paused>240)break;
      }
      walker.keys.delete('w');
      walker.keys.delete('alt');
      const {ticks,spawn,moved,turn,finish,air,step,contacts}=record;
      const stop=targets.length?[walker.worldPos.x,walker.worldPos.z]:null;
      trials.push({side,a,b,spawn,moved,lateral,ticks,turn,finish,air,step,contacts,stop});
    }
    results.push({...row,trials});
  }
  for(const row of results){
    for(const t of row.trials)t.heights=profile(t.a,t.b,walkableHeightAt);
    print(row);
  }
  print({completed:rows.length,tick});
}
