import test from 'node:test';
import assert from 'node:assert/strict';
import {standingPlots,grandPoint,grandLocal,grandRoom,grandFloor,grandLevel,roomFaces,wallRuns} from '../src/city/grand-plots.js';
import {buildGrandHouses,grandBases,sightPlan,roomsSeen,clearLine,houseLamps} from '../src/city/grand-house.js';
import {PerspectiveCamera,Color,Group} from 'three';
import {createNightLights,LAMPS} from '../src/core/night-lights.js';
import {goodsOf} from '../src/city/grand-goods.js';
import {Raycaster,Vector3} from 'three';
import {cityPlan,overlap} from '../src/city/city-plan.js';
import {thinning} from '../src/sculpt/household.js';
await thinning;

const ground=()=>60,p=standingPlots[0];
const count=root=>{let n=0;root.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)});return n};

test('the house stays within its share of triangles',()=>{
  const n=count(buildGrandHouses(ground));assert.ok(n>2e5&&n<8e5,String(n)); // 18 laid couches with tables and wine; each room is drawn only when it can be seen
});
test('no planned house stands on the plot, and no yard wall crosses its door',()=>{
  const c=cityPlan(),box={x:p.at[0],z:p.at[1],yaw:p.yaw,w:p.w/2,d:p.d/2};
  assert.equal(c.lots.filter(l=>overlap(l,box,.3)).length,0);
  const front=[-p.w/2,p.w/2];
  for(const b of c.blocks)for(const [a,q] of b.walls??[]){
    const [u,v]=grandLocal(p,(a[0]+q[0])/2,(a[1]+q[1])/2);
    assert.ok(!(u>front[0]&&u<front[1]&&v>p.d/2&&v<p.d/2+5),`${b.id} ${u} ${v}`);
  }
});
test('every room can be walked into from the street',()=>{
  const [base]=grandBases(ground),r=.24,step=.12,seen=new Set(),rooms=new Set(),level=grandLevel(p,ground);
  const parts=base.collisionParts.map(b=>{const [u,v]=grandLocal(p,b.cx,b.cz);return {u,v,w:b.halfW,d:b.halfD,c:Math.cos(b.rotY-p.yaw),s:Math.sin(b.rotY-p.yaw),low:b.minY-level,high:b.maxY-level}}).filter(b=>b.low<1.6&&b.high>.35);
  const free=(x,z)=>parts.every(b=>{const a=x-b.u,q=z-b.v,m=Math.max(0,Math.abs(a*b.c-q*b.s)-b.w),n=Math.max(0,Math.abs(a*b.s+q*b.c)-b.d);return m*m+n*n>r*r});
  const go=[[0,0]],at=([i,j])=>[1.3+i*step,15.6-j*step];
  while(go.length){
    const c=go.pop(),k=c.join();if(seen.has(k))continue;seen.add(k);const [x,z]=at(c);
    if(Math.abs(x)>15||z>16||z<-14||!free(x,z))continue;
    const name=grandRoom(p,x,z);if(name)rooms.add(name);
    go.push([c[0]+1,c[1]],[c[0]-1,c[1]],[c[0],c[1]+1],[c[0],c[1]-1]);
  }
  // The stair is shut until there are rooms above.
  assert.deepEqual(Object.keys(p.rooms).filter(n=>!rooms.has(n)),['stair']);
});
test('floors are level in each room and steps are low',()=>{
  const level=grandLevel(p,ground);
  for(let x=-14.6;x<14.7;x+=.31)for(let z=-13.6;z<13.7;z+=.29){
    const y=grandFloor(...grandPoint(p,x,z),ground)-level;assert.ok(y>=p.court-1e-6&&y<=.07,`${x} ${z} ${y}`);
  }
});
test('the stair climbs through an opening, not into the ceiling',()=>{
  let top=null;const root=buildGrandHouses(ground);root.updateMatrixWorld(true);root.traverse(o=>{if(o.name===p.id+':stair:ceiling')top=o});
  const over=(x,z)=>{const [u,v]=grandPoint(p,x,z),y=grandLevel(p,ground);return new Raycaster(new Vector3(u,y+2.9,v),new Vector3(0,1,0)).intersectObject(top)[0]?.point.y-y};
  for(const z of [-8.6,-9.5,-10.5,-11.3])assert.ok(over(14.1,z)>5,String(z));
  assert.ok(over(11,-9.5)<3.4);
});
test('from the street only what the open door shows is drawn',()=>{
  const plan=sightPlan(p);
  // Slantwise only the passage behind the open door can show.
  assert.deepEqual([...roomsSeen(p,plan,-12,1.7,18)].filter(n=>n!=='way'),[]);
  assert.equal(roomsSeen(p,plan,0,1.7,-20).size,0);
  const seen=roomsSeen(p,plan,1.3,1.7,17);assert.ok(seen.has('way')&&seen.has('court')&&!seen.has('dining')&&!seen.has('women'));
  assert.ok(!clearLine(plan.solid,-12,18,0,0));
});
test('every wall face has a rank and openings that lie within it',()=>{
  for(const f of roomFaces(p)){
    assert.ok(f.rank>=1&&f.rank<=5,f.room);
    for(const [s,w] of f.openings)assert.ok(s-w/2>-.03&&s+w/2<f.length+.03,`${f.room} ${f.n}`);
  }
  assert.ok(wallRuns(p).length>=p.walls.length);
});
test('things stand in their own rooms',()=>{
  for(const [name,{items=[],special=[],pots=[]}] of Object.entries(goodsOf[p.id].rooms)){
    for(const [kind,x,z] of [...items,...special])if(kind!=='curtain'&&name!=='court')assert.equal(grandRoom(p,x,z),name,`${kind} ${x} ${z}`);
    for(const [id,x,,z] of pots)assert.equal(grandRoom(p,x,z),name,id);
  }
});
test('house lamps light their own side of the wall, and only the rooms in view',()=>{
  const lamps=houseLamps(p,67.15);assert.ok(lamps.length>12);
  for(const l of lamps){
    const [u,v]=grandLocal(p,l.x,l.z);if(l.room!=='walks')assert.equal(grandRoom(p,u,v),l.room);
    if(l.nx===undefined)continue;
    // A step into the room is still that room; a step back is wall or beyond.
    const [a,b]=grandLocal(p,l.x-l.nx*.45,l.z-l.nz*.45);assert.notEqual(grandRoom(p,a,b),l.room,l.room);
  }
});
test('at night the lamps of the house take over from the street at its door',()=>{
  const root=new Group(),city=buildGrandHouses(ground,{stream:true}),sills=[];root.position.set(300,0,-200);root.add(city);
  const s=city.userData.stream,h=s.houses[0],level=h.group.position.y;
  for(let i=0;i<40;i++){const [x,z]=grandPoint(p,i-20,19+i%3*4);sills.push([x,level,z,i])}
  const night=createNightLights({root,sills}),u=night.uniforms;
  const stand=(a,b,dark=1)=>{
    const [x,z]=grandPoint(p,a,b),eye=new PerspectiveCamera(60,1.6,.1,900);h.seen=roomsSeen(p,h.plan,a,1.7,b);
    const [tx,tz]=grandPoint(p,14,3);eye.position.set(x+300,level+1.7,z-200);eye.lookAt(tx+300,level+1,tz-200);eye.updateMatrixWorld();
    night.update(eye,1,dark,new Color(.05,.08,.15),1080);
    return u.lampAt.value.slice(0,u.lampCount.value).filter(l=>l.w>.01);
  };
  assert.equal(stand(9.4,3,0).length,0);
  const room=stand(9.4,3),seen=houseLamps(p,level).filter(l=>roomsSeen(p,h.plan,9.4,1.7,3).has(l.room));
  assert.ok(room.length>=3&&room.length<=seen.length&&room.length<LAMPS,room.length+' '+seen.length);
  // Two wall lamps and the stand of the exedra are among them, within a few metres.
  assert.ok(room.filter(l=>Math.hypot(l.x,l.y,l.z)<7).length>=3);
  assert.ok(stand(1.3,20).length>5);assert.equal(s.lamps(...grandPoint(p,1.3,20)),null);
  night.dispose();
});
test('the household is placed by data: known hours, free places, a shut stair',async()=>{
  const {bustle}=await import('../src/living/folk-life.js'),{props}=await import('../src/living/folk-props.js'),{work}=await import('../src/living/folk-clips.js'),{housePosts}=await import('../src/living/house-folk.js');
  const goods=goodsOf[p.id],stood=new Map();
  for(const {when,people} of goods.cast){
    assert.ok(bustle[when],when);
    for(const [x,z,,act,,things=[]] of people){
      assert.ok(act==='idle'||work[act],act);for(const t of things)assert.ok(props[t],t);
      assert.ok(grandRoom(p,x,z),`${act} ${x} ${z}`);
      for(const [u,v] of stood.get(when)??[])assert.ok(Math.hypot(u-x,v-z)>.55,`${when} ${x} ${z}`);
      stood.set(when,[...stood.get(when)??[],[x,z]]);
    }
  }
  // Nobody dines before dark or lies in bed at noon.
  assert.ok(bustle.evening(12)<.5&&bustle.evening(20.5)>.5&&bustle.abed(12)<.5&&bustle.forenoon(10)>.5&&bustle.daylight(20.5)<.5);
  assert.equal(housePosts().length,goods.cast.length);
  const plan=sightPlan(p);assert.ok(!roomsSeen(p,plan,7.5,1.7,-7.1).has('stair'));
});
