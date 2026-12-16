import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Vector3} from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaTerrainGroup} from '../src/world/athens_terrain_mesh.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';

test('limestone beside the Lyceum, Ilissos and southern approaches clears both kerbs',async()=>{
  const {fetch,Image,document}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    globalThis.Image=class {};
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    const rocks=buildAtticaTerrainGroup().getObjectByName('attica-grounded-limestone-boulders');
    const p=rocks.geometry.attributes.position,m=new Matrix4(),v=new Vector3();
    const river=ANCIENT_STREAMS.ilissos;
    let nearWater=Infinity;
    for(let i=0;i<rocks.count;i++){
      rocks.getMatrixAt(i,m);
      const [x,,z]=m.elements.slice(12,15);
      if(x<445||x>775||z<375||z>540)continue;
      for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(m);
        nearWater=Math.min(nearWater,distToPolylineWithTangent(v.x,v.z,river.pts).dist-river.width/2);
      }
    }
    assert.ok(nearWater>0&&nearWater<3,'keep the Ilissos open and the bank outcrops in place');
    for(const id of ['lyceum_road','olympieion_road','itonian_road']){
      const road=ANCIENT_ROADS.find(r=>r.id===id);
      let nearest=Infinity;
      for(let i=0;i<rocks.count;i++){
        rocks.getMatrixAt(i,m);
        for(let j=0;j<p.count;j++){
          const {x,z}=v.fromBufferAttribute(p,j).applyMatrix4(m);
          const gap=distToPolylineWithTangent(x,z,road.pts).dist-roadWidthAt(road,x,z)*.5;
          nearest=Math.min(nearest,gap);
        }
      }
      assert.ok(nearest>.459,id+' has a rock cutting into the kerb');
      // Retain the sound rock on the north verge in view 090.
      if(id==='lyceum_road')assert.ok(nearest<.8);
    }
  }finally{
    globalThis.fetch=fetch;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
  }
});
