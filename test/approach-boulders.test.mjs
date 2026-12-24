import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Vector3,OrthographicCamera,PerspectiveCamera} from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaTerrainGroup} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {shadeBoulderSoil} from '../src/world/street-flora.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {approachTexture,originX,originZ,planSpan} from '../src/city/house-approaches.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent,roadTrace,roadWidthAt} from '../src/city/athens_master_plan.js';

test('field limestone shades the ground and clears every road, kerb and the Ilissos',async()=>{
  const {fetch,Image,document}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    globalThis.Image=class {};
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    const terrain=buildAtticaTerrainGroup();
    // Four split shapes share the stones between them.
    const batches=['','-1','-2','-3'].map(k=>terrain.getObjectByName('attica-grounded-limestone-boulders'+k));
    const ground=terrainSurface(terrain.getObjectByName('terrain-core-2400m-0').geometry.attributes.position);
    const m=new Matrix4(),v=new Vector3();
    const river=ANCIENT_STREAMS.ilissos;
    let nearWater=Infinity,outer=0;
    for(const rocks of batches){
    assert.ok(rocks.castShadow&&rocks.userData.castShadow&&rocks.userData.filteredTrees);
    const p=rocks.geometry.attributes.position;
    for(let i=0;i<rocks.count;i++){
      rocks.getMatrixAt(i,m);
      const [x,,z]=m.elements.slice(12,15);
      if(Math.max(Math.abs(x),Math.abs(z))>440){
        let buried=0;
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(m);
          if(v.y<ground(v.x,v.z))buried++;
        }
        assert.ok(buried>=p.count*.25);
        outer++;
      }
      if(x<445||x>775||z<375||z>540)continue;
      for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(m);
        nearWater=Math.min(nearWater,distToPolylineWithTangent(v.x,v.z,river.pts).dist-river.width/2);
      }
    }
    }
    // Eight more lay in streets between the houses and are gone (B197).
    assert.ok(outer>130,'outer stones '+outer);
    assert.ok(nearWater>0&&nearWater<7,'keep the Ilissos open and the bank outcrops in place');
    for(const road of ANCIENT_ROADS){
      const pts=roadTrace(road),id=road.id;
      let nearest=Infinity;
      for(const rocks of batches)for(let i=0;i<rocks.count;i++){
        const p=rocks.geometry.attributes.position;
        rocks.getMatrixAt(i,m);
        // Bound from the final mesh, independent of how the generator
        // seats its stones. Include both the neck and the wider turn.
        const sphere=rocks.geometry.boundingSphere.clone().applyMatrix4(m);
        const {x,z}=sphere.center;
        if(distToPolylineWithTangent(x,z,pts).dist>sphere.radius+road.width*.5+2)continue;
        for(let j=0;j<p.count;j++){
          const {x,z}=v.fromBufferAttribute(p,j).applyMatrix4(m);
          const gap=distToPolylineWithTangent(x,z,pts).dist-roadWidthAt(road,x,z)*.5;
          nearest=Math.min(nearest,gap);
        }
      }
      assert.ok(nearest>.459,id+' has a rock cutting into the kerb');
    }
    // A foreground stone must shade the dirt
    // without flattening footpaths or changing the contact-map boundary.
    const map=approachTexture(),{width:n,data}=map.image;
    const before=data.slice();
    for(const rocks of batches)shadeBoulderSoil(rocks,map);
    let shaded=0,soft=0,paths=0;
    for(let i=0;i<data.length;i+=2){
      if(data[i]>200&&before[i]<=200)shaded++;
      if(data[i]>before[i]&&data[i]<120)soft++;
      if(data[i+1]!==before[i+1])paths++;
    }
    assert.ok(shaded>0&&soft>shaded,'no soft shade under the stones');
    assert.equal(paths,0);
    const eye=new PerspectiveCamera(45,1,.1,200);
    const sun=new OrthographicCamera(-51,51,51,-51,.1,440);
    eye.position.set(-951,83,-86);eye.lookAt(-940,81,-69);
    sun.position.set(-951,280,-86);sun.lookAt(-951,80,-86);
    eye.updateMatrixWorld();sun.updateMatrixWorld();
    const renderer={isWebGLRenderer:true};
    let full=0,shadows=0;
    for(const rocks of batches){
      full+=rocks.count;
      selectForGL(rocks,eye,sun);
      const count=rocks.count;
      rocks.onBeforeShadow(renderer,null,eye,sun);
      shadows+=rocks.count;
      rocks.onAfterShadow(renderer,null,eye,sun);
      assert.equal(rocks.count,count);
    }
    assert.ok(shadows>0&&shadows<full*.1);
  }finally{
    globalThis.fetch=fetch;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
  }
});
