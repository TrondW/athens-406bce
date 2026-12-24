// Extra planting and ground wear for the film page only. Everything is drawn
// with plants and stones the city already has. This is interpretation: Attica
// was olive, vine and scrub country, but no single tree here has a source.
import {indoors} from '../city/roofed-rooms.js';
import {inTheWay} from './civic-ground.js';
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad,LONG_WALLS,ANCIENT_STREAMS,distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {atticaGround} from './attica-ground.js';
import {isInsideKerameikosFarmOrKilns} from './field-reserves.js';
import {nearFieldPath} from '../city/field-paths.js';

const matrix=new T.Matrix4(),spin=new T.Quaternion(),at=new T.Vector3(),size=new T.Vector3(),tilt=new T.Euler(),tint=new T.Color();
// Smooth random patches, about `s` metres across.
function patch(x,z,s,seed){
  const u=x/s,v=z/s,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=f*f*(3-2*f),b=g*g*(3-2*g);
  const n=(p,q)=>{const k=Math.sin(p*127.1+q*311.7+seed*74.7)*43758.5453;return k-Math.floor(k)};
  return (n(i,j)*(1-a)+n(i+1,j)*a)*(1-b)+(n(i,j+1)*(1-a)+n(i+1,j+1)*a)*b;
}

export function filmGrowth({root,heightAt,walkableHeightAt=heightAt,collisionWorld}){
  const group=new T.Group();group.name='film-growth';
  const sources=new Map();
  root.traverse(o=>{if(o.isInstancedMesh){const k=o.name.replace(/[-:][tc]\d+_\d+.*$/,'');if(!sources.has(k))sources.set(k,o)}});
  function plant(names,places,{shadow=true,into=group}={}){
    if(!places.length)return;
    for(const name of names){
      const from=sources.get(name);
      if(!from){console.warn('[film] no plant called '+name);continue}
      const mesh=new T.InstancedMesh(from.geometry,from.material,places.length);
      mesh.name='film:'+name;mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.frustumCulled=false;
      places.forEach((p,i)=>{
        matrix.compose(at.set(p.x,p.y,p.z),spin.setFromEuler(tilt.set(p.a??0,p.yaw,p.b??0,'YXZ')),size.set(p.s*(p.w??1),p.s*(p.h??1),p.s*(p.w??1)));
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.setRGB(p.c,p.c*(p.g??1.02),p.c*.95));
      });
      into.add(mesh);
    }
  }
  // The drawn ground is coarser than the survey heights it was made from.
  const soil=(x,z)=>atticaGround(x,z,heightAt);
  const slope=(x,z,d=1.5)=>Math.hypot(heightAt(x+d,z)-heightAt(x-d,z),heightAt(x,z+d)-heightAt(x,z-d))/(2*d);
  const solid=(x,z,y,r)=>collisionWorld.resolveCapsule(x,z,y+.05,r,1.5).hitCount>0;
  const nearStream=(x,z)=>Object.values(ANCIENT_STREAMS).some(r=>distToPolylineWithTangent(x,z,r.pts).dist<12);
  const long=Object.values(LONG_WALLS);

  // Olive groves on the plain, in loose rows, with open fields between them.
  const rng=new RNG('Film groves'),olives=[[],[],[]];
  for(let gx=-4300;gx<2900;gx+=9.5)for(let gz=-2900;gz<3300;gz+=9.5){
    const wood=patch(gx,gz,210,3)*.7+patch(gx,gz,75,5)*.3;
    if(!rng.chance(wood>.6?.8:wood>.5?.12:.02))continue;
    const x=gx+rng.range(-2.4,2.4),z=gz+rng.range(-2.4,2.4);
    if(isInsideThemistocleanWall(x,z)||isInsideThemistocleanWall(x*.975,z*.975))continue;
    if(isCivicOrWaterExcluded(x,z,5)||queryNearestRoad(x,z).clearance<5||isInsideKerameikosFarmOrKilns(x,z,14)||Math.hypot(x+675,z+825)<95||nearFieldPath(x,z,3)||touchesBurialPlot(x,z,4))continue;
    if(long.some(w=>distToPolylineWithTangent(x,z,w).dist<14))continue;
    const y=soil(x,z);
    if(!(y>2)||slope(x,z,3)>.36||solid(x,z,y,2.2))continue;
    olives[rng.int(0,2)].push({x,y:y-.3,z,yaw:rng.range(0,6.28),s:rng.range(.72,1.18),h:rng.range(.86,1.08),c:rng.range(.78,1.06)});
  }
  [['searsia','2','3','bearing'],['island','2','3','bearing'],['searsia','4','5','veteran']].forEach(([kind,b,f,age],i)=>
    plant([`attica-olives-${kind}-bark-${b}-${age}-lod-backup`,`attica-olives-${kind}-foliage-${f}-${age}-lod-backup`],olives[i]));

  // Part of the hill is sculpted rock laid over the terrain.
  const skins=[],ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
  root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&/south-cliff|shoulder/.test(o.name+o.parent?.name))skins.push(o)});
  const skin=(x,z,y)=>{
    ray.set(root.localToWorld(at.set(x,y+7,z)),down);ray.far=8;
    const hit=ray.intersectObjects(skins,false)[0];
    return hit?y+7-hit.distance:y;
  };

  // Thorny scrub and thyme on slopes too steep to build on or plough.
  const hills=new RNG('Film scrub'),scrub=[],low=[];
  for(let gx=-760;gx<520;gx+=2.3)for(let gz=-380;gz<420;gz+=2.3){
    const x=gx+hills.range(-1.4,1.4),z=gz+hills.range(-1.4,1.4),s=slope(x,z);
    if(s<.24||s>2.2)continue;
    const thick=patch(x,z,26,8)*.65+patch(x,z,8,9)*.35;
    // Thickets with open ground between them, thin on the crags.
    if(!hills.chance((thick>.55?.95:thick>.49?.3:.015)*(s>1.1?.35:1)))continue;
    if(queryNearestRoad(x,z).clearance<1.6||Math.hypot(x-104,z-104)<40||nearStream(x,z))continue;
    const y=soil(x,z);
    if(y>143&&Math.hypot((x+35)/150,(z+15)/75)<1)continue; // the levelled summit
    if(Math.abs(walkableHeightAt(x,z)-y)>.4+s*.5||solid(x,z,y,.5)||indoors(x,z))continue;
    (hills.chance(.55)?scrub:low).push({x,y:skin(x,z,y)-.08-.1*s,z,yaw:hills.range(0,6.28),s:hills.range(.45,1)+1.3*Math.max(0,thick-.5)/.2*hills.range(.3,1),h:hills.range(.55,.95),w:hills.range(.9,1.4),c:hills.range(.72,1.08)});
  }
  // Feet keep the courts of the south side of the Agora clear.
  for(const list of [scrub,low])list.splice(0,Infinity,...list.filter(p=>!inTheWay(p.x,p.z)));
  plant(['attica-shrub-02-hero-bark-0-shrub','attica-shrub-02-hero-foliage-1-shrub'],scrub);
  plant(['attica-hero-3d-grass-dry-straw-foliage-0-hero'],low.map(p=>({...p,s:p.s*1.15})),{shadow:false});

  // Small-leaved scrub fades out of sight past 60 m. Add wild olive bushes,
  // drawn with the olives' distance model, where no shot comes close.
  plant(['attica-olives-searsia-foliage-1-young-lod-backup'],scrub.concat(low).filter(p=>p.x>-110||p.z<-60)
    .map(p=>{const k=.13+.13*p.s;return {...p,s:k,h:.75,w:1.1,y:p.y-1.5*k*.75+.1,c:p.c*1.35,g:1}}));

  // Loose stones, straw and dry tufts on the ground beside one shot's path.
  const near=new T.Group();near.name='film-ground';group.add(near);
  function dress(path,seed){
    for(const m of near.children)m.dispose();
    near.clear();
    const eye=path.filter(p=>p[4]);
    if(!eye.length)return 0;
    const r=new RNG('Film ground '+seed),stones=[],tufts=[],straw=[];
    for(let i=0;i<9000;i++){
      const [px,pz,dx,dz]=eye[r.int(0,eye.length-1)],d=1.2+30*r.range(0,1)**1.5,side=r.range(-.85,.85)*d;
      const x=px+dx*d-dz*side,z=pz+dz*d+dx*side,ground=soil(x,z),y=walkableHeightAt(x,z);
      // Paving, steps and floors are swept.
      if(!Number.isFinite(y)||Math.abs(y-ground)>.12||indoors(x,z))continue;
      const wild=patch(x,z,5,2)*.6+patch(x,z,1.7,4)*.4;
      const edge=solid(x,z,y,.55),in_=solid(x,z,y,.12);
      if(in_)continue;
      // Feet clear the middle; stones and weeds gather by walls and posts.
      if(r.chance(edge?.9:wild>.58?.6:.16))stones.push({x,y:y+.004,z,yaw:r.range(0,6.28),a:r.range(-.3,.3),b:r.range(-.3,.3),s:.012+.05*r.range(0,1)**2.5,c:r.range(.6,.95),g:.98});
      // Grass survives only against walls and posts, off the streets, and
      // not on the summit's paving and bare rock.
      if(edge&&y<143&&wild>.42&&r.chance(.34)&&queryNearestRoad(x,z).clearance>-.3)
        tufts.push({x,y:y-.02,z,yaw:r.range(0,6.28),s:r.range(.28,.72),c:r.range(.75,1.1)});
      else if(wild>.55&&r.chance(.05))straw.push({x,y:y+.006,z,yaw:r.range(0,6.28),s:r.range(.7,1.3),c:r.range(.85,1.1)});
    }
    plant(['athens-loose-pebbles'],stones,{into:near});
    plant(['attica-hero-3d-grass-dry-straw-foliage-0-hero'],tufts,{into:near});
    plant(['tripods:clustered-street-straw'],straw,{shadow:false,into:near});
    return stones.length+tufts.length+straw.length;
  }
  group.userData={olives:olives.map(o=>o.length),scrub:scrub.length,low:low.length,dress};
  console.info('[film] planted',JSON.stringify(group.userData));
  return group;
}
