// Optional audit for one shared scene build, from the repository root.
// node --import ./docs/coordination/evidence/planting-sweep.mjs --test test/tree-coverage.test.mjs
// Set ATHENS_TRUNK_LOG to a new output path to retain the cylinder array for plotting.
// Two read-only probes in the module loader leave the original files unchanged.
import {registerHooks} from 'node:module';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const before=[];
function record(name,spots){
  const array=new Float32Array(spots.length*16);
  for(const [i,{x,z}] of spots.entries()){
    array[i*16+12]=x;
    array[i*16+14]=z;
  }
  before.push({name,isInstancedMesh:true,instanceMatrix:{array},count:spots.length});
}
globalThis.plantingAudit={
  before(maquis,lavender,caper,fields){
    record('attica-maquis-cards:',maquis);
    record('attica-lavender-cards:',lavender);
    record('meadow-caper',caper);
    for(const field of fields.values())record('meadow-grove-',field);
  },
  async after(flora){
    const {inspectRootCenters}=await import('./planting-review.mjs');
    const proposed=inspectRootCenters({userData:flora.userData,traverse:f=>before.forEach(f)});
    const rendered=inspectRootCenters(flora);
    console.log('Proposed',JSON.stringify(proposed));
    console.log('Final',JSON.stringify(rendered));
    if(process.env.ATHENS_TRUNK_LOG){
      writeFileSync(process.env.ATHENS_TRUNK_LOG,JSON.stringify(flora.userData.treeColliders),{flag:'wx'});
    }
    for(const [layer,row] of Object.entries(proposed.rows)){
      assert.equal(rendered.rows[layer]?.onWear,0,layer);
      assert.equal(rendered.rows[layer]?.total,row.total-row.onWear,layer);
    }
    before.length=0;
  }
};

registerHooks({
  load(url,context,next){
    const result=next(url,context);
    let where,probe;
    if(url.endsWith('/src/world/athens_flora.js')){
      where='trimRoots(maquis.spots);';
      probe='globalThis.plantingAudit.before(maquis.spots,lavender.spots,beds.capers,understory.fields);'+where;
    }else if(url.endsWith('/test/tree-coverage.test.mjs')){
      where='await waitForFloraModels();';
      probe=where+'await globalThis.plantingAudit.after(flora);';
    }else return result;
    const source=result.source.toString();
    assert.equal(source.split(where).length,2,'Probe location changed in '+url);
    return {...result,source:source.replace(where,probe)};
  }
});
