// Paired entry study for the 799 front and 720 oven rear. Read-only.
// node tools/landing-799.mjs [--live] [--map > /tmp/799.png]
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {crossesFootprint} from '../pipeline/narrow-passages.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {residentialPaths,routedLandings} from '../src/city/residential-paths.js';
import {Group,Mesh,Raycaster,Vector3,Matrix4} from 'three/webgpu';
import {addDoorsteps} from '../src/city/threshold-crafts.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const hash=name=>createHash('sha256').update(read(name)).digest('hex');
const {landings,obstacles}=await cityLayout();
const {stairTiers,stairBases,doorsteps}=prepareNeighborhoodPlan();
const proof=JSON.parse(read('docs/coordination/evidence/lane-returns.json'));
const old=proof.results.find(r=>r.index===799);
assert.equal(old.id,384);
const route=routedLandings.indexOf(720);
const shared=route<0?[]:residentialPaths[route].pts;
const join=old.to,next=[29.5,-702.5];
assert.deepEqual(join,[27.5,-701.5]);
const strict=process.argv.includes('--live');
const hypot=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const xz=b=>[b.x,b.z];
function frame([x,z],rot){
  const c=Math.cos(rot),s=Math.sin(rot);
  return {at:(u,v)=>[x+u*c+v*s,z-u*s+v*c],local:([a,b])=>[(a-x)*c-(b-z)*s,(a-x)*s+(b-z)*c]};
}
const input=[
  {id:799,head:[27.34763658000975,-699.4020304087791],n:4,h:79.29036186192803,width:1.72},
  {id:720,head:[25.503998553227717,-701.3681307988724],n:3,h:79.05017920924055,width:1.75698}
];
const live=[];
for(const {id,head,n,h,width} of input){
  const l=landings[id];
  const tier=stairTiers.find(t=>t.placements.some(p=>hypot(xz(p),head)<1e-5));
  const p=tier.placements.find(p=>hypot(xz(p),head)<1e-5);
  assert(Math.abs(p.y-h)<1e-5&&Math.abs(l.width-width)<1e-5);
  const F=frame(head,p.rotY);
  const run=(.36+(tier.nSteps-1)*.31)*p.scaleZ;
  const base=stairBases.find(b=>hypot([b.cx,b.cz],F.at(0,b.halfD))<1e-5&&Math.abs(b.rotY-p.rotY)<1e-5);
  assert(base);
  const shape=tier.geometry(true),pos=shape.attributes.position;
  let lip=-Infinity;
  for(let i=0;i<pos.count;i++)lip=Math.max(lip,pos.getZ(i)*p.scaleZ-run);
  shape.dispose();
  live.push({id,n:tier.nSteps,scaleZ:p.scaleZ,rise:p.scaleY*.185,run,lip,
    baseRun:base.halfD*2,foot:xz(l),footError:hypot(xz(l),F.at(0,run)),base});
  if(strict){
    assert.equal(tier.nSteps,n-1);
    assert(Math.abs(p.scaleZ-.83)<1e-6);
    assert(Math.abs(run-base.halfD*2)<1e-5&&live.at(-1).footError<1e-5);
    assert(lip<.00751);
  }
}
const same=(a,b)=>Math.abs(a.cx-b.cx)+Math.abs(a.cz-b.cz)+Math.abs(a.halfD-b.halfD)+Math.abs(a.halfW-b.halfW)<.00001;
const fixed=obstacles.filter(b=>!live.some(l=>same(l.base,b)));
assert.equal(obstacles.length-fixed.length,2);
const context=fixed.filter(b=>Math.hypot(b.cx-27,b.cz+701)<8+b.halfW+b.halfD);
function stair({id,head,n,h,width},adjusted){
  const scale=adjusted ? .83 : 1,N=adjusted?n-1:n,run=(.36+.31*(N-1))*scale;
  const rotY=landings[id].rotY,F=frame(head,rotY);
  const foot=F.at(0,run),samples=[[-.31,0],[0,0],[.31,0],[0,.18]].map(([u,v])=>atticaGround(...F.at(u,run+v)));
  // Full 7.5 mm envelope even with scaled geometry. Include the short return at the top.
  const halfD=(run+.0075+.1475)/2,[cx,cz]=F.at(0,run+.0075-halfD);
  const box={cx,cz,rotY,halfD,halfW:live.find(v=>v.id===id).base.halfW};
  return {id,N,head,h,width,run,foot,rotation:rotY,scale,going:.31*scale,
    riseToLow:(h-Math.min(...samples))/N,box,samples};
}
const existing=input.map(p=>stair(p,false)),model=input.map(p=>stair(p,true));
const {at,local}=frame(existing[0].foot,existing[0].rotation);
assert(hypot(existing[0].foot,old.from)<.001);
// The distance between a segment and a closed rectangle either vanishes,
// or occurs at a segment endpoint or a rectangle corner.
function gap(a,b,box){
  if(crossesFootprint(...a,...b,box,0))return 0;
  const {cx,cz,rotY,halfW:w,halfD:d}=box;
  const f=frame([cx,cz],rotY);
  const [x,z]=f.local(a),[u,v]=f.local(b),dx=u-x,dz=v-z;
  const point=(X,Z)=>Math.hypot(Math.max(0,Math.abs(X)-w),Math.max(0,Math.abs(Z)-d));
  let near=Math.min(point(x,z),point(u,v));
  for(const X of [-w,w])for(const Z of [-d,d]){
    const t=Math.max(0,Math.min(1,((X-x)*dx+(Z-z)*dz)/(dx*dx+dz*dz||1)));
    near=Math.min(near,Math.hypot(X-x-dx*t,Z-z-dz*t));
  }
  assert(!crossesFootprint(...a,...b,box,Math.max(0,near-1e-7)));
  assert(crossesFootprint(...a,...b,box,near+1e-7));
  return near;
}
function measure(points,pair=model){
  const legs=points.slice(1).map((b,i)=>[points[i],b]);
  const min=boxes=>Math.min(...legs.flatMap(([a,b])=>boxes.map(q=>gap(a,b,q))));
  const distances=[min([pair[0].box]),min([pair[1].box]),min(context)];
  let grade=0;
  for(const [a,b] of legs){
    const n=Math.ceil(hypot(a,b)/.01);
    let y=atticaGround(...a);
    for(let i=1;i<=n;i++){
      const h=atticaGround(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);
      grade=Math.max(grade,Math.abs(h-y)*n/hypot(a,b));y=h;
    }
  }
  return {points,r799:distances[0],r720:distances[1],others:distances[2],minimum:Math.min(...distances),grade};
}
const straight=measure([[26.327732,-700.488260],join]);
const turn=measure([[26.344844,-700.470035],[27.076083,-701.225210],join]);
const outward=measure([model[0].foot,turn.points[0]]);
const oven=measure([model[1].foot,join]);
const beyond=measure([join,next]);
const previous=measure([existing[0].foot,join],existing);
const through=measure(turn.points,existing);
const offset=measure([at(-.12,.188),turn.points[1],join]);
// Use the actual basket instance and both levels of stair geometry.
function woolSeat(){
  const item=doorsteps.find(p=>p.kind==='wool'&&hypot(xz(p),model[0].foot)<1);
  assert(item);
  const group=new Group();
  addDoorsteps(group,[item]);
  const mesh=group.children[0],M=new Matrix4(),v=new Vector3();
  mesh.getMatrixAt(0,M);
  const vertices=mesh.geometry.attributes.position;
  const samples=[],frame799=frame(input[0].head,model[0].rotation);
  let minU=Infinity,maxU=-Infinity;
  for(let i=0;i<vertices.count;i++){
    v.fromBufferAttribute(vertices,i).applyMatrix4(M);
    const [u]=frame799.local([v.x,v.z]);
    minU=Math.min(minU,u);maxU=Math.max(maxU,u);
    if(Math.abs(v.y-item.y)<.00002)samples.push(v.clone());
  }
  const tier=stairTiers.find(t=>t.placements.some(p=>hypot(xz(p),input[0].head)<1e-5));
  const s=tier.placements.find(p=>hypot(xz(p),input[0].head)<1e-5);
  const deviations=[];
  for(const close of [false,true]){
    const stairs=new Mesh(tier.geometry(close));
    stairs.scale.set(s.scaleX,s.scaleY,s.scaleZ);
    stairs.rotation.y=s.rotY;
    stairs.position.set(s.x,s.y,s.z);
    stairs.updateMatrixWorld();
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.05);
    for(const q of samples){
      ray.ray.origin.copy(q);ray.ray.origin.y+=.02;
      const hit=ray.intersectObject(stairs)[0];
      assert(hit);
      deviations.push(Math.abs(hit.point.y-q.y));
    }
    stairs.geometry.dispose();
  }
  mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
  assert(samples.length>=20&&Math.max(...deviations)<.0001&&minU>.54&&maxU<.86);
  return {checks:deviations.length,seatError:Math.max(...deviations),minU,maxU,
    basketToCheek:.86-maxU,extraClearanceAtMinus12:minU+.12-.64};
}
const basket=woolSeat();
const approach=measure([at(-.12,-.4766),offset.points[0]]);
const rearStart=oven.points[0];
const sideOfRear=([x,z])=>(x-rearStart[0])*(join[1]-rearStart[1])-(z-rearStart[1])*(join[0]-rearStart[0]);
assert([...approach.points,...offset.points.slice(0,-1)].every(p=>sideOfRear(p)<0));
assert(approach.r720>.64&&approach.others>.64);
for(const [i,t] of live.entries())if(strict){
  assert(Math.abs(t.rise-model[i].riseToLow)<1e-6&&t.rise<=.211);
  assert(hypot(model[i].foot,t.foot)<1e-6);
}
assert(straight.minimum>.54&&turn.minimum>.64);
assert(offset.minimum>.64);
assert(outward.r720>.64&&oven.r799>.54);
assert(previous.r720<.42&&through.minimum<.54);
const summary={
  mode:'In-memory planning study. No production edits or motion test.',
  hashes:Object.fromEntries(['src/city/athens_neighborhoods.js','src/city/residential-paths.js','src/city/access-doors.js','docs/coordination/evidence/lane-returns.json'].map(f=>[f,hash(f)])),
  live,route,shared:shared.slice(0,3),nearby:context.length,
  props:doorsteps.filter(b=>hypot(xz(b),existing[0].foot)<3),
  existing,model,previous,through,straight,turn,outward,oven,beyond,offset,approach,basket
};
if(!process.argv.includes('--map'))console.log(JSON.stringify(summary,(_,v)=>typeof v==='number'?+v.toFixed(8):v,2));

if(process.argv.includes('--map')){
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1660" height="1020" viewBox="0 0 1660 1020"><rect width="1660" height="1020" fill="#fbf9f3"/>';
  const ink='#233943',red='#a9361b',teal='#006859',ochre='#985c15';
  const txt=(x,y,t,n=21,c=ink,b=false,font='Helvetica Neue,Arial,sans-serif')=>svg+='<text x="'+x+'" y="'+y+'" style="font-family:'+font+'" font-size="'+n+'" font-weight="'+(b?'bold':'normal')+'" fill="'+c+'">'+t+'</text>';
  const path=(ps,c,w,alpha=1,dash='')=>svg+='<polyline points="'+ps.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+w+'" opacity="'+alpha+'" stroke-dasharray="'+(dash||'none')+'"/>';
  const fill=(ps,c,stroke='#746d61')=>svg+='<polygon points="'+ps.map(p=>p.join(',')).join(' ')+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="1.5"/>';
  const mark=([x,y],r,c,stroke='#fff')=>svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="2"/>';
  txt(43,49,'ATHENS    /    SKAMBONIDAI    /    SUMMER 406 BCE    /    MODEL STUDY',20,teal,true);
  txt(1362,49,'18 DEC 2026 UTC',20,ink,true);
  txt(43,111,'A turn between two entrances',50,ink,false,'Georgia,serif');
  txt(43,150,'The front of a household faces the rear of an oven workshop. Shortening the two flights opens space between their feet.',24);
  for(const [i,stairs] of [existing,model].entries()){
    const x=44+805*i,y=236,w=765,h=522,scale=146;
    const draw=p=>{const [a,b]=local(p);return [x+470+scale*a,y+270-scale*b]};
    txt(x,y-27,i?'Paired fit    /    1.08 m trial strip':'Original fit    /    direct probe',28,i?teal:red,true);
    svg+='<clipPath id="panel'+i+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath><g clip-path="url(#panel'+i+')"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#f0ece1"/>';
    for(const d of stairs){
      const f=frame(d.head,d.rotation);
      const rectangle=(s,t,p,q,color)=>fill([[s,p],[s,q],[t,q],[t,p]].map(z=>draw(f.at(...z))),color);
      const a=d.box.halfW;
      rectangle(-a,a,0,d.run+.0075,'#968a73');
      for(let j=0;j<d.N;j++){
        const back=j===0?0:(.36+(j-1)*.31)*d.scale;
        rectangle(-d.width/2,d.width/2,back,(.36+j*.31)*d.scale,j===0?'#bfb49e':j===1?'#d1c8b5':'#e4dbcb');
      }
    }
    const end=draw(join),a=draw(stairs[0].foot);
    path([end,draw(next)],'#8b8577',9);
    const ovenPath=[draw(stairs[1].foot),end];
    path(ovenPath,ochre,3,1,'8 6');
    for(const d of stairs)mark(draw(d.foot),6.5,ochre);
    if(i){
      const bend=offset.points.map(draw);
      path(bend,teal,1.08*scale,.23);
      const toe=draw(approach.points[0]);
      path([draw(at(-.12,-1.29)),toe,bend[0]],teal,3,1,'6 6');
      path(bend,teal,4);
      for(const p of bend)mark(p,6.5,teal);
      const p=draw(xz(summary.props[0]));
      mark(p,.123*scale,'#986125');
      txt(p[0]+61,p[1]+6,'Wool',18,ink,true);
    }else{
      path([a,end],red,.84*scale,.22);path([a,end],red,4);mark(a,6,red);mark(end,6,red);
    }
    txt(x+28,y+39,'720    /    rear',21,ink,true);
    txt(x+28,y+482,'799    /    front',21,ink,true);
    txt(x+29,y+205,'Shared 384',19,ink,true);
    path([[x+29,y+226],[end[0]-11,end[1]-7]],ink,1.4);
    path([[x+w-119,y+h-32],[x+w-46,y+h-32]],ink,3);
    txt(x+w-108,y+h-52,'0.5 m',17);
    svg+='</g>';
  }
  txt(44,803,'0.401 m to the facing stair',26,red,true);
  txt(44,843,'A 0.42 m radius walker overlaps the facing reservation.',22);
  txt(44,875,'Clean motion alone missed the risk at both cheeks.',22);
  txt(849,803,'0.657 m minimum radius at the bend',26,teal,true);
  txt(849,843,'Move 0.12 m across the tread to clear the basket.',22);
  txt(849,875,'The two centrelines meet only at the join.',22);
  txt(44,937,'Both plans face out from 799. Tan dashes trace the oven approach. The green band marks a proposed width on open ground.',21);
  txt(44,973,'Door positions stay fixed. This is a clearance test of the model. Historical use, ground contact and loaded passage remain open.',21);
  svg+='</svg>';
  process.stdout.write(execFileSync('rsvg-convert',[],{input:svg,maxBuffer:6000000}));
}
