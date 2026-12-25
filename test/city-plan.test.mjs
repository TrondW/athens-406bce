// The planned quarters as they stand in the city (decision D19).
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {anchors,area,cityPlan,contains,corners,overlap} from '../src/city/city-plan.js';
import {attested,keptHouses} from '../src/city/quarter-outlines.js';
import {ANCIENT_ROADS,HISTORIC_GATES,distToPolylineWithTangent,roadTrace,roadWidthAt} from '../src/city/athens_master_plan.js';
import {blossoms,publicPlaces} from '../src/city/public-places.js';
import {flights,runs} from '../src/city/stone-streets.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';

const plan=cityPlan(),{lots,streets,blocks,squares}=plan;
let layout;
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async p=>new Response(readFileSync(new URL('..'+p,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  layout=buildAthensNeighborhoods({layoutOnly:true});
});
const share=(list,f)=>list.filter(f).length/list.length;
function pairs(list,reach,hit){
  const cells=new Map(),bad=[];
  for(const o of list){const k=Math.floor(o.x/20)+','+Math.floor(o.z/20);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o)}
  for(const o of list)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)
    for(const q of cells.get((Math.floor(o.x/20)+i)+','+(Math.floor(o.z/20)+j))??[])
      if(q!==o&&Math.hypot(q.x-o.x,q.z-o.z)<reach&&hit(o,q))bad.push([o.id,q.id]);
  return bad;
}

test('house plots never overlap each other or anything that was there first',()=>{
  assert.ok(lots.length>6000);
  assert.deepEqual(pairs(lots,20,(a,b)=>overlap({...a,w:a.w-.02,d:a.d-.02},{...b,w:b.w-.02,d:b.d-.02})),[]);
  const plain=lots.filter(l=>!l.civic);
  for(const a of anchors){
    const r=Math.hypot(a.w,a.d)+9;
    for(const l of plain)if(Math.abs(l.x-a.x)<r&&Math.abs(l.z-a.z)<r)assert.ok(!overlap(l,a),l.id);
  }
});
test('every house fronts a street and no wall of it stands in one',()=>{
  const roads=[...streets.map(s=>({pts:s.pts,half:s.width/2})),...ANCIENT_ROADS.map(r=>({pts:roadTrace(r),half:r.width/2}))];
  const gap=l=>Math.min(...roads.map(r=>distToPolylineWithTangent(l.x+Math.sin(l.yaw)*l.d,l.z+Math.cos(l.yaw)*l.d,r.pts).dist-r.half));
  const sample=lots.filter((l,i)=>i%9===0&&l.street!=='square').map(gap).sort((a,b)=>a-b);
  console.log('fronts to street',[0,.5,.9,.99,1].map(q=>sample[Math.min(sample.length-1,Math.floor(sample.length*q))].toFixed(2)).join(' '));
  assert.ok(sample[0]>-.4,'a front stands '+sample[0]+' m from a street');
  assert.ok(sample[Math.floor(sample.length*.9)]<6,'nine in ten within 6 m');
  assert.ok(sample.at(-1)<42); // set back behind a square or an older plot
});
test('the registered streets and the houses with stories of their own are kept',()=>{
  assert.ok(streets.filter(s=>s.quarter==='attested').length>=attested.length);
  for(const [x,z] of keptHouses)
    assert.ok(layout.houseColliders.some(b=>Math.hypot(b.cx-x,b.cz-z)<2.5),'kept house at '+x+', '+z);
});
test('open blocks have a purpose, and water, a market and a shrine are within a walk',()=>{
  const count=u=>squares.filter(s=>s.use===u).length;
  assert.ok(squares.every(s=>s.use));
  assert.ok(count('market')>=6&&count('well')>=15&&count('orchard')>=5&&count('garden')>=5&&count('stable')>=3);
  const wells=lots.filter(l=>l.arch===11),far=lots.filter((l,i)=>i%7===0).map(l=>Math.min(...wells.map(w=>Math.hypot(w.x-l.x,w.z-l.z)))).sort((a,b)=>a-b);
  assert.ok(far[Math.floor(far.length*.95)]<170,'water '+far[Math.floor(far.length*.95)]);
  const {stalls,crafts,benches,gardens}=publicPlaces(),solid=[...stalls,...crafts,...benches].map((o,i)=>({...o,id:o.trade??'bench'}));
  assert.deepEqual(pairs(solid,8,(a,b)=>overlap(a,b)),[]);
  for(const o of solid){
    const home=squares.find(s=>contains(s.polygon,[o.x,o.z]));
    assert.ok(home&&corners(o).every(p=>contains(home.polygon,p)),o.id+' leaves its square');
  }
  for(const g of gardens){const b=blocks.find(b=>contains(b.polygon,[g.x,g.z]));assert.ok(b&&corners(g).every(p=>contains(b.polygon,p)))}
  assert.ok(new Set([...stalls,...crafts].map(o=>o.trade)).size>=18,'a range of trades');
});
test('no house is buried in the slope or left hanging over it',()=>{
  // Walk round each plinth on the ground as drawn, not on the height grid.
  const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt),over=[],front=[],gap=[];
  layout.archetypes.forEach((a,k)=>{
    a.wall?.computeBoundingBox();a.socle?.computeBoundingBox();
    const box=a.socle?.boundingBox??a.wall?.boundingBox;if(!box)return;
    for(const p of layout.placements[k])if(p.planned){
      const c=Math.cos(p.rotY),s=Math.sin(p.rotY);let hi=-1e9,lo=1e9,fr=-1e9;
      for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){
        if(i%6&&j%6)continue;
        const u=(box.min.x+(box.max.x-box.min.x)*i/6)*p.scaleX,v=(box.min.z+(box.max.z-box.min.z)*j/6)*p.scaleZ,h=soil(p.x+c*u+s*v,p.z-s*u+c*v);
        if(!Number.isFinite(h))continue;
        hi=Math.max(hi,h);lo=Math.min(lo,h);if(j===6)fr=Math.max(fr,h);
      }
      const floor=p.y+(a.socle?box.max.y:box.min.y)*p.scaleY;
      over.push(hi-floor);front.push(fr-floor);gap.push(p.y+box.min.y*p.scaleY-lo);
    }
  });
  const part=(l,v)=>l.filter(x=>x>v).length/l.length;
  console.log('buried over 30 cm',(100*part(over,.3)).toFixed(1)+'%, at the front',(100*part(front,.3)).toFixed(1)+'%, hanging',(100*part(gap,.02)).toFixed(2)+'%');
  // It was 24 in a hundred before the courts were dug back.
  assert.ok(over.length>6000&&part(over,.3)<.03&&part(front,.3)<.015&&part(gap,.02)<.004);
});
test('party walls meet without crossing, and houses and steps keep off the main roads',()=>{
  const frame=(b,p)=>{
    const u=(b.min.x+b.max.x)/2*p.scaleX,v=(b.min.z+b.max.z)/2*p.scaleZ,c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    return {x:p.x+c*u+s*v,z:p.z-s*u+c*v,yaw:p.rotY,w:(b.max.x-b.min.x)/2*p.scaleX-.04,d:(b.max.z-b.min.z)/2*p.scaleZ-.04,planned:p.planned};
  };
  const walls=layout.archetypes.flatMap((a,i)=>layout.placements[i].map((p,k)=>({...frame(a.wall.boundingBox,p),id:i+'/'+k})));
  assert.deepEqual(pairs(walls,20,(a,b)=>overlap(a,b)),[]);
  let flights=0,buried=0;const blocked=[];
  const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const steps=layout.stairTiers.flatMap(t=>{
    const g=t.geometry();g.computeBoundingBox();
    if(!t.sideAccess)for(const p of t.placements){
      flights++;
      for(let i=0;i<t.nSteps;i++){
        const d=(i?.36+(i-.5)*.31:.18)*p.scaleZ;
        if(soil(p.x+Math.sin(p.rotY)*d,p.z+Math.cos(p.rotY)*d)>p.y-i*p.scaleY*.185+.05){buried++;break}
      }
    }
    return t.placements.map(p=>frame(g.boundingBox,p));
  });
  for(const r of ANCIENT_ROADS){
    const t=roadTrace(r);
    for(let i=1;i<t.length;i++){
      const [[a,b],[c,d]]=[t[i-1],t[i]],l=Math.hypot(c-a,d-b);if(!l)continue;
      const o={x:(a+c)/2,z:(b+d)/2,yaw:Math.atan2(b-d,c-a),w:l/2,d:r.width/2};
      for(const f of walls.concat(steps))if(Math.hypot(f.x-o.x,f.z-o.z)<o.w+15&&overlap(f,o))blocked.push(r.id+' '+[f.x|0,f.z|0]);
    }
  }
  console.log('flights',flights,'with a buried step',buried,'in a main road',blocked.join('; '));
  assert.ok(buried<flights*.012&&blocked.length<=1);
});
test('steep streets climb by even steps that meet the ground at both ends',()=>{
  const all=runs();let n=0;
  for(const r of all)for(const f of flights(r,all,heightAt))for(const [i,t] of f.treads.entries()){
    n++;
    assert.ok(t.rise>.08&&t.rise<.2,r.id+' riser '+t.rise);
    assert.ok(t.to-t.from>.19,r.id+' tread '+(t.to-t.from));
    if(i)assert.ok(t.y>f.treads[i-1].y);
    // Never cut into the slope, and never stand more than a step above it.
    const s=(t.from+t.to)/2,y=heightAt(r.origin[0]+r.u[0]*s,r.origin[1]+r.u[1]*s);
    assert.ok(t.y>y-.12&&t.y<y+.62,r.id+' step '+(t.y-y).toFixed(2)+' m off the ground');
  }
  assert.ok(n>5000,'steps '+n);
});
test('flowers hang on walls and arbours without standing in a doorway or a building',()=>{
  const list=blossoms(),count={};
  for(const f of list)count[f.what]=(count[f.what]??0)+1;
  assert.ok(['rose','bindweed','vine','ivy','oleander','pomegranate','pots'].every(k=>count[k]>20),JSON.stringify(count));
  // Bougainvillea is American and reached Greece in modern times.
  assert.ok(!Object.keys(count).some(k=>/bougain/i.test(k)));
  for(const f of list)if(f.what==='oleander'||f.what==='pomegranate')
    assert.ok(!lots.some(l=>overlap(l,{x:f.x,z:f.z,yaw:0,w:.9,d:.9})),f.what+' '+f.x+','+f.z);
});
test('streets can be walked, and most can be driven',()=>{
  const grade=streets.flatMap(({pts:[a,b]})=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/8));
    return Array.from({length:n},(_,i)=>{const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return Math.abs(heightAt(...p((i+1)/n))-heightAt(...p(i/n)))/(l/n)})});
  console.log('steeper than 18%',(100*share(grade,g=>g>.18)).toFixed(1)+'%, max',Math.max(...grade).toFixed(2));
  // The steepest are flights: 17 cm risers on 33 cm treads climb .52.
  assert.ok(share(grade,g=>g>.18)<.06&&Math.max(...grade)<.52);
});
test('the paving is cut to the door steps: no stone lies on one (B246)',async()=>{
  const {besideSteps,keepSteps}=await import('../src/city/stone-streets.js'),box={cx:10,cz:4,rotY:.6,halfW:1.1,halfD:.7};
  keepSteps([box]);
  try{
    const turn=.3,place=(s,t)=>[Math.cos(turn)*s-Math.sin(turn)*t,Math.sin(turn)*s+Math.cos(turn)*t],c=Math.cos(.6),z=Math.sin(.6);let cut=0,whole=0;
    for(let s=6;s<16;s+=.4)for(let t=-4;t<6;t+=.4){
      const stone=[[s,t],[s+.4,t],[s+.4,t+.4],[s,t+.4]],left=besideSteps(stone,place);
      if(left===stone){whole++;continue}
      cut++;for(const p of left??[]){const [x,y]=place(...p),u=x-10,v=y-4;assert.ok(Math.abs(u*c-v*z)>=1.1-1e-6||Math.abs(u*z+v*c)>=.7-1e-6)}
    }
    assert.ok(cut>15&&whole>400,cut+' '+whole);
  }finally{keepSteps(null)}
});
