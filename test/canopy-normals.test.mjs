import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createPhotogramFoliageMaterial} from '../src/world/athens_flora.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

test('the WebGL converter retains scanned leaf normals on full crowns only',async()=>{
  const adapter=createGLFinishes({pbr:null});
  // Read the real GLB material assignments and UV channels. Node needs
  // texture identities for this check, without a browser image decoder.
  const loader=new GLTFLoader().register(()=>({
    name:'textureHandles',loadTexture:async()=>new T.Texture(),
  }));
  for(const asset of ['cypress','olive_tree_a','olive_tree_b','stone_pine','plane_tree_a','plane_tree_b']){
    const bytes=readFileSync(new URL('../external_assets/pbr/models/trees/'+asset+'.glb',import.meta.url));
    const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    let crown;
    scene.traverse(m=>{if(m.material?.name.endsWith('_photogram_leaves'))crown=m});
    const raw=crown.material;
    assert.ok(raw.normalMap?.isTexture&&crown.geometry.attributes.uv,asset);
    assert.notEqual(raw.map,raw.normalMap);
    // The production canopy builder supplies a per-vertex triple here.
    // Pass the same attribute layout to select the canopy shader path.
    const count=crown.geometry.attributes.position.count;
    crown.geometry.setAttribute('aCanopy',new T.BufferAttribute(new Float32Array(3*count),3));
    for(const options of [{},{castsSelfShadow:false},{isLod:true},{isTreeCanopy:false}]){
      const source=createPhotogramFoliageMaterial(raw,{name:asset+'-fol-1',hasCanopyData:true,...options});
      const result=adapter.convert(source,crown);
      assert.equal(result.userData.glFinish,'leaf');
      assert.equal(result.map,raw.map);
      assert.equal(result.alphaTest,source.alphaTest);
      if(options.isLod||options.isTreeCanopy===false){
        assert.equal(result.normalMap,null);
      }else{
        assert.ok(source.normalNode);
        assert.equal(result.normalMap,raw.normalMap);
        assert.deepEqual(result.normalScale.toArray(),[.42,.42]);
        const shader={...T.ShaderLib.standard,uniforms:{}};
        result.onBeforeCompile(shader);
        assert.match(shader.vertexShader,/attribute vec3 aCanopy/);
        assert.match(shader.fragmentShader,/#include <normal_fragment_maps>/);
        assert.ok(shader.fragmentShader.indexOf('normal*=faceDirection;')>
          shader.fragmentShader.indexOf('#include <normal_fragment_maps>'));
        assert.match(shader.fragmentShader,/material.specularF90=mix\(\.145,\.65,afWet\)/);
        assert.match(shader.fragmentShader,/float afThin=saturate\(vAfDetail.x\)/);
      }
    }
  }
  adapter.dispose();
});
