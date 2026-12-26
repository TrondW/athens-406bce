// Audit current garden projections against the atlas landing register.
// node docs/coordination/evidence/garden-landing.mjs <garden JSON> <output SVG>
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {servicePath} from '../../../tools/household-routes.mjs';
import {carryRadius} from '../../../src/world/garden-carry.js';
import {prepareNeighborhoodPlan} from '../../../src/city/athens_neighborhoods.js';
import {loadAthensTerrain} from '../../../src/world/athens_heightfield.js';
import {offlineMonument} from '../../../pipeline/monument-models.mjs';
const {water,patches,decisions}=JSON.parse(readFileSync(process.argv[2]));
const {scene:{houses,life:{parcels,network}}}=JSON.parse(readFileSync('docs/Reconstruction.html','utf8').split('id="data">')[1].split('</script>')[0]);
// Clip against independently rounded atlas dimensions rather than reusing
// the scene's separating-axis test. The older reviewer used a zero-width ray.
function clip([x,z,w,d,rot],[a,b],p,pad=0){
  const c=Math.cos(rot),s=Math.sin(rot);
  let lo=0,hi=1;
  for(const [u,v,r] of [[c,-s,w+pad],[s,c,d+pad]]){
    const at=(a-x)*u+(b-z)*v,delta=(p.x-a)*u+(p.z-b)*v;
    if(!delta){if(Math.abs(at)>r)return 0;continue;}
    const i=(-r-at)/delta,j=(r-at)/delta;
    lo=Math.max(lo,Math.min(i,j));hi=Math.min(hi,Math.max(i,j));
  }
  return Math.max(0,hi-lo)*Math.hypot(p.x-a,p.z-b);
}
let matched=0,other=0,unresolved=0,clear=0;
for(const p of patches.filter(q=>q.screen)){
  const q=water[p.id];
  const i=parcels.findIndex(v=>v[2]==='well'&&v[15]===q.x.toFixed(3)+','+q.z.toFixed(3));
  const from=i<0?undefined:servicePath(network,i,0)[0];
  if(!from){unresolved++;assert.equal(p.screen.reason,'landing');continue;}
  assert.deepEqual(p.screen.from,from);
  matched++;
  if(houses.some((h,k)=>k!==i&&clip(h,from,p)>0)){
    other++;
    assert.equal(p.kind,'straw',p.seed);
  }
  if(p.kind==='tended'){
    clear++;
    assert(!houses.some(h=>clip(h,from,p,carryRadius)>0),p.seed);
  }
}
assert.deepEqual({matched,other,unresolved,clear},{matched:78,other:14,unresolved:3,clear:12});
const sample=patches.find(p=>p.seed==='garden/9603');
const house=houses[parcels.findIndex(p=>p[0]==='lot--6203--1147')];
const crossed=clip(house,sample.screen.from,sample);
const original=globalThis.fetch;
globalThis.fetch=async url=>new Response(readFileSync('.'+url));
await loadAthensTerrain();
globalThis.fetch=original;
const layout=offlineMonument(prepareNeighborhoodPlan);
const platforms=layout.basementSpots.map(({x,z,scaleX,scaleZ,rotY})=>[x,z,.518*scaleX,.518*scaleZ,rotY]);
const [x,z,w,d,rot]=platforms.find(([x,z])=>x===-620.327&&z===-114.664);
const c=Math.cos(rot),s=Math.sin(rot),[u,v]=sample.screen.from;
const gap=Math.hypot(Math.max(0,Math.abs((u-x)*c-(v-z)*s)-w),Math.max(0,Math.abs((u-x)*s+(v-z)*c)-d));
assert(gap>.42&&gap<carryRadius);
console.log({matched,other,unresolved,clear,crossed,gap,decisions});
if(!process.argv[3])process.exit(0);
const ink='#173b3b',sand='#efe9d8',red='#bc4827',green='#207152',paper='#f9f8f1';
let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 905" width="1440" height="905" font-family="Helvetica, Arial, sans-serif">';
const rect=(x,y,w,h,c)=>out+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const label=(x,y,t,n=18,col=ink,b=400)=>out+='<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+n+'" font-weight="'+b+'">'+t+'</text>';
const circle=([a,b],r,c,stroke='none')=>out+='<circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="2"/>';
const line=(p,q,color,width)=>out+='<path d="M'+p.join(' ')+'L'+q.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>';
rect(0,0,1440,905,paper);
label(46,46,'ATHENS    /    AUGUST 406 BCE    /    MODEL ACCESS',16,green,700);
label(1096,46,'17 DEC 2026    ·    NORTH UP',16,ink,600);
label(44,101,'Can a carrier reach the garden?',43,ink,700);
label(46,143,'The same water and slope assumptions gave 81 candidates. Only 12 clear the new test from a registered landing.',21);
for(const [j,[p,cx,cz,k]] of [[sample,-613,-110,22],[patches.find(p=>p.seed==='garden/10550'),-405,-600,21]].entries()){
  const left=46+j*696;
  const xy=([x,z])=>[left+325+(x-cx)*k,444+(z-cz)*k].map(v=>+v.toFixed(2));
  label(left,201,(j?'Garden 10550     /     Clear in plan':'Garden 9603     /     Blocked at the landing'),24,j?green:red,700);
  out+='<clipPath id="area'+j+'">';rect(left,223,650,442,sand);
  out+='</clipPath><g clip-path="url(#area'+j+')">';rect(left,223,650,442,sand);
  function parcel([x,z,w,h,r],fill){
    if(Math.hypot(x-cx,z-cz)>42)return;
    const c=Math.cos(r),s=Math.sin(r);
    const pts=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>xy([x+c*u+s*v,z-s*u+c*v]).join(',')).join(' ');
    out+='<polygon points="'+pts+'" fill="'+fill+'" stroke="#9a846a"/>';
  }
  for(const platform of platforms)parcel(platform,'#e4c797');
  for(const h of houses)parcel(h,'#c1af98');
  const first=xy(p.screen.from),last=xy([p.x,p.z]),colour=j?green:red;
  out+='<g opacity=".25">';line(first,last,colour,2*k*carryRadius);out+='</g>';
  line(first,last,colour,3);
  circle(last,8,colour,paper);
  circle(first,carryRadius*k,paper,colour);
  circle(first,.42*k,colour);
  label(first[0]-34,first[1]-25,'Landing',17,ink,700);
  label(last[0]-30,last[1]-18,'Patch',17,ink,700);
  rect(left+15,621,134,33,paper);rect(left+23,637,3*k,3,ink);label(left+104,643,'3 m',15);
  out+='</g>';
}
rect(46,691,28,18,'#c1af98');label(84,707,'Building');
rect(210,691,28,18,'#e4c797');label(248,707,'Platform');
circle([432,700],13,paper,red);circle([432,700],8.5,red);
label(458,707,'0.42 m walker and 0.64 m allowance with jar');
label(46,764,'The platform leaves '+(gap*100).toFixed(1)+' cm at the start. Even a detour',21,ink,600);
label(46,796,'from this point fails the 64 cm carrying test.',21);
label(742,764,'A clear line still needs a walking check.',21,ink,600);
label(742,796,'The diagram does not establish access rights or water supply.',19);
rect(46,832,1346,1,'#c2bda7');
label(46,871,'Model footprints and planning margins only. Sources    /    GARDEN_DRYNESS.md    ·    GARDEN-CARRY-REVIEW.md    ·    garden-landing.mjs',16);
writeFileSync(process.argv[3],out+'</svg>\n');
