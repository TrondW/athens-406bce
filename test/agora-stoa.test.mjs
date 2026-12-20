import test from 'node:test';
import assert from 'node:assert/strict';
import { agoraStoa, stoaInterior, royalPorch } from '../src/arch/agora-stoa.js';
import { columnGeometry } from '../src/arch/orders.js';
import { MONUMENTS_406BCE as sites } from '../src/data/monuments_406bce.js';
import { AthensCollisionWorld } from '../src/core/collision_world.js';
import { bearingToRotY } from '../src/geo/enu.js';

import {readFileSync} from 'node:fs';
import {Group,Matrix4,Raycaster,Vector3} from 'three';
import {zeusBase,zeusSection} from '../src/arch/zeus-roof.js';
import {buildZeusStoa,buildRoyalStoa,buildPaintedStoa,buildCarvedMonumentPlanterBoxes} from '../src/world/athens_monuments.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {clearStoaRoots} from '../src/world/stoa-clearance.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {reviewRoute} from '../tools/city-scenes.mjs';
import {royalBasin,royalSeats} from '../src/city/civic-fixtures.js';

const ids = ['royal_stoa','stoa_zeus','stoa_poikile'];
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-5, x+' should equal '+y);

test('tree roots clear occupied bays while the court and adjacent walks keep their exact plantings',()=>{
  const local=(site,u,v)=>{
    const a=bearingToRotY(site.bearingDeg);
    return {x:site.enu[0]+Math.cos(a)*u+Math.sin(a)*v,
      z:site.enu[1]-Math.sin(a)*u+Math.cos(a)*v};
  };
  const court=local(sites.stoa_zeus,0,11),lane={x:-382,z:-500},far={x:198,z:44};
  const trees=[{x:-372,z:-546},court,{x:-277.42,z:-280.51},lane,{x:-316,z:-296}];
  const shade=[local(sites.royal_stoa,4.8,6),far,local(sites.stoa_zeus,16,10)];
  clearStoaRoots([trees,shade]);
  assert.deepEqual(trees,[court,lane]);
  assert.deepEqual(shade,[far]);
});

async function withTerrain(build){
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    return build();
  }finally{
    for(const [k,v] of Object.entries({fetch,document,Image})){
      if(v===undefined)delete globalThis[k];
      else globalThis[k]=v;
    }
  }
}

test('the stone planters leave the stoa steps, forecourt and Hephaisteion podium clear',async()=>{
  const row=await withTerrain(buildCarvedMonumentPlanterBoxes);
  const boxes=row.getObjectByName('monument:carved-planter-boxes');
  assert.ok(boxes.count>0);
  const transform=new Matrix4(),centre=new Vector3();
  for(let i=0;i<boxes.count;i++){
    boxes.getMatrixAt(i,transform);
    centre.setFromMatrixPosition(transform);
    for(const site of [sites.stoa_zeus,sites.royal_stoa,sites.hephaisteion]){
      const angle=bearingToRotY(site.bearingDeg),c=Math.cos(angle),s=Math.sin(angle);
      const dx=centre.x-site.enu[0],dz=centre.z-site.enu[1];
      const u=c*dx-s*dz,v=s*dx+c*dz;
      const front=site.L ? site.L/2+1.4 : site.D/2+(agoraStoa(site).wing?.depth??4)+1.08;
      const radius=Math.hypot(2.79/2,1.42/2);
      assert.ok(Math.abs(u)>site.W/2+1.4+radius||v>front+radius||v<-(site.L??site.D)/2-1.4-radius,
        'planter crosses '+site.name+' at '+[u,v]);
    }
  }
});

test('the street views of all three stoas and their sightlines clear the generated houses',async()=>{
  const {houseColliders}=await withTerrain(()=>buildAthensNeighborhoods({layoutOnly:true}));
  const world=new AthensCollisionWorld();
  world.populateNeighborhoodHouses(houseColliders);
  const {views}=reviewRoute(new URLSearchParams({scene:'stoas',people:'0'})).route[0];
  for(const id of ['poikile','v024','v025']){
    const v=views.find(shot=>shot.id===id),[x,z,yaw]=v.walk??v.posXZ;
    const [u,w]=v.targetXZ??[x-10*Math.sin(yaw),z-10*Math.cos(yaw)];
    for(let i=0;i<=40;i++){
      const a=x+(u-x)*i/40,b=z+(w-z)*i/40;
      assert.equal(world.resolveCapsule(a,b,heightAt(a,b)).hitTag,null,id+' at '+[a,b]);
    }
  }
});

test('Basileios has the post-Persian Doric sets and 16 flutes', () => {
  const p = agoraStoa(sites.royal_stoa);
  assert.equal(p.columns.length,8);
  assert.equal(p.exterior.flutes,16);
  assert.equal(p.exterior.diameter,.58);
  near(p.columns[1][0] - p.columns[0][0], 1.9205);
  assert.equal(p.inner.order,'doric');
  assert.equal(p.inner.diameter,.42);
  assert.equal(p.inner.xs.length,4);
  near(p.inner.xs[1]-p.inner.xs[0],3.20);
  assert.equal(p.wing,undefined);
});

test('the three tablets fit the measured Royal socket and the heading is cut into solid marble',async()=>{
  const hall=await withTerrain(buildRoyalStoa);
  const {x,z,w,tabletWidth,tabletThickness}=royalPorch.lawBase;
  near(w,.54);near(tabletWidth,.72);near(tabletThickness,.19);
  const g=hall.getObjectByName('monument:royal-stelai').geometry;
  const p=g.attributes.position;
  near(g.boundingBox.max.z-g.boundingBox.min.z,3*tabletWidth);
  const face=x+tabletThickness/2,top=.382+1.697-.074;
  const step=.668/50,dy=.065*step/.053;
  const letters=[new Set(),new Set()];
  let area=0;
  for(let i=0;i<g.index.count;i+=3){
    const ids=g.index.array.subarray(i,i+3);
    if(!ids.every(k=>Math.abs(p.getZ(k)-z)<.35501&&Math.abs(p.getX(k)-face)<.001
      &&p.getY(k)>.38699&&p.getY(k)<2.07401))continue;
    const [a,b,c]=ids;
    area+=.5*Math.abs((p.getZ(b)-p.getZ(a))*(p.getY(c)-p.getY(a))
      -(p.getZ(c)-p.getZ(a))*(p.getY(b)-p.getY(a)));
    for(const k of ids)if(p.getX(k)<face-.0002){
      const row=Math.floor((top-p.getY(k))/dy);
      letters[row].add(Math.floor((z-p.getZ(k))/step+.5));
    }
  }
  // A missing letter face or a backing plane below the cuts changes
  // the total projected area, excluding the 5 mm bevel on every side.
  near(area,.71*1.687);
  assert.deepEqual(letters.map(row=>row.size),[29,11]);
  assert.ok(g.index.count/3<3500);
});

test('Stoa of Zeus has hexastyle wings, open returns and a seven-column inner order', () => {
  const p = agoraStoa(sites.stoa_zeus);
  assert.equal(p.exterior.flutes,24);
  assert.equal(p.inner.order,'ionic');
  assert.equal(p.inner.xs.length,7);
  near(p.inner.xs[4]-p.inner.xs[3],6.036);
  const tip = Math.max(...p.columns.map(([,z]) => z));
  const front = Math.min(...p.columns.map(([,z]) => z));
  near(tip-front,5.86);
  for (const side of [-1,1]) {
    const wing = p.columns.filter(([x,z]) => x*side>0 && z===tip);
    assert.equal(wing.length,6);
    near(wing[2][0]-wing[1][0],2.012);
    assert.equal(p.columns.filter(([x,z]) => x*side>0 && z!==tip && z!==front).length,2);
  }
  assert.equal(p.columns.filter(([,z]) => z===front).length,9);
});

test('Poikile has the cylindrical bearing and smooth 59 cm shaft on a square plinth', () => {
  const plan = agoraStoa(sites.stoa_poikile);
  assert.equal(plan.inner.order,'ionic');
  const g = stoaInterior(plan,5);
  const p = g.attributes.position;
  const radii = [];
  for (let i=0; i<p.count; ++i) {
    const y = p.getY(i);
    if (Math.abs(y-.25)<1e-6) radii.push(Math.hypot(p.getX(i),p.getZ(i)));
  }
  near(Math.max(...radii),.385); // the bevel removes 10 mm from the top edge
  assert.ok(radii.some(r => Math.abs(r-.295)<1e-5));
  g.computeBoundingBox();
  near(g.boundingBox.max.z,.44);
  near(g.boundingBox.min.y,-.23);
});

test('interior orders reach the beam and exterior Dorics bear directly on the stylobate', () => {
  for (const id of ids) {
    const p = agoraStoa(sites[id]);
    const {geometry:g, info} = columnGeometry({order:'doric',height:4.5,detail:.6,...p.exterior});
    g.computeBoundingBox();
    near(g.boundingBox.min.y,0);
    near(info.baseH,0);
    const inner = stoaInterior(p,4.5-.535);
    inner.computeBoundingBox();
    near(inner.boundingBox.max.y+.325,4.5+.1-.31);
    assert.ok(inner.index.count/3<10000);
  }
});

test('each reconstructed support blocks the walker and camera while the adjacent bay stays open', () => {
  const w = new AthensCollisionWorld();
  w.populateMonumentsAndProps();
  const all = [...new Set([...w.grid.values()].flat())];
  for (const id of ids) {
    const spec=sites[id], p=agoraStoa(spec), t=bearingToRotY(spec.bearingDeg);
    const at = (x,z) => [spec.enu[0]+Math.cos(t)*x+Math.sin(t)*z,spec.enu[1]-Math.sin(t)*x+Math.cos(t)*z];
    const cs=all.filter(c => c.tag==='monument:'+id+'-column');
    const axes=[...p.columns, ...p.inner.xs.map(x=>[x,0])];
    assert.equal(cs.length,axes.length);
    for (const [x,z] of axes) {
      const [a,b] = at(x,z);
      assert.equal(cs.filter(c => c.blocksCamera && Math.hypot(c.cx-a,c.cz-b)<1e-5).length,1);
    }
    const [x,z] = p.columns[1];
    const mid = (x+p.columns[2][0])/2;
    const y=cs[0].minY + 3;
    assert.equal(w.resolveCapsule(...at(mid,z), y).hitTag,null,id);
  }
});

test('Zeus has a high Ionic beam and continuous pitched coffers over both open returns',async()=>{
  const spec=sites.stoa_zeus,p=zeusSection(spec);
  const hall=await withTerrain(buildZeusStoa);
  near(hall.position.y,zeusBase(spec,p,heightAt));
  hall.position.set(0,0,0);
  hall.rotation.set(0,0,0);
  hall.updateMatrixWorld(true);
  const part=name=>hall.getObjectByName(spec.name+':'+name);
  for(const [key,height] of [['exterior',4.323],['interior',6.174]]){
    const geo=part(key+'-columns').geometry;
    geo.computeBoundingBox();
    near(geo.boundingBox.max.y,height);
  }
  near(p.tile,.67);
  near(p.ridge-p.floor,6.674);
  const ray=new Raycaster();
  function ceiling(x,z) {
    ray.set(new Vector3(x,3,z),new Vector3(0,1,0));
    const hit=ray.intersectObject(hall,true)[0];
    assert.equal(hit?.object.name,part('roof-timber').name,'timber overhead at '+[x,z]);
    return hit.point.y;
  }
  near(ceiling(1.5,0),p.floor+p.ionic);
  for(const s of [-1,1]){
    const low=ceiling(1.5,3.21*s),high=ceiling(1.5,1.09*s);
    near((high-low)/(3.21-1.09),1/4.7);
    assert.ok(ceiling(s*p.span,8.42)>6.45);
    for(const x of [12,13,14,15,16,17,18,19]){
      assert.ok(ceiling(s*x,3.84)>5.9);
    }
  }
  // Sample either side of each diagonal joint from above. The roof
  // planes meet without a hole or a second roof buried beneath a wing.
  for(const side of [-1,1])for(const dir of [-1,1]){
    for(const along of [.15,.44,.73]){
      const x=side*(p.span+dir*(p.width/2+.46)*along);
      const z=-dir*(p.D/2+.46)*along;
      const heights=[-.015,.015].map(dz=>{
        ray.set(new Vector3(x,10,z+dz),new Vector3(0,-1,0));
        const hits=ray.intersectObject(part('roof-pan'),false);
        assert.equal(hits.length,1,'one roof plane at '+[x,z+dz]);
        return hits[0].point.y;
      });
      assert.ok(Math.abs(heights[0]-heights[1])<.005);
    }
  }
});

test('north terraces support all shafts and meet the hillside without missing or double risers',async()=>{
  const monuments=await withTerrain(()=>new Group().add(buildRoyalStoa(),buildZeusStoa(),buildPaintedStoa()));
  monuments.updateMatrixWorld(true);
  const [royal,zeus,painted]=monuments.children;
  const {walkableHeightAt:height}=buildAthensCrowds(null,{monuments},{people:false});
  function walk(hall,x,z){
    const p=hall.localToWorld(new Vector3(x,0,z));
    return height(p.x,p.z)-p.y;
  }
  const ray=new Raycaster();
  for(const [i,id] of ids.entries()){
    const hall=monuments.children[i],plan=agoraStoa(sites[id]);
    const platform=hall.getObjectByName('monument:'+plan.id+'-stylobate');
    assert.equal(platform.userData.walkable,true);
    assert.equal(platform.userData.noMerge,true);
    for(const [x,z] of plan.columns){
      ray.set(hall.localToWorld(new Vector3(x,.34,z)),new Vector3(0,-1,0));
      const hit=ray.intersectObject(platform)[0];
      assert.ok(hit,id+' unsupported column at '+[x,z]);
      near(hit.point.y-hall.position.y,.30);
    }
    for(const x of plan.inner.xs)near(walk(hall,x,0),.325);
  }
  // Include both of Zeus's projecting wings, the main hall and the
  // sloping western approach at the Poikile.
  for(const [hall,x,front,step,rise,n] of [
    [royal,-4.1,3.59,.35,.22,2],
    [zeus,-16.48,11.225,.36,.24,4],[zeus,16.48,11.225,.36,.24,4],
    [zeus,1.51,5.365,.36,.24,4],[painted,1,6.25,.317,.245,3],
  ]){
    // A worn joint can sit 3.5 mm below the flat of the tread.
    for(let i=0;i<n;i++)assert.ok(Math.abs(walk(hall,x,front+(i-.5)*step)-(.30-rise*i))<.0036);
    let last=.325;
    for(let z=1.25;z<front+5.1;z+=.047){
      const y=walk(hall,x,z);
      assert.ok(Math.abs(y-last)<.257,`${hall.name} drop at ${x}, ${z}: ${last} to ${y}`);
      last=y;
    }
  }
  near(walk(painted,-20.79,4),-.435);
  near(walk(royal,1.59,4.15),.154);
  near(walk(royal,6.87,5.43),.08);
  // The Royal south wall and the north wing of Zeus formerly crossed.
  for(const z of [-3.59,0,3.59]){
    const p=zeus.worldToLocal(royal.localToWorld(new Vector3(-8.86,0,z)));
    assert.ok(p.x>sites.stoa_zeus.W/2+1,'keep the passage between the stoas open');
  }
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const hit=(x,z)=>{
    const p=royal.localToWorld(new Vector3(x,0,z));
    return world.resolveCapsule(p.x,p.z,height(p.x,p.z)).hitTag;
  };
  for(const [x,z] of royalPorch.columns)assert.equal(hit(x,z),'monument:royal_stoa-porch');
  assert.equal(hit(4.14,5.1),'monument:royal_stoa-laws');
  assert.equal(hit(4.06,-2.49),'monument:royal_stoa-bench');
  assert.equal(hit(5.50,4.6),null);
  assert.equal(hit(0,2.87),null);
  for(const {x,z} of [...royalSeats,royalBasin]){
    const tag=world.resolveCapsule(x,z,height(x,z)).hitTag;
    assert.equal(tag,x===royalBasin.x?'prop:royal-basin':'prop:royal-seat');
  }
  // One path to the oath slab and one between the northern columns.
  for(const x of [1.59,6.90])for(let z=4.28;z<10;z+=.1)assert.equal(hit(x,z),null);
});

test('the fluted fronts retain their bearing radii with finite slopes on both sides of each arris',async()=>{
  const halls=await withTerrain(()=>[buildRoyalStoa(),buildZeusStoa(),buildPaintedStoa()]);
  for(const [i,hall] of halls.entries()){
    const plan=agoraStoa(sites[ids[i]]);
    const col=hall.getObjectByName(hall.name+':exterior-columns');
    const {position:p,normal:n}=col.geometry.attributes;
    const foot=new Set();
    let edges=0;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),z=p.getZ(j),y=p.getY(j),r=Math.hypot(x,z);
      if(y===0&&Math.abs(r-plan.exterior.diameter/2)<.00001)
        foot.add(Math.round(Math.atan2(x,z)*1000));
      if(y<.3||y>2.5)continue;
      const radial=(n.getX(j)*x+n.getZ(j)*z)/r;
      assert.ok(radial>.60,'grazing normal at '+[ids[i],j]);
      edges++;
    }
    // A signed zero in atan2 may count the back edge twice.
    assert.ok(Math.abs(foot.size-plan.exterior.flutes)<=1);
    assert.ok(edges>300);
  }
});

test('gutter heads and fan tiles alternate without a timber end breaking through the stone',async()=>{
  for(const [id,build] of [['royal_stoa',buildRoyalStoa],['stoa_poikile',buildPaintedStoa]]){
    const hall=await withTerrain(build);
    hall.updateMatrixWorld(true);
    const heads=hall.getObjectByName(hall.name+':gutter-heads');
    const axes=agoraStoa(sites[id]).triglyphs;
    assert.equal(heads.count,axes.length);
    const mat=new Matrix4(),centre=new Vector3(),ray=new Raycaster();
    const dir=new Vector3(0,0,-1).transformDirection(hall.matrixWorld);
    for(const [index,x] of axes.entries()){
      heads.getMatrixAt(index,mat);
      centre.setFromMatrixPosition(mat);
      near(centre.x,x);
      // The facing stone is visible through the open spout. Its front
      // must be behind the mouth, which projects to z=.226.
      ray.set(hall.localToWorld(centre.clone().add(new Vector3(0,-.045,.33))),dir);
      const hit=ray.intersectObject(heads)[0];
      assert.ok(hit&&hit.distance>.18&&hit.distance<.28);
    }
    const fan=hall.getObjectByName('roof-antefixes');
    const p=fan.geometry.attributes.position,v=new Vector3();
    const pose=hall.matrixWorld.clone().invert().multiply(fan.matrixWorld);
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(pose);
      if(v.z<0)continue;
      assert.ok(axes.every(x=>Math.abs(x-v.x)>.35));
    }
    assert.equal(hall.getObjectByName('roof-rafters'),undefined);
  }
});

test('both tiers inside the Royal Stoa keep a finite slope at each edge of the fluting',()=>{
  const g=stoaInterior(agoraStoa(sites.royal_stoa),4.5-.535);
  const {position:p,normal:n}=g.attributes;
  for(const [lo,hi] of [[.2,1.5],[2.6,3.45]]){
    let count=0;
    for(let j=0;j<p.count;j++){
      if(p.getY(j)<lo||p.getY(j)>hi)continue;
      const x=p.getX(j),z=p.getZ(j);
      assert.ok((x*n.getX(j)+z*n.getZ(j))/Math.hypot(x,z)>.60);
      count++;
    }
    assert.ok(count>300);
  }
});
