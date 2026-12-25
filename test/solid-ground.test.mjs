// No grass through stone: the outlines of everything solid, and who asks them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {BoxGeometry,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,Object3D} from 'three';
import * as S from '../src/world/solid-ground.js';
import {outline} from '../tools/solid-outline.js';
import {covered,file,rings,cityTiles} from '../tools/bake-solids.mjs';
import {Scan} from '../tools/solid-scan.js';
import {declareRole} from '../src/core/roles.js';
import {declareFinish} from '../src/materials/finish.js';
const packed=zlib.gunzipSync(fs.readFileSync(file)),city=()=>S.useSolids(S.unpack(packed));
const N=512,field=paint=>{const f=new Uint8Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)f[j*N+i]=paint((i+.5)/8,(j+.5)/8)?1:0;return f};

test('outlines keep to the stones, close the joints between them and forget crumbs',()=>{
  // A pavement of slabs with finger-wide joints, a boulder, a pebble, and a flower bed left open in the pavement.
  const slab=(x,z)=>x>10&&x<30&&z>5&&z<25&&x%1.25>.13&&!(x>18&&x<22&&z>12&&z<16),stone=(x,z)=>Math.hypot(x-45,z-40)<1.5,pebble=(x,z)=>Math.hypot(x-50.06,z-10.06)<.12;
  const list=[{i:-3,j:2,rings:outline(field((x,z)=>slab(x,z)||stone(x,z)||pebble(x,z)),N)}];S.useSolids(S.unpack(S.pack(list)));
  const at=(x,z)=>S.solidAt(x-3*64,z+2*64);
  for(let x=10.2;x<29.8;x+=.21)for(let z=5.2;z<24.8;z+=.23){if(x>17.7&&x<22.3&&z>11.7&&z<16.3)continue;assert.ok(at(x,z),x+','+z)}
  for(const [x,z] of [[20,14],[18.3,12.3],[9.8,10],[30.2,20],[50,10],[45,38.2],[46.8,40]])assert.ok(!at(x,z),'earth at '+x+','+z);
  for(let a=0;a<6.3;a+=.1){assert.ok(at(45+1.4*Math.cos(a),40+1.4*Math.sin(a)));assert.ok(!at(45+1.68*Math.cos(a),40+1.68*Math.sin(a)))}
  assert.deepEqual(rings(S.pack(list)),list);assert.ok(S.surveyed(-170,140));assert.ok(!S.surveyed(-120,140));
});
test('the bits for the grass say the same as the outlines, everywhere in the city',()=>{
  city();assert.equal(S.solidSquares(),cityTiles().length);assert.ok(fs.statSync(file).size<1e6,'under a megabyte');
  let s=7,on=0;const r=()=>(s=s*48271%2147483647)/2147483647,tiles=cityTiles();
  for(let k=0;k<6000;k++){
    const [i,j]=tiles[Math.floor(r()*tiles.length)],x=i*64+Math.floor(r()*128)/2,z=j*64+Math.floor(r()*128)/2,b=S.solidBits(x,z);
    for(let n=0;n<16;n++){const q=S.solidAt(x+(n%4+.5)/8,z+((n>>2)+.5)/8);on+=q;assert.equal(b>>n&1,q?1:0)}
  }
  assert.ok(on>1000);
});
test('a field stone laid beside the walker counts at once, and the grass there is asked again',async()=>{
  S.useSolids();const {grassChart,CELL,N:size}=await import('../src/plants/grass-field.js'),chart=grassChart((x,z,out)=>{out[0]=1;out[1]=.6;out[3]=1});
  for(let i=0;i<4000&&!chart.settled;i++)chart.update(5000,5000,50);
  const of=(x,z)=>chart.stone.image.data[(Math.floor(z/CELL)&size-1)*size+(Math.floor(x/CELL)&size-1)];
  assert.equal(of(5003.2,5001.2),0);S.layStone(5003.2,5001.2,.6,.3,.4);
  assert.ok(S.solidAt(5003.2,5001.2));assert.ok(!S.solidAt(5003.2,5001.7));assert.notEqual(of(5003.2,5001.2),0);
  const version=chart.stone.version;for(let i=0;i<8;i++)chart.update(5000,5000);assert.ok(chart.stone.version>version);chart.dispose();
});
test('planted herbs give way to stone, keep their number, and stay on the earth',()=>{
  S.useSolids(S.unpack(S.pack([{i:0,j:0,rings:outline(field(x=>x>20&&x<30),N)}])));
  const m=new MeshStandardMaterial();m.userData.groundFlora=true;const mesh=new InstancedMesh(new BoxGeometry(),m,3),o=new Object3D();mesh.position.set(5,0,0);
  [[10,30],[20,30],[30,30]].forEach(([x,z],i)=>{o.position.set(x,2,z);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});
  assert.ok(S.groundPlant(mesh));assert.equal(S.rooted(mesh),1);assert.equal(mesh.count,3);const q=new Matrix4(),size=i=>{mesh.getMatrixAt(i,q);return q.determinant()};
  assert.deepEqual([0,1,2].map(i=>Math.round(size(i))),[1,0,1]);
  m.userData.groundFlora=false;assert.ok(!S.groundPlant(mesh),'a climber or a tree is not asked');
});
test('all that sows grass or herbs asks the solid ground',()=>{
  const read=f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
  // Whatever is planted in one piece passes the engine or the tree batches; what is sown round the walker asks for itself.
  assert.match(read('core/gl-engine.js'),/if\(groundPlant\(o\)\)rooted\(o\)/);assert.equal(read('world/tree-batches.js').match(/if\(groundPlant\((source|mesh)\)\)rooted\(\1\)/g).length,2);
  for(const f of ['world/ground-dressing.js','world/civic-growth.js','world/athens_flora.js'])assert.match(read(f),/solidWithin\(/,f);
  for(const f of ['world/loose-stones.js','world/basin-fields.js'])assert.match(read(f),/layStone\(/,f);
  const field=read('plants/grass-field.js');assert.equal(field.match(/gSolid\((foot|stem)\)\?/g).length,3,'blades, flowers and turf');
  // The outlines must be there before the first plant.
  assert.match(read('core/gl-engine.js'),/await Promise\.all\(\[[^\n]*loadSolidGround\(\)/);
});
test('a new floor, kerb or step is seen without being named anywhere',()=>{
  const root=new Object3D(),earth=declareRole(new Mesh(new BoxGeometry(64,1,64),new MeshStandardMaterial({name:'earth'})),{ground:'core'});earth.position.set(32,-.5,32);
  const step=new Mesh(new BoxGeometry(3,.4,2),declareFinish(new MeshStandardMaterial({name:'whatever'}),{kind:'stone'}));step.position.set(20,0,30);root.add(earth,step);root.updateMatrixWorld(true);
  const s=new Scan(root,0,0,64,.125).ground();S.useSolids(S.unpack(S.pack([{i:0,j:0,rings:outline(s.fixed,N)}])));
  assert.ok(S.solidAt(20,30));assert.ok(S.solidAt(21.4,30.9));assert.ok(!S.solidAt(21.7,30));assert.ok(!S.solidAt(20,31.3));
});
test('every floor, kerb, stair and quay that the city builds is in the outlines',async()=>{
  city();const {buildGround,unknown}=await import('../tools/built-ground.mjs'),had=JSON.parse(fs.readFileSync(covered,'utf8')),now=unknown(await buildGround());
  const fresh=Object.entries(now).filter(([k,[a]])=>a>(had[k]??0)+1.5).map(([k,[a,x,z,name]])=>name.slice(0,80)+' at '+x.toFixed(1)+','+z.toFixed(1)+' ('+(a-(had[k]??0)).toFixed(1)+' m²)');
  assert.deepEqual(fresh,[],'Grass would come through this. Run node tools/bake-solids.mjs --at '+(fresh[0]?.match(/ at (\S+)/)[1]??''));
});
