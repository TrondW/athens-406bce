import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildOdeionOfPericles} from '../src/world/athens_monuments.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';

let site;
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' expected '+b);
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const bounds=name=>new T.Box3().setFromObject(site.getObjectByName(name),true);
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    site=buildOdeionOfPericles();
    // Inspect bearings in the hall's local frame.
    site.position.set(0,0,0);
    site.rotation.y=0;
    site.updateMatrixWorld(true);
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document; else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image; else globalThis.Image=Image;
  }
});

test('one south colonnade bears on the top step and carries the lintels and porch deck',()=>{
  const rows=[];
  site.traverse(m=>{if(m.isInstancedMesh)rows.push(m)});
  assert.equal(rows.length,1);
  const [columns]=rows;
  assert.equal(columns.count,9);
  const base=bounds('monument:stepped-crepidoma'),beams=bounds('Odeion:beams');
  const deck=bounds('Odeion:deck'),hall=bounds('Odeion:hall');
  near(hall.max.x-hall.min.x,62.4);
  near(hall.min.z,-34.3);
  near(beams.max.y,deck.min.y);
  const matrix=new T.Matrix4();
  for(let i=0;i<columns.count;i++){
    columns.getMatrixAt(i,matrix);
    const b=new T.Box3().setFromBufferAttribute(columns.geometry.attributes.position).applyMatrix4(matrix);
    const c=b.getCenter(vec());
    near(c.x,(i-4)*6.15);
    near(c.z,33.85);
    near(b.min.y,base.max.y);
    near(b.max.y,beams.min.y);
    assert.ok(b.max.z<base.max.z && b.min.z>hall.max.z);
  }
  // From outside the central pair of bays, both doors should be visible.
  for(const x of [-3.075,3.075]){
    const [hit]=new T.Raycaster(vec(x,2,36),vec(0,0,-1)).intersectObject(site);
    assert.ok(hit.point.z>hall.max.z&&hit.point.z<hall.max.z+.65);
  }
});

test('the four tiled planes meet at one apex and no tower breaks their profile',()=>{
  const shell=site.getObjectByName('Odeion:slopes');
  const {position:p,normal:n}=shell.geometry.attributes;
  assert.equal(p.count,12);
  const hips=new Set();
  for(let i=0;i<p.count;i+=3){
    assert.ok(n.getY(i)>.9);
    const x=p.getX(i),z=p.getZ(i);
    near(Math.abs(x),32.25);
    near(Math.abs(z),35.35);
    hips.add([x,z].join(','));
    near(p.getY(i),0);
    near(p.getY(i+1),0);
    near(p.getX(i+2),0);
    near(p.getY(i+2),14.5);
    near(p.getZ(i+2),0);
  }
  assert.equal(hips.size,4);
  const roof=bounds('Odeion:slopes'),top=new T.Box3().setFromObject(site,true).max.y;
  assert.ok(top>roof.max.y && top<roof.max.y+.21);
  const tiles=site.getObjectByName('Odeion:cover-tiles').geometry.attributes.position;
  for(let i=0;i<tiles.count;i++){
    const y=14.5*(1-Math.max(Math.abs(tiles.getX(i))/32.25,Math.abs(tiles.getZ(i))/35.35));
    const gap=tiles.getY(i)-y;
    assert.ok(gap>-.02&&gap<.26,'cover tile offset '+gap);
  }
});

test('each visible corner has a single exposed face on the fascia, parapet and roof edge',()=>{
  // Two faces at the first hit turn black in the path-traced study.
  // Offset each sample from the diagonal of the triangulated stone.
  function single(mesh,origin,direction,distance){
    const hits=new T.Raycaster(origin,direction).intersectObject(mesh);
    const front=hits.filter(h=>Math.abs(h.distance-distance)<.0001);
    assert.equal(front.length,1,'faces at '+origin.toArray().join(', '));
    near(hits[0].distance,distance);
  }
  const lip=site.getObjectByName('Odeion:antefixes');
  const wall=site.getObjectByName('podium:analemma-buttresses');
  const cap=site.getObjectByName('podium:chamfered-coping');
  const down=vec(0,-1,0);
  for(const sx of [-1,1]){
    single(site,vec(40*sx,8.071,33.91),vec(-sx,0,0),40-31.2);
    // Sample each side of the joint between the return and the frieze.
    for(const x of [30.28,30.32])single(site,vec(x*sx,8.071,40),vec(0,0,-1),40-34.3);
    for(const sz of [-1,1]){
      single(wall,vec(40*sx,-.361,37.54*sz),vec(-sx,0,0),40-34.7);
      single(wall,vec(34.52*sx,-.361,40*sz),vec(0,0,-sz),40-37.8);
      single(cap,vec(34.52*sx,1,37.54*sz),down,1-.16);
      single(lip,vec(32.165*sx,10,35.221*sz),down,10-8.985);
    }
  }
});
