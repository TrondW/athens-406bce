// Render-only growth stages. Planting locations, clearances and scales come
// from the city plan. Habit is a modern botanical analogy, not an ancient
// cultivar identification (see docs/OLIVE_EVIDENCE.md).
import {BufferGeometry,DataTexture,Float32BufferAttribute,LinearFilter,
  LinearMipmapLinearFilter,SRGBColorSpace,Vector3} from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {groveOliveWood,oliveScaffold} from './grove-olive.js';
import {pineFrame} from './pine-canopy.js';
import {olivePixels} from './olive-stand-pixels.js';

export function oliveAge({sx,detailReach,oliveStage}){
  if(oliveStage)return oliveStage;
  return detailReach!=null||sx<.69?'young':sx>1.09?'veteran':'bearing';
}

function texture(data,n,name,color=true){
  const map=new DataTexture(data,n,n);
  if(color)map.colorSpace=SRGBColorSpace;
  map.name='Olea '+name;
  map.generateMipmaps=true;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// Interpolate the actual ring centres instead of a chord to the end of a
// bough. Continuously change the roll and the forward lean within each fan.
function crown(axes,spreading){
  const positions=[],normals=[],uv=[],canopy=[],indices=[];
  const rng=new RNG('Attica/Olea/'+spreading);
  const up=new Vector3(0,1,0),point=new Vector3(),normal=new Vector3();
  for(const limb of axes){
    const end=limb.length-1;
    let start=end,length=0;
    while(start>1&&length<1.32&&limb[start-1].y>2.24){
      length+=limb[start].distanceTo(limb[start-1]);
      start--;
    }
    const terminal=limb[end].clone().sub(limb[start]).normalize();
    // The hanging habit needs daylight between its lower sprays.
    // Keep the same spiral and terminal attachment on each scaffold.
    const sprays=spreading?76:68;
    for(let j=0;j<sprays;j++){
      const f=j===0?1:1-rng.random()**1.4;
      const pos=start+(end-start)*f,i=Math.min(end-1,Math.floor(pos));
      const base=limb[i].clone().lerp(limb[i+1],pos-i);
      const angle=j*2.39996+rng.range(-.33,.33);
      const lift=rng.range(spreading?-.42:-.87,.93);
      const dir=new Vector3(Math.cos(angle),lift,Math.sin(angle))
        .addScaledVector(terminal,.19+.68*f).normalize();
      const reach=rng.range(spreading?.62:.42,1.04)*(.87+.13*f);
      // The upper sides look to the sky; a little roll keeps the silver flicker.
      const right=new Vector3().crossVectors(dir,up).normalize().applyAxisAngle(dir,rng.range(-1.6,1.6)*.45);
      const cell=rng.int(0,3),tone=rng.range(.89,1.13),hue=rng.random();
      // Let tips sag under their own length. Smaller side shoots open
      // narrower fans, breaking up the saw-tooth edge of a fixed fold.
      const bend=spreading?.075:reach*reach*(.10+.10*hue);
      const fan=spreading?.62:.36+.22*(.5+.5*Math.cos(angle));
      // One split through the fold allows both halves a different slope,
      // without pulling the two sides apart as the wind moves the crown.
      for(let half=0;half<2;half++){
        const first=positions.length/3;
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
          const t=(half+v)*.5;
          point.copy(base).addScaledVector(dir,reach*t).addScaledVector(right,reach*fan*(u-.5));
          point.y+=bend*4*t*(1-t);
          point.y=Math.max(1.55,point.y);
          positions.push(point.x,point.y,point.z);
          normal.set(point.x,point.y-2.8,point.z-(spreading?1:0)).normalize()
            .addScaledVector(dir,.42).addScaledVector(right,(u-.5)*.44).addScaledVector(up,.49).normalize();
          normals.push(normal.x,normal.y,normal.z);
          uv.push(((cell%2)+.006+u*.988)*.5,((cell>>1)+.997-t*.987)*.5);
          const outer=Math.min(1,Math.hypot(point.x,point.z-(spreading?1:0))/3.3);
          canopy.push(.24+.25*outer+.18*t+.1*(point.y-2.2)/3.4,tone,hue);
        }
        indices.push(first,first+1,first+2,first,first+2,first+3);
      }
    }
  }
  const g=new BufferGeometry();
  for(const [key,data,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['aCanopy',canopy,3]])
    g.setAttribute(key,new Float32BufferAttribute(data,size));
  g.setIndex(indices);
  g.computeBoundingBox();g.computeBoundingSphere();
  g.userData.oliveHabit=spreading?'spreading':'drooping';
  return g;
}

// A walking clearance pass reads these same leaf positions before the
// meshes are instanced. Keep the two templates immutable across scenes.
const templates=new Map();
export function oliveCrown(name){
  if(!templates.has(name)){
    const axes=oliveScaffold(name).map(axis=>axis.map(station=>station.centre));
    templates.set(name,crown(axes,name==='attica-olives-island'));
  }
  return templates.get(name);
}

// The existing six instanced canopy groups keep their stable spatial
// identifiers. Classify render instances only after clearance is settled.
function prepare(name,spots,noShadowSpots){
  const spreading=name==='attica-olives-island';
  const meshes=[],ages=[];
  let leaves;
  for(const age of ['young','bearing','veteran']){
    const match=p=>oliveAge(p)===age,primary=spots.filter(match),secondary=noShadowSpots.filter(match);
    if(!primary.length&&!secondary.length)continue;
    const wood=groveOliveWood(name,age);
    leaves??=oliveCrown(name).clone();
    const batch={age,primary,secondary};
    ages.push({age,distant:secondary.length>0});
    meshes.push({...batch,name:'bark',geometry:wood},{...batch,name:'leaves',geometry:leaves});
  }
  const projection=leaves&&{frame:pineFrame(leaves.boundingBox),index:leaves.index.array,
    p:leaves.attributes.position.array,uv:leaves.attributes.uv.array};
  return {meshes,input:{spreading,ages,projection}};
}

function finish(meshes,maps){
  maps.forEach(({rgba,normal,far},i)=>{
    const leaf=meshes[2*i+1];
    // Tuned against 1x1 and 2x2 box reductions of a 256 px shoot.
    // A generic .32 cut erased all four drooping sprays just before
    // the root switch. Keep both the primary and secondary masks alive.
    const thresholds=leaf.geometry.userData.oliveHabit==='drooping'
      ? {young:.149,bearing:.191,veteran:.182}
      : {young:.188,bearing:.226,veteran:.216};
    leaf.material={map:texture(rgba,512,leaf.age+' foliage'),
      normalMap:texture(normal,512,leaf.age+' relief',false),alphaTest:thresholds[leaf.age]};
    if(far)leaf.farMap={map:texture(far,256,'crown profiles')};
  });
  return meshes;
}

export function oliveStand(name,spots,noShadowSpots){
  const {meshes,input}=prepare(name,spots,noShadowSpots);
  return finish(meshes,olivePixels(input));
}

// One short-lived module worker per habit. Copy only the shared crown
// arrays and small stage records to it, never the placement buffers.
// Node, file previews and browsers blocking workers retain the CPU path.
export async function buildOliveStand(name,spots,noShadowSpots){
  const {meshes,input}=prepare(name,spots,noShadowSpots);
  let worker,maps;
  if(typeof Worker==='function'&&meshes.length){
    try{
      worker=new Worker(new URL('./olive-stand-worker.js',import.meta.url),{type:'module'});
      maps=await new Promise((resolve,reject)=>{
        worker.onmessage=e=>resolve(e.data);
        worker.onerror=worker.onmessageerror=reject;
        worker.postMessage(input);
      });
    }catch(error){
      console.warn('[flora] olive texture worker unavailable. Building locally.',error.message);
    }finally{
      worker?.terminate();
    }
  }
  return finish(meshes,maps??olivePixels(input));
}
