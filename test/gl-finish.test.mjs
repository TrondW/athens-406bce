import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshStandardNodeMaterial,MeshBasicNodeMaterial} from 'three/webgpu';
import {texture,uv} from 'three/tsl';
import {classifyFinish,createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {votiveWares,brushwork,offerings} from '../src/living/offerings.js';
import {courtBounds} from '../src/world/summit-contact.js';
import {summitPoint,westBay} from '../src/world/parthenon-axis.js';
import {chamberLamps,partitionZ} from '../src/arch/parthenon.js';
import {castPosition} from '../src/arch/parthenon-cast.js';
import {courtSlab} from '../src/city/court-courses.js';
import {marbleMaterial} from '../src/materials/marble.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('WebGL carries cached node tints and roughness across timber, clay and lacquer',()=>{
  const adapter=createGLFinishes({pbr:null});
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),3);
  for(const [variant,tint,roughness] of [['timber',0x907050,.875],['timber',0x604030,.75],
    ['terracotta',0xb06040,1],['terracotta',0,0]]){
    const material=offlineMonument(()=>marbleMaterial({variant,tint,roughness}));
    const gl=adapter.convert(material,mesh);
    assert.equal(gl.color.getHex(),tint);
    assert.equal(gl.roughness,roughness);
    assert.equal(adapter.convert(material,mesh),gl);
  }
  const untinted=offlineMonument(()=>marbleMaterial({variant:'timber'}));
  assert.equal(adapter.convert(untinted,mesh).color.getHex(),0x7b5435);
  adapter.dispose();
});

function plates(){
  return Object.fromEntries(['marble','stone','earth','plaster'].map(k=>[k,new T.Texture()]));
}
test('roof firing uses the authored pan chart only on fitted house roofs',()=>{
  const adapter=createGLFinishes({textures:plates(),pbr:null});
  const roof=new T.MeshStandardMaterial({name:'athens-corrugated-terracotta-pbr'});
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),roof,2);
  const plain=adapter.convert(roof,mesh);
  mesh.geometry.setAttribute('clayPanel',new T.BufferAttribute(new Float32Array(72),3));
  const tiled=adapter.convert(roof,mesh);
  assert.notEqual(tiled,plain);
  const {vertexShader,fragmentShader}=compile(tiled);
  assert.match(vertexShader,/attribute vec3 clayPanel/);
  assert.match(vertexShader,/instanceMatrix\[3\]\.xz/);
  assert.match(fragmentShader,/#define AF_CLAY_PANEL/);
  assert.doesNotMatch(compile(plain).fragmentShader,/#define AF_CLAY_PANEL/);
  adapter.dispose();
});
function compile(material){
  const s=T.ShaderLib[material.isMeshBasicMaterial?'basic':'standard'];
  const shader={vertexShader:s.vertexShader,fragmentShader:s.fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}
function part(name,features={},basic=false){
  const material=basic?new MeshBasicNodeMaterial():new MeshStandardNodeMaterial();
  material.name=name;
  const geo=new T.BoxGeometry();
  for(const [key,n] of Object.entries(features)){
    geo.setAttribute(key,new T.Float32BufferAttribute(new Float32Array(n*geo.attributes.position.count),n));
  }
  return new T.Mesh(geo,material);
}

test('distinct substrates in the shared city and monument collections',()=>{
  for(const [name,finish] of [
    ['stone:pentelic','marble'],['stone:weathered','marble'],['stone:timber','wood'],
    ['metal:bronze','bronze'],['stone:terracotta','roof'],['stone:terracottafloor','pottery'],
    ['athens-lime-plaster-pbr','plaster'],['athens-road-ceremonial-pbr','road'],
    ['athens-road-kerb','paving'],['Acropolis • worn court paving','paving'],
    ['monumental-coursed-ashlar-pbr','stone'],['weathered-olive-fol-0','leaf'],
    ['poly:cinnabar_red','pigment'],['poly:ochre_gold','pigment'],
  ]){
    const mesh=part(name);
    assert.equal(classifyFinish(mesh.material,mesh),finish,name);
  }
  const anonymous=part('',{aux:4});
  assert.equal(classifyFinish(anonymous.material,anonymous,'city/monuments-zone:west'),'stone');
  assert.equal(classifyFinish(anonymous.material,anonymous),'plain');
});

test('shared plate programs keep live uniforms and GI hooks on instance transforms',()=>{
  const wetness={value:.12},origin={value:new T.Vector3()},textures=plates();
  const {convert}=createGLFinishes({textures,wetness,origin});
  const col=part('stone:pentelic',{aux:4}),bronze=part('metal:bronze',{aux:4});
  const marble=convert(col.material,col);
  assert.ok(marble.isMeshStandardMaterial&&!marble.isNodeMaterial);
  // Marble has its own crystals and tooling. Everything else shares.
  const gold=part('metal:gold',{aux:4}),shared=convert(bronze.material,bronze).customProgramCacheKey();
  assert.notEqual(marble.customProgramCacheKey(),shared);
  assert.equal(convert(gold.material,gold).customProgramCacheKey(),shared);
  assert.match(compile(marble).fragmentShader,/#define AF_MARBLE/);
  assert.notEqual(marble.color.getHex(),0xffffff);
  assert.equal(col.material.color.getHex(),0xffffff);
  assert.equal(convert(col.material,col),marble);
  assert.equal(convert(marble,col),marble);
  const plain=new T.Mesh(new T.BoxGeometry(),col.material);
  const alternate=convert(col.material,plain);
  assert.notEqual(marble.customProgramCacheKey(),alternate.customProgramCacheKey());
  const a=compile(marble);
  assert.equal(a.uniforms.afOrigin,origin);
  assert.equal(a.uniforms.afWet,wetness);
  assert.equal(a.uniforms.afPlate.value,textures.marble);
  assert.match(a.vertexShader,/#include <worldpos_vertex>/);
  assert.match(a.fragmentShader,/#include <lights_fragment_end>/);
  attachBouncedLight(marble,{agRoot:origin});
  const b=compile(marble);
  assert.equal(b.uniforms.agRoot,origin);
  assert.match(b.fragmentShader,/afRelief\(normal,/);
  assert.match(b.fragmentShader,/agBounce\(enu,N\)/);
});

test('house palettes reuse the existing mesh-specific visibility chart',()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const walls=part('athens-lime-plaster-pbr',{uv1:2});
  const atlas=new T.Texture();
  atlas.name='house-wall-visibility';
  walls.material.aoNode=texture(atlas,uv(1)).r.mul(.78).add(.22);
  const block=new T.InstancedMesh(walls.geometry,walls.material,1);
  block.setColorAt(0,new T.Color(0xc5b5a3));
  const converted=convert(block.material,block);
  assert.equal(converted.color.getHex(),0xffffff);
  assert.equal(compile(converted).uniforms.afChart.value,atlas);
  assert.match(compile(converted).fragmentShader,/#define AF_HOUSE_WASH/);
  assert.equal(atlas.channel,0);
  const other=new T.Mesh(new T.BoxGeometry(),walls.material);
  assert.equal(compile(convert(other.material,other)).uniforms.afChart,undefined);
  assert.doesNotMatch(compile(convert(other.material,other)).fragmentShader,/#define AF_HOUSE_WASH/);
});

test('preserve alpha, vertex paint, clipping and texture ownership across conversion',()=>{
  const {convert,dispose}=createGLFinishes({textures:plates()});
  const tree=part('olive-fol-0',{aCanopy:3,color:3});
  const source=tree.material;
  source.map=new T.Texture();
  source.alphaMap=new T.Texture();
  source.alphaTest=.52;
  source.vertexColors=true;
  source.side=T.DoubleSide;
  source.clippingPlanes=[new T.Plane()];
  const leaf=convert(source,tree);
  for(const key of ['map','alphaMap','alphaTest','vertexColors','side','clippingPlanes'])
    assert.equal(leaf[key],source[key]);
  assert.match(compile(leaf).vertexShader,/attribute vec3 aCanopy/);
  let release=0;
  leaf.addEventListener('dispose',()=>release++);
  source.addEventListener('dispose',()=>assert.fail('released original'));
  source.map.addEventListener('dispose',()=>assert.fail('released borrowed map'));
  dispose();
  dispose();
  assert.equal(release,1);
});

test('statue finish masks and unlit weather effects use different shader paths',()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const statue=part('Pallas · gold and ivory',{finish:2});
  const gold=convert(statue.material,statue);
  assert.equal(gold.userData.glFinish,'ivory');
  assert.match(compile(gold).vertexShader,/attribute vec2 finish/);
  const rain=part('athens-rain-streaks-tsl',{},true);
  const drops=convert(rain.material,rain);
  assert.ok(drops.isMeshBasicMaterial);
  assert.match(compile(drops).vertexShader,/gl_InstanceID/);
  const bypass=new T.ShaderMaterial();
  assert.equal(convert(bypass,rain),bypass);
});

test('use the painted offerings from the Street of the Tripods with the original slip atlas',()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const pots=votiveWares(()=>0);
  const program=compile(convert(pots.material,pots));
  assert.equal(program.uniforms.afChart.value,brushwork());
  assert.match(program.vertexShader,/attribute vec3 earth, slip/);
  assert.ok(program.vertexShader.includes('fract(uv.y*'+offerings.length+'.)'));
  const {uv}=pots.geometry.attributes;
  const rows=new Set();
  for(let i=0;i<uv.count;i++){
    const height=uv.getY(i)*offerings.length,row=Math.floor(height);
    rows.add(row);
    assert.ok(height-row>.007&&height-row<.993);
  }
  assert.equal(rows.size,offerings.length);
  assert.match(program.fragmentShader,/#define AF_SLIP/);
  assert.match(program.fragmentShader,/mix\(vAfClay,vAfSlip,mask\)/);
});

test('paving contact coordinates follow the existing Acropolis chart after origin shifts',()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const court=part('Acropolis • worn court paving');
  const atlas=new T.Texture();
  atlas.name='Acropolis · monument contact';
  court.material.aoNode=texture(atlas).r.mul(-.85).add(1);
  const program=compile(convert(court.material,court));
  const {x,z,width,depth}=courtBounds;
  assert.deepEqual(program.uniforms.afCourt.value.toArray(),[x,z,width,depth]);
  assert.equal(program.uniforms.afChart.value,atlas);
  assert.match(program.vertexShader,/vAfWorld.xz-afCourt.xy/);
});

test('court instance colours scale the stone reflectance and preserve the path to the west stairs',()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const source=new MeshStandardNodeMaterial();
  source.name='Acropolis • worn court paving';
  const slabs=new T.InstancedMesh(courtSlab(),source,1);
  const quarry=new T.Color(.86,.85,.88);
  slabs.setColorAt(0,quarry);
  const court=convert(source,slabs);
  assert.deepEqual(court.color.toArray(),[.395,.34,.264]);
  assert.deepEqual(slabs.instanceColor.array,new Float32Array(quarry.toArray()));
  const shader=compile(court);
  assert.match(shader.fragmentShader,/#define AF_COURT/);
  const [x,z,ux,uz]=shader.uniforms.afPath.value.toArray();
  for(const d of [-55,-34]){
    const [a,b]=summitPoint(westBay,d);
    assert.ok(Math.abs((a-x)*ux+(b-z)*uz)<1e-10);
  }
  assert.ok(Math.abs(Math.hypot(ux,uz)-1)<1e-10);
});

test('column finish is local to the Parthenon shaft batches and respects their baked visibility',()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const partMesh=part('stone:pentelic',{aux:4,color:3});
  partMesh.material.vertexColors=true;
  const columns=new T.InstancedMesh(partMesh.geometry,partMesh.material,46);
  columns.name='Parthenon:columns';
  const shaft=convert(columns.material,columns);
  assert.equal(shaft.vertexColors,true);
  assert.match(compile(shaft).fragmentShader,/#define AF_SHAFT/);
  assert.match(compile(shaft).vertexShader,/dot\(instanceMatrix\[3\]\.xz/);
  assert.doesNotMatch(compile(shaft).vertexShader,/gl_InstanceID/);
  assert.equal(convert(columns.material,{...columns,name:'Parthenon:porchColumns'}),shaft);
  const stone=convert(partMesh.material,partMesh);
  assert.doesNotMatch(compile(stone).fragmentShader,/#define AF_SHAFT/);
  assert.notEqual(shaft.customProgramCacheKey(),stone.customProgramCacheKey());
});

test('lamp reflections follow the two chamber centres and stay behind the correct wall',()=>{
  const night={value:0},clock={value:1};
  const {convert}=createGLFinishes({textures:plates(),night,clock});
  const floor=part('Chambers · rubbed stone',{aux:4,color:3});
  const cast=part('Pallas · gold and ivory',{finish:2});
  const tiles=convert(floor.material,floor);
  assert.equal(tiles.vertexColors,true);
  attachBouncedLight(tiles,{});
  const stone=compile(tiles),gold=compile(convert(cast.material,cast));
  assert.equal(stone.uniforms.afNight,night);
  assert.equal(stone.uniforms.afTime,clock);
  assert.equal(gold.uniforms.afNight,night);
  assert.equal(gold.uniforms.afLamps,undefined);
  assert.equal(stone.uniforms.afDais.value,castPosition[2]);
  assert.equal(stone.uniforms.afWall.value,partitionZ);
  const lamps=stone.uniforms.afLamps.value;
  assert.deepEqual(lamps.map(p=>p.toArray()),chamberLamps);
  assert.deepEqual(lamps.map(p=>p.z<partitionZ),[true,true,false,false]);
  assert.match(gold.fragmentShader,/#define AF_CAST/);
  assert.match(stone.fragmentShader,/#define AF_CHAMBER/);
  assert.match(stone.fragmentShader,/agBounce\(enu,N\)/);
});

test('the filtered room reflection faces the east door and survives conversion from the node material',async()=>{
  const {readFileSync}=await import('node:fs');
  const {readSanctuaryProbe}=await import('../src/arch/naos-probe.js');
  const {castMaterial}=await import('../src/materials/parthenon.js');
  const bytes=readFileSync(new URL('../src/data/naos-radiance.bin',import.meta.url));
  const map=readSanctuaryProbe(bytes);
  assert.equal(map.wrapS,T.RepeatWrapping);
  assert.equal(map.wrapT,T.ClampToEdgeWrapping);
  assert.equal(map.flipY,false);
  const {centre,scale,lo,hi}=map.userData.room;
  assert.ok(centre.every((v,i)=>lo[i]<v&&v<hi[i]));
  const {width,height,data}=map.image;
  const radiance=(u,v)=>(data[4*(v*height*width+u*width)]/255)**2*scale;
  for(const u of [0,.25,.75])assert.ok(radiance(.5,.5)>4*radiance(u,.5));
  const {convert}=createGLFinishes({textures:plates()});
  const mesh=part('Pallas · gold and ivory',{finish:2});
  const backup=convert(castMaterial(),mesh);
  const material=convert(castMaterial(map),mesh);
  const shader=compile(material);
  assert.equal(shader.uniforms.afSkyReturn.value,map);
  assert.deepEqual(shader.uniforms.afProbe.value.toArray(),[...centre,scale]);
  assert.deepEqual(shader.uniforms.afLow.value.toArray(),lo);
  assert.deepEqual(shader.uniforms.afHigh.value.toArray(),hi);
  assert.match(shader.fragmentShader,/#define AF_PROBE/);
  assert.doesNotMatch(compile(backup).fragmentShader,/#define AF_PROBE/);
  assert.notEqual(material.customProgramCacheKey(),backup.customProgramCacheKey());
  assert.throws(()=>readSanctuaryProbe(bytes.subarray(4)));
  assert.throws(()=>readSanctuaryProbe(bytes.subarray(0,-4)));
  const invalid=Buffer.from(bytes);
  invalid.writeFloatLE(NaN,20);
  assert.throws(()=>readSanctuaryProbe(invalid));
  map.dispose();
});

test('only exposed Parthenon shaft edges use the current viewport for filtering',async()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const source=part('stone:pentelic',{aux:4,color:3});
  const columns=new T.InstancedMesh(source.geometry,source.material,46);
  columns.name='Parthenon:columns';
  const material=convert(source.material,columns),shader=compile(material);
  const {vertexShader:v,uniforms}=shader;
  assert.match(v,/uniform float afViewportHeight;/);
  assert.match(v,/aux\.y>\.6 && aux\.w>=1\. && aux\.w<1\.2/);
  assert.ok(v.indexOf('float afBlur')>v.indexOf('#include <beginnormal_vertex>'));
  assert.ok(v.indexOf('float afBlur')<v.indexOf('#include <defaultnormal_vertex>'));
  assert.match(v,/smoothstep\(3\.,8\.,afPitch\)/);
  const plain=compile(convert(source.material,source));
  assert.doesNotMatch(plain.vertexShader,/afPitch|afViewportHeight/);
  for(const h of [810,352,2160,810]){
    material.onBeforeRender({getCurrentViewport:v=>v.set(0,0,h*16/9,h)});
    assert.equal(uniforms.afViewportHeight.value,h);
  }
  const {columnGeometry}=await import('../src/arch/orders.js');
  const shaft=columnGeometry({order:'doric',height:10.43,diameter:1.89636,detail:.8});
  const {position,normal}=shaft.geometry.attributes;
  const radius=position.getZ(0),x=position.getX(1),z=position.getZ(1)-radius;
  const nx=normal.getX(0),nz=normal.getZ(0);
  const coefficient=Number(v.match(/float afBlur=([0-9.]+)\*/)[1]);
  const projection=405/Math.tan(T.MathUtils.degToRad(24));
  const chord=new T.Vector2(-z,x).normalize();
  assert.match(v,/dot\(normalize\(afFace\),afLook\)/);
  assert.match(v,/afPitch\*=mix\(\.75,1\.,afFacing\)/);
  const filtered=(distance,facing=1)=>{
    const pitch=2*.156434*radius*projection/distance*(.75+.25*facing);
    const k=coefficient*(1-T.MathUtils.smoothstep(pitch,3,8));
    return new T.Vector2(nx,nz+k).normalize();
  };
  assert.ok(filtered(126).distanceTo(chord)<.001);
  assert.ok(filtered(22).distanceTo(new T.Vector2(nx,nz))<1e-6);
  // At the west forecourt the side facing away from the eye needs
  // filtering first. Preserve both ends of the distance transition.
  assert.ok(filtered(35,.25).distanceTo(chord)<filtered(35,1).distanceTo(chord)-.2);
  for(const d of [22,126])assert.ok(filtered(d,0).distanceTo(filtered(d,1))<1e-6);
  let last=filtered(126);
  // The same vertex on a 1.8 m/s approach at 30 fps. No normal step at
  // either end of the transition, including the return out of the porch.
  for(let i=1;i<=3600;i++){
    const next=filtered(18+Math.abs(1800-i)*.06);
    assert.ok(Math.acos(Math.min(1,last.dot(next)))<.004);
    last=next;
  }
  assert.ok(last.distanceTo(chord)<.001);
});

test('the Doric annulets merge into the flare only below their resolved pitch',async()=>{
  const {convert}=createGLFinishes({textures:plates()});
  const source=part('stone:pentelic',{aux:4,color:3});
  const {columnGeometry}=await import('../src/arch/orders.js');
  const {plan}=await import('../src/arch/parthenon.js');
  const focal=405/Math.tan(T.MathUtils.degToRad(23));
  for(const [name,height,diameter,detail,count] of [
    ['columns',plan.colH,plan.D,.8,1701],
    ['porchColumns',plan.colH-plan.floorY,plan.pD,.64,1512],
  ]){
    const {geometry,info}=columnGeometry({order:'doric',height,diameter,detail,decorated:false});
    const mesh=new T.InstancedMesh(geometry,source.material,1);
    mesh.name='Parthenon:'+name;
    const v=compile(convert(source.material,mesh)).vertexShader;
    assert.match(v,/aux\.w==0\. && abs\(aux\.z-\.3\)<\.001 && objectNormal\.y<\.95/);
    assert.match(v,/aux\.x>\.3 \|\| \(aux\.y>\.19 && aux\.x>\.09\)/);
    assert.match(v,/smoothstep\(\.65,1\.7,afRing\)/);
    const {position:p,normal:n,aux}=geometry.attributes;
    const samples=new Map();
    let changed=0;
    for(let i=0;i<p.count;i++){
      if(aux.getW(i)!==0||Math.abs(aux.getZ(i)-.3)>=.001||n.getY(i)>=.95||
        !(aux.getX(i)>.3||(aux.getY(i)>.19&&aux.getX(i)>.09)))continue;
      assert.ok(p.getY(i)>info.shaftTop-1e-5&&p.getY(i)<info.shaftTop+.068*diameter+1e-5);
      samples.set(n.getY(i).toFixed(5),i);
      changed++;
    }
    assert.equal(changed,count);
    const blur=Number(v.match(/afFlare,([.\d]+)\*/)[1]);
    const slope=Number(v.match(/position.x,-([.\d]+)\*afRadius/)[1]);
    const coefficient=Number(v.match(/float afRing=([.\d]+)\*/)[1]);
    for(const i of samples.values()){
      const r=Math.hypot(p.getX(i),p.getZ(i));
      const src=new T.Vector3().fromBufferAttribute(n,i);
      const flare=new T.Vector3(p.getX(i),-slope*r,p.getZ(i)).normalize();
      const at=depth=>{
        const pitch=2*coefficient*r*focal/depth;
        return src.clone().lerp(flare,blur*(1-T.MathUtils.smoothstep(pitch,.65,1.7))).normalize();
      };
      assert.ok(at(10).distanceTo(src)<1e-6);
      assert.ok(at(60).angleTo(flare)<.046);
      let previous=at(60);
      for(let j=1;j<=1800;j++){
        const next=at(6+Math.abs(j-900)*.06);
        assert.ok(next.angleTo(previous)<.013);
        previous=next;
      }
    }
  }
  assert.doesNotMatch(compile(convert(source.material,source)).vertexShader,/afRing/);
});
