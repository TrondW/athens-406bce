// Nobody on the Acropolis stands in a wall, a column, a step or an altar, walks through one, or keeps a place that
// has no way out. Written after visitors found people caught in the walls round the Erechtheion.
import test from 'node:test';import assert from 'node:assert/strict';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildErechtheion} from '../src/world/athens_monuments.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {standingPosts,crossings} from '../src/living/folk-city.js';
import {sanctuaryPosts,gatePosts,archerPosts,placedSites} from '../src/living/folk-stages.js';
import {squarePeople,rampPeople} from '../src/living/square-life.js';
import {fieldPosts} from '../src/living/field-work.js';
import {southPosts} from '../src/living/south-posts.js';
import {footing,refuge} from '../src/living/footing.js';
import {cityPlan} from '../src/city/city-plan.js';
import {rimDistance} from '../src/data/summit-survey.js';
import {spots} from '../src/game/story-acts.js';
import {templeRope} from '../src/core/temple-rope.js';
import {erechtheionFrame,erechtheionPlan} from '../src/arch/erechtheion-plan.js';

const {world}=await prepareWorld(),hall=offlineMonument(()=>buildErechtheion());hall.updateMatrixWorld(true);
const crowd=buildAthensCrowds(null,{monuments:hall},{folk:true}),ground=crowd.walkableHeightAt,left=crowd.group.userData.folk;
const hit=(x,z,y,r,h=1.6)=>world.resolveCapsule(x,z,y,r,h),upper=(x,z)=>rimDistance(x,z).d<0;
const {local,world:at}=erechtheionFrame(),plan=erechtheionPlan();
const where=(x,z)=>{const [u,v]=local(x,z);return `${x.toFixed(1)}, ${z.toFixed(1)} (from the temple ${u.toFixed(1)} north, ${v.toFixed(1)} east)`};

const idle=left.heroes.filter(h=>!h.resident&&!h.stride).map(h=>({x:h.x,z:h.z,fixedY:h.fixedY,yaw:h.yaw,archIdx:h.hi??0}));
const posts=[...standingPosts([...left.standing,...idle]),...sanctuaryPosts(placedSites(cityPlan().sites)),...gatePosts({who:{}}),
  ...archerPosts(),...rampPeople(),...squarePeople(),...fieldPosts(),...southPosts()];
const placed=[],lost=[];let moved=0;
for(const g of posts)for(const m of g.people)if(upper(m.x,m.z)){
  const y=m.y??ground(m.x,m.z);
  let p=footing(m,y,hit,ground);
  if(!p){p=refuge(m,y,hit,ground,m.trusted?undefined:1.4);p?moved++:lost.push(m)}
  if(p)placed.push({...p,y:p.y??ground(p.x,p.z)});
  // Whoever goes round has several places and the ways between them.
  for(const s of m.round??[])placed.push({...s,y:ground(s.x,s.z)});
}
const named=left.heroes.filter(h=>h.resident&&upper(h.x,h.z)).map(h=>({x:h.x,z:h.z,y:h.fixedY??ground(h.x,h.z)}));
const story=Object.values(spots).filter(s=>typeof s[0]==='number'&&upper(...s)).map(([x,z])=>({x,z,y:ground(x,z)}));

test('everybody with a place on the hill stands clear of the stones and on the floor',()=>{
  assert(placed.length>60,placed.length+' people');
  // Three whose old places lie in a wall or a stone come back beside it.
  assert.equal(lost.length,0,lost.map(m=>where(m.x,m.z)).join('; '));assert(moved>=3,moved+' moved');
 assert(story.length>=3);
  for(const m of [...placed,...named,...story]){
    if(m.sit||m.lift||m.court)continue;
    const w=hit(m.x,m.z,m.y,.34);assert(!w.hitCount,`in ${w.hitTag} at ${where(m.x,m.z)}`);
    assert(Math.abs(ground(m.x,m.z)-m.y)<.12,`${(m.y-ground(m.x,m.z)).toFixed(2)} m over the floor at ${where(m.x,m.z)}`);
  }
});
test('a place inside a wall is left, and a place against one moves a step',()=>{
  const {court,north}=plan,y=hall.position.y+north.floor;
  const [x,z]=at(-court.half,-26);assert.equal(footing({x,z},y,hit),null);
  const [a,b]=at(-court.half+.45,-22),m=footing({x:a,z:b},y,hit);
  assert(m&&Math.hypot(m.x-a,m.z-b)>.05&&!hit(m.x,m.z,y,.34).hitCount);
});
test('the short cuts of the crowd over the hill lead past the walls',()=>{
  const cuts=crossings((x,z,r)=>hit(x,z,ground(x,z),r).hitCount>0).filter(c=>c.pts.some(p=>upper(...p))&&c.id!=='propylaea-ramp');
  assert(cuts.length>=10,cuts.length+' ways');
  for(const c of cuts)for(let k=1;k<c.pts.length;k++){
    const [a,b]=c.pts[k-1],[d,e]=c.pts[k],n=Math.ceil(Math.hypot(d-a,e-b)/.3);
    for(let j=0;j<=n;j++){const x=a+(d-a)*j/n,z=b+(e-b)*j/n;if(!upper(x,z))continue;const w=hit(x,z,ground(x,z),.30);assert(!w.hitCount,`${c.id} through ${w.hitTag} at ${where(x,z)}`)}
  }
});
test('from every place round the Erechtheion one can walk away, and every door leads somewhere',()=>{
  // Flood the ground from the terrace before the east front, over steps as high as the visitor climbs (two treads may lie between two cells).
  templeRope.set(true);   // the servant lets him in
  const s=.3,U0=-22,V0=-42,nu=130,nv=214,seen=new Uint8Array(nu*nv),height=new Float32Array(nu*nv).fill(NaN),open=new Uint8Array(nu*nv);
  const look=k=>{if(height[k]===height[k])return;const [x,z]=at(U0+(k%nu)*s,V0+Math.floor(k/nu)*s);height[k]=ground(x,z);open[k]=hit(x,z,height[k],.27).hitCount?0:1};
  const cell=(u,v)=>Math.round((u-U0)/s)+nu*Math.round((v-V0)/s),line=[cell(0,17)];seen[line[0]]=1;
  while(line.length){const k=line.pop(),i=k%nu,j=Math.floor(k/nu);look(k);
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=i+a,q=j+b;if(p<0||q<0||p>=nu||q>=nv)continue;const n=p+nu*q;if(seen[n])continue;look(n);
      if(open[n]&&Math.abs(height[n]-height[k])<=.45){seen[n]=1;line.push(n)}}}
  const reached=(u,v)=>{for(const a of [-1,0,1])for(const b of [-1,0,1]){const i=Math.round((u-U0)/s)+a,j=Math.round((v-V0)/s)+b;if(i>=0&&j>=0&&i<nu&&j<nv&&seen[i+nu*j])return true}return false};
  const {north,court,west,yard}=plan;
  for(const [name,u,v] of [['cella of Athena',0,2],['court on the north',9,-1],['north porch',9.6,-6.2],['room behind the west front',1.4,-9.6],
    ['head of the stair to the maidens',-3.8,west.front-.6],['court of Pandrosos',2.6,-20],['stoa',court.stoa.front-.9,court.gate+4],['Kekropion',-3.2,court.kekropion.z0+.9],
    ['passage north of the court',7.5,north.passage??-14.06],['terrace of the old temple',-9,-24]])assert(reached(u,v),'no way to the '+name);
  let n=0;for(const m of [...placed,...story]){const [u,v]=local(m.x,m.z);if(u<-20||u>15||v<-40||v>20)continue;n++;assert(reached(u,v),'no way out at '+where(m.x,m.z))}
  assert(n>10,n+' people round the temple');
});
