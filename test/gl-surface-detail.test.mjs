import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {texture,uv} from 'three/tsl';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {shutterJoinery} from '../src/city/house-shutters.js';
import {prizeParts} from '../src/city/athens_roads.js';
import {lightFacade,readFrontLight} from '../src/streaming/facade-light.js';
import {storagePithos,transportAmphora} from '../src/city/street-jars.js';
import {storageJars,earthenware,shelfVase} from '../src/city/storage-jars.js';
import {offerings} from '../src/living/offerings.js';
import {firedClay} from '../src/arch/dionysos-court.js';
import {vendorShade,vendorFrame} from '../src/living/street-vendors.js';
import {merchantRoof} from '../src/city/market-frames.js';

const textures={plaster:new T.Texture(),stone:new T.Texture(),earth:new T.Texture()};
const scans={map:new T.Texture(),armMap:new T.Texture(),normalMap:new T.Texture()};
function compile(material){
  const s={...T.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(s);
  return s;
}

test('measured relief follows the matching scan chart and coexists with indirect light',()=>{
  const normal=createGLFinishes({textures,pbr:()=>scans});
  const fallback=createGLFinishes({textures,pbr:()=>({...scans,normalMap:null})});
  for(const [name,coord] of [['athens-road-packed-earth','gritUV'],
    ['athens-fieldstone-socle-pbr','texCoord'],['stone:timber','texCoord']]){
    const source=new MeshStandardNodeMaterial({name});
    const mesh=new T.Mesh(new T.BoxGeometry(),source);
    const material=normal.convert(source,mesh),other=fallback.convert(source,mesh);
    assert.notEqual(material.customProgramCacheKey(),other.customProgramCacheKey());
    attachBouncedLight(material,{});
    const {uniforms:u,fragmentShader:f}=compile(material);
    assert.equal(u.afScanNormal.value,scans.normalMap);
    assert.ok(u.afScanSpan.value>0&&u.afScanSpan.value<3);
    assert.ok(f.includes('afScan('+coord+')'));
    assert.ok(f.includes('texture2D(afDetailColor,'+coord+')'));
    assert.match(f,/agBounce\(enu,N\)/);
    assert.doesNotMatch(compile(other).fragmentShader,/#define AF_SCAN/);
    assert.equal(material.normalMap,null);
    source.normalMap=new T.Texture();
    const direct=createGLFinishes({textures,pbr:()=>scans}).convert(source,mesh);
    assert.equal(direct.normalMap,source.normalMap);
    assert.equal(compile(direct).uniforms.afScanNormal,undefined);
  }
  const source=new MeshStandardNodeMaterial({name:'athens-corrugated-terracotta-pbr'});
  assert.equal(compile(normal.convert(source,new T.Mesh())).uniforms.afScanNormal,undefined);
});

test('fitted clay pans never request a second set of photographed roof normals',()=>{
  let requested=false;
  const pbr=()=>{requested=true;return {
    map:scans.map,armMap:scans.armMap,
    get normalMap(){assert.fail('unused roof normal requested')},
  }};
  const {convert}=createGLFinishes({textures,pbr});
  const source=new MeshStandardNodeMaterial({name:'athens-corrugated-terracotta-pbr'});
  const {uniforms}=compile(convert(source,new T.Mesh()));
  assert.equal(requested,true);
  assert.equal(uniforms.afScanNormal,undefined);
});

test('sand carries across surveyed kerbs and road edges in the same city coordinates',()=>{
  const {convert}=createGLFinishes({textures,pbr:()=>scans});
  const kerb=new MeshStandardNodeMaterial({name:'athens-road-kerb-pbr'});
  const road=new MeshStandardNodeMaterial({name:'athens-road-packed-earth'});
  const g=new T.BoxGeometry(),mesh=new T.Mesh(g);
  const step=compile(convert(kerb,mesh));
  g.setAttribute('channel',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count),1));
  const raised=compile(convert(kerb,mesh));
  const packed=compile(convert(road,mesh));
  const field=s=>s.fragmentShader.match(/vec3 afSand\(vec2 p\)\{[^}]+\}/)?.[0];
  assert.equal(field(step),undefined);
  assert.ok(field(raised));
  assert.equal(field(raised),field(packed));
  assert.match(raised.fragmentShader,/afSand\(vAfWorld.xz\)/);
  assert.match(packed.fragmentShader,/vec2 p=vAfWorld.xz;[^}]+afSand\(p\)/);
});

test('only profiled fort masonry receives dressed stone edges and station-based runoff',()=>{
  const {convert}=createGLFinishes({textures});
  for(const part of ['wall-socle','gate-ashlar','wall-mudbrick']){
    const m=new MeshStandardNodeMaterial({name:'themistoclean-'+part+'-pbr'});
    const g=new T.BoxGeometry(),mesh=new T.Mesh(g,m);
    const plain=compile(convert(m,mesh));
    g.setAttribute('wallProfile',new T.Uint8BufferAttribute(new Uint8Array(4*g.attributes.position.count),4,true));
    const {fragmentShader:f}=compile(convert(m,mesh));
    assert.doesNotMatch(plain.fragmentShader,/#define AF_FORT/);
    assert.match(f,/#define AF_FORT/);
    assert.match(f,/float afPores\(vec2 q\)/);
    assert.match(f,/float station=4\.\*vAfUV.x/);
    assert.match(f,/afJoint\(y,h,lip.*px.y\)/);
    assert.match(f,/afJoint\(run,w,lip.*px.x\)/);
    assert.doesNotMatch(f,/gl_InstanceID/);
  }
});

test('the shop hem moves in both eye and shadow views without shifting a rail or shared bake',()=>{
  const clock={value:23}, {convert}=createGLFinishes({textures,clock});
  const g=vendorShade(),{position:p,uv}=g.attributes;
  const positions=p.array.slice();
  const source=new MeshStandardNodeMaterial({name:'agora-woven-canopy-sss-tsl',vertexColors:true,side:T.DoubleSide});
  const shop=new T.InstancedMesh(g,source,5);
  shop.name='athens-streetfront-awnings:c1_3';
  const shade=compile(convert(source,shop));
  const depth={...T.ShaderLib.depth,uniforms:{}};
  shop.customDepthMaterial.onBeforeCompile(depth);
  for(const s of [shade,depth]){
    assert.equal(s.uniforms.afTime,clock);
    assert.match(s.vertexShader,/afPull\*\(\.079\*afDrape/);
    assert.doesNotMatch(s.vertexShader,/gl_InstanceID/);
  }
  assert.match(shade.fragmentShader,/#define AF_VENDOR_SHADE/);
  assert.match(shade.fragmentShader,/fwidth\(twine\)/);
  assert.deepEqual(p.array,positions);
  let edges=0;
  for(let i=0;i<p.count;i++){
    const side=Math.abs(p.getX(i))>1.6501;
    if(!side&&Math.abs(p.getZ(i)-.025)<=1.0751)continue;
    const t=side?uv.getY(i):uv.getX(i);
    const across=side?uv.getX(i):uv.getY(i);
    const f=Math.min(across,1-across)/(side?.11:.21);
    assert.ok(f>0&&f<=1.00001);
    const pull=f*f*Math.sin(t*Math.PI);
    assert.ok(p.getY(i)-.092*pull>2.21);
    if(f>.999)edges++;
  }
  assert.ok(edges>100);
  const other=new T.InstancedMesh(g,source,3);
  assert.doesNotMatch(compile(convert(source,other)).fragmentShader,/#define AF_VENDOR_SHADE/);
  assert.equal(other.customDepthMaterial,undefined);
  const wood=new MeshStandardNodeMaterial({name:'stone:timber'});
  const frame=new T.InstancedMesh(vendorFrame(),wood,3);
  const bare=convert(wood,frame);
  frame.name='athens-streetfront-awning-frames:c1_3';
  const tied=convert(wood,frame);
  assert.match(compile(tied).fragmentShader,/#define AF_VENDOR_FRAME/);
  assert.doesNotMatch(compile(bare).fragmentShader,/#define AF_VENDOR_FRAME/);
  assert.equal(frame.customDepthMaterial,undefined);
});

test('the woven border follows the loose edge of every pitched cloth and stirs in both views',()=>{
  const clock={value:7},{convert}=createGLFinishes({textures,clock});
  const source=new MeshStandardNodeMaterial({name:'agora-woven-canopy-sss-tsl',vertexColors:true,side:T.DoubleSide});
  const roof=new T.InstancedMesh(merchantRoof(0),source,1);
  const single=new T.Mesh(merchantRoof(1),source);
  const cloth=compile(convert(source,roof));
  assert.match(cloth.fragmentShader,/#define AF_VENDOR_SHADE/);
  assert.match(cloth.vertexShader,/attribute vec2 selvage/);
  assert.match(compile(convert(source,single)).fragmentShader,/#define AF_VENDOR_SHADE/);
  assert.notEqual(roof.customDepthMaterial,single.customDepthMaterial);
  for(const mesh of [roof,single]){
    const depth={...T.ShaderLib.depth,uniforms:{}};
    mesh.customDepthMaterial.onBeforeCompile(depth);
    for(const s of [cloth,depth]){
      assert.equal(s.uniforms.afTime,clock);
      assert.match(s.vertexShader,/afFree=max\(0\.,selvage\.x-\.3\)/);
      assert.equal(s.vertexShader.match(/attribute vec2 selvage/g).length,1);
    }
  }
  const {position:p,selvage:s}=roof.geometry.attributes;
  const levels=[],corners=new Map();
  for(let i=0;i<p.count;i++){
    const fall=s.getX(i),t=s.getY(i);
    assert.ok(fall>=0&&fall<=1&&t>=0&&t<=1);
    if(Math.abs(p.getX(i))<=2.30&&Math.abs(p.getZ(i))<=1.65)assert.equal(fall,0);
    if(fall===1&&p.getZ(i)>1.71)levels.push(p.getY(i));
    if(fall>0&&(t===0||t===1)){
      const key=[p.getX(i),p.getY(i),p.getZ(i),fall].join('/');
      corners.set(key,(corners.get(key)??0)+1);
    }
  }
  assert.ok(levels.length>30&&Math.max(...levels)-Math.min(...levels)>.12);
  assert.ok(corners.size>20);
  for(const count of corners.values())assert.equal(count,2);
});

test('the baked prize relief attenuates the city bounce and retains vertex tints',()=>{
  const fields=readFrontLight(Uint8Array.from(readFileSync(new URL('../src/data/prize.bin',import.meta.url))).buffer);
  for(const g of prizeParts().slice(0,2)){
    const source=new MeshStandardNodeMaterial({name:'stone:pentelic',vertexColors:true});
    const mesh=new T.Mesh(g,source);
    lightFacade(mesh,g,fields);
    assert.ok(g.attributes.frontLight.normalized);
    for(const marble of [null,new T.Texture()]){
      const {convert}=createGLFinishes({textures:{marble}});
      const m=convert(mesh.material,mesh);
      mesh.name='tripods-prize-stone';
      const prize=convert(mesh.material,mesh);
      const sculpted=compile(prize);
      assert.match(sculpted.vertexShader,/attribute vec2 frontLight/);
      assert.equal(sculpted.fragmentShader.includes('#define AF_PRIZE'),!!marble);
      assert.doesNotMatch(compile(m).fragmentShader,/#define AF_PRIZE/);
      mesh.name='';
      const plain=convert(mesh.material,new T.Mesh(new T.BoxGeometry(),mesh.material));
      assert.notEqual(m,plain);
      assert.ok(m.vertexColors);
      assert.doesNotMatch(compile(plain).vertexShader,/frontLight/);
      attachBouncedLight(m,{});
      const {vertexShader:v,fragmentShader:f}=compile(m);
      assert.match(v,/vAfDetail=vec4\(0\.,0\.,frontLight\)/);
      assert.match(f,/diffuseColor.rgb\*=mix\(vec3\(\.46,\.415,\.38\),vec3\(1\.\),vAfDetail.z\)/);
      const occlusion=f.indexOf('indirectDiffuse*=.21+.79*vAfDetail.w');
      assert.ok(occlusion>f.indexOf('agBounce(enu,N)')&&f.indexOf('agBounce(enu,N)')>0);
      assert.ok(occlusion<f.indexOf('#include <aomap_fragment>'));
    }
  }
});

test('open street vessels darken the bore and resolve fine throwing marks on the unpainted batches only',()=>{
  const {convert}=createGLFinishes({textures});
  const clay=firedClay(0xbb724a);
  for(const [name,geo] of [['athens-terracotta-pithoi',storagePithos()],['athens-street-amphorae:c1_3',transportAmphora()]]){
    const mesh=new T.InstancedMesh(geo,clay,2);
    const plain=convert(clay,mesh);
    mesh.name=name;
    const target=convert(clay,mesh),s=compile(target);
    assert.notEqual(target,plain);
    assert.equal(target.color.getHex(),clay.color.getHex());
    assert.match(s.fragmentShader,/#define AF_STREET_JAR/);
    assert.match(s.fragmentShader,/fwidth\(phase\)/);
    assert.match(s.vertexShader,/dot\(position.xz,normal.xz\)/);
    assert.match(s.vertexShader,/instanceMatrix\[3\]\.xz/);
    assert.doesNotMatch(s.vertexShader,/gl_InstanceID/);
    assert.doesNotMatch(compile(plain).fragmentShader,/#define AF_STREET_JAR/);
    const {position:p,normal:n}=geo.attributes;
    let inner=0,outer=0;
    for(let i=0;i<p.count;i++){
      const radial=p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i);
      if(p.getY(i)<.33||p.getY(i)>.67)continue;
      if(radial<-.042)inner++;
      if(radial>.042)outer++;
    }
    assert.ok(inner>=20&&outer>=20);
    const painted=clay.clone();
    painted.vertexColors=true;
    assert.doesNotMatch(compile(convert(painted,mesh)).fragmentShader,/#define AF_STREET_JAR/);
  }
});

test('house weather and slab offsets use stable placement across instance compaction',()=>{
  const {convert}=createGLFinishes({textures,pbr:null});
  const source=new MeshStandardNodeMaterial({name:'athens-lime-plaster-pbr'});
  const atlas=new T.Texture();
  atlas.name='house-wall-visibility';
  source.aoNode=texture(atlas,uv(1)).r;
  const g=new T.BoxGeometry();
  g.setAttribute('uv1',g.getAttribute('uv').clone());
  const mesh=new T.InstancedMesh(g,source,5);
  const house=convert(source,mesh);
  attachBouncedLight(house,{});
  const wall=compile(house);
  const slab=compile(convert(new MeshStandardNodeMaterial({name:'Acropolis • worn court paving'}),mesh));
  for(const s of [wall,slab]){
    assert.match(s.vertexShader,/vAfDetail\.zw=.*instanceMatrix\[3\]\.xz/);
    assert.doesNotMatch(s.vertexShader,/gl_InstanceID/);
  }
  assert.equal(wall.uniforms.afChart.value,atlas);
  assert.match(wall.vertexShader,/vAfLime=abs\(normal.y\)/);
  assert.match(wall.fragmentShader,/agBounce\(enu,N\)[\s\S]*indirectDiffuse\*=afShelter/);
  assert.doesNotMatch(slab.fragmentShader,/indirectDiffuse\*=afShelter/);
  assert.match(slab.fragmentShader,/p\.xz\+=vAfDetail\.zw/);
});

test('both cart jar batches retain the fired inclusions and the original tinted lid and foot',()=>{
  const clay=earthenware(),{convert}=createGLFinishes({textures});
  const batches=storageJars([{x:4,y:2,z:1}],[{x:2,y:1,z:3}],clay);
  assert.equal(batches.length,2);
  for(const mesh of batches){
    const material=convert(clay,mesh),s=compile(material);
    assert.ok(material.vertexColors);
    assert.equal(material.bumpMap,clay.bumpMap);
    assert.equal(material.bumpScale,clay.bumpScale);
    assert.match(s.fragmentShader,/#define AF_STORAGE_JAR/);
    assert.doesNotMatch(s.fragmentShader,/#define AF_STREET_JAR/);
    assert.match(s.vertexShader,/instanceMatrix\[3\]\.xz/);
    assert.doesNotMatch(compile(convert(clay,new T.Mesh(mesh.geometry,clay))).fragmentShader,/#define AF_STORAGE_JAR/);
  }
});

test('the theatre wares wrap kiln clouds across the belly and place the contact on each ring foot',()=>{
  const {convert}=createGLFinishes({textures});
  const pots=storageJars([{x:1,y:0,z:3}],[{x:4,y:1,z:3}]);
  for(const wave of [true,false]){
    const {geometry,material}=shelfVase(wave);
    pots.push(new T.InstancedMesh(geometry,material,1));
  }
  for(const pot of pots){
    const {fragmentShader:f}=compile(convert(pot.material,pot));
    const clay=f.match(/#if defined\(AF_SLIP\) \|\| defined\(AF_STORAGE_JAR\)[^#]+/)?.[0];
    assert.match(clay,/float wash=.*afStone\(p\*.*weights\)/);
    assert.doesNotMatch(clay,/texture2D\(afPlate,oblique/);
    const painted=!!pot.geometry.attributes.slip;
    assert.ok(f.includes(painted?'#define AF_SLIP':'#define AF_STORAGE_JAR'));
    const {uv,position:p}=pot.geometry.attributes;
    let feet=0;
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getY(i))>.001)continue;
      const height=painted?(uv.getY(i)*offerings.length)%1:p.getY(i);
      assert.ok(height<.015);
      feet++;
    }
    assert.ok(feet>20);
  }
});

test('onsite beams and shutters carry lengthwise fibres without replacing original UVs',()=>{
  const {convert}=createGLFinishes({textures,pbr:()=>scans});
  const source=new MeshStandardNodeMaterial({name:'athens-weathered-timber-pbr'});
  const v=new T.Vector3(),a=new T.Vector3();
  const counts={wood:0,shutters:0};
  for(const [id,house] of buildHouseArchetypes().entries()){
    for(const [kind,g] of [['wood',house.wood],['shutters',shutterJoinery(house)]]){
      if(!g)continue;
      const mesh=new T.InstancedMesh(g,source,3);
      mesh.name='neighborhoods:arch'+id+'-'+kind+':t0_0';
      const original=g.attributes.uv?.array.slice();
      const finish=convert(source,mesh);
      const {position:p,afBoard:board}=g.attributes;
      assert.deepEqual(g.attributes.uv?.array,original);
      assert.equal(board.count,p.count);
      assert.ok(board.array.every(Number.isFinite));
      const shader=compile(finish);
      assert.match(shader.vertexShader,/vAfUV=afBoard\+fract/);
      assert.doesNotMatch(shader.vertexShader,/gl_InstanceID/);
      assert.match(shader.fragmentShader,/#define AF_CUT_BOARDS/);
      assert.equal(convert(source,mesh),finish);
      assert.equal(g.attributes.afBoard,board);
      const indices=g.index?.array;
      for(let i=0;i<(indices?.length??p.count);i+=3){
        const j=indices?indices[i]:i;
        const cut=board.getX(j)<-3;
        for(let k=1;k<3;k++)assert.equal(board.getX(indices?indices[i+k]:i+k)<-3,cut);
        if(!cut)continue;
        assert.ok(board.getX(j)+1<-2);
        a.fromBufferAttribute(p,j);
        const b=j+1,c=j+(indices?3:2);
        const w=v.fromBufferAttribute(p,b).distanceTo(a);
        const h=v.fromBufferAttribute(p,c).distanceTo(a);
        const along=w>h?b:c,across=w>h?c:b;
        assert.equal(board.getX(j),board.getX(along));
        assert.equal(board.getY(j),board.getY(across));
        assert.ok(Math.abs(board.getY(along)-board.getY(j)-.43*Math.max(w,h))<1e-5);
        counts[kind]++;
        i+=3;
      }
    }
  }
  assert.ok(counts.wood>5000&&counts.shutters>3000);
});

test('terrace masonry follows the scaled wall, preserving the shared stone on stairs',()=>{
  const build=createGLFinishes({textures,pbr:()=>scans});
  const source=new MeshStandardNodeMaterial({name:'athens-fieldstone-socle-pbr'});
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),source,2);
  mesh.name='neighborhoods:stepped-terraces:q0';
  const wall=build.convert(source,mesh);
  const shader=compile(wall);
  assert.match(shader.fragmentShader,/#define AF_RETAINING/);
  assert.match(shader.vertexShader,/position.xz\*metres.xz/);
  assert.equal(shader.uniforms.afScanNormal.value,scans.normalMap);
  mesh.name='neighborhoods:entry-stairs-8step:q0';
  const stair=build.convert(source,mesh);
  assert.notEqual(wall.customProgramCacheKey(),stair.customProgramCacheKey());
  assert.doesNotMatch(compile(stair).fragmentShader,/#define AF_RETAINING/);
  mesh.geometry.setAttribute('cheekChart',new T.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count*3),3));
  const fitted=build.convert(source,mesh);
  assert.notEqual(fitted.customProgramCacheKey(),stair.customProgramCacheKey());
  const bond=compile(fitted);
  assert.match(bond.vertexShader,/dot\(cheekChart.xy,metres.xz\)/);
  assert.match(bond.fragmentShader,/#define AF_CHEEK/);
  assert.match(bond.fragmentShader,/bed=clamp\(\.37\*vAfLocal.y/);
  assert.equal(bond.uniforms.afScanNormal.value,scans.normalMap);
});
