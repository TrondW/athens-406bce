import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshLambertNodeMaterial} from 'three/webgpu';
import {oatTussock,groundSprays,shadeGroveSoil} from '../src/world/street-flora.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {originX,originZ,planSpan} from '../src/city/house-approaches.js';
import {groveSpan} from '../src/world/grove-contact.js';
import {sacredOlive,streetOlive,oliveBed} from '../src/world/sacred_olive.js';

test('the street olive keeps opposing leaves pinned to the shoots in one shadow draw',()=>{
  const tree=streetOlive(()=>0);
  const {position,normal,uv}=tree.geometry.attributes;
  assert.ok(tree.castShadow && tree.receiveShadow && tree.userData.noMerge);
  assert.equal(tree.geometry.groups.length,0);
  assert.ok(tree.geometry.index.count/3<106000);
  const {convert}=createGLFinishes({pbr:()=>({map:new T.Texture(),normalMap:new T.Texture()})});
  const shader={...T.ShaderLib.standard,uniforms:{}};
  convert(tree.material,tree).onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/vAfUV.x>.5 && !gl_FrontFacing/);
  const point=i=>new T.Vector3().fromBufferAttribute(position,i);
  let pairs=0,area=0;
  for(let i=0;i<position.count;i++){
    if(uv.getY(i)<=0)continue;
    assert.ok(point(i).equals(point(i+4)));
    for(const j of [i,i+4]){
      const length=point(j).distanceTo(point(j+2));
      const width=point(j+1).distanceTo(point(j+3));
      assert.ok(length>.05 && length<.11 && width>.009 && width<.036);
      area+=length*width*.5;
      assert.ok(uv.getY(j)*.06<.00001 && uv.getY(j+2)<.24);
      assert.ok(normal.getY(j)>0 && uv.getX(j)===1);
    }
    pairs++;
    i+=7;
  }
  // The first draft had only 14 m² of leaf surface, exposing bare tips
  // against the sky and casting almost no dappled shade on the street.
  assert.ok(pairs>18000 && area>40);
});

test('loose leaves follow the verge while the grass sprouts below grade',()=>{
  const ground=(x,z)=>87-.13*(x-215.74)-.18*(z-60.39);
  let leaves=0,shoots=0;
  const gap=p=>p.y-ground(p.x,p.z);
  oliveBed({blade(a,b,c,d,color,start,end){
    if(end===0){
      for(const p of [a,b,c,d])assert.ok(gap(p)>.0009 && gap(p)<.0111);
      leaves++;
    }else if(!start){
      assert.ok(gap(a)<0 && gap(b)<0);
      shoots++;
    }
  }},streetOlive(ground),ground);
  assert.ok(leaves>=140 && shoots>=300);
});

test('the market olive keeps pigment after renaming, with grain confined to wood and continuous seams',()=>{
  const tree=sacredOlive(0,0);
  tree.name='Tripods:street-olive';
  const bark={map:new T.Texture(),normalMap:new T.Texture()};
  const {convert}=createGLFinishes({pbr:name=>{
    assert.equal(name,'bark_brown_02');
    return bark;
  }});
  const m=convert(tree.material,tree);
  assert.ok(m.vertexColors);
  assert.equal(m.normalMap,bark.normalMap);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(shader);
  assert.equal(shader.uniforms.afDetailColor.value,bark.map);
  assert.match(shader.fragmentShader,/if\(vAfUV.y<0.\)\s*\{\s*#include <normal_fragment_maps>/);
  assert.match(shader.vertexShader,/gust\*max\(0.,uv.y\)/);
  assert.equal(tree.geometry.groups.length,0);
  const {uv,position,normal,color}=tree.geometry.attributes;
  const index=tree.geometry.index.array;
  assert.ok(index.length/3<67000);
  const a=new T.Vector3(), b=new T.Vector3();
  let barkFaces=0, leafFaces=0;
  for(let k=0;k<index.length;k+=3){
    const i=index[k];
    if(uv.getY(i)<0)barkFaces++;
    if(uv.getY(i)>0)leafFaces++;
    for(const j of [index[k+1],index[k+2]]){
      // No triangle interpolates from a blade to the bark, or across the
      // wrap seam from the last texel back to the first.
      assert.equal(Math.sign(uv.getY(i)),Math.sign(uv.getY(j)));
      assert.ok(Math.abs(uv.getX(i)-uv.getX(j))<.10);
    }
  }
  assert.ok(barkFaces>5000 && leafFaces>40000);
  for(const attr of [position,normal,color]){
    a.fromBufferAttribute(attr,0);
    b.fromBufferAttribute(attr,44);
    assert.ok(a.distanceTo(b)<.00001);
  }
  // Each root starts well beneath both the planting bed and the street.
  for(let i=0;i<9;i++){
    const ring=45*23+13*10*i;
    for(let j=0;j<13;j++)assert.ok(position.getY(ring+j)<.19);
  }
});

test('canopy shelter leaves street wear, masonry contact and open soil byte-for-byte intact',()=>{
  const n=256, m=384, x=210, z=60;
  const chart=new Uint8Array(2*n*n), shade=new Uint8Array(m*m);
  const plan=new T.DataTexture(chart,n,n,T.RGFormat);
  const groves=new T.DataTexture(shade,m,m,T.RedFormat);
  const left=Math.floor((x/groveSpan+.5)*m), top=Math.floor((z/groveSpan+.5)*m);
  for(let row=top-4;row<=top+4;row++)shade.fill(255,row*m+left-4,row*m+left+5);
  const col=Math.floor((x-originX)*n/planSpan), row=Math.floor((z-originZ)*n/planSpan);
  const root=2*(col+row*n);
  chart[root-2]=35; // lighter masonry contact
  chart[root+3]=210; // packed doorway
  shadeGroveSoil(plan,groves);
  assert.equal(chart[root],138);
  assert.equal(chart[root-2],35);
  assert.equal(chart[root+2],0);
  assert.equal(chart[root+3],210);
  assert.ok(plan.version>0);
  for(let i=0;i<n*n;i++){
    if(Math.abs(i%n-col)>5 || Math.abs(Math.floor(i/n)-row)>5)assert.equal(chart[2*i],0);
    if(2*i+1!==root+3)assert.equal(chart[2*i+1],0);
  }
  const first=chart.slice();
  shadeGroveSoil(plan,groves);
  assert.deepEqual(chart,first);
});

test('oat ribbons form a single grounded patch from every horizontal angle',()=>{
  const summer=oatTussock(true), spring=oatTussock(false);
  const {position,normal,color}=summer.attributes;
  assert.deepEqual(position.array,spring.attributes.position.array);
  assert.deepEqual(color.array,oatTussock(true).attributes.color.array);
  assert.notDeepEqual(color.array,spring.attributes.color.array);
  assert.ok(summer.index.count/3<700); // original grass_medium_02 had 1,399 triangles
  assert.ok(Math.max(...summer.index.array)<position.count);
  assert.equal(summer.groups.length,0);
  summer.computeBoundingBox();
  assert.ok(summer.boundingBox.min.y<0 && summer.boundingBox.max.y>.50);
  for(let angle=0;angle<Math.PI;angle+=Math.PI/12){
    let lo=Infinity, hi=-Infinity;
    for(let i=0;i<position.count;i++){
      const u=position.getX(i)*Math.cos(angle)+position.getZ(i)*Math.sin(angle);
      lo=Math.min(lo,u);
      hi=Math.max(hi,u);
    }
    assert.ok(hi-lo>.64&&hi-lo<1.05);
    assert.ok(Math.abs(hi+lo)<.25);
  }
  let root=0, roots=0, sunlit=0, tips=0, ripe=0;
  for(let i=0;i<position.count;i++){
    assert.ok(normal.getY(i)>.7);
    assert.ok(color.getY(i)>color.getZ(i));
    ripe+=color.getX(i)>color.getY(i);
    if(position.getY(i)<0){root+=color.getY(i);roots++;}
    if(position.getY(i)>.35){sunlit+=color.getY(i);tips++;}
  }
  // Straw heads over a foot that is still green.
  assert.ok(ripe>.25*position.count&&ripe<.75*position.count,ripe+' of '+position.count);
  assert.ok(sunlit/tips>2*root/roots);
});

test('ground sprays keep each atlas upright with distinct crown heights and shorter margins',()=>{
  const g=groundSprays(1.25,.68,8);
  assert.equal(g.index.count/3,16);
  const {position,normal,uv}=g.attributes;
  const heights=[];
  for(let i=0;i<position.count;i+=4){
    for(let j=i;j<i+4;j++){
      assert.equal(uv.getY(j),position.getY(j)>0?1:0);
      assert.ok(normal.getY(j)>.65);
    }
    assert.notEqual(uv.getX(i),uv.getX(i+1));
    heights.push((position.getY(i+2)+position.getY(i+3))/2);
  }
  assert.ok(Math.min(...heights.slice(0,2))>Math.max(...heights.slice(-2))+.16);
  assert.ok(new Set(heights.map(h=>Math.round(h*100))).size>=6);
});

test('two-sided ground lighting retains baked GI, vertex pigment and existing atlas cutouts',()=>{
  const {convert}=createGLFinishes();
  for(const geometry of [oatTussock(true),groundSprays(1.25,.68,8)]){
    const source=new MeshLambertNodeMaterial({side:T.DoubleSide,vertexColors:!!geometry.attributes.color});
    source.userData.groundFlora=true;
    if(geometry.attributes.uv){source.map=new T.Texture();source.alphaTest=.40;}
    const plants=new T.InstancedMesh(geometry,source,2);
    plants.setColorAt(0,new T.Color(.97,.92,.75));
    const m=convert(source,plants);
    assert.equal(m.vertexColors,source.vertexColors);
    assert.equal(m.map,source.map);
    assert.equal(m.alphaTest,source.alphaTest);
    assert.equal(m.side,T.DoubleSide);
    assert.equal(m.color.getHex(),0xffffff);
    attachBouncedLight(m,{});
    const shader={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/objectNormal=normalize\(objectNormal/);
    assert.match(shader.fragmentShader,/normal\*=faceDirection/);
    assert.match(shader.fragmentShader,/material.specularF90=mix/);
    assert.match(shader.fragmentShader,/agBounce\(enu,N\)/);
    assert.doesNotMatch(shader.fragmentShader,/afLeaf|afPlate/);
  }
});
