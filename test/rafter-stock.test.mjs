import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {Box3,Group,Matrix4,MeshBasicMaterial,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AthensInteriorStreamer,HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {isOpenCourt} from '../src/streaming/workshop-layout.js';
import {herbBundle} from '../src/streaming/wall-rack.js';
import {porchVine,tavernVine} from '../src/streaming/grapevine.js';
import {hangingBasket,onionBraid,rafterLoads,suspension,tieBeams,trussFrame} from '../src/streaming/rafter-stock.js';

const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);

test('the porch trellis and its vine root stand clear of the windows',()=>{
  const ground=-.73;
  const {braces,frame,slats,branches,foliage}=porchVine(ground);
  assert.ok(box(branches).min.y<=ground);
  // Two continuous rails, arm + wall cleat per brace, then lower corbel + dowel peg per brace.
  assert.equal(braces.length,4);
  assert.equal(frame.length,2+4*braces.length);
  for(const [i,g] of braces.entries()){
    const b=box(g);
    assert.ok(b.min.z<0);
    const arm=box(frame[2+2*i]),cleat=box(frame[3+2*i]);
    assert.ok(arm.intersectsBox(cleat),'arm meets its wall cleat');
    const p=g.attributes.position;
    const corners=Array.from({length:p.count},(_,j)=>new Vector3().fromBufferAttribute(p,j));
    // The large axis-aligned envelope of a sloped brace alone can hide a gap.
    assert.ok(corners.some(v=>v.z>.5&&arm.containsPoint(v)),'outer brace end meets the arm');
    assert.ok(corners.some(v=>v.y<3&&cleat.containsPoint(v)),'lower brace end meets the cleat');
    const x=Math.abs(b.getCenter(new Vector3()).x);
    assert.ok(x<2.20||x>4.44);
  }
  for(const slat of slats){
    for(const rail of frame.slice(0,2)){
      const b=box(slat),a=box(rail);
      assert.ok(Math.abs(b.min.y-a.max.y)<.00001);
      assert.ok(b.min.z<a.max.z&&b.max.z>a.min.z);
    }
  }
  for(const {attributes:{position:p}} of [foliage,branches]){
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      assert.ok(z>=(y<.84?.16:0),'grows through the wall');
      if(y<3.16&&y>2.02&&z<.54)assert.ok(x>4.35,'crosses a shutter');
    }
  }
});

test('both grapevines carry each leaf stalk on a branch and the cut cane spans the two ropes',()=>{
  const garland=tavernVine();
  for(const {foliage,branches,grapes} of [garland,porchVine(-.73)]){
    const p=branches.attributes.position,q=foliage.attributes.position;
    const nodes=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i));
    const close=(v,r)=>nodes.some(n=>n.distanceToSquared(v)<r*r);
    if(branches===garland.branches)for(const x of [-.758,.758])assert.ok(close(new Vector3(x,0,0),.013));
    for(let i=1;i<q.count;i+=12){
      const v=new Vector3().fromBufferAttribute(q,i);
      assert.ok(close(v,branches===garland.branches?.012:.042));
      assert.equal(foliage.attributes.uv.getX(i),.5);
      assert.equal(foliage.attributes.uv.getY(i),0);
    }
    assert.ok(grapes.index.count>1800);
    assert.ok((grapes.index.count+foliage.index.count+branches.index.count)/3<8500);
  }
});

test('the four pitched roofs have complete trusses between the lower ties and the ridge',()=>{
  const shops=HERO_ENTERABLE_BUILDINGS.filter(s=>!isOpenCourt(s.archetype));
  assert.equal(shops.length,4);
  for(const spec of shops){
    const ridgeBottom=spec.h+1.45;
    for(const beam of tieBeams(spec)){
      const {tie,braces}=trussFrame(spec,beam,ridgeBottom);
      const members=braces.map(box);
      const bearing=box(tie);
      assert.ok(members.some(b=>b.max.y>ridgeBottom&&b.intersectsBox(bearing)),spec.id);
      assert.ok(members.every(b=>b.intersectsBox(bearing)||members.some(m=>m!==b&&m.intersectsBox(b))));
    }
  }
});

test('all sixteen suspended loads wrap the four faces of their actual beams and clear head height',()=>{
  let n=0;
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    for(const load of rafterLoads(spec)){
      n++;
      const {beam,drop}=load;
      const [strap,cord,...knots]=suspension(load);
      const {position:p}=strap.attributes;
      let contact=Infinity;
      for(let i=0;i<p.count;i++){
        const gap=Math.max(Math.abs(p.getY(i)-beam.y)-beam.height/2,
          Math.abs(p.getZ(i)-beam.z)-beam.depth/2);
        contact=Math.min(contact,gap);
      }
      assert.ok(Math.abs(contact)<.002,spec.id+' cord does not turn around beam');
      assert.ok(box(strap).intersectsBox(box(cord)));
      assert.ok(knots.every(g=>box(g).intersectsBox(box(cord))));
      assert.ok(Math.abs(box(cord).min.y-(beam.y-drop))<.00001);
      assert.ok(beam.y-drop-.7>2.6);
    }
  }
  assert.equal(n,16);
});

test('each basket has three lashings, and individual herb leaves grow from the bound stems',()=>{
  const {body,hoops,cords}=hangingBasket();
  assert.equal(cords.length,3);
  for(const cord of cords){
    const point=cord.parameters.path.getPoint(1);
    assert.ok(Math.abs(Math.hypot(point.x,point.z)-.214)<.001);
    assert.ok(box(hoops[0]).containsPoint(point));
  }
  for(const ring of hoops)assert.ok(box(ring).intersectsBox(box(body)));
  const {stems,leaves}=herbBundle(2);
  for(const [i,blade] of leaves.entries()){
    const stem=stems[Math.floor(i/9)];
    const root=stem.parameters.path.getPointAt(.27+.089*(i%9));
    const p=new Vector3().fromBufferAttribute(blade.attributes.position,4);
    assert.ok(p.distanceTo(root)<.0001);
    assert.ok(box(blade).min.z>0);
  }
});

const onion=new URL('../external_assets/pbr/models/props/yellow_onion.glb',import.meta.url);
test('the scanned onions are bound by their stems in a single instanced batch per shop',
  {skip:!existsSync(onion)&&'Local kitchen scan unavailable'},async t=>{
    const loader=new GLTFLoader().register(()=>({name:'untextured',loadTexture:async()=>new Texture()}));
    t.mock.method(GLTFLoader.prototype,'load',(url,ready,progress,fail)=>{
      if(!url.endsWith('/yellow_onion.glb'))return fail?.();
      const b=readFileSync(onion);
      loader.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',ready,fail);
    });
    t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({yellow_onion:{glb:'yellow_onion.glb'}})));
    const mats=new Proxy({},{get:(cache,key)=>cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key})});
    const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
      {cache:new Map(),maxCached:8,mats,people:false,root:new Group()});
    const shops=HERO_ENTERABLE_BUILDINGS.filter(s=>['bakery','tavern'].includes(s.archetype));
    for(const spec of shops)streamer._ensureCached({spec,floorY:96},true);
    await streamer.waitForAssets();
    for(const spec of shops){
      const {group}=streamer.cache.get(spec.id);
      const batches=group.children.filter(m=>m.name==='interior-stock:yellow_onion');
      assert.equal(batches.length,1);
      const [batch]=batches,point=new Vector3(),matrix=new Matrix4();
      const p=batch.geometry.attributes.position;
      let i=0;
      for(const {beam,x,drop,kind} of rafterLoads(spec)){
        if(kind!=='onions')continue;
        const {cords}=onionBraid(x+beam.z);
        for(const branch of cords.slice(3)){
          const end=branch.parameters.path.getPoint(1).add(new Vector3(x,beam.y-drop,beam.z));
          batch.getMatrixAt(i++,matrix);
          let nearest=Infinity;
          for(let j=0;j<p.count;j++)
            nearest=Math.min(nearest,point.fromBufferAttribute(p,j).applyMatrix4(matrix).distanceTo(end));
          assert.ok(nearest<branch.parameters.radius,spec.id+' cord gap '+nearest);
        }
      }
      assert.equal(i,batch.count);
      assert.equal(i,spec.archetype==='bakery'?5:10);
    }
  });
