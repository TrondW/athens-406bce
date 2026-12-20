import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {Box3,Group,Mesh,Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {cuttingBoard,kneadingBowl,grainSack} from '../src/streaming/bakery-board.js';
import {worktable,floorStock} from '../src/streaming/workshop-layout.js';
import {breadBasket,HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {reedTray} from '../src/streaming/reed-tray.js';
import {workCloth} from '../src/streaming/work-cloth.js';
import {basketContents} from '../src/streaming/andron.js';
import {fieldstoneRing} from '../src/streaming/hearth-masonry.js';

const path=name=>new URL('../external_assets/pbr/models/props/'+name+'.glb',import.meta.url);
const cache=new Map();

// Use the same centred and grounded frame as the mounted kitchen scans.
async function scan(name,{x=0,y=0,z=0,rx=0,ry=0,rz=0,scale=1}={}){
  if(!cache.has(name)){
    const glb=readFileSync(path(name));
    const loader=new GLTFLoader().register(()=>({name:'plain',loadTexture:async()=>new Texture()}));
    const {scene}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
    const box=new Box3().setFromObject(scene),center=box.getCenter(new Vector3());
    scene.position.set(-center.x,-box.min.y,-center.z);
    cache.set(name,new Group().add(scene));
  }
  const result=cache.get(name).clone();
  result.position.set(x,y,z);
  result.scale.setScalar(scale);
  result.rotation.set(rx,ry,rz);
  result.updateMatrixWorld(true);
  return result;
}

function clearance(p,holder,world,limit=Infinity){
  let min=Infinity;
  const v=new Vector3(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    if(world)v.applyMatrix4(world);
    if(v.y>limit)continue;
    ray.ray.origin.copy(v).setY(2);
    const [hit]=ray.intersectObject(holder,true);
    assert.ok(hit,'the contact patch misses the supporting surface');
    min=Math.min(min,v.y-hit.point.y);
  }
  return min;
}

test('the scanned stones bed on the hearth floor and leave narrow open joints',
  {skip:!existsSync(path('stone_01'))},async()=>{
    for(const stew of [true,false]){
      const spans=[];
      for(const pose of fieldstoneRing(stew)){
        const rock=await scan('stone_01',pose);
        const angles=[];
        const v=new Vector3();
        let height=Infinity;
        rock.traverse(node=>{
          if(!node.isMesh)return;
          const p=node.geometry.attributes.position;
          for(let i=0;i<p.count;i++){
            v.fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld);
            height=Math.min(height,v.y);
            const r=Math.hypot(v.x,v.z);
            assert.ok(r>(stew?.32:.30)&&r<(stew?.55:.49));
            const a=Math.atan2(pose.x*v.z-pose.z*v.x,pose.x*v.x+pose.z*v.z);
            angles.push(a);
          }
        });
        assert.ok(Math.abs(height)<1e-6);
        const c=Math.atan2(pose.z,pose.x),centre=c<0?c+Math.PI*2:c;
        spans.push([centre+Math.min(...angles),centre+Math.max(...angles)]);
      }
      for(const [i,[a]] of spans.entries()){
        const previous=i===0?spans.at(-1)[1]-2*Math.PI:spans[i-1][1];
        assert.ok(a>previous&&a-previous<.10,'joint angle '+(a-previous));
      }
    }
  });

test('upright rolls and folded linen reach the uneven floor of the open basket',
  {skip:!existsSync(path('wicker_basket_02'))},async()=>{
    const basket=await scan('wicker_basket_02');
    const {liner}=basketContents(false),{rolls,cords}=basketContents(true);
    for(const part of [liner,...rolls]){
      const gap=clearance(part.attributes.position,basket,null,.4);
      assert.ok(gap>=0&&gap<.0001);
    }
    for(const [i,roll] of rolls.entries()){
      const b=new Box3().setFromBufferAttribute(roll.attributes.position);
      for(const band of cords.slice(2*i,2*i+2)){
        const c=new Box3().setFromBufferAttribute(band.attributes.position);
        assert.ok(c.intersectsBox(b));
        assert.ok(c.min.y>.38&&c.max.y<b.max.y-.04);
      }
    }
  });

for(const fruit of [true,false]){
  const parts=cuttingBoard(0,0,0,fruit?.18:.16,fruit);
  const name=fruit?'tavern':'bakery';
  test('the '+name+' chopping board supports the scans above its perimeter groove',
    {skip:parts.some(([id])=>!existsSync(path(id)))},async()=>{
      const [board,...items]=parts;
      const holder=await scan(...board);
      for(const [id,pose] of items){
        const obj=await scan(id,pose);
        const box=new Box3().setFromObject(obj,true);
        let gap=Infinity;
        obj.traverse(m=>{
          if(m.isMesh)gap=Math.min(gap,clearance(m.geometry.attributes.position,holder,m.matrixWorld,box.min.y+.002));
        });
        assert.ok(gap>-.0001&&gap<.0003,id+' has a gap of '+gap);
      }
    });
}

test('the uncut dough conforms to the basin and rises above its rough rim',
  {skip:!existsSync(path('wooden_bowl_01'))},async()=>{
    const {bowl,dough}=kneadingBowl();
    const holder=await scan('wooden_bowl_01',bowl);
    const gap=clearance(dough.attributes.position,holder);
    assert.ok(gap>-.0001&&gap<.0003);
    dough.computeBoundingBox();
    assert.ok(dough.boundingBox.max.y>new Box3().setFromObject(holder,true).max.y+.025);
  });

test('the baker and painter cloths turn over the scanned lip clear of the apron',
  {skip:!existsSync(path('WoodenTable_01'))},async()=>{
    for(const pottery of [true,false]){
      const {pose,edge,height}=worktable(pottery);
      const table=await scan('WoodenTable_01',pose);
      const {x,z,ry}=edge(pottery?.54:-.52);
      const cloth=pottery?workCloth(.44,.21,.34,44):workCloth(.40,.115,.32,55);
      cloth.rotateY(ry).translate(x,height,z);
      const local=table.matrixWorld.clone().invert();
      const tableBounds=new Box3().setFromObject(await scan('WoodenTable_01'),true);
      const p=cloth.attributes.position,v=new Vector3();
      let onLip=0,below=0;
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(local);
        assert.ok(!tableBounds.containsPoint(v));
        if(v.y<tableBounds.max.y-.05)below++;
        if(Math.abs(v.z-tableBounds.min.z)<.00001&&Math.abs(v.y-tableBounds.max.y)<.006)onLip++;
      }
      assert.ok(onLip>=36&&below>300);
    }
  });

test('the wine cloth crosses the counter at the rim leaving the tipped cup clear',()=>{
  const g=workCloth(.42,.102,.36,63);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    assert.ok(p.getY(i)>0||p.getZ(i)>0);
    assert.ok(p.getZ(i)+.49>.38);
  }
});

test('the baker has a tied sack and a rolled opening with the flour below its lip',()=>{
  for(const open of [false,true]){
    const {cloth,flour,rope}=grainSack(open);
    const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
    const bag=box(cloth);
    assert.equal(bag.min.y,0);
    const ray=new Raycaster(new Vector3(.017,1,.013),new Vector3(0,-1,0));
    const opening=ray.intersectObject(new Mesh(cloth))[0];
    if(open){
      const fill=ray.intersectObject(new Mesh(flour))[0];
      assert.ok(fill.point.y>opening.point.y+.06&&fill.point.y<bag.max.y-.02);
      assert.equal(rope.length,0);
    }else{
      assert.ok(opening.point.y>.71);
      for(const part of rope)assert.ok(box(part).intersectsBox(bag));
    }
  }
});

test('the basket stakes cross alternate courses and the loaves rest on the linen',()=>{
  const {base,mat,bands,hoops,ribs}=reedTray();
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  const all=[base,mat,...bands,...hoops,...ribs];
  const tris=all.reduce((n,g)=>n+(g.index?.count??g.attributes.position.count)/3,0);
  assert.ok(tris<14000);
  assert.equal(box(hoops[0]).min.y,0);
  for(const rib of ribs){
    assert.ok(box(rib).intersectsBox(box(hoops[0])));
    assert.ok(box(rib).intersectsBox(box(hoops.at(-1))));
  }
  const scale=g=>g.attributes.position.getX(0)/(1+.57*box(g).getCenter(new Vector3()).y);
  for(let i=1;i<bands.length;i++){
    const a=scale(bands[i-1]),b=scale(bands[i]);
    assert.ok((a-.274)*(b-.274)<0);
  }
  const {liner,loaves}=breadBasket();
  assert.equal(box(liner).min.y,box(mat).max.y);
  for(let i=0;i<loaves.length;i+=2){
    const lower=loaves[i],upper=loaves[i+1];
    assert.ok(Math.abs(clearance(lower.attributes.position,new Mesh(liner)))<.0001);
    const top=box(lower).max.y,p=lower.attributes.position;
    const ray=new Raycaster(new Vector3(),new Vector3(0,1,0));
    const next=new Mesh(upper);
    let gap=Infinity;
    for(let j=0;j<p.count;j++)if(Math.abs(p.getY(j)-top)<.0005){
      ray.ray.origin.fromBufferAttribute(p,j).setY(0);
      gap=Math.min(gap,ray.intersectObject(next)[0].point.y-p.getY(j));
    }
    assert.ok(Math.abs(gap)<.0002);
  }
});

test('the stored stool, tub, jar and crate scans fit their rotated collision boxes',async t=>{
  const stock=HERO_ENTERABLE_BUILDINGS.flatMap(floorStock).filter(item=>item.id!=='reedTray');
  if(stock.some(item=>!existsSync(path(item.id))))return t.skip('missing scans');
  for(const {id,pose:{scale},w,d,h} of stock){
    const obj=await scan(id,{scale});
    const size=new Box3().setFromObject(obj,true).getSize(new Vector3());
    assert.ok(Math.abs(size.x-w)<.004&&Math.abs(size.z-d)<.004&&Math.abs(size.y-h)<.004,id);
  }
});
