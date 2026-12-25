// Finds the land of every farmhouse outside the wall (src/world/farmstead-plan.js):
// where its track runs to the next road, and where its threshing floor, kitchen
// plot, pen, firewood, dung heap, fields and trees stand. It asks the finished
// city, so nothing lands in a house, a wall, a road, a river or a tree.
//   node tools/farmsteads.mjs          writes src/data/farmsteads.js
//   node tools/farmsteads.mjs --check  exits 1 if the farms have changed since
// Run after a change to the farmhouses (tools/farm-places.mjs), the roads or the places outside the wall,
// and then tools/tree-room.mjs. Takes a minute.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const file=fileURLToPath(new URL('../src/data/farmsteads.js',import.meta.url)),check=process.argv.includes('--check'),old=readFileSync(file,'utf8');
// The city is asked as it is without them.
globalThis.__withoutFarmsteads=true;
const warn=console.warn;console.warn=()=>{};
const {buildCity}=await import('../test/support/city-rig.mjs');
const {world,soil}=await buildCity({trees:true});
const {atticaGround}=await import('../src/world/attica-ground.js'),{buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');
const {isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad,ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent}=await import('../src/city/athens_master_plan.js');
const {plantingClearance}=await import('../src/world/house-clearance.js'),{fieldAt}=await import('../src/data/reserved-ground.js'),{touchesBurialPlot}=await import('../src/city/kerameikos-plots.js');
const {lyceumLocal}=await import('../src/city/lyceum-plan.js'),{fields:wayside,fieldLocal}=await import('../src/world/wayside-plan.js'),{nearFieldPath}=await import('../src/city/field-paths.js');
const {ATTIC_RIVERS,waterDistance}=await import('../src/geo/attic-waters.js'),{cityPlan}=await import('../src/city/city-plan.js'),{RNG}=await import('../src/core/rng.js');
const {farmGroundTaken}=await import('../src/city/farm-ground.js');
const {HOUSE,SIZES}=await import('../src/world/farmstead-plan.js');
console.warn=warn;
const layout=buildAthensNeighborhoods({layoutOnly:true}),vacant=plantingClearance(),ground=(x,z)=>atticaGround(x,z,soil);
const hyp=Math.hypot,round=(x,n=2)=>+x.toFixed(n),heart=[-100,-160];
const farms=layout.farms.map(f=>({id:f.id,x:f.x,z:f.z,yaw:Math.atan2(Math.sin(f.rotY),Math.cos(f.rotY)),sx:f.scaleX,sz:f.scaleZ})),P=(f,u,v)=>{const c=Math.cos(f.yaw),s=Math.sin(f.yaw);return [f.x+c*u+s*v,f.z-s*u+c*v]},Q=(f,x,z)=>{const a=x-f.x,b=z-f.z,c=Math.cos(f.yaw),s=Math.sin(f.yaw);return [c*a-s*b,s*a+c*b]};
const box=(u,v,w,d)=>{const a=Math.abs(u)-w,b=Math.abs(v)-d;return hyp(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))};
/** Ground that belongs to nobody and holds nothing. Without `bare`, houses of the farms count too. */
function open(x,z,r){
  if(isCivicOrWaterExcluded(x,z,r-8)||waterDistance(x,z)<r+6||touchesBurialPlot(x,z,r)||nearFieldPath(x,z,r+.5)||fieldAt(x,z,r+1))return false;
  // Three metres round everyone and everything of the story, and the precincts stay open.
  if(farmGroundTaken(x,z,r,false))return false;
  for(const s of cityPlan().sites)if(hyp(x-s.x,z-s.z)<hyp(s.w,s.d)+r+2)return false;
  for(const f of wayside){const [u,v]=fieldLocal(f,x,z);if(Math.abs(u)<f.w/2+r+1&&Math.abs(v)<f.d/2+r+1)return false}
  {const [u,v]=lyceumLocal(x,z);if(u>-34-r&&u<205+r&&v>-48-r&&v<58+r)return false}
  if(!vacant(x,z,r))return false;
  const y=ground(x,z);if(!Number.isFinite(y)||y<2)return false;
  return !world.resolveCapsule(x,z,y+.05,r,1.6).hitCount;
}
const slope=(x,z,e=3)=>hyp(ground(x+e,z)-ground(x-e,z),ground(x,z+e)-ground(x,z-e))/(2*e);

// ---- Deserted farms: every third one towards Dekeleia, and here and there far out.
for(const f of farms){const r=hyp(f.x-heart[0],f.z-heart[1]),luck=new RNG('deserted/'+f.id).random();f.waste=luck<(f.z<-900?.38:r>1250?.30:r>1100?.12:0)}

// ---- Tracks: the cheapest way over open ground to a road or to a track that is already there.
const G=4,LO=-1700,N=Math.ceil(3420/G),cell=(i,j)=>i*N+j,mid=k=>[LO+(Math.floor(k/N)+.5)*G,LO+(k%N+.5)*G],toCell=(x,z)=>cell(Math.floor((x-LO)/G),Math.floor((z-LO)/G));
const cost=new Float32Array(N*N).fill(-1),price=k=>{
  if(cost[k]>=0)return cost[k];
  const [x,z]=mid(k),road=queryNearestRoad(x,z).clearance;let c=Infinity;
  if(road<.6)c=isInsideThemistocleanWall(x,z)?Infinity:1;
  else if(!isInsideThemistocleanWall(x,z)&&(open(x,z,1.9)||road<3&&open(x,z,.4)))c=1+34*Math.max(0,slope(x,z)-.03);
  for(const f of farms)if(c<Infinity){const [u,v]=Q(f,x,z);if(box(u,v-2.5*f.sz,HOUSE.yard*f.sx+1.9,9.6*f.sz+1.6)<0)c=Infinity}
  return cost[k]=c;
};
const steps=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if((i||j)&&Math.abs(i)+Math.abs(j)!==4&&!(i%2===0&&j%2===0))steps.push([i,j,hyp(i,j)*G]);
const dist=new Float64Array(N*N).fill(Infinity),from=new Int32Array(N*N).fill(-1);
const heap=[],up=(d,k)=>{let i=heap.push([d,k])-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},down=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let a=2*i+1;if(a>=heap.length)break;if(a+1<heap.length&&heap[a+1][0]<heap[a][0])a++;if(heap[i][0]<=heap[a][0])break;[heap[a],heap[i]]=[heap[i],heap[a]];i=a}}return top};
const spread=()=>{while(heap.length){const [d,k]=down();if(d>dist[k])continue;const i=Math.floor(k/N),j=k%N;
  for(const [a,b,l] of steps){const p=i+a,q=j+b;if(p<1||q<1||p>=N-1||q>=N-1)continue;const n=cell(p,q),c=price(n);if(c===Infinity)continue;
    if(Math.abs(a)+Math.abs(b)===3&&(price(cell(i+Math.sign(a),j+Math.sign(b)))===Infinity))continue;
    const e=d+l*c;if(e<dist[n]-1e-9){dist[n]=e;from[n]=k;up(e,n)}}}};
const gate=(f,out=0)=>P(f,HOUSE.doorX*f.sx,HOUSE.front*f.sz+1.2+out),roads=[];

// ---- A road out of a gate goes on into the country as a cart track until the land hides it.
const onward=[];
for(const road of ANCIENT_ROADS){
  const end=road.pts.at(-1),before=road.pts.at(-2);
  if(road.interurban||road.id==='itonian_road'||isInsideThemistocleanWall(...end)||Math.max(...end.map(Math.abs))>1400||ANCIENT_ROADS.some(o=>o!==road&&distToPolylineWithTangent(...end,o.pts,false).dist<o.width))continue;
  const l=hyp(end[0]-before[0],end[1]-before[1]),out=[(end[0]-before[0])/l,(end[1]-before[1])/l],eye=ground(...end)+1.7;
  dist.fill(Infinity);from.fill(-1);heap.length=0;
  for(const e of [2,5,8,14,20]){const k=toCell(end[0]+out[0]*e,end[1]+out[1]*e);if(price(k)<Infinity){dist[k]=0;up(0,k)}}
  spread();
  let best=null;
  for(const narrow of [.72,.2])for(let k=0;k<N*N&&!(best&&narrow<.7);k++){
    if(dist[k]===Infinity)continue;const [x,z]=mid(k),dx=x-end[0],dz=z-end[1],r=hyp(dx,dz),ahead=(dx*out[0]+dz*out[1])/r;
    if(r<230||r>560||ahead<narrow)continue;
    const top=ground(x,z)+1.2;let hill=-9;for(let t=.1;t<.96;t+=.03)hill=Math.max(hill,ground(end[0]+dx*t,end[1]+dz*t)-(eye+(top-eye)*t));
    const c=dist[k]+500*(1-ahead)+(hill>.4?0:900-1.6*r);if(!best||c<best.c)best={k,c,hidden:hill>.4,r};
  }
  if(!best){console.log('no way on:',road.id,dist.reduce((n,d)=>n+(d<Infinity),0),[0,4,8,12,20].map(e=>price(toCell(end[0]+out[0]*e,end[1]+out[1]*e))).join());continue}
  const way=[];for(let k=best.k;k>=0;k=from[k])way.push(k);
  const t={f:{id:road.id},line:way.map(mid),way,use:9,start:null,tail:[[end[0]+out[0]*2,end[1]+out[1]*2],[end[0]-out[0]*7,end[1]-out[1]*7]]};
  onward.push(t);roads.push(t);console.log('goes on:',road.id,best.r.toFixed(0)+' m',best.hidden?'behind a hill':'in the open');
}
dist.fill(Infinity);from.fill(-1);heap.length=0;
for(const t of onward)for(const k of t.way){dist[k]=0;up(0,k)}
for(let k=0;k<N*N;k++){const [x,z]=mid(k),r=queryNearestRoad(x,z);if(r.clearance<.6&&r.road.id!=='piraeus_highway'&&!isInsideThemistocleanWall(x,z)){dist[k]=0;up(0,k)}}
spread();
const left=new Set(farms);let alone=0;
const goal=f=>{let best=null;for(const e of [4,6,8,10])for(const a of [0,-3,3,-6,6]){const [x,z]=P(f,HOUSE.doorX*f.sx+a,HOUSE.front*f.sz+1.2+e),k=toCell(x,z);if(price(k)<Infinity&&dist[k]<Infinity&&(!best||dist[k]+4*Math.abs(a)<best.d))best={k,d:dist[k]+4*Math.abs(a)}}return best};
while(left.size){
  let next=null,far=Infinity,to=null;for(const f of left){const g=goal(f);if(g&&g.d<far){far=g.d;next=f;to=g.k}}
  if(!next)break;left.delete(next);
  const way=[];for(let k=to;k>=0;k=from[k])way.push(k);
  const line=way.map(mid),end=line.at(-1),r=queryNearestRoad(...end);
  // On to the very edge of the road.
  if(r.clearance>-1&&r.clearance<4){const side=distToPolylineWithTangent(...end,r.road.pts),n=[-side.tz,side.tx],s=queryNearestRoad(end[0]+n[0],end[1]+n[1]).dist<r.dist?1:-1;line.push([end[0]+s*n[0]*(r.clearance+.7),end[1]+s*n[1]*(r.clearance+.7)])}
  roads.push({f:next,line,way,use:1});next.road=roads.at(-1);
  for(const k of way){dist[k]=0;from[k]=-1;up(0,k)}
  spread();
}
for(const f of left)alone++;
// Straighten what the squares made crooked, without cutting a corner of anything.
const clear=(a,b)=>{const n=Math.ceil(hyp(b[0]-a[0],b[1]-a[1])/1.5);let s=0;for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,k=toCell(x,z);if(price(k)===Infinity)return Infinity;s+=price(k)}return s/(n+1)*hyp(b[0]-a[0],b[1]-a[1])};
for(const r of roads){
  let best=null;
  // As straight and round as the ground allows: squarer where a corner would be cut.
  for(const [reach,rounds] of [[9,2],[4,2],[4,1],[1,1],[1,0]]){const pts=draw(r,reach,rounds),n=blocked(pts);if(!best||n<best.n)best={pts,n};if(!n)break}
  r.pts=best.pts;if(best.n)console.log('narrow:',r.f.id,best.n,best.pts.filter(p=>blocked([p,p])).slice(0,3).map(p=>p.map(c=>c.toFixed(0)).join()).join(' '));
}
function blocked(pts){let n=0;for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],m=Math.max(1,Math.ceil(hyp(c-a,d-b)/.8));for(let k=0;k<=m;k++){const x=a+(c-a)*k/m,z=b+(d-b)*k/m;if(world.resolveCapsule(x,z,ground(x,z)+.05,.5,1.6).hitCount||waterDistance(x,z)<2)n++}}return n}
function draw(r,reach,rounds){
  let pts=r.tail?[]:[gate(r.f,-.6),gate(r.f,2.2)],i=0;const l=r.line;r.into=null;
  while(i<l.length-1){let j=Math.min(l.length-1,i+reach);for(;j>i+1;j--){let s=0;for(let k=i;k<j;k++)s+=clear(l[k],l[k+1]);if(clear(l[i],l[j])<=s*1.02+.1)break}pts.push(l[i]);i=j}
  pts.push(l.at(-1));
  if(r.tail)pts.push(...r.tail);else
  // A way that joins another ends on its line as that was drawn, not on the squares it was found by.
  if(queryNearestRoad(...pts.at(-1)).clearance>=1.5){
    const [x,z]=pts.at(-1);let best=null,d=14;
    for(const o of roads){if(o===r||!o.pts)break;for(let k=1;k<o.pts.length;k++){const [a,b]=o.pts[k-1],[c,e]=o.pts[k],p=c-a,q=e-b,t=Math.max(0,Math.min(1,((x-a)*p+(z-b)*q)/(p*p+q*q||1))),m=[a+p*t,b+q*t],h=hyp(x-m[0],z-m[1]);if(h<d){d=h;best=m;r.into=o}}}
    if(best){while(pts.length>3&&hyp(pts.at(-1)[0]-best[0],pts.at(-1)[1]-best[1])<5)pts.pop();pts.push(best)}
  }
  for(let n=0;n<rounds;n++){const q=[pts[0]];for(let k=0;k<pts.length-1;k++){const [a,b]=[pts[k],pts[k+1]];if(k)q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25]);if(k<pts.length-2)q.push([a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}q.push(pts.at(-1));pts=q}
  return pts.filter((p,k)=>!k||k===pts.length-1||hyp(p[0]-pts[k-1][0],p[1]-pts[k-1][1])>.8);
}
// A way that others join is a cart road.
for(const r of roads){let o=r.into,n=0;while(o&&n++<40){o.use++;o=o.into}}
const segs=roads.flatMap(r=>r.pts.slice(1).map((p,i)=>[r.pts[i],p,r]));
const track=(x,z,r)=>segs.some(([[a,b],[c,d]])=>{if(Math.min(a,c)-r>x||Math.max(a,c)+r<x||Math.min(b,d)-r>z||Math.max(b,d)+r<z)return false;const p=c-a,q=d-b,t=Math.max(0,Math.min(1,((x-a)*p+(z-b)*q)/(p*p+q*q||1)));return hyp(x-a-p*t,z-b-q*t)<r});

// ---- What stands on the land.
const taken=[];
const room=(use,x,z,yaw,w,d,m)=>{
  const o={x,z,yaw},nu=Math.max(1,Math.ceil(w/1.7)),nv=Math.max(1,Math.ceil(d/1.7));
  for(const t of taken)if(hyp(t.x-x,t.z-z)<t.r+hyp(w,d)+m){for(let i=-nu;i<=nu;i++)for(let j=-nv;j<=nv;j++){const [u,v]=Q(t,...P(o,i/nu*w,j/nv*d));if(box(u,v,t.w,t.d)<m)return false}for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]){const [u,v]=Q(o,...P(t,a*t.w,b*t.d));if(box(u,v,w,d)<m)return false}}
  for(let i=-nu;i<=nu;i++)for(let j=-nv;j<=nv;j++){const [X,Z]=P(o,i/nu*w,j/nv*d);if(isInsideThemistocleanWall(X,Z)||!open(X,Z,.7)||track(X,Z,1.9)||farmGroundTaken(X,Z,1.9))return false}
  return true;
};
const lean=(x,z,yaw,w,d)=>{const o={x,z,yaw},h=[[0,0],[-w,0],[w,0],[0,-d],[0,d],[-w,-d],[w,d],[-w,d],[w,-d]].map(([u,v])=>ground(...P(o,u,v)));return Math.max(...h)-Math.min(...h)};
const near=(f,use,list,steepest,m=.8)=>{
  const [w,d]=SIZES[use]??[1.5,1.5];let best=null;
  for(const [u,v,turn=0,W=w,D=d,why=0] of list){const [x,z]=P(f,u,v),yaw=f.yaw+turn,s=lean(x,z,yaw,W,D)/hyp(2*W,2*D);if(s>steepest)continue;const c=why+90*s;if(best&&c>=best.c)continue;if(room(use,x,z,yaw,W,D,m))best={c,x,z,yaw,w:W,d:D}}
  if(best){taken.push({...best,r:hyp(best.w,best.d)});f.parts.push([use,round(best.x),round(best.z),round(Math.atan2(Math.sin(best.yaw),Math.cos(best.yaw)),3)])}
  return best;
};
for(const f of farms){f.parts=[];const v0=(HOUSE.front*f.sz-HOUSE.d*f.sz)/2+.0;taken.push({...((p=>({x:p[0],z:p[1]}))(P(f,0,v0))),yaw:f.yaw,w:HOUSE.yard*f.sx+.6,d:(HOUSE.front+HOUSE.d)*f.sz/2+1.6,r:hyp(HOUSE.yard*f.sx+.6,(HOUSE.front+HOUSE.d)*f.sz/2+1.6)})}
farms.forEach((f,n)=>{
  const r=new RNG('farmstead/'+f.id),W=HOUSE.yard*f.sx,B=-HOUSE.d*f.sz,F=HOUSE.front*f.sz,side=r.chance(.5)?1:-1,beside=(w,d,far,vs)=>[side,-side].flatMap((s,k)=>vs.flatMap(v=>[0,1.5,3,5,8].filter(e=>e<=far).map(e=>[s*(W+w+1.4+e),v,s>0?-Math.PI/2:Math.PI/2,w,d,2*k+e*.6]))),
    behind=(w,d,far)=>[-1,0,1].flatMap(k=>[0,2,4,7].filter(e=>e<=far).map(e=>[k*(W-w),B-3.6-d-e,k?0:Math.PI,w,d,e*.6]));
  f.tone=r.random();
  if(f.waste){near(f,'dump',[...beside(...SIZES.dump,5,[2,6]),...behind(...SIZES.dump,4)],.16);
    for(let i=0;i<3+n%3;i++){const list=[];for(let k=0;k<14;k++){const a=r.range(0,6.283),d=r.range(15,30);list.push([Math.sin(a)*d,Math.cos(a)*d,0,1.4,1.4,r.random()])}const at=near(f,'stump',list,.3);if(at)Object.assign(taken.at(-1),{w:3,d:3,r:4.3})}
    return}
  // Kitchen plot and pen lie against the yard, firewood and dung behind the house.
  near(f,'garden',[...beside(4.8,3.6,8,[4,7,0,-3]).map(l=>[l[0]-Math.sign(l[0])*1.2,...l.slice(1)]),...behind(4.8,3.6,7).map(l=>[...l.slice(0,5),l[5]+3])],.13);
  near(f,'pen',[...beside(3.6,2.7,8,[6,2,-2,9]),...behind(3.6,2.7,7)],.15);
  near(f,'wood',[...behind(2,1.3,2),...beside(2,1.3,3,[-3,0])],.2,.5);
  near(f,'dump',[...beside(2.1,1.6,8,[9,4,-4]),...behind(2.1,1.6,7)],.2,.6);
  if(n%4===1)near(f,'hives',[...beside(1.9,.9,8,[8,3,-5]),...behind(1.9,.9,7)],.2,.6);
  {const list=[];for(let k=0;k<40;k++){const a=k*2.4,d=20+.42*k;list.push([Math.sin(a)*d,Math.cos(a)*d,0,6.4,6.4,.10*k])}
    const at=near(f,'floor',list,.075);
    // The straw is stacked beside it, away from the house.
    if(at){const [u,v]=Q(f,at.x,at.z),a=Math.atan2(u,v),s=[];for(const e of [0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6])s.push([u+Math.sin(a+e)*9.6,v+Math.cos(a+e)*9.6,e,2.1,2.1,Math.abs(e)]);near(f,'straw',s,.2,.3)}}
  // Two fields, long side to the track or across it.
  const crops=f.tone<.40?['vines','stubble']:f.tone<.72?['stubble','fallow']:['vines','fallow'];
  for(const crop of crops)for(const [w,d] of [[17,9.5],[13,8],[10,6.5]]){
    const list=[];for(let k=0;k<54;k++){const a=k*2.4+(n%5),e=21+.42*k;for(const t of [0,Math.PI/2])list.push([Math.sin(a)*e,Math.cos(a)*e,t,w,d,.12*k+r.random()])}
    const at=near(f,crop,list,.12,1.5);if(at){const p=f.parts.at(-1);p.push(round(at.w,1),round(at.d,1),n%3);break}
  }
  // A fig by the kitchen, olives by the yard, one more fruit tree.
  for(const [kind,wide] of [['fig',2.7],['olive',3],['olive',3],[n%2?'pear':'almond',2.6]]){
    const list=[];for(let k=0;k<30;k++){const a=k*2.4+f.x,e=12.5+.5*k;list.push([Math.sin(a)*e,2+Math.cos(a)*e,0,wide,wide,.2*k])}
    if(near(f,kind,list,.3,.3))f.parts.at(-1).splice(3,1,0,round(r.range(.72,1.02)));
  }
});
const text=`// Written by tools/farmsteads.mjs: the land of every farmhouse outside the wall.
// src/world/farmstead-plan.js reads it and says what the words mean.
/** [house, x, z, yaw, wide, deep, deserted, [[use, x, z, yaw, half width, half depth, kind], ...]] */
export const farms=globalThis.__withoutFarmsteads?[]:[
${farms.map(f=>'  '+JSON.stringify([f.id,round(f.x),round(f.z),round(f.yaw,3),round(f.sx,3),round(f.sz,3),f.waste?1:0,f.parts])).join(',\n')}
];
/** [metres wide, ...points from the gate to the road] */
export const tracks=globalThis.__withoutFarmsteads?[]:[
${roads.filter(r=>!r.tail).map(r=>'  '+JSON.stringify([r.f.waste&&r.use<2?1.1:r.use>2?2.5:r.use>1?2.2:1.8,...r.pts.map(p=>p.map(c=>round(c)))])).join(',\n')}
];
/** [road, its width, ...points from the country to where its kerbs and gravel end] */
export const onward=globalThis.__withoutFarmsteads?[]:[
${onward.map(r=>'  '+JSON.stringify([r.f.id,ANCIENT_ROADS.find(o=>o.id===r.f.id).width,...r.pts.map(p=>p.map(c=>round(c)))])).join(',\n')}
];
`;
const count={};for(const f of farms)for(const [u] of f.parts)count[u]=(count[u]??0)+1;
console.log(farms.length,'farms,',farms.filter(f=>f.waste).length,'deserted,',alone,'without a way;',Math.round(segs.reduce((s,[a,b])=>s+hyp(a[0]-b[0],a[1]-b[1]),0)),'m of track;',JSON.stringify(count));
if(left.size)console.log('no way:',[...left].map(f=>f.id).join(' '));
if(check){if(text!==old){console.error('The farms have changed. Run node tools/farmsteads.mjs');process.exit(1)}}
else writeFileSync(file,text);
