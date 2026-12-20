import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ShaderLib,Texture,Vector3} from 'three';
import {landscape} from '../src/core/gl-engine.js';
import {campBounds,campTexture} from '../src/city/camp-contacts.js';
import {campPoint,campRow} from '../src/city/long-wall-camp.js';
import {buildLongWallShelters} from '../src/city/long-wall-shelters.js';

test('the outlying soil field follows the tents, jars, awnings and worn entrances after an origin shift',()=>{
  const origin={value:new Vector3()};
  const terrain=landscape({earth:new Texture(),stone:new Texture()},origin,
    {map:new Texture(),armMap:new Texture()},new Texture());
  const shader={...ShaderLib.standard,uniforms:{}};
  buildLongWallShelters();
  terrain.onBeforeCompile(shader);
  const {arFields,arRoot,arCampBounds,arCampScale}=shader.uniforms;
  assert.equal(arRoot,origin);
  assert.equal(arCampBounds.value,campBounds);
  assert.match(shader.fragmentShader,/cameraPosition-arRoot-vViewPosition/);
  assert.match(shader.fragmentShader,/camp=\(p-arCampBounds.xy\)\*arCampBounds.zw/);
  assert.match(shader.fragmentShader,/textureGrad\(arFields,camp\*arCampScale,.*\)\.ba/);
  const {width,height,data}=campTexture().image;
  const atlas=arFields.value.image;
  assert.equal(arCampScale.value.x,width/atlas.width);
  assert.equal(arCampScale.value.y,height/atlas.height);
  let differences=0;
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const s=2*(i+j*width),d=4*(i+j*atlas.width);
    if(data[s]!==atlas.data[d+2]||data[s+1]!==atlas.data[d+3])differences++;
  }
  assert.equal(differences,0);
  const {x:x0,y:z0,z:sx,w:sz}=campBounds;
  const at=(p,x,z)=>{
    const [a,b]=campPoint(p,x,z);
    const q=new Vector3(a,0,b).add(arRoot.value);
    const i=Math.floor((q.x-arRoot.value.x-x0)*sx*width);
    const j=Math.floor((q.z-arRoot.value.z-z0)*sz*height);
    const k=2*(i+j*width);
    return [data[k],data[k+1]];
  };
  const before=campRow.map(p=>at(p,p.half,0));
  origin.value.set(1300,-76,-213);
  for(const [i,p] of campRow.entries()){
    assert.deepEqual(at(p,p.half,0),before[i]);
    assert.ok(before[i][0]>172);
    assert.ok(at(p,0,0)[0]>203);
    assert.ok(at(p,0,p.depth+1)[1]>156);
    if(p.shade)assert.ok(at(p,p.shade*(p.half+1.34),1.1)[0]>135);
    if(i%4!==2)assert.ok(at(p,(p.shade||-1)*(p.half-.37),p.depth+.46)[0]>198);
  }
  assert.ok(arFields.value.generateMipmaps);
  const saved=data.slice();
  buildLongWallShelters();
  assert.deepEqual(data,saved);
  terrain.dispose();
});

test('both channels return to zero before the edge of the camp map',()=>{
  const {width,height,data}=campTexture().image;
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    if(i&&i<width-1&&j&&j<height-1)continue;
    const k=2*(i+j*width);
    assert.equal(data[k]+data[k+1],0);
  }
});
