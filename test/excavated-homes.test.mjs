// The excavated houses stand open: a visitor's capsule can walk from the
// street through the doors into the courts and rooms, and every goods mesh
// is sound.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {simonPlot,forkPlots,plotPoints} from '../src/city/agora-layout.js';
import {buildSimon,simonColliders,horoi} from '../src/city/agora-simon.js';
import {quarterPlans,quarterPoint,quarterBases,buildQuarters,planWalls,wall,quarterParts} from '../src/city/agora-quarters.js';
import {northWalls,northHouses,northBases,housePoint,buildNorthBlock} from '../src/city/areopagus-block.js';
import {industrialPlans,industrialPoint,industrialBases,buildIndustrial} from '../src/city/industrial-houses.js';
import {homeFittings} from '../src/city/home-plans.js';
import {underRoof} from '../src/city/roofed-rooms.js';
import {readFileSync} from 'node:fs';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';

const flat=()=>0;
// Flood the walkable space of one plot in plan coordinates.
function reach(world,point,[l,t,r,b],start,feet){
  const step=.14,key=(i,j)=>i+','+j,free=(u,v)=>{
    const [x,z]=point(u,v),hit=world.resolveCapsule(x,z,feet,.42,1.72);
    return Math.hypot(hit.x-x,hit.z-z)<.03;
  };
  const queue=start.map(([u,v])=>[Math.round(u/step),Math.round(v/step)]);
  const seen=new Set(queue.map(q=>key(...q)));
  while(queue.length){
    const [i,j]=queue.pop();
    for(const [a,c] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
      const u=a*step,v=c*step;
      if(u<l||u>r||v<t||v>b||seen.has(key(a,c))||!free(u,v))continue;
      seen.add(key(a,c));queue.push([a,c]);
    }
  }
  return (u,v,near=.7)=>[...seen].some(k=>{const [i,j]=k.split(',').map(Number);return Math.hypot(i*step-u,j*step-v)<near});
}
const around=(outline,pad=2.5)=>{
  const x=outline.map(p=>p[0]),z=outline.map(p=>p[1]);
  return [Math.min(...x)-pad,Math.min(...z)-pad,Math.max(...x)+pad,Math.max(...z)+pad];
};

test('every room of the fitted quarters with a door can be walked into from outside',()=>{
  const world=new AthensCollisionWorld();
  world.populateNeighborhoodHouses(quarterBases(flat));
  const shut=[];
  for(const p of quarterPlans){
    if(!p.wings.length)continue;
    const box=around(p.outline);
    // Start outside: the box corners and a pace beyond each street door.
    const [l,t,r,b]=box,starts=[[l+.2,t+.2],[r-.2,t+.2],[l+.2,b-.2],[r-.2,b-.2]];
    if(p.front){
      const dx=p.front[0]-(l+r)/2,dz=p.front[1]-(t+b)/2;
      starts.push(Math.abs(dx/(r-l))>Math.abs(dz/(b-t))?[p.front[0]+Math.sign(dx),p.front[1]]:[p.front[0],p.front[1]+Math.sign(dz)]);
    }
    const got=reach(world,(u,v)=>quarterPoint(p,u,v),box,starts,0);
    // Every doorway of the plan must be passable.
    for(const {seg:[x,z,u,v],openings} of planWalls(p))for(const [s] of openings){
      const k=s/Math.hypot(u-x,v-z),at=[x+(u-x)*k,z+(v-z)*k];
      if(!got(...at,.45))shut.push(p.id+' door '+at.map(n=>n.toFixed(2)));
    }
  }
  assert.deepEqual(shut,[]);
});

test('the four north houses and Houses C and D open from the street',()=>{
  const world=new AthensCollisionWorld();
  const north=northBases(flat);
  world.populateNeighborhoodHouses(north);
  for(const [i,h] of northHouses.entries()){
    const [x,,u]=h.rect,[a,b,d,e]=h.court,west=x===0;
    const got=reach(world,housePoint,[-2.5,h.rect[1],24.5,h.rect[3]],[[west?-1.5:23.5,h.door]],north[i].floorY);
    assert.ok(got((a+d)/2,(b+e)/2,1.4),h.id+' court closed from the street '+[x,u]);
  }
  const industrial=new AthensCollisionWorld(),bases=industrialBases(flat);
  industrial.populateNeighborhoodHouses(bases.slice(0,3));
  const [c,d]=industrialPlans;
  const inC=reach(industrial,industrialPoint,[-2,-2.2,19,20],[[4.5,-1.6]],bases[0].floorY);
  assert.ok(inC(9,7.7,1),'House C court closed');
  assert.ok(inC(9,2,1.2),'C3 closed');
  assert.ok(inC(8,13,1.2),'C9 closed');
  assert.ok(inC(14.6,3.4,1.2),'C5 closed');
  assert.ok(inC(14,6.3,1.2),'C6 closed');
  assert.ok(inC(13.6,9,1.2),'C7 closed');
  assert.ok(inC(12.3,13,1.2),'C8 closed');
  const inD=reach(industrial,industrialPoint,[3,-13,22,-.6],[[6.9,-7.5]],bases[1].floorY);
  assert.ok(inD(11,-3,1),'House D court closed');
  assert.ok(inD(11,-8.6,1.3),'D3 closed');
  assert.ok(inD(16,-4,1.3),'D5 closed');
  assert.ok(c&&d);
});

// Both sides of an opening must be reached: a point half a metre off the wall.
function shutDoors(got,label,[x,z,u,v],along){
  const L=Math.hypot(u-x,v-z),a=(u-x)/L,b=(v-z)/L,mid=[x+a*along,z+b*along];
  return [-1,1].filter(s=>!got(mid[0]-b*s*.55,mid[1]+a*s*.55,.25))
    .map(s=>label+' door '+mid.map(n=>n.toFixed(2))+' side '+s);
}

test('every door of the north houses and Houses C and D is walked through with the furniture in place',()=>{
  const world=new AthensCollisionWorld(),north=northBases(flat);
  world.populateNeighborhoodHouses(north);
  const shut=[];
  for(const [i,h] of northHouses.entries()){
    const west=h.rect[0]===0;
    const got=reach(world,housePoint,[-2.5,h.rect[1],24.5,h.rect[3]],[[west?-1.5:23.5,h.door]],north[i].floorY);
    for(const [x,z,u,v,door,,,house] of northWalls()){
      if(house!==i||door===null)continue;
      // door is a coordinate along the wall, not a distance from its start.
      shut.push(...shutDoors(got,h.id,[x,z,u,v],x===u?door-z:door-x));
    }
  }
  const industrial=new AthensCollisionWorld(),bases=industrialBases(flat);
  industrial.populateNeighborhoodHouses(bases.slice(0,3));
  const got=reach(industrial,industrialPoint,[-2,-13,22,20],[[4.5,-1.6],[6.9,-7.5]],bases[0].floorY);
  for(const plan of industrialPlans)for(const [a,b,doors=[]] of [...plan.outer,...plan.inner])
    for(const [u,,label] of doors)shut.push(...shutDoors(got,plan.name+' '+label,[...a,...b],u));
  assert.deepEqual(shut,[]);
});

test('household goods are finite, painted and belong to a fitted plot',()=>{
  for(const id of Object.keys(homeFittings))assert.ok([...quarterPlans,...forkPlots].some(p=>p.id===id),id);
  let meshes=0;
  for(const root of [buildQuarters(flat),buildNorthBlock(flat),buildIndustrial(flat)])root.traverse(m=>{
    if(!m.isMesh||!m.name.includes(':fittings:'))return;
    meshes++;
    for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite),m.name);
    assert.ok(m.userData.streetDetailMaxDist<=48,m.name);
  });
  assert.ok(meshes>30,String(meshes));
});

test('no drawn soil stands above a floor inside Houses C and D, and none moves outside them',async()=>{
  const old=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=old}
  const {position,uv}=buildAtticaCoreGeometry().attributes,patch=position.corePatch;
  // The House C and D triangles follow the north block in the buffer.
  const first=patch.offset+patch.count;
  assert.ok(position.count>first&&uv.count===position.count);
  const bins=new Map();
  for(let i=first;i<position.count;i++){
    const k=Math.round(position.getX(i)*5)+','+Math.round(position.getZ(i)*5);
    bins.set(k,Math.max(bins.get(k)??-Infinity,position.getY(i)));
  }
  const bases=industrialBases(heightAt);
  let checked=0;
  for(const [n,plan] of industrialPlans.entries()){
    const datum=bases[n].floorY;
    for(let u=0;u<19.3;u+=.2)for(let v=-11;v<17;v+=.2){
      // Only points at least half a metre inside the outline.
      let odd=false,near=Infinity;
      for(let i=0,j=plan.outline.length-1;i<plan.outline.length;j=i++){
        const [a,b]=plan.outline[i],[c,d]=plan.outline[j];
        if((b>v)!==(d>v)&&u<a+(v-b)*(c-a)/(d-b))odd=!odd;
        const t=Math.max(0,Math.min(1,((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2)));
        near=Math.min(near,Math.hypot(u-a-t*(c-a),v-b-t*(d-b)));
      }
      if(!odd||near<.5)continue;
      const [x,z]=industrialPoint(u,v),y=bins.get(Math.round(x*5)+','+Math.round(z*5));
      if(y===undefined)continue;
      assert.ok(y<datum-.5,plan.name+' '+[u,v]);checked++;
    }
  }
  assert.ok(checked>1000,String(checked));
});

test('weeds are kept from roofed rooms and left in courts',()=>{
  const plot=quarterPlans.find(p=>p.id==='agora-strategeion');
  assert.ok(underRoof(...quarterPoint(plot,23,10)));
  assert.ok(!underRoof(...quarterPoint(plot,10,10)),'the Strategeion court');
  assert.ok(underRoof(...industrialPoint(9,2)));
  assert.ok(!underRoof(...industrialPoint(9,7.6)),'the House C court');
});

test('Simon\'s yard, shed and south room can be walked from the east street, without a well',()=>{
  const world=new AthensCollisionWorld();
  for(const b of simonColliders(flat))
    world._addLocalOBB({x:b.cx,z:b.cz,rotY:b.rotY},0,0,b.halfW,b.halfD,b.minY,b.maxY,'monument:simon_shoemaker');
  const got=reach(world,(u,v)=>quarterPoint(simonPlot,u,v),[-4,-7,6,7.5],[[5,.3]],0);
  for(const room of [[0,.5],[.4,-3.6],[-1.6,-3.6],[.4,3.6]])
    assert.ok(got(...room),'closed '+room);
  assert.equal(simonPlot.well,undefined);
  for(const p of forkPlots)assert.ok(!quarterPlans.includes(p),'no seeded plot moves');
  const group=buildSimon(flat);
  assert.ok(group.getObjectByName('agora-simon:fittings:goods'));
  group.traverse(m=>{if(m.isMesh&&!m.name.includes(':vases'))
    for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite),m.name)});
});

test('the fork below the Tholos follows the published plan and both boundary stones',()=>{
  // Agora XIV pl. 5, read on the map fit of the Tholos and council houses.
  const at=h=>quarterPoint(simonPlot,h.x,h.z);
  const [first,second]=horoi.map(at);
  assert.ok(Math.hypot(first[0]+392.7,first[1]+359.8)<.8,String(first));
  assert.ok(Math.hypot(second[0]+395.9,second[1]+338.9)<.8,String(second));
  // The pair stood 21 m apart (Agora XIV p. 118).
  assert.ok(Math.abs(Math.hypot(first[0]-second[0],first[1]-second[1])-21)<1.2);
  // The first stone faces north-east with its back to the terrace.
  const yaw=simonPlot.rotY+horoi[0].yaw;
  assert.ok(Math.sin(yaw)>.5&&Math.cos(yaw)<-.4,'inscribed face '+yaw);
  // The yard keeps its measured 5.40 by 5.30 m between the wall faces.
  const [shed,room]=simonPlot.wings.map(w=>w.rect);
  assert.ok(Math.abs(shed[2]-shed[0]-.45-5.4)<.02);
  assert.ok(Math.abs(room[1]-.225-shed[3]-5.3)<.12);
  // No wall of the block crosses its drawn outline by more than its thickness.
  const outline=[[-392.9,-360.4],[-395.6,-343.9],[-396.2,-339.8],[-397,-337.9],[-403.2,-327.4],[-409.5,-319.7],[-431.8,-336],[-425.7,-342.4],[-420.6,-348.7],[-408.9,-354.3]];
  const out=(x,z)=>{
    let odd=false,best=1e9;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [a,b]=outline[i],[c,d]=outline[j];
      if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))odd=!odd;
      const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));
      best=Math.min(best,Math.hypot(x-a-t*(c-a),z-b-t*(d-b)));
    }
    return odd?0:best;
  };
  for(const p of forkPlots)for(const q of plotPoints(p))
    assert.ok(out(...q)<2.4,p.id+' '+q.map(v=>v.toFixed(1))+' out '+out(...q).toFixed(2));
});

test('on the real ground no socle stone stands proud of the wall coat above its foot',()=>{
  // Runs after the terrain test above has loaded the height field.
  const proud=[];
  for(const p of [...quarterPlans,...forkPlots]){
    const level=heightAt(...p.origin),grade=(x,z)=>heightAt(...quarterPoint(p,x,z))-level;
    for(const {seg:[x,z,u,v],openings,options,swing} of planWalls(p)){
      const L=Math.hypot(u-x,v-z),ground=s=>grade(x+(u-x)*s/L,z+(v-z)*s/L),parts=quarterParts();
      // Draw the wall along its own x axis, as the builder would.
      wall(parts,s=>ground(s),()=>.5,[0,0,L,0],openings.map(o=>[...o]),Math.max(ground(0),ground(L))+2.6,
        {...options,smooth:true,swing});
      const half=((options.thickness??.45)-.022)/2,faces=[];
      const coat=parts['mudbrick-plaster'].geometry().attributes.position;
      const index=parts['mudbrick-plaster'].geometry().index;
      for(let i=0;i<(index??coat).count;i+=3){
        const t=[0,1,2].map(k=>index?index.getX(i+k):i+k);
        if(t.every(n=>Math.abs(coat.getZ(n)-half)<1e-4))faces.push(t.map(n=>[coat.getX(n),coat.getY(n)]));
      }
      assert.ok(faces.length,p.id+' coat');
      const covered=(a,b)=>faces.some(t=>{
        const d=t.map((q,i)=>{const r=t[(i+1)%3];return (r[0]-q[0])*(b-q[1])-(r[1]-q[1])*(a-q[0])});
        return d.every(n=>n>1e-7)||d.every(n=>n<-1e-7);
      });
      for(const key of ['fieldstone','ashlar-poros']){
        if(parts[key].empty)continue;
        const g=parts[key].geometry(),stone=g.attributes.position,n=g.index;
        // Sample just inside each corner of every stone face that projects
        // past the coat, so an end stone is not read into the next panel.
        stones: for(let i=0;i<(n??stone).count;i+=3){
          const t=[0,1,2].map(k=>n?n.getX(i+k):i+k);
          const c=[stone.getX,stone.getY].map(f=>t.reduce((a,m)=>a+f.call(stone,m),0)/3);
          for(const m of t){
            if(Math.abs(stone.getZ(m))<half+.001)continue;
            const x=stone.getX(m)*.94+c[0]*.06,y=stone.getY(m)*.94+c[1]*.06;
            if(covered(x,y-.004)){proud.push(p.id+' '+key);break stones}
          }
        }
      }
    }
  }
  assert.deepEqual([...new Set(proud)],[]);
});
