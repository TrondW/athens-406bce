import test from 'node:test';
import assert from 'node:assert/strict';
import {pictureRooms,pictureFloors,pictureLevel,pictureLevels,onBorder} from '../src/city/picture-rooms.js';
import {pebbleSizes} from '../src/data/pebbles/index.js';
import {diningRooms} from '../src/city/dining-rooms.js';
import {homeFittings} from '../src/city/home-plans.js';
import {northGoods,northHouses} from '../src/city/areopagus-block.js';
import {fittedPlots,roomDoors} from '../src/city/quarter-rooms.js';
import {zPlan} from '../src/city/kerameikos-z-plan.js';
import {zGoods} from '../src/city/kerameikos-z.js';
import {banquet,couchPlan} from '../src/city/banquet.js';
import {FloorWork,box,inRoom,inset} from '../src/arch/floor-work.js';
import {floorSet,grandSets} from '../src/city/floor-sets.js';
import {WovenGoods,covers,pillows,hangings,cloaks} from '../src/arch/woven-goods.js';
import {weaves} from '../src/data/textiles/household-weaves.js';
import {walkPlatform} from '../src/city/palaistra-floors.js';

function check(geometry,name,facing=true){
  const p=geometry.attributes.position,n=geometry.attributes.normal,at=i=>[p.getX(i),p.getY(i),p.getZ(i)];
  assert.ok(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite),name);
  if(facing)for(let i=0;i<p.count;i+=3){
    const [a,b,c]=[at(i),at(i+1),at(i+2)],u=b.map((q,k)=>q-a[k]),w=c.map((q,k)=>q-a[k]);
    const d=(u[1]*w[2]-u[2]*w[1])*n.getX(i)+(u[2]*w[0]-u[0]*w[2])*n.getY(i)+(u[0]*w[1]-u[1]*w[0])*n.getZ(i);
    assert.ok(d>-1e-9,name+' triangle '+i/3+' looks away');
  }
}
const rooms=Object.entries(pictureRooms).flatMap(([id,list])=>list.map((r,i)=>({id,r,i})));
const level=()=>.078;
test('a picture floor lies level above sloping clay and its stones keep clear of the platform',()=>{
  const clay=(x,z)=>.078+.03*x-.02*z;
  for(const {id,r,i} of rooms){
    if(r.walk)continue;
    const levels=pictureLevels(id,clay);for(const m of pictureFloors(id,levels))check(m.geometry,m.name);
    if(!r.picture)continue;
    const turned=Math.abs(Math.sin(r.picture.turn??0))>.5,[a,b]=pebbleSizes[r.picture.file],[w,d]=turned?[b,a]:[a,b],[x,z]=r.picture.at;
    for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
      const px=x+u*w*.995,pz=z+v*d*.995;
      assert.ok(inRoom(r.poly,px,pz),`${id}: ${r.picture.file} leaves the room`);
      assert.ok(!onBorder(r,px,pz),`${id}: ${r.picture.file} runs under the platform`);
      assert.ok(Math.abs(pictureLevel(id,levels,px,pz)-levels[i]-.006)<1e-9);
      assert.ok(clay(px,pz)<levels[i]-.01);
    }
  }
});
// Nothing of the bed may show: the floor reaches every wall.
test('the finished floors reach from wall to wall',()=>{
  const covered=(meshes,x,z)=>meshes.some(({geometry:g})=>{const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i+=3){if(n.getY(i)<.5)continue;const q=[0,1,2].map(k=>[p.getX(i+k),p.getZ(i+k)]);let s=0,neg=false,pos=false;
      for(let k=0;k<3;k++){const [a,b]=q[k],[c,d]=q[(k+1)%3];s=(c-a)*(z-b)-(d-b)*(x-a);if(s<-1e-7)neg=true;if(s>1e-7)pos=true}if(!(neg&&pos))return true}return false});
  for(const {id,r} of rooms){
    const meshes=pictureFloors(id,pictureLevels(id,level));
    if(r.walk){for(const [l,n,e,s] of r.walk.parts)for(let u=.01;u<1;u+=.049)for(let v=.01;v<1;v+=.049){const x=l+(e-l)*u,z=n+(s-n)*v,[a,b,c,d]=r.walk.open;if(x>a&&x<c&&z>b&&z<d)continue;assert.ok(covered(meshes,x,z),`${id}: bare ground at ${x.toFixed(2)}, ${z.toFixed(2)}`)}continue}
    const xs=r.poly.map(p=>p[0]),zs=r.poly.map(p=>p[1]),l=Math.min(...xs),n=Math.min(...zs),e=Math.max(...xs),s=Math.max(...zs),near=inset(r.poly,.004);
    for(let u=.002;u<=1;u+=.0499)for(let v=.002;v<=1;v+=.0499){const x=l+(e-l)*u,z=n+(s-n)*v;if(inRoom(near,x,z))assert.ok(covered(meshes,x,z),`${id}: bare ground at ${x.toFixed(2)}, ${z.toFixed(2)}`)}
  }
});
// Every dining room, with a picture or without: couches end to end, one way
// round, off the doors, off each other, on the platform where there is one.
test('a dining room is set as one',()=>{
  const all=[...rooms.filter(({r})=>r.seats).map(({id,r})=>[id,r]),...Object.entries(diningRooms)];assert.ok(all.length>=9);
  for(const [id,r] of all){
    const list=banquet(r),beds=list.filter(g=>g[0]==='banquet'),tables=list.filter(g=>g[0]==='repast');
    assert.ok(beds.length>=3,id+' has '+beds.length+' couches');assert.equal(tables.length,beds.length);assert.ok(list.some(g=>g[0]==='mixing'),id+' has no wine');
    const plan=couchPlan(r.poly,r.doors,{seats:r.seats??1,most:r.most});
    const foot=(c,u,v)=>[c.x+u*Math.cos(c.turn)+v*Math.sin(c.turn),c.z-u*Math.sin(c.turn)+v*Math.cos(c.turn)];
    const quad=(c,k=1)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>foot(c,u*.92*c.scale*k,v*.40*k));
    for(const [i,c] of plan.entries()){
      for(const q of quad(c)){assert.ok(inRoom(inset(r.poly,-.03),...q),`${id}: couch ${i} stands in the wall`);if(r.seats)assert.ok(onBorder(r,...q.map((v,k)=>v+([c.x,c.z][k]-v)*.12)),`${id}: couch ${i} leaves the platform`)}
      for(const o of plan.slice(i+1))for(let u=-.9;u<=.9;u+=.3)for(const v of [-.9,0,.9])assert.ok(!inRoom(quad(o,.98),...foot(c,u*.92*c.scale,v*.40)),`${id}: couches ${i} and ${plan.indexOf(o)} overlap`);
      for(const d of r.doors){const a=r.poly[d.edge],b=r.poly[(d.edge+1)%r.poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),e=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-e[1],e[0]];
        for(const s of [-.4,0,.4])for(const o of [.1,.4,.8])assert.ok(!inRoom(quad(c),a[0]+e[0]*(d.s+s*d.w)+n[0]*o,a[1]+e[1]*(d.s+s*d.w)+n[1]*o),`${id}: couch ${i} bars the door`)}
    }
  }
  for(const [id,r] of Object.entries(diningRooms)){const home=id==='east-z2'?zGoods:id.startsWith('agora-north')?northGoods[['nw','ne','sw','se'].indexOf(id.slice(-2))]:homeFittings[id];
    const inside=home.items.filter(([,x,z])=>inRoom(r.poly,x,z));assert.ok(!inside.some(([k])=>k==='kline'),id+' still has beds');assert.ok(inside.filter(([k])=>k==='banquet').length>=3,id)}
});
// The couches keep off the doors that the table of rooms names, so these must be the doors of the house.
test('a dining room knows the doors of its house',()=>{
  const ofBlock=h=>h.partitions.filter(q=>q[4]).map(([x,z,u,,s])=>({at:x===u?[x,s]:[s,z]}));
  for(const [id,r] of Object.entries(diningRooms)){
    const plan=[...fittedPlots,zPlan].find(p=>p.id===id),doors=plan?roomDoors(plan):ofBlock(northHouses.find(h=>h.id===id));
    const xs=r.poly.map(p=>p[0]),zs=r.poly.map(p=>p[1]),l=Math.min(...xs)-.4,n=Math.min(...zs)-.4,e=Math.max(...xs)+.4,s=Math.max(...zs)+.4;
    const real=doors.filter(({at:[x,z]})=>x>l&&x<e&&z>n&&z<s);
    assert.equal(r.doors.length,real.length,id);
    for(const d of r.doors){const a=r.poly[d.edge],b=r.poly[(d.edge+1)%r.poly.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]),x=a[0]+(b[0]-a[0])/w*d.s,z=a[1]+(b[1]-a[1])/w*d.s;
      assert.ok(real.some(({at})=>Math.hypot(at[0]-x,at[1]-z)<.3),`${id}: no door at ${x.toFixed(2)}, ${z.toFixed(2)}`)}
  }
});
test('the four sets fit great and small rooms',()=>{
  for(const set of Object.keys(grandSets))for(const [w,d] of [[4.7,4.7],[5.3,5.9],[6.5,6.5],[7.2,6.1]]){
    const got=floorSet('test-'+set,set,{way:{poly:box(0,0,2.4,5),doors:[{edge:2,s:1.2,w:1.6,t:.5}]},ante:{poly:box(0,0,w,3.4)},dining:{poly:box(0,0,w,d),doors:[{edge:0,s:w*.62,w:1.2,t:.4}],middle:[1.6,1.5,0]},walks:{walls:[0,0,12,10],open:[2.4,2.6,12,10]}});
    const r=got[`test-${set}:dining`][0],[a,b]=pebbleSizes[r.picture.file];
    assert.ok(banquet(r).filter(g=>g[0]==='banquet').length>=(w<5?5:7),set+' '+w);
    if(a<=w-1.9&&b<=d-1.9)for(const [u,v] of [[-.5,-.5],[.5,.5]])assert.ok(!onBorder(r,r.picture.at[0]+u*a*.99,r.picture.at[1]+v*b*.99),set+' '+w);
    const work=new FloorWork(0);work.dining({...r,skirt:null});for(const m of work.meshes(set))check(m.geometry,set+' '+m.name);
  }
});
test('every cloth has its place on the sheet and a finite form',()=>{
  for(const [id,{at:[u,v,w,h]}] of Object.entries(weaves))assert.ok(u>=0&&v>=0&&u+w<=1&&v+h<=1,id);
  const list=Object.entries(weaves);
  for(const [i,[a,{at:p}]] of list.entries())for(const [b,{at:q}] of list.slice(i+1))
    assert.ok(p[0]+p[2]<=q[0]||q[0]+q[2]<=p[0]||p[1]+p[3]<=q[1]||q[1]+q[3]<=p[1],a+' overlaps '+b);
  for(const id of [...covers.fine,...covers.plain,...pillows,...hangings,...cloaks])assert.ok(weaves[id],id);
  const w=new WovenGoods();
  w.coverlet('cover-ducks',{seed:3});w.stuffed('pillow-blue',{y:.5,w:.46,h:.2,d:.6,seed:4});w.hanging('wide-night',{w:1.5,h:1.9,seed:5});
  w.cloak('cloak-red',{seed:6});w.folded(['cloak-blue'],{seed:7});w.rug('rug-lozenges',{seed:8,fringe:true});
  check(w.mesh('cloth').geometry,'cloth',false);
});
test('the platform of a shaded walk is closed towards the court',()=>check(walkPlatform(.4),'platform'));
// room-detail.js: two forms in one mesh. Both fill the same room, the light one with far fewer faces.
test('furniture has a full and a light form, and is not drawn from far away',async()=>{
  const {furnish}=await import('../src/city/home-fittings.js'),{Object3D}=await import('three');
  for(const id of ['melite-kallias:dining','house-D']){
    const g=furnish(id,[],()=>0,5);g.updateMatrixWorld(true);let full=0,light=0,n=0;
    g.traverse(m=>{
      if(!m.userData.levels)return;
      const {levels:[a,b]}=m.geometry.userData,q=m.geometry,eye=new Object3D(),c=q.boundingSphere;full+=a/3;light+=b/3;n++;
      assert.ok(a>0&&b>0,m.name);
      const range=d=>{eye.position.copy(c.center);eye.position.x+=d;eye.updateMatrixWorld(true);m.onBeforeRender(null,null,eye);return [q.drawRange.start,q.drawRange.count]};
      assert.deepEqual(range(1),[0,a]);assert.deepEqual(range(12),[a,b]);assert.deepEqual(range(60),[0,0]);
      m.onBeforeShadow();assert.deepEqual([q.drawRange.start,q.drawRange.count],[a,b]);
      // The light form stands where the full one stands.
      const p=q.attributes.position,box=(s,k)=>{const o=[9e9,9e9,9e9,-9e9,-9e9,-9e9];for(let i=s;i<s+k;i++){const v=q.index.getX(i);[p.getX(v),p.getY(v),p.getZ(v)].forEach((x,j)=>{o[j]=Math.min(o[j],x);o[j+3]=Math.max(o[j+3],x)})}return o};
      box(0,a).forEach((x,j)=>assert.ok(Math.abs(x-box(a,b)[j])<.13,`${m.name} ${j}`));
    });
    assert.ok(light<full*.3,`${id} ${full} ${light}`);assert.ok(full<150000&&n<16,`${id} ${full} ${n}`);
  }
});
