import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Matrix4,PerspectiveCamera} from 'three';
import {finishes,mountSmall,placeSmall,readList,readSmall,smallLevel,smallSites} from '../src/sculpt/small-things.js';
import {smallTypes} from '../src/data/small-types.js';
import {hermHead,sets,setHome,setSmall} from '../src/world/small-places.js';
import {reliefSites} from '../src/sculpt/relief-library.js';

const b=readFileSync(new URL('../assets/reliefs/small.bin',import.meta.url)),buffer=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),{list,from}=await readList(buffer);

test('every small thing has its type and its three grades, and opens whole',async()=>{
  assert.ok(buffer.byteLength<2.2e6);assert.ok(list.length>=50);
  assert.deepEqual(list.map(e=>e.name).sort(),Object.keys(smallTypes).sort());
  for(const t of Object.values(smallTypes))assert.ok(['attested','plausible','ours'].includes(t.state)&&t.like.length>2);
  for(const e of list){
    assert.ok(finishes.includes(e.kind)&&e.tall>.03&&e.tall<2,e.name);
    const levels=await readSmall(buffer,from,e);assert.equal(levels.length,3);
    levels.forEach(({place,slope,paint,index},i)=>{
      const n=place.length/3,most=[9500,2400,450][i];assert.ok(index.length/3<=most,e.name+' '+index.length/3);assert.ok(index.every(k=>k<n),e.name);
      let lo=9,hi=-9,volume=0;for(let k=1;k<place.length;k+=3){lo=Math.min(lo,place[k]);hi=Math.max(hi,place[k])}
      assert.ok(Math.abs(lo)<.03&&Math.abs(hi-1)<(i<2?.03:.07),e.name+' stands on its foot and is one high '+[lo,hi]);   // the coarsest is shown from 52 heights away: .07 of its height is a little over one pixel there (br-nike and br-ox lose their tips)
      // Not turned inside out: the skin encloses a positive volume, so nothing was mirrored on the way.
      const p=k=>[place[k*3],place[k*3+1],place[k*3+2]];
      for(let k=0;k<index.length;k+=3){const [a,b,c]=[p(index[k]),p(index[k+1]),p(index[k+2])];volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}
      assert.ok(volume>1e-4,e.name+' '+i+' '+volume);
      for(let k=0;k<n;k+=97){const l=Math.hypot(slope[k*4],slope[k*4+1],slope[k*4+2]);assert.ok(l>118&&l<135,e.name+' slope '+l)}
      assert.ok(paint.some(v=>v>40));
    });
  }
});
test('the lists of the shelves name things that exist, and nothing stands in another',()=>{
  const size=Object.fromEntries(list.map(e=>[e.name,e]));
  for(const [key,set] of Object.entries(sets))for(const [i,[names,x,y,z,,tall]] of set.entries()){
    for(const n of names)assert.ok(size[n],key+' '+n);
    const wide=Math.min(...names.map(n=>size[n].size[0]*(tall??size[n].tall)));
    for(const [other,u,v,w,,h] of set.slice(i+1))if(Math.abs(v-y)<.02){
      const next=Math.min(...other.map(n=>size[n].size[0]*(h??size[n].tall)));assert.ok(Math.hypot(u-x,w-z)>.42*(wide+next),key+' '+[x,z,u,w].map(q=>q.toFixed(2)));
    }
  }
});
test('a third of the street herms were left whole, the others struck, mended or old',()=>{
  const n={};for(let i=0;i<600;i++){const h=hermHead(i*37.7,i*-19.3)??'whole';n[h]=(n[h]??0)+1}
  assert.ok(n.whole>180&&n.whole<330&&n['mb-head-struck']>60&&n['mb-head-mended']>110&&n['mb-head-old']>25,JSON.stringify(n));
  assert.equal(hermHead(12.3,45.6),hermHead(12.3,45.6));
});
test('nothing is mirrored; things go with the object they stand on',()=>{
  assert.throws(()=>placeSmall({name:'tc-dog',x:0,y:0,z:0,tall:-1}));
  const from=smallSites().length,slabs=reliefSites().length,home=new Group();
  setHome(home,'agora-mikion',[['chest',1,1],['block',3,1],['statuette',5,1],['shelf',7,1]],()=>0);
  setSmall('trade/figurines/3',{x:4,z:5},home);setSmall('booth/figurines/3/x',{x:9,z:5},home);setSmall('stall:figurines',{x:14,z:5},home);setSmall('trade/shrine4.2x4x2.8/7',{x:1,z:2},home);setSmall('trade/well/7',{x:1,z:2},home);
  const mine=smallSites().slice(from);assert.ok(mine.length>=60,mine.length+' things');assert.ok(mine.every(s=>s.parent===home));assert.ok(reliefSites().slice(slabs).every(s=>s.parent===home));
  const root=new Group(),steps=[],engine={worldRoot:root,camera:new PerspectiveCamera(),renderer:{initTexture(){}},addWorld:o=>root.add(o),onUpdate:f=>steps.push(f)},{fetch}=globalThis;
  globalThis.fetch=()=>Promise.reject(Error('offline'));
  try{
    const shop=mountSmall(engine);root.add(home);home.position.set(10,2,-4);home.rotation.y=.5;for(let i=0;i<7;i++)steps[0]();
    const s=mine[0],want=new Matrix4().makeRotationY(.5).setPosition(10,2,-4);assert.ok(s.at&&Math.abs(s.at.elements[12]-(want.elements[0]*s.x+want.elements[8]*s.z+10))<1e-5);
    home.visible=false;for(let i=0;i<61;i++)steps[0]();assert.ok(mine.every(s=>s.hidden));
    root.remove(home);for(let i=0;i<30*45;i++)steps[0]();assert.equal(smallSites().filter(s=>s.parent===home).length,0);assert.ok(shop);
  }finally{globalThis.fetch=fetch;reliefSites().splice(slabs)}
});
test('grades change with distance and hold their step a little past the limit',()=>{
  assert.equal(smallLevel(.5,.2),0);assert.equal(smallLevel(1000,.2),3);const end=11*.2;assert.equal(smallLevel(end*1.05,.2,0),0);assert.equal(smallLevel(end*1.05,.2,1),1);assert.equal(smallLevel(end*1.2,.2,0),1);
});
test('no basket holds bare tan lumps that read as potatoes',async()=>{
  const {fillKind,fillBasket}=await import('../src/world/basket-fill.js');
  const is={heap:[[.52,.39,.17],[.52,.36,.20],[.46,.34,.15],[.52,.33,.12],[.46,.37,.25],[.55,.45,.29]],pear:[[.42,.30,.08],[.55,.40,.10],[.52,.30,.075]],
    loaf:[[.42,.25,.10],[.44,.24,.09],[.42,.26,.09]],onion:[[.33,.125,.045]],garlic:[[.68,.60,.50]],round:[[.16,.022,.045],[.13,.17,.05],[.30,.050,.036],[.56,.50,.38]]};
  for(const [kind,list] of Object.entries(is))for(const c of list){
    assert.equal(fillKind(c),kind,c.join());
    let triangles=0,balls=0;
    fillBasket({add(g){g.computeBoundingBox();assert.ok(Number.isFinite(g.boundingBox.max.y));triangles+=(g.index?.count??g.attributes.position.count)/3},ball(){balls++}},.24,.24,[0,0,0],c,.045);
    assert.equal(balls>0,kind==='round');assert.ok(triangles<9000,kind+' '+triangles);
  }
});
