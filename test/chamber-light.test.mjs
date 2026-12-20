import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {float} from 'three/tsl';
import {readCast} from '../src/arch/parthenon-cast.js';
import {readSanctuaryProbe} from '../src/arch/naos-probe.js';
import {basinGeometry} from '../src/arch/naos-basin.js';
import {castMaterial,chestMaterial,floorLight,stillWater} from '../src/materials/parthenon.js';

test('temple finishes compile with the cast mask, stone bake and fallback floor',()=>{
  const image=globalThis.Image,doc=globalThis.document;
  const renderer=new T.WebGPURenderer({canvas:{width:1440,height:810,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=()=>false;
  function compile(mesh){
    const b=new T.WGSLNodeBuilder(mesh,renderer);
    b.camera=new T.PerspectiveCamera();
    b.scene=new T.Scene();
    b.build();
    assert.match(b.fragmentShader,/@fragment/);
    assert.doesNotMatch(b.fragmentShader,/\b(?:undefined|Infinity|NaN)\b/);
    return b;
  }
  try{
    globalThis.Image=class {};
    globalThis.document={createElement:()=>({getContext:()=>null})};
    const cast=readCast(readFileSync(new URL('../src/data/parthenon-cast.bin',import.meta.url)));
    const b=compile(new T.Mesh(cast,castMaterial()));
    assert.match(b.vertexShader,/finish/);
    compile(new T.Mesh(new T.BoxGeometry(),chestMaterial()));
    const water=basinGeometry().water;
    const probe=readSanctuaryProbe(readFileSync(new URL('../src/data/naos-radiance.bin',import.meta.url)));
    for(const sky of [null,probe])compile(new T.Mesh(water,stillWater(sky)));
    for(const useBake of [false,true]){
      const g=new T.PlaneGeometry(10,10).rotateX(-Math.PI/2);
      if(useBake)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));
      const tiles=new T.Mesh(g);
      floorLight(tiles,float(1));
      const shader=compile(tiles).fragmentShader;
      assert.match(shader,/reflect\(/);
      assert.match(shader,/textureSample/);
    }
  }finally{
    if(image===undefined)delete globalThis.Image;else globalThis.Image=image;
    if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
  }
});
