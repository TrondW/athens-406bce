import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,InstancedMesh,Matrix4,RGBAFormat} from 'three';
import {streetImpressions} from '../src/materials/street-impressions.js';
import {withMeadow} from '../src/materials/meadow.js';
import {rootShade} from '../src/world/root-shade.js';
import {planStubble,TILE} from '../src/world/ground-dressing-plan.js';
import {queryNearestRoad,isCivicOrWaterExcluded,isInsideThemistocleanWall} from '../src/city/athens_master_plan.js';

test('the vegetation atlas preserves every footprint and gravel rim',()=>{
  const a=streetImpressions(),original=a.image.data;
  withMeadow(a);
  assert.equal(a.format,RGBAFormat);
  const b=a.image.data;
  let mismatch=0,cover=0,rib=0;
  for(let j=0;j<b.length;j+=4){
    if(b[j]!==original[j/2]||b[j+1]!==original[j/2+1])mismatch++;
    if(b[j+2]>80)cover++;
    if(b[j+3]>80)rib++;
  }
  assert.equal(mismatch,0);
  assert.ok(rib>180000&&cover>rib&&cover<1800000);
  a.dispose();
});
test('soil shade is stable across root compaction, tile loads and rebasing',()=>{
  const shade=rootShade(),yard=new Group();
  const sage=new InstancedMesh(undefined,undefined,1);
  sage.material.userData.groundFlora=true;
  sage.setMatrixAt(0,new Matrix4().makeTranslation(-584,0,250));
  yard.add(sage);
  shade.collect(yard);
  const grass=new InstancedMesh(undefined,undefined,1);
  grass.position.set(-590,0,250);
  grass.setMatrixAt(0,new Matrix4().makeTranslation(.35,0,1.35));
  const tile={field:grass};
  const value=(x,z)=>shade.map.image.data[Math.floor((x-shade.origin.x)*10+240)+480*Math.floor((z-shade.origin.y)*10+240)];
  shade.move(-591,251,[]);
  assert.ok(value(-584,250)>180);
  assert.equal(value(-589.65,251.35),0);
  shade.add(tile);
  const dark=value(-589.65,251.35);
  assert.ok(dark>190);
  grass.count=0;grass.position.x+=512;
  shade.move(-588,251,[tile]);
  assert.equal(value(-589.65,251.35),dark);
  shade.move(1024,-57,[]);
  assert.equal(shade.map.image.data.some(v=>v>0),false);
  shade.move(-589,251,[]);
  assert.equal(value(-589.65,251.35),0);
  assert.ok(value(-584,250)>180);
});
test('grass in urban plots respects the buffer around streets and civic ground',()=>{
  let tufts=0;
  for(let ix=-28;ix<=21;ix+=3)for(let iz=-26;iz<=15;iz+=3){
    const field=planStubble({ix,iz,seed:406,edges:true});
    for(let i=0;i<field.length;i+=8){
      const x=field[i],z=field[i+1];
      if(!isInsideThemistocleanWall(x,z))continue;
      assert.equal(Math.floor(x/TILE),ix);
      assert.equal(Math.floor(z/TILE),iz);
      assert.ok(queryNearestRoad(x,z).clearance>=3.99,[x,z].join(' '));
      assert.ok(!isCivicOrWaterExcluded(x,z));
      tufts++;
    }
  }
  assert.ok(tufts>10000);
});
